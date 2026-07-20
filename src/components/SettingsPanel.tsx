// Settings Panel Component

import React, { useState, useEffect } from 'react';
import type { SessionConfig, CompanyStyle, ExperienceLevel } from '../types';
import { DEFAULT_CONFIG, TARGET_SYSTEMS, COMPANY_STYLES, EXPERIENCE_LEVELS } from '../types';
import { StorageService } from '../services/storage';

interface SettingsPanelProps {
  config: Partial<SessionConfig>;
  onConfigChange: (config: Partial<SessionConfig>) => void;
  onStartSession: () => Promise<void>;
  isStarting: boolean;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  config,
  onConfigChange,
  onStartSession,
  isStarting,
}) => {
  const [apiKey, setApiKey] = useState(config.apiKey || '');
  const [showApiKey, setShowApiKey] = useState(false);
  const storageService = new StorageService();
  const [localConfig, setLocalConfig] = useState<Partial<SessionConfig>>({
    targetSystem: config.targetSystem || '',
    modelSlug: config.modelSlug || DEFAULT_CONFIG.modelSlug,
    temperature: config.temperature ?? DEFAULT_CONFIG.temperature,
    maxTokens: config.maxTokens ?? DEFAULT_CONFIG.maxTokens,
    companyStyle: config.companyStyle || DEFAULT_CONFIG.companyStyle,
    experienceLevel: config.experienceLevel || DEFAULT_CONFIG.experienceLevel,
    strictness: config.strictness ?? DEFAULT_CONFIG.strictness,
    teachingIntensity: config.teachingIntensity ?? DEFAULT_CONFIG.teachingIntensity,
    interviewerPersona: config.interviewerPersona || DEFAULT_CONFIG.interviewerPersona,
  });

  useEffect(() => {
    // Load saved API key on mount
    const savedKey = storageService.getApiKey();
    if (savedKey) {
      setApiKey(savedKey);
    }

    // Load saved model config
    const savedConfig = storageService.getModelConfig();
    if (savedConfig) {
      setLocalConfig((prev: Partial<SessionConfig>) => ({ ...prev, ...savedConfig }));
    }
  }, []);

  const handleSaveAndStart = async () => {
    // Save API key
    if (apiKey) {
      storageService.saveApiKey(apiKey);
    }

    // Save model config
    storageService.setModelConfig(localConfig);

    // Update parent config
    onConfigChange({
      ...localConfig,
      apiKey,
    });

    // Start session
    await onStartSession();
  };

  return (
    <div className="settings-panel">
      <h2>Interview Setup</h2>
      
      {/* API Key */}
      <div className="form-group">
        <label htmlFor="api-key">OpenRouter API Key</label>
        <div className="input-with-toggle">
          <input
            id="api-key"
            type={showApiKey ? 'text' : 'password'}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk-or-..."
            autoComplete="off"
          />
          <button
            type="button"
            className="toggle-visibility"
            onClick={() => setShowApiKey(!showApiKey)}
            title={showApiKey ? 'Hide' : 'Show'}
          >
            {showApiKey ? '🙈' : '👁️'}
          </button>
        </div>
        <p className="help-text">
          Your key is stored locally in browser storage. Get one at{' '}
          <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer">
            openrouter.ai
          </a>
        </p>
      </div>

      {/* Target System */}
      <div className="form-group">
        <label htmlFor="target-system">Target System</label>
        <select
          id="target-system"
          value={localConfig.targetSystem}
          onChange={(e) => setLocalConfig({ ...localConfig, targetSystem: e.target.value })}
        >
          <option value="">Select a system...</option>
          {TARGET_SYSTEMS.map((system: string) => (
            <option key={system} value={system}>
              {system}
            </option>
          ))}
        </select>
      </div>

      {/* Model Selection */}
      <div className="form-group">
        <label htmlFor="model">AI Model</label>
        <input
          id="model"
          type="text"
          value={localConfig.modelSlug}
          onChange={(e) => setLocalConfig({ ...localConfig, modelSlug: e.target.value })}
          placeholder="e.g., openai/gpt-4o-mini"
          list="model-suggestions"
        />
        <datalist id="model-suggestions">
          <option value="openai/gpt-4o-mini" />
          <option value="openai/gpt-4o" />
          <option value="anthropic/claude-3.5-sonnet" />
          <option value="anthropic/claude-3-haiku" />
          <option value="google/gemini-pro-1.5" />
          <option value="meta-llama/llama-3-70b-instruct" />
        </datalist>
      </div>

      {/* Company Style */}
      <div className="form-group">
        <label htmlFor="company-style">Interview Style</label>
        <select
          id="company-style"
          value={localConfig.companyStyle}
          onChange={(e) => setLocalConfig({ ...localConfig, companyStyle: e.target.value as CompanyStyle })}
        >
          {COMPANY_STYLES.map((style: string) => (
            <option key={style} value={style}>
              {style.charAt(0).toUpperCase() + style.slice(1)}
            </option>
          ))}
        </select>
      </div>

      {/* Experience Level */}
      <div className="form-group">
        <label htmlFor="experience-level">Experience Level</label>
        <select
          id="experience-level"
          value={localConfig.experienceLevel}
          onChange={(e) => setLocalConfig({ ...localConfig, experienceLevel: e.target.value as ExperienceLevel })}
        >
          {EXPERIENCE_LEVELS.map((level: string) => (
            <option key={level} value={level}>
              {level.charAt(0).toUpperCase() + level.slice(1)}
            </option>
          ))}
        </select>
      </div>

      {/* Mode Toggle */}
      <div className="form-group">
        <label>Mode</label>
        <div className="toggle-group">
          <button
            type="button"
            className={`toggle-btn ${localConfig.interviewerPersona?.mode === 'interviewer' ? 'active' : ''}`}
            onClick={() => setLocalConfig({ 
              ...localConfig, 
              interviewerPersona: { ...localConfig.interviewerPersona!, mode: 'interviewer' } 
            })}
          >
            🎯 Interviewer
          </button>
          <button
            type="button"
            className={`toggle-btn ${localConfig.interviewerPersona?.mode === 'instructor' ? 'active' : ''}`}
            onClick={() => setLocalConfig({ 
              ...localConfig, 
              interviewerPersona: { ...localConfig.interviewerPersona!, mode: 'instructor' } 
            })}
          >
            📚 Instructor
          </button>
        </div>
      </div>

      {/* Temperature */}
      <div className="form-group">
        <label htmlFor="temperature">
          Temperature: {localConfig.temperature}
        </label>
        <input
          id="temperature"
          type="range"
          min="0"
          max="1"
          step="0.1"
          value={localConfig.temperature}
          onChange={(e) => setLocalConfig({ ...localConfig, temperature: parseFloat(e.target.value) })}
        />
        <div className="range-labels">
          <span>Focused</span>
          <span>Creative</span>
        </div>
      </div>

      {/* Strictness */}
      <div className="form-group">
        <label htmlFor="strictness">
          Strictness: {Math.round((localConfig.strictness ?? 0.5) * 100)}%
        </label>
        <input
          id="strictness"
          type="range"
          min="0"
          max="1"
          step="0.1"
          value={localConfig.strictness}
          onChange={(e) => setLocalConfig({ ...localConfig, strictness: parseFloat(e.target.value) })}
        />
      </div>

      {/* Start Button */}
      <button
        className="start-button"
        onClick={handleSaveAndStart}
        disabled={!apiKey || !localConfig.targetSystem || isStarting}
      >
        {isStarting ? 'Starting...' : '🚀 Start Interview'}
      </button>
    </div>
  );
};
