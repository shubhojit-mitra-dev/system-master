// Chat Panel Component for Interview Session

import React, { useState, useRef, useEffect } from 'react';
import type { SessionState } from '../../types';

interface ChatPanelProps {
  sessionState: SessionState;
  onSendMessage: (content: string) => Promise<void>;
  onAnalyzeDesign: () => Promise<void>;
  onEndSession: () => Promise<void>;
  onModeToggle: () => void;
  isProcessing: boolean;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  sessionState,
  onSendMessage,
  onAnalyzeDesign,
  onEndSession,
  onModeToggle,
  isProcessing,
}) => {
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [sessionState.messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isProcessing) return;

    await onSendMessage(inputValue.trim());
    setInputValue('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const getStatusIcon = () => {
    switch (sessionState.status) {
      case 'listening':
        return '🟢 Listening';
      case 'analyzing':
        return '🔍 Analyzing...';
      case 'responding':
        return '💬 Responding...';
      case 'error':
        return '🔴 Error';
      default:
        return '⚪ Idle';
    }
  };

  const isInterviewerMode = sessionState.config?.interviewerPersona.mode === 'interviewer';

  return (
    <div className="chat-panel">
      {/* Header */}
      <div className="chat-header">
        <div className="status-indicator">{getStatusIcon()}</div>
        <button
          className="mode-toggle"
          onClick={onModeToggle}
          title={`Switch to ${isInterviewerMode ? 'Instructor' : 'Interviewer'} mode`}
        >
          {isInterviewerMode ? '🎯' : '📚'}
        </button>
      </div>

      {/* Messages */}
      <div className="messages-container">
        {sessionState.messages.length === 0 ? (
          <div className="empty-state">
            <p>Start designing your system on the canvas.</p>
            <p>I'll observe and provide feedback as you work.</p>
          </div>
        ) : (
          sessionState.messages.map((message: Message) => (
            <div
              key={message.id}
              className={`message ${message.role}`}
            >
              <div className="message-header">
                <span className="message-role">
                  {message.role === 'user' ? '👤 You' : '🤖 AI'}
                </span>
                <span className="message-time">{formatTime(message.timestamp)}</span>
              </div>
              <div className="message-content">
                {message.metadata?.feedbackType && (
                  <span className={`feedback-badge ${message.metadata.feedbackType}`}>
                    {message.metadata.feedbackType}
                  </span>
                )}
                <p>{message.content}</p>
              </div>
            </div>
          ))
        )}
        
        {isProcessing && (
          <div className="message assistant loading">
            <div className="message-content">
              <div className="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Error Banner */}
      {sessionState.errorMessage && (
        <div className="error-banner">
          ⚠️ {sessionState.errorMessage}
          <button onClick={() => onAnalyzeDesign()}>Retry</button>
        </div>
      )}

      {/* Input Area */}
      <form className="input-area" onSubmit={handleSubmit}>
        <textarea
          ref={inputRef}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask a question or request feedback..."
          disabled={isProcessing || !sessionState.isActive}
          rows={2}
        />
        <div className="input-actions">
          <button
            type="button"
            className="analyze-btn"
            onClick={onAnalyzeDesign}
            disabled={isProcessing || !sessionState.isActive}
            title="Analyze current design"
          >
            🔍 Check Design
          </button>
          <button
            type="submit"
            className="send-btn"
            disabled={!inputValue.trim() || isProcessing || !sessionState.isActive}
          >
            ➤
          </button>
        </div>
      </form>

      {/* Footer Actions */}
      <div className="chat-footer">
        <button
          className="end-session-btn"
          onClick={onEndSession}
          disabled={isProcessing || !sessionState.isActive}
        >
          🛑 End Session
        </button>
        <span className="session-info">
          {sessionState.messages.length} messages
        </span>
      </div>
    </div>
  );
};
