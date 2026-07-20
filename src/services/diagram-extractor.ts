// Diagram state extractor for Eraser.io canvas

import type { DiagramState, DiagramNode, DiagramEdge, DiagramGroup, ExtractorResult } from '../types';

/**
 * Extracts diagram state from Eraser.io page
 * Uses a hierarchy of extraction methods:
 * 1. DOM-based structured extraction (preferred)
 * 2. Heuristic-based extraction
 * 3. Fallback extraction
 */
export class DiagramExtractor {
  private previousState: DiagramState | null = null;

  /**
   * Main extraction entry point
   */
  async extract(): Promise<ExtractorResult> {
    // Try DOM-based extraction first
    try {
      const domResult = await this.extractFromDOM();
      if (domResult.state && domResult.confidence !== 'low') {
        this.previousState = domResult.state;
        return domResult;
      }
    } catch (error) {
      console.warn('DOM extraction failed:', error);
    }

    // Fall back to heuristic extraction
    try {
      const heuristicResult = await this.extractHeuristic();
      this.previousState = heuristicResult.state;
      return heuristicResult;
    } catch (error) {
      console.warn('Heuristic extraction failed:', error);
    }

    // Return empty state as last resort
    return {
      state: this.createEmptyState(),
      confidence: 'low',
      extractionMethod: 'fallback',
      errors: ['All extraction methods failed'],
    };
  }

  /**
   * Extract diagram state from Eraser DOM
   */
  private async extractFromDOM(): Promise<ExtractorResult> {
    const errors: string[] = [];
    const nodes: DiagramNode[] = [];
    const edges: DiagramEdge[] = [];
    const groups: DiagramGroup[] = [];
    const annotations: { id: string; text: string; x?: number; y?: number }[] = [];

    // Look for Eraser canvas elements
    const canvasSelectors = [
      '[data-testid="canvas"]',
      '.eraser-canvas',
      '#canvas',
      '[class*="canvas"]',
    ];

    let canvas: Element | null = null;
    for (const selector of canvasSelectors) {
      canvas = document.querySelector(selector);
      if (canvas) break;
    }

    if (!canvas) {
      // Try to find any SVG or diagram-like elements
      const svgElements = document.querySelectorAll('svg');
      if (svgElements.length > 0) {
        canvas = svgElements[0];
      } else {
        errors.push('No canvas element found');
        return {
          state: null,
          confidence: 'low',
          extractionMethod: 'dom',
          errors,
        };
      }
    }

    // Extract nodes (look for common node patterns)
    const nodeSelectors = [
      '[data-node-id]',
      '[class*="node"]',
      '[class*="card"]',
      '.element',
      '[data-type]',
    ];

    const nodeElements = new Set<Element>();
    for (const selector of nodeSelectors) {
      const elements = canvas.querySelectorAll(selector);
      elements.forEach((el) => nodeElements.add(el));
    }

    let nodeIdCounter = 0;
    nodeElements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      
      // Skip very small elements (likely not actual nodes)
      if (rect.width < 50 || rect.height < 30) return;

      const nodeId = el.getAttribute('data-node-id') || `node-${nodeIdCounter++}`;
      const nodeType = el.getAttribute('data-type') || this.inferNodeType(el);
      const label = this.extractTextContent(el);

      nodes.push({
        id: nodeId,
        type: nodeType,
        label: label || undefined,
        x: rect.left,
        y: rect.top,
        width: rect.width,
        height: rect.height,
      });
    });

    // Extract edges (look for SVG lines/paths or connector elements)
    const edgeSelectors = [
      '[data-edge-id]',
      '[class*="edge"]',
      '[class*="connector"]',
      'line',
      'path[class*="arrow"]',
    ];

    let edgeIdCounter = 0;
    edgeSelectors.forEach((selector) => {
      const elements = canvas.querySelectorAll(selector);
      elements.forEach((el) => {
        const edgeId = el.getAttribute('data-edge-id') || `edge-${edgeIdCounter++}`;
        
        // Try to extract source and target from data attributes
        const source = el.getAttribute('data-source') || '';
        const target = el.getAttribute('data-target') || '';
        const label = this.extractTextContent(el);

        if (source && target) {
          edges.push({
            id: edgeId,
            source,
            target,
            label: label || undefined,
          });
        }
      });
    });

    // Extract text annotations
    const textSelectors = [
      '[class*="text"]',
      '[class*="label"]',
      'text',
      '[data-annotation]',
    ];

    let annotationIdCounter = 0;
    textSelectors.forEach((selector) => {
      const elements = canvas.querySelectorAll(selector);
      elements.forEach((el) => {
        const text = this.extractTextContent(el);
        if (text && text.length > 0 && text.length < 500) {
          const rect = el.getBoundingClientRect();
          annotations.push({
            id: `annotation-${annotationIdCounter++}`,
            text,
            x: rect.left,
            y: rect.top,
          });
        }
      });
    });

    // Get page title or diagram title
    const titleSelectors = ['h1', '[data-title]', '[class*="title"]'];
    let title = 'Untitled Diagram';
    for (const selector of titleSelectors) {
      const el = document.querySelector(selector);
      if (el) {
        title = el.textContent?.trim() || title;
        break;
      }
    }

    const state: DiagramState = {
      title,
      targetSystem: '',
      nodes,
      edges,
      groups,
      annotations,
      unresolvedItems: [],
      timestamp: Date.now(),
    };

    return {
      state,
      confidence: nodes.length > 0 ? 'high' : 'medium',
      extractionMethod: 'dom',
      errors,
    };
  }

  /**
   * Heuristic extraction when DOM structure is unclear
   */
  private async extractHeuristic(): Promise<ExtractorResult> {
    const errors: string[] = [];

    // Count visible interactive elements that might be diagram components
    const allElements = document.querySelectorAll('*');
    let elementCount = 0;
    const potentialNodes: DiagramNode[] = [];

    allElements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);

      // Look for elements that appear to be diagram nodes
      if (
        rect.width > 80 &&
        rect.height > 40 &&
        rect.width < 800 &&
        rect.height < 600 &&
        style.position !== 'static' &&
        (style.border !== 'none' || style.backgroundColor !== 'transparent')
      ) {
        elementCount++;
        const text = this.extractTextContent(el);
        
        potentialNodes.push({
          id: `heuristic-${potentialNodes.length}`,
          type: 'unknown',
          label: text || undefined,
          x: rect.left,
          y: rect.top,
          width: rect.width,
          height: rect.height,
        });
      }
    });

    const state: DiagramState = {
      title: document.title || 'Untitled Diagram',
      targetSystem: '',
      nodes: potentialNodes.slice(0, 50), // Limit to prevent overwhelming
      edges: [],
      groups: [],
      annotations: [],
      unresolvedItems: [],
      timestamp: Date.now(),
    };

    return {
      state,
      confidence: elementCount > 5 ? 'medium' : 'low',
      extractionMethod: 'heuristic',
      errors,
    };
  }

  /**
   * Infer node type from element characteristics
   */
  private inferNodeType(el: Element): string {
    const className = el.className?.toString() || '';
    
    if (className.includes('database')) return 'database';
    if (className.includes('server')) return 'server';
    if (className.includes('cache')) return 'cache';
    if (className.includes('queue')) return 'queue';
    if (className.includes('load') && className.includes('balancer')) return 'load_balancer';
    if (className.includes('api')) return 'api';
    if (className.includes('user') || className.includes('client')) return 'client';
    if (className.includes('storage')) return 'storage';
    
    return 'component';
  }

  /**
   * Extract text content from an element
   */
  private extractTextContent(el: Element): string {
    // Try data attribute first
    const dataLabel = el.getAttribute('data-label') || el.getAttribute('data-name');
    if (dataLabel) return dataLabel.trim();

    // Get text content, but clean it up
    const text = el.textContent || '';
    const cleaned = text
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 200);

    return cleaned;
  }

  /**
   * Create an empty diagram state
   */
  private createEmptyState(): DiagramState {
    return {
      title: 'Untitled Diagram',
      targetSystem: '',
      nodes: [],
      edges: [],
      groups: [],
      annotations: [],
      unresolvedItems: [],
      timestamp: Date.now(),
    };
  }

  /**
   * Compare two diagram states and compute diff
   */
  static computeDiff(oldState: DiagramState | null, newState: DiagramState) {
    if (!oldState) {
      return {
        addedNodes: newState.nodes,
        removedNodes: [],
        renamedNodes: [],
        movedNodes: [],
        addedEdges: newState.edges,
        removedEdges: [],
        changedAnnotations: newState.annotations,
        concerns: [],
        hasSignificantChange: newState.nodes.length > 0,
      };
    }

    const oldNodeIds = new Set(oldState.nodes.map((n) => n.id));
    const newNodeIds = new Set(newState.nodes.map((n) => n.id));
    const oldEdgeIds = new Set(oldState.edges.map((e) => e.id));
    const newEdgeIds = new Set(newState.edges.map((e) => e.id));

    const addedNodes = newState.nodes.filter((n) => !oldNodeIds.has(n.id));
    const removedNodes = Array.from(oldNodeIds).filter((id) => !newNodeIds.has(id));
    const addedEdges = newState.edges.filter((e) => !oldEdgeIds.has(e.id));
    const removedEdges = Array.from(oldEdgeIds).filter((id) => !newEdgeIds.has(id));

    // Check for renamed nodes
    const renamedNodes: { id: string; oldLabel: string; newLabel: string }[] = [];
    oldState.nodes.forEach((oldNode) => {
      const newNode = newState.nodes.find((n) => n.id === oldNode.id);
      if (newNode && newNode.label !== oldNode.label) {
        renamedNodes.push({
          id: oldNode.id,
          oldLabel: oldNode.label || '',
          newLabel: newNode.label || '',
        });
      }
    });

    // Check for moved nodes
    const movedNodes: { id: string; x: number; y: number }[] = [];
    oldState.nodes.forEach((oldNode) => {
      const newNode = newState.nodes.find((n) => n.id === oldNode.id);
      if (
        newNode &&
        (Math.abs((newNode.x || 0) - (oldNode.x || 0)) > 5 ||
          Math.abs((newNode.y || 0) - (oldNode.y || 0)) > 5)
      ) {
        movedNodes.push({
          id: oldNode.id,
          x: newNode.x || 0,
          y: newNode.y || 0,
        });
      }
    });

    // Detect potential concerns
    const concerns: string[] = [];
    
    // Check for single points of failure (nodes with many connections)
    const connectionCount = new Map<string, number>();
    newState.edges.forEach((edge) => {
      connectionCount.set(edge.source, (connectionCount.get(edge.source) || 0) + 1);
      connectionCount.set(edge.target, (connectionCount.get(edge.target) || 0) + 1);
    });

    connectionCount.forEach((count, nodeId) => {
      if (count >= 5) {
        const node = newState.nodes.find((n) => n.id === nodeId);
        concerns.push(`Potential single point of failure: ${node?.label || nodeId}`);
      }
    });

    const hasSignificantChange =
      addedNodes.length > 0 ||
      removedNodes.length > 0 ||
      addedEdges.length > 0 ||
      removedEdges.length > 0 ||
      renamedNodes.length > 0;

    return {
      addedNodes,
      removedNodes,
      renamedNodes,
      movedNodes,
      addedEdges,
      removedEdges,
      changedAnnotations: newState.annotations,
      concerns,
      hasSignificantChange,
    };
  }
}

export const diagramExtractor = new DiagramExtractor();
