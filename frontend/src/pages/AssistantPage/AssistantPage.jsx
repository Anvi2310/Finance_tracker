import { useEffect, useRef, useState } from 'react';
import { askAssistant, getAssistantStatus } from '../../api/assistant.js';

const SUGGESTIONS = [
  'Where am I spending the most money?',
  'How big should my emergency fund be?',
  'How can I improve my health score?',
  'What is a SIP and should I start one?',
  'How can I save tax under Section 80C?'
];

function Message({ msg }) {
  const isUser = msg.role === 'user';
  return (
    <div style={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start', marginBottom: 16 }}>
      <div style={{
        maxWidth: '78%', padding: '12px 16px', borderRadius: 'var(--radius-sm)',
        background: isUser ? 'var(--blue)' : 'var(--bg-elevated)',
        color: isUser ? '#fff' : 'var(--text-primary)',
        border: isUser ? 'none' : '1px solid var(--border)',
        fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap'
      }}>
        {msg.content}
        {msg.sources?.length > 0 && (
          <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Sources</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {msg.sources.map(s => (
                <span key={s.ref} className="badge badge-blue" title={s.snippet}>
                  [{s.ref}] {s.title} › {s.section}
                </span>
              ))}
            </div>
          </div>
        )}
        {msg.mode && !isUser && (
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>
            {msg.mode === 'extractive' ? 'Answered from retrieved passages (AI summary off)' : `Answered by ${msg.mode}`}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AssistantPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => { getAssistantStatus().then(setStatus).catch(() => {}); }, []);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, loading]);

  const send = async text => {
    const question = (text ?? input).trim();
    if (question.length < 2 || loading) return;
    setError('');
    setInput('');
    const history = messages.map(m => ({ role: m.role, content: m.content })).slice(-6);
    setMessages(prev => [...prev, { role: 'user', content: question }]);
    setLoading(true);
    try {
      const res = await askAssistant(question, history);
      setMessages(prev => [...prev, { role: 'assistant', content: res.answer, sources: res.sources, mode: res.mode }]);
    } catch (err) {
      setError(err.error || 'Could not reach the assistant. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const onKeyDown = e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <div className="page-title">AI Assistant</div>
          <div className="page-subtitle">Ask about your spending and get answers grounded in your data and a finance knowledge base</div>
        </div>
        {status && (
          <span className={`badge ${status.llm?.startsWith('off') ? 'badge-amber' : 'badge-green'}`}>
            {status.llm?.startsWith('off') ? 'AI summary off' : `AI: ${status.llm}`} · {status.knowledge?.chunks ?? 0} passages
          </span>
        )}
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 220px)', minHeight: 420 }}>
        <div style={{ flex: 1, overflowY: 'auto', paddingRight: 4 }}>
          {messages.length === 0 && (
            <div style={{ textAlign: 'center', padding: '40px 0' }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>🤖</div>
              <div style={{ fontSize: 15, color: 'var(--text-secondary)', marginBottom: 20 }}>Try one of these questions</div>
              <div className="chip-tabs" style={{ justifyContent: 'center' }}>
                {SUGGESTIONS.map(s => (
                  <button key={s} className="chip" onClick={() => send(s)}>{s}</button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => <Message key={i} msg={m} />)}
          {loading && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-secondary)', fontSize: 14 }}>
              <div className="spinner" /> Searching your data and the knowledge base…
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {error && <div className="alert alert-error" style={{ marginTop: 12 }}>{error}</div>}

        <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
          <textarea
            className="form-textarea"
            rows={2}
            maxLength={500}
            placeholder="Ask a question about your finances… (Enter to send)"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            style={{ flex: 1, resize: 'none' }}
          />
          <button className="btn btn-primary" onClick={() => send()} disabled={loading || input.trim().length < 2}>
            Send
          </button>
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>
          General guidance only, not financial, tax or investment advice.
        </div>
      </div>
    </div>
  );
}
