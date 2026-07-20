// Main App Component

import { useState, useEffect, useCallback } from 'react';
import './App.css';
import type { SessionConfig, SessionState } from './types';
import { interviewCoordinator } from './services/interview-coordinator';
import { storageService } from './services/storage';
import { SettingsPanel } from './components/SettingsPanel';
import { ChatPanel } from './components/ChatPanel';

function App() {
  const [sessionState, setSessionState] = useState<SessionState>(interviewCoordinator.getState());
  const [config, setConfig] = useState<Partial<SessionConfig>>({});
  const [isStarting, setIsStarting] = useState(false);
  const [isEraserDetected, setIsEraserDetected] = useState(false);

  // Check if we're on Eraser.io
  useEffect(() => {
    const checkEraser = () => {
      const isEraser = StorageService.isEraserDomain();
      setIsEraserDetected(isEraser);
      
      if (!isEraser) {
        console.warn('System Master works best on Eraser.io. You are currently on:', window.location.hostname);
      }
    };

    checkEraser();
  }, []);

  // Listen for session state changes
  useEffect(() => {
    const interval = setInterval(() => {
      setSessionState(interviewCoordinator.getState());
    }, 500);

    return () => clearInterval(interval);
  }, []);

  // Handle canvas mutations when session is active
  useEffect(() => {
    if (!sessionState.isActive) return;

    const observer = new MutationObserver(
      debounce(() => {
        interviewCoordinator.handleCanvasChange();
      }, 1000)
    );

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'data'],
    });

    return () => observer.disconnect();
  }, [sessionState.isActive]);

  const handleConfigChange = useCallback((newConfig: Partial<SessionConfig>) => {
    setConfig(newConfig);
  }, []);

  const handleStartSession = useCallback(async () => {
    setIsStarting(true);
    try {
      await interviewCoordinator.startSession(config);
      setSessionState(interviewCoordinator.getState());
    } catch (error) {
      console.error('Failed to start session:', error);
      alert(error instanceof Error ? error.message : 'Failed to start session');
    } finally {
      setIsStarting(false);
    }
  }, [config]);

  const handleSendMessage = useCallback(async (content: string) => {
    try {
      await interviewCoordinator.handleUserMessage(content);
      setSessionState(interviewCoordinator.getState());
    } catch (error) {
      console.error('Failed to send message:', error);
      alert(error instanceof Error ? error.message : 'Failed to send message');
    }
  }, []);

  const handleAnalyzeDesign = useCallback(async () => {
    try {
      await interviewCoordinator.analyzeCurrentDesign();
      setSessionState(interviewCoordinator.getState());
    } catch (error) {
      console.error('Failed to analyze design:', error);
    }
  }, []);

  const handleEndSession = useCallback(async () => {
    try {
      const summary = await interviewCoordinator.endSession();
      setSessionState(interviewCoordinator.getState());
      
      // Save session
      if (summary) {
        storageService.saveSession(interviewCoordinator.getState());
      }
    } catch (error) {
      console.error('Failed to end session:', error);
    }
  }, []);

  const handleModeToggle = useCallback(() => {
    const currentMode = sessionState.config?.interviewerPersona.mode || 'interviewer';
    const newMode = currentMode === 'interviewer' ? 'instructor' : 'interviewer';
    interviewCoordinator.setMode(newMode);
    setSessionState(interviewCoordinator.getState());
  }, [sessionState.config]);

  const isProcessing = 
    sessionState.status === 'responding' || 
    sessionState.status === 'analyzing';

  return (
    <div className="app">
      {!sessionState.isActive ? (
        <div className="setup-container">
          <header className="app-header">
            <h1>🎯 System Master</h1>
            <p className="subtitle">AI-powered system design interview coach</p>
            {!isEraserDetected && (
              <div className="warning-banner">
                ⚠️ For the best experience, use this extension on{' '}
                <a href="https://eraser.io" target="_blank" rel="noopener noreferrer">
                  Eraser.io
                </a>
              </div>
            )}
          </header>
          
          <SettingsPanel
            config={config}
            onConfigChange={handleConfigChange}
            onStartSession={handleStartSession}
            isStarting={isStarting}
          />

          <footer className="app-footer">
            <p>Powered by OpenRouter • Works with any compatible model</p>
          </footer>
        </div>
      ) : (
        <ChatPanel
          sessionState={sessionState}
          onSendMessage={handleSendMessage}
          onAnalyzeDesign={handleAnalyzeDesign}
          onEndSession={handleEndSession}
          onModeToggle={handleModeToggle}
          isProcessing={isProcessing}
        />
      )}
    </div>
  );
}

// Simple debounce utility
function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  
  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null;
      func(...args);
    };

    if (timeout) {
      clearTimeout(timeout);
    }
    timeout = setTimeout(later, wait);
  };
}

export default App;
