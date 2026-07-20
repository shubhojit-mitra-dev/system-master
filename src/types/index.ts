// Core types for System Master extension

export interface DiagramNode {
  id: string;
  type: string;
  label?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  properties?: Record<string, unknown>;
}

export interface DiagramEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  type?: string;
}

export interface DiagramGroup {
  id: string;
  label?: string;
  nodeIds: string[];
}

export interface DiagramAnnotation {
  id: string;
  text: string;
  x?: number;
  y?: number;
}

export interface DiagramState {
  title: string;
  targetSystem: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  groups: DiagramGroup[];
  annotations: DiagramAnnotation[];
  unresolvedItems: string[];
  timestamp: number;
}

export interface DiagramDiff {
  addedNodes: DiagramNode[];
  removedNodes: string[];
  renamedNodes: { id: string; oldLabel: string; newLabel: string }[];
  movedNodes: { id: string; x: number; y: number }[];
  addedEdges: DiagramEdge[];
  removedEdges: string[];
  changedAnnotations: DiagramAnnotation[];
  concerns: string[];
  hasSignificantChange: boolean;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  metadata?: {
    diagramSnapshot?: DiagramState;
    feedbackType?: 'critique' | 'hint' | 'question' | 'info';
  };
}

export interface SessionConfig {
  targetSystem: string;
  modelSlug: string;
  apiKey: string;
  temperature: number;
  maxTokens: number;
  streamEnabled: boolean;
  interviewerPersona: InterviewerPersona;
  companyStyle: CompanyStyle;
  experienceLevel: ExperienceLevel;
  strictness: number;
  teachingIntensity: number;
}

export interface InterviewerPersona {
  mode: 'interviewer' | 'instructor';
  tone: 'calm' | 'challenging' | 'supportive';
}

export type CompanyStyle = 
  | 'general'
  | 'google'
  | 'meta'
  | 'amazon'
  | 'microsoft'
  | 'netflix'
  | 'uber'
  | 'airbnb';

export type ExperienceLevel = 'junior' | 'mid' | 'senior' | 'staff';

export interface SessionState {
  isActive: boolean;
  startedAt: number | null;
  endedAt: number | null;
  config: SessionConfig | null;
  messages: Message[];
  currentDiagramState: DiagramState | null;
  previousDiagramState: DiagramState | null;
  status: 'idle' | 'listening' | 'analyzing' | 'responding' | 'error';
  errorMessage: string | null;
}

export interface OpenRouterRequest {
  model: string;
  messages: OpenRouterMessage[];
  temperature?: number;
  max_tokens?: number;
  stream?: boolean;
  system?: string;
}

export interface OpenRouterMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface OpenRouterResponse {
  id: string;
  choices: {
    index: number;
    message: OpenRouterMessage;
    finish_reason: string;
  }[];
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface ChatOptions {
  model: string;
  apiKey: string;
  baseUrl?: string;
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
  signal?: AbortSignal;
}

export interface ExtractorResult {
  state: DiagramState | null;
  confidence: 'high' | 'medium' | 'low';
  extractionMethod: 'dom' | 'heuristic' | 'fallback';
  errors: string[];
}

export interface StorageKeys {
  SETTINGS: 'sm_settings';
  SESSIONS: 'sm_sessions';
  API_KEY: 'sm_api_key';
  MODEL_CONFIG: 'sm_model_config';
}

export const STORAGE_KEYS: StorageKeys = {
  SETTINGS: 'sm_settings',
  SESSIONS: 'sm_sessions',
  API_KEY: 'sm_api_key',
  MODEL_CONFIG: 'sm_model_config',
};

export const DEFAULT_CONFIG: SessionConfig = {
  targetSystem: '',
  modelSlug: 'openai/gpt-4o-mini',
  apiKey: '',
  temperature: 0.7,
  maxTokens: 1024,
  streamEnabled: true,
  interviewerPersona: {
    mode: 'interviewer',
    tone: 'calm',
  },
  companyStyle: 'general',
  experienceLevel: 'mid',
  strictness: 0.5,
  teachingIntensity: 0.3,
};

export const SUPPORTED_MODELS = [
  'openai/gpt-4o-mini',
  'openai/gpt-4o',
  'anthropic/claude-3.5-sonnet',
  'anthropic/claude-3-haiku',
  'google/gemini-pro-1.5',
  'meta-llama/llama-3-70b-instruct',
];

export const TARGET_SYSTEMS = [
  'Instagram',
  'Uber',
  'YouTube',
  'Discord',
  'Twitter/X',
  'Netflix',
  'Spotify',
  'WhatsApp',
  'Slack',
  'TikTok',
];

export const COMPANY_STYLES: CompanyStyle[] = [
  'general',
  'google',
  'meta',
  'amazon',
  'microsoft',
  'netflix',
  'uber',
  'airbnb',
];

export const EXPERIENCE_LEVELS: ExperienceLevel[] = [
  'junior',
  'mid',
  'senior',
  'staff',
];
