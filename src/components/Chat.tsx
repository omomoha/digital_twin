import { useState, useRef, useEffect } from 'react';
import type { ChatMessage, TwinProfile } from '../types/twin';
import { loadProfile, loadChat, saveChat, getChatKey } from '../lib/storage';
import { getTwinReply } from '../lib/twinEngine';

function genId() {
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

interface ChatProps {
  /** When set (e.g. on share URL), use this profile instead of localStorage. Only chat is shown. */
  profileOverride?: TwinProfile | null;
  /** When set, chat history is stored per shared twin (so each share URL has its own thread). */
  shareTwinId?: string | null;
  /** Header title when in share mode */
  shareTitle?: string;
}

export default function Chat({ profileOverride = null, shareTwinId = null, shareTitle }: ChatProps) {
  const chatKey = getChatKey(shareTwinId);
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadChat(chatKey));
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    saveChat(messages, chatKey);
  }, [messages, chatKey]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: genId(),
      role: 'user',
      content: text,
      at: new Date().toISOString(),
    };
    setMessages((m) => [...m, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const profile = profileOverride ?? loadProfile();
      const history = [...messages, userMsg].map((m) => ({ role: m.role, content: m.content }));
      const content = await getTwinReply(profile, history);

      const assistantMsg: ChatMessage = {
        id: genId(),
        role: 'assistant',
        content,
        at: new Date().toISOString(),
      };
      setMessages((m) => [...m, assistantMsg]);
    } catch (err) {
      const errMsg: ChatMessage = {
        id: genId(),
        role: 'assistant',
        content: `Error: ${err instanceof Error ? err.message : String(err)}`,
        at: new Date().toISOString(),
      };
      setMessages((m) => [...m, errMsg]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="chat panel">
      <div className="chat-header">
        <h2>{shareTitle ?? 'Talk to your twin'}</h2>
        {messages.length > 0 && (
          <button type="button" className="clear-chat" onClick={() => setMessages([])}>
            Clear chat
          </button>
        )}
      </div>

      <div className="messages">
        {messages.length === 0 && (
          <div className="messages-empty">
            Say something. Your twin will reply using the profile you set.
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`message message--${m.role}`}>
            <span className="message-role">{m.role === 'user' ? 'You' : 'Twin'}</span>
            <div className="message-content">{m.content}</div>
          </div>
        ))}
        {loading && (
          <div className="message message--assistant">
            <span className="message-role">Twin</span>
            <div className="message-content typing">…</div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form
        className="chat-form"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message..."
          disabled={loading}
          autoFocus
        />
        <button type="submit" disabled={loading || !input.trim()}>
          Send
        </button>
      </form>
    </section>
  );
}
