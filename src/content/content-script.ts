// Content script for Eraser.io integration

console.info('System Master content script loaded');

// Listen for messages from popup/background
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Content script received message:', message);

  if (message.type === 'EXTRACT_DIAGRAM') {
    // Trigger diagram extraction
    extractDiagramState()
      .then((state) => sendResponse({ success: true, state }))
      .catch((error) => sendResponse({ success: false, error: error.message }));
    
    return true; // Keep channel open for async response
  }

  if (message.type === 'PING') {
    sendResponse({ success: true, status: 'content-script-active' });
    return true;
  }
});

/**
 * Extract diagram state from the current page
 */
async function extractDiagramState() {
  const result = {
    timestamp: Date.now(),
    url: window.location.href,
    title: document.title,
    nodes: [] as Array<{ id: string; type: string; label?: string }>,
    edges: [] as Array<{ id: string; source: string; target: string }>,
    metadata: {} as Record<string, unknown>,
  };

  try {
    // Look for canvas elements
    const canvasSelectors = [
      '[data-testid="canvas"]',
      '.eraser-canvas',
      '#canvas',
      '[class*="canvas"]',
      'svg',
    ];

    let canvas: Element | null = null;
    for (const selector of canvasSelectors) {
      canvas = document.querySelector(selector);
      if (canvas) break;
    }

    if (!canvas) {
      console.warn('No canvas found on page');
      return result;
    }

    // Extract nodes
    const nodeSelectors = [
      '[data-node-id]',
      '[class*="node"]',
      '[class*="card"]',
      '.element',
      '[data-type]',
    ];

    const seenNodes = new Set<string>();
    let nodeIdCounter = 0;

    nodeSelectors.forEach((selector) => {
      const elements = canvas!.querySelectorAll(selector);
      elements.forEach((el) => {
        const rect = el.getBoundingClientRect();
        
        // Skip very small elements
        if (rect.width < 50 || rect.height < 30) return;

        const nodeId = el.getAttribute('data-node-id') || `node-${nodeIdCounter++}`;
        
        if (seenNodes.has(nodeId)) return;
        seenNodes.add(nodeId);

        const nodeType = el.getAttribute('data-type') || inferNodeType(el);
        const label = extractTextContent(el);

        result.nodes.push({
          id: nodeId,
          type: nodeType,
          label: label || undefined,
        });
      });
    });

    // Extract edges
    const edgeSelectors = [
      '[data-edge-id]',
      '[class*="edge"]',
      '[class*="connector"]',
    ];

    let edgeIdCounter = 0;
    edgeSelectors.forEach((selector) => {
      const elements = canvas!.querySelectorAll(selector);
      elements.forEach((el) => {
        const edgeId = el.getAttribute('data-edge-id') || `edge-${edgeIdCounter++}`;
        const source = el.getAttribute('data-source') || '';
        const target = el.getAttribute('data-target') || '';

        if (source && target) {
          result.edges.push({
            id: edgeId,
            source,
            target,
          });
        }
      });
    });

    // Add metadata
    result.metadata = {
      nodeCount: result.nodes.length,
      edgeCount: result.edges.length,
      extractionMethod: 'dom',
    };

    console.log('Diagram extracted:', result);
  } catch (error) {
    console.error('Failed to extract diagram:', error);
    result.metadata.extractionError = error instanceof Error ? error.message : 'Unknown error';
  }

  return result;
}

/**
 * Infer node type from element characteristics
 */
function inferNodeType(el: Element): string {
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
function extractTextContent(el: Element): string {
  const dataLabel = el.getAttribute('data-label') || el.getAttribute('data-name');
  if (dataLabel) return dataLabel.trim();

  const text = el.textContent || '';
  return text.replace(/\s+/g, ' ').trim().slice(0, 200);
}

// Notify that content script is ready
chrome.runtime.sendMessage({ type: 'CONTENT_SCRIPT_READY' }).catch(() => {
  // Background script might not be ready yet, that's ok
});
