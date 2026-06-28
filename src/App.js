import React, { useState, useRef, useEffect, useCallback } from 'react';
import { API_CONFIG } from './config';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import './App.css';

// ===== 工具函数 =====
function generateUserId() {
  let userId = localStorage.getItem('dify_user_id');
  if (!userId) {
    userId = 'user_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8);
    localStorage.setItem('dify_user_id', userId);
  }
  return userId;
}

function App() {
  // ===== 状态管理 =====
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState('');
  const [error, setError] = useState(null);
  const [streamingContent, setStreamingContent] = useState('');

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const abortControllerRef = useRef(null);

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  // 新建对话
  const handleNewConversation = useCallback(() => {
    if (isLoading) return;
    setMessages([]);
    setConversationId('');
    setError(null);
    setStreamingContent('');
    inputRef.current?.focus();
  }, [isLoading]);

  // 发送消息
  const handleSend = useCallback(async () => {
    const query = inputValue.trim();
    if (!query || isLoading) return;

    // 添加用户消息
    const userMessage = { role: 'user', content: query };
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);
    setError(null);
    setStreamingContent('');

    // 创建 AbortController
    abortControllerRef.current = new AbortController();

    try {
      const requestBody = {
        inputs: {},
        query,
        response_mode: 'streaming',
        conversation_id: conversationId,
        user: generateUserId(),
        auto_generate_name: true,
      };

      const response = await fetch(`${API_CONFIG.baseURL}/chat-messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${API_CONFIG.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`API 错误 (${response.status}): ${errText}`);
      }

      // 处理 SSE 流式响应
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let fullAnswer = '';
      let newConversationId = conversationId;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6).trim();
            if (!dataStr) continue;

            try {
              const data = JSON.parse(dataStr);

              if (data.event === 'message') {
                fullAnswer += data.answer || '';
                setStreamingContent(fullAnswer);
              } else if (data.event === 'message_end') {
                newConversationId = data.conversation_id || newConversationId;
              } else if (data.event === 'error') {
                throw new Error(data.message || '未知错误');
              }
            } catch (e) {
              if (e.message && !e.message.includes('JSON')) throw e;
              console.warn('SSE 解析警告:', e);
            }
          }
        }
      }

      // 添加 AI 消息到列表
      if (fullAnswer) {
        setMessages(prev => [...prev, { role: 'ai', content: fullAnswer }]);
      }
      setStreamingContent('');
      setConversationId(newConversationId);

    } catch (err) {
      if (err.name === 'AbortError') {
        // 用户取消了请求
        if (streamingContent) {
          setMessages(prev => [...prev, { role: 'ai', content: streamingContent + '\n\n*[已停止]*' }]);
          setStreamingContent('');
        }
      } else {
        setError(err.message);
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
      inputRef.current?.focus();
    }
  }, [inputValue, isLoading, conversationId, streamingContent]);

  // 停止生成
  const handleStop = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  // 键盘事件
  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }, [handleSend]);

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-left">
          <div className="logo-dot" />
          <h1>Dify AI Chatbot</h1>
        </div>
        <button className="btn-new" onClick={handleNewConversation} title="新建对话">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          新对话
        </button>
      </header>

      {/* Messages */}
      <div className="messages-container">
        {messages.length === 0 && !streamingContent && (
          <div className="empty-state">
            <div className="empty-icon">💬</div>
            <h2>开始与 AI 对话吧</h2>
            <p>基于 Dify 平台的智能聊天助手</p>
          </div>
        )}

        {messages.map((msg, index) => (
          <div key={index} className={`message ${msg.role}`}>
            <div className="message-avatar">
              {msg.role === 'user' ? '👤' : '🤖'}
            </div>
            <div className="message-content">
              {msg.role === 'ai' ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {msg.content}
                </ReactMarkdown>
              ) : (
                <p>{msg.content}</p>
              )}
            </div>
          </div>
        ))}

        {/* 流式输出中的消息 */}
        {streamingContent && (
          <div className="message ai">
            <div className="message-avatar">🤖</div>
            <div className="message-content">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {streamingContent}
              </ReactMarkdown>
              <span className="cursor-blink">▍</span>
            </div>
          </div>
        )}

        {isLoading && !streamingContent && (
          <div className="message ai">
            <div className="message-avatar">🤖</div>
            <div className="message-content">
              <div className="typing-indicator">
                <span /><span /><span />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Error */}
      {error && (
        <div className="error-banner">
          <span>❌ {error}</span>
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {/* Input Area */}
      <div className="input-area">
        <textarea
          ref={inputRef}
          className="input-textarea"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="输入你的问题... (Enter 发送, Shift+Enter 换行)"
          rows={1}
          disabled={isLoading}
        />
        {isLoading ? (
          <button className="btn-stop" onClick={handleStop} title="停止生成">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <rect x="4" y="4" width="16" height="16" rx="2" />
            </svg>
          </button>
        ) : (
          <button
            className="btn-send"
            onClick={handleSend}
            disabled={!inputValue.trim()}
            title="发送"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

export default App;
