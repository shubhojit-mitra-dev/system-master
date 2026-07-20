// Browser storage service for session persistence

import type { SessionConfig, SessionState } from '../types';

const STORAGE_PREFIX = 'system_master_';

/**
 * Handles localStorage and sessionStorage operations
 */
export class StorageService {
  /**
   * Save API key securely
   */
  saveApiKey(apiKey: string): void {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}api_key`, apiKey);
    } catch (error) {
      console.warn('Failed to save API key:', error);
    }
  }

  /**
   * Get stored API key
   */
  getApiKey(): string | null {
    try {
      return localStorage.getItem(`${STORAGE_PREFIX}api_key`);
    } catch (error) {
      console.warn('Failed to get API key:', error);
      return null;
    }
  }

  /**
   * Clear stored API key
   */
  clearApiKey(): void {
    localStorage.removeItem(`${STORAGE_PREFIX}api_key`);
  }

  /**
   * Save model configuration
   */
  saveModelConfig(config: Partial<SessionConfig>): void {
    try {
      const existing = this.getModelConfig();
      const merged = { ...existing, ...config };
      localStorage.setItem(`${STORAGE_PREFIX}model_config`, JSON.stringify(merged));
    } catch (error) {
      console.warn('Failed to save model config:', error);
    }
  }

  /**
   * Get stored model configuration
   */
  getModelConfig(): Partial<SessionConfig> {
    try {
      const stored = localStorage.getItem(`${STORAGE_PREFIX}model_config`);
      return stored ? JSON.parse(stored) : {};
    } catch (error) {
      console.warn('Failed to get model config:', error);
      return {};
    }
  }

  /**
   * Save a completed session
   */
  saveSession(session: SessionState): void {
    try {
      const sessions = this.getSessions();
      sessions.unshift({
        ...session,
        savedAt: Date.now(),
      });
      
      // Keep only last 20 sessions
      const trimmed = sessions.slice(0, 20);
      localStorage.setItem(`${STORAGE_PREFIX}sessions`, JSON.stringify(trimmed));
    } catch (error) {
      console.warn('Failed to save session:', error);
    }
  }

  /**
   * Get all stored sessions
   */
  getSessions(): Array<SessionState & { savedAt: number }> {
    try {
      const stored = localStorage.getItem(`${STORAGE_PREFIX}sessions`);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.warn('Failed to get sessions:', error);
      return [];
    }
  }

  /**
   * Get a specific session by index
   */
  getSession(index: number): (SessionState & { savedAt: number }) | null {
    const sessions = this.getSessions();
    return sessions[index] || null;
  }

  /**
   * Delete a session
   */
  deleteSession(index: number): void {
    try {
      const sessions = this.getSessions();
      sessions.splice(index, 1);
      localStorage.setItem(`${STORAGE_PREFIX}sessions`, JSON.stringify(sessions));
    } catch (error) {
      console.warn('Failed to delete session:', error);
    }
  }

  /**
   * Clear all sessions
   */
  clearSessions(): void {
    localStorage.removeItem(`${STORAGE_PREFIX}sessions`);
  }

  /**
   * Save general settings
   */
  saveSettings(settings: Record<string, unknown>): void {
    try {
      const existing = this.getSettings();
      const merged = { ...existing, ...settings };
      localStorage.setItem(`${STORAGE_PREFIX}settings`, JSON.stringify(merged));
    } catch (error) {
      console.warn('Failed to save settings:', error);
    }
  }

  /**
   * Get general settings
   */
  getSettings(): Record<string, unknown> {
    try {
      const stored = localStorage.getItem(`${STORAGE_PREFIX}settings`);
      return stored ? JSON.parse(stored) : {};
    } catch (error) {
      console.warn('Failed to get settings:', error);
      return {};
    }
  }

  /**
   * Check if we're on Eraser.io domain
   */
  static isEraserDomain(): boolean {
    return window.location.hostname.includes('eraser.io') ||
           window.location.hostname.includes('eraser.app');
  }

  /**
   * Get current tab URL
   */
  static getCurrentUrl(): string {
    return window.location.href;
  }

  /**
   * Clear all storage
   */
  clearAll(): void {
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith(STORAGE_PREFIX)) {
        localStorage.removeItem(key);
      }
    });
  }
}

export const storageService = new StorageService();
