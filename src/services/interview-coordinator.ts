// Interview session coordinator

import type {
  SessionState,
  SessionConfig,
  Message,
  DiagramState,
  DiagramDiff,
  OpenRouterMessage,
} from '../types';
import { DEFAULT_CONFIG } from '../types';
import { openRouterClient } from './openrouter';
import { diagramExtractor, DiagramExtractor } from './diagram-extractor';
import { PromptBuilder } from './prompt-builder';

/**
 * Coordinates the interview session lifecycle
 * Manages state, orchestrates AI interactions, and handles canvas observation
 */
export class InterviewCoordinator {
  private state: SessionState = {
    isActive: false,
    startedAt: null,
    endedAt: null,
    config: null,
    messages: [],
    currentDiagramState: null,
    previousDiagramState: null,
    status: 'idle',
    errorMessage: null,
  };

  private abortController: AbortController | null = null;
  private updateDebounceTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly DEBOUNCE_MS = 2000; // Wait 2s after canvas changes before sending to AI

  /**
   * Get current session state
   */
  getState(): SessionState {
    return { ...this.state };
  }

  /**
   * Start a new interview session
   */
  async startSession(config: Partial<SessionConfig>): Promise<void> {
    if (this.state.isActive) {
      throw new Error('Session already active');
    }

    const fullConfig: SessionConfig = {
      ...DEFAULT_CONFIG,
      ...config,
    };

    if (!fullConfig.apiKey) {
      throw new Error('API key is required');
    }

    if (!fullConfig.targetSystem) {
      throw new Error('Target system is required');
    }

    this.state = {
      isActive: true,
      startedAt: Date.now(),
      endedAt: null,
      config: fullConfig,
      messages: [],
      currentDiagramState: null,
      previousDiagramState: null,
      status: 'listening',
      errorMessage: null,
    };

    // Add opening message from AI
    const openingMessage: Message = {
      id: this.generateId(),
      role: 'assistant',
      content: PromptBuilder.buildOpeningMessage(
        fullConfig.targetSystem,
        fullConfig.companyStyle
      ),
      timestamp: Date.now(),
      metadata: { feedbackType: 'question' },
    };

    this.state.messages.push(openingMessage);
    this.state.status = 'idle';
  }

  /**
   * End the current session
   */
  async endSession(): Promise<Message | null> {
    if (!this.state.isActive) {
      return null;
    }

    // Cancel any in-progress request
    this.abortController?.abort();

    this.state.status = 'responding';

    try {
      // Generate summary
      const finalDiagramSummary = this.state.currentDiagramState
        ? `${this.state.currentDiagramState.nodes.length} components, ${this.state.currentDiagramState.edges.length} connections`
        : 'no diagram captured';

      const summaryPrompt = PromptBuilder.buildSessionSummaryPrompt(
        this.state.config?.targetSystem || 'System',
        this.state.messages.length,
        finalDiagramSummary
      );

      const summaryContent = await this.sendToAI(summaryPrompt, true);

      const summaryMessage: Message = {
        id: this.generateId(),
        role: 'assistant',
        content: summaryContent,
        timestamp: Date.now(),
        metadata: { feedbackType: 'info' },
      };

      this.state.messages.push(summaryMessage);
      this.state.isActive = false;
      this.state.endedAt = Date.now();
      this.state.status = 'idle';

      return summaryMessage;
    } catch (error) {
      this.state.errorMessage = error instanceof Error ? error.message : 'Failed to generate summary';
      this.state.isActive = false;
      this.state.endedAt = Date.now();
      this.state.status = 'error';
      return null;
    }
  }

  /**
   * Handle user message
   */
  async handleUserMessage(content: string): Promise<void> {
    if (!this.state.isActive) {
      throw new Error('No active session');
    }

    const userMessage: Message = {
      id: this.generateId(),
      role: 'user',
      content,
      timestamp: Date.now(),
    };

    this.state.messages.push(userMessage);
    this.state.status = 'responding';

    try {
      const response = await this.sendToAI(content);
      
      const aiMessage: Message = {
        id: this.generateId(),
        role: 'assistant',
        content: response,
        timestamp: Date.now(),
      };

      this.state.messages.push(aiMessage);
      this.state.status = 'listening';
    } catch (error) {
      this.state.errorMessage = error instanceof Error ? error.message : 'Failed to get response';
      this.state.status = 'error';
      throw error;
    }
  }

  /**
   * Handle canvas change - debounced
   */
  async handleCanvasChange(): Promise<void> {
    if (!this.state.isActive || !this.state.config) {
      return;
    }

    // Clear existing debounce timer
    if (this.updateDebounceTimer) {
      clearTimeout(this.updateDebounceTimer);
    }

    // Set new debounce timer
    this.updateDebounceTimer = setTimeout(async () => {
      await this.processCanvasUpdate();
    }, this.DEBOUNCE_MS);
  }

  /**
   * Force immediate canvas analysis
   */
  async analyzeCurrentDesign(): Promise<void> {
    if (this.updateDebounceTimer) {
      clearTimeout(this.updateDebounceTimer);
      this.updateDebounceTimer = null;
    }
    await this.processCanvasUpdate(true);
  }

  /**
   * Switch between interviewer and instructor mode
   */
  setMode(mode: 'interviewer' | 'instructor'): void {
    if (!this.state.config) return;
    this.state.config.interviewerPersona.mode = mode;
  }

  /**
   * Update configuration
   */
  updateConfig(updates: Partial<SessionConfig>): void {
    if (!this.state.config) return;
    Object.assign(this.state.config, updates);
  }

  /**
   * Process canvas update and optionally notify AI
   */
  private async processCanvasUpdate(explicitRequest = false): Promise<void> {
    if (!this.state.isActive || !this.state.config) return;

    try {
      this.state.status = 'analyzing';

      // Extract current diagram state
      const result = await diagramExtractor.extract();
      
      if (!result.state) {
        this.state.status = 'listening';
        return;
      }

      const newState = result.state;
      const oldState = this.state.currentDiagramState;

      // Compute diff
      const diff = DiagramExtractor.computeDiff(oldState, newState);

      // Update state
      this.state.previousDiagramState = oldState;
      this.state.currentDiagramState = newState;

      // Only notify AI if there's significant change or explicit request
      if (diff.hasSignificantChange || explicitRequest) {
        this.state.status = 'responding';

        const contextMessage = explicitRequest
          ? "Please analyze my current design and provide feedback."
          : this.formatChangeNotification(diff);

        const response = await this.sendToAI(contextMessage);

        const aiMessage: Message = {
          id: this.generateId(),
          role: 'assistant',
          content: response,
          timestamp: Date.now(),
          metadata: {
            diagramSnapshot: newState,
            feedbackType: diff.concerns.length > 0 ? 'critique' : 'info',
          },
        };

        this.state.messages.push(aiMessage);
      }

      this.state.status = 'listening';
      this.state.errorMessage = null;
    } catch (error) {
      console.error('Canvas update failed:', error);
      this.state.errorMessage = error instanceof Error ? error.message : 'Canvas analysis failed';
      this.state.status = 'error';
    }
  }

  /**
   * Format a notification about diagram changes
   */
  private formatChangeNotification(diff: DiagramDiff): string {
    const parts: string[] = ['I notice some changes to your design:'];

    if (diff.addedNodes.length > 0) {
      const labels = diff.addedNodes.map((n) => n.label || n.type).join(', ');
      parts.push(`- Added: ${labels}`);
    }

    if (diff.removedNodes.length > 0) {
      parts.push(`- Removed ${diff.removedNodes.length} component(s)`);
    }

    if (diff.addedEdges.length > 0) {
      parts.push(`- Added ${diff.addedEdges.length} connection(s)`);
    }

    if (diff.concerns.length > 0) {
      parts.push('\nPotential concerns:');
      diff.concerns.forEach((concern) => parts.push(`⚠️ ${concern}`));
    }

    if (!diff.hasSignificantChange) {
      parts.push('Minor adjustments detected.');
    }

    return parts.join('\n');
  }

  /**
   * Send message to AI with proper context
   */
  private async sendToAI(userContent: string, isSummary = false): Promise<string> {
    if (!this.state.config) {
      throw new Error('No session config');
    }

    this.abortController = new AbortController();

    // Build conversation history for context
    const recentMessages = this.state.messages.slice(-10);
    const conversationHistory = recentMessages
      .map((m) => `${m.role}: ${m.content}`)
      .join('\n\n');

    // Build prompt context
    const promptContext = {
      targetSystem: this.state.config.targetSystem,
      diagramDiff: this.state.currentDiagramState && this.state.previousDiagramState
        ? DiagramExtractor.computeDiff(this.state.previousDiagramState, this.state.currentDiagramState)
        : null,
      conversationHistory,
      currentMode: this.state.config.interviewerPersona.mode,
    };

    // Build system prompt
    const systemPrompt = PromptBuilder.buildSystemPrompt(this.state.config, promptContext);

    // Build messages array
    const messages: OpenRouterMessage[] = [
      { role: 'system', content: systemPrompt },
      ...recentMessages.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: userContent },
    ];

    try {
      if (this.state.config.streamEnabled && !isSummary) {
        // Stream response
        let fullResponse = '';
        for await (const chunk of openRouterClient.chatStream(messages, {
          model: this.state.config.modelSlug,
          apiKey: this.state.config.apiKey,
          temperature: this.state.config.temperature,
          maxTokens: this.state.config.maxTokens,
          signal: this.abortController.signal,
        })) {
          fullResponse += chunk;
        }
        return fullResponse;
      } else {
        // Non-streaming response
        return await openRouterClient.chat({
          model: this.state.config.modelSlug,
          apiKey: this.state.config.apiKey,
          temperature: this.state.config.temperature,
          maxTokens: this.state.config.maxTokens,
          signal: this.abortController.signal,
        });
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('Request cancelled');
      }
      throw error;
    } finally {
      this.abortController = null;
    }
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Clear session state
   */
  reset(): void {
    this.abortController?.abort();
    this.updateDebounceTimer && clearTimeout(this.updateDebounceTimer);
    
    this.state = {
      isActive: false,
      startedAt: null,
      endedAt: null,
      config: null,
      messages: [],
      currentDiagramState: null,
      previousDiagramState: null,
      status: 'idle',
      errorMessage: null,
    };
  }
}

export const interviewCoordinator = new InterviewCoordinator();
