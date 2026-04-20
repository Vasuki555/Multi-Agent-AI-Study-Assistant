import { useState, useRef, useEffect } from 'react';
import { Send, Upload, Bot, User, Trash2, Plus, MessageSquare, Pencil, RefreshCw, Check, X } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { sendChat, uploadDocument, getUserSources } from '../api';
import { useApp } from '../context/AppContext';
import toast from 'react-hot-toast';

const SUBJECTS = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'History', 'Economics', 'General'];
const DETAIL_LEVELS = ['simple', 'medium', 'detailed'];

const WELCOME = { role: 'assistant', content: "Hi! I'm your Teacher Agent. Ask me anything — I'll explain it clearly with examples." };

// ── persist chat history in localStorage (per user) ──────────────────────────
function getStorageKey(userId) {
  return `studyai_chat_history_${userId}`;
}

function loadHistory(userId) {
  if (!userId) return [];
  try { 
    return JSON.parse(localStorage.getItem(getStorageKey(userId))) || []; 
  }
  catch { return []; }
}

function saveHistory(history, userId) {
  if (!userId) return;
  localStorage.setItem(getStorageKey(userId), JSON.stringify(history));
}

export default function Learn() {
  const { user, sessionId } = useApp();

  // chat sessions: [{id, title, messages, subject, detailLevel, files, createdAt}]
  const [history, setHistory] = useState([]);
  const [activeId, setActiveId] = useState(null);   // null = current unsaved chat

  const [messages, setMessages] = useState([WELCOME]);
  const [input, setInput] = useState('');
  const [subject, setSubject] = useState('General');
  const [detailLevel, setDetailLevel] = useState('medium');
  const [loading, setLoading] = useState(false);
  const [chatFiles, setChatFiles] = useState([]);  // files for current chat: [{name, id, uploadedAt}]

  // edit state
  const [editingIdx, setEditingIdx] = useState(null);
  const [editText, setEditText] = useState('');

  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  // Load user-specific history when user changes
  useEffect(() => {
    if (user) {
      setHistory(loadHistory(user.user_id));
    } else {
      setHistory([]);
    }
  }, [user]);

  // ── helpers ────────────────────────────────────────────────────────────────
  const persistCurrentChat = (msgs) => {
    if (!user) return;
    if (msgs.length <= 1) return; // only welcome msg — nothing to save
    const title = msgs.find(m => m.role === 'user')?.content?.slice(0, 45) || 'New chat';
    if (activeId) {
      // update existing
      const updated = history.map(h => h.id === activeId ? { ...h, messages: msgs, title, files: chatFiles } : h);
      setHistory(updated);
      saveHistory(updated, user.user_id);
    } else {
      // create new entry
      const newEntry = { id: Date.now(), title, messages: msgs, subject, detailLevel, files: chatFiles, createdAt: new Date().toISOString() };
      const updated = [newEntry, ...history];
      setHistory(updated);
      saveHistory(updated, user.user_id);
      setActiveId(newEntry.id);
    }
  };

  const loadSession = (session) => {
    setActiveId(session.id);
    setMessages(session.messages);
    setSubject(session.subject || 'General');
    setDetailLevel(session.detailLevel || 'medium');
    setChatFiles(session.files || []);
    setEditingIdx(null);
  };

  const newChat = () => {
    setActiveId(null);
    setMessages([WELCOME]);
    setInput('');
    setChatFiles([]);
    setEditingIdx(null);
  };

  const deleteSession = (id, e) => {
    e.stopPropagation();
    if (!user) return;
    const updated = history.filter(h => h.id !== id);
    setHistory(updated);
    saveHistory(updated, user.user_id);
    if (activeId === id) newChat();
  };

  // ── send ───────────────────────────────────────────────────────────────────
  const send = async (overrideMsg) => {
    const userMsg = (overrideMsg ?? input).trim();
    if (!userMsg || loading) return;
    setInput('');
    const newMsgs = [...messages, { role: 'user', content: userMsg }];
    setMessages(newMsgs);
    setLoading(true);
    try {
      const { data } = await sendChat({
        message: userMsg,
        user_id: user.user_id,
        session_id: String(activeId || sessionId),  // convert to string
        subject,
        intent: 'teach',
        extra: { detail_level: detailLevel, file_ids: chatFiles.map(f => f.id) },
      });
      const finalMsgs = [...newMsgs, { role: 'assistant', content: data.content }];
      setMessages(finalMsgs);
      persistCurrentChat(finalMsgs);
    } catch (err) {
      console.error('Chat error:', err);
      toast.error('Failed to get response');
      setMessages(m => [...m, { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  // ── regenerate ─────────────────────────────────────────────────────────────
  const regenerate = async (assistantIdx) => {
    if (loading) return;
    // find the user message just before this assistant message
    const userMsg = messages.slice(0, assistantIdx).reverse().find(m => m.role === 'user');
    if (!userMsg) return;
    const trimmed = messages.slice(0, assistantIdx); // drop old assistant reply
    setMessages(trimmed);
    setLoading(true);
    try {
      const { data } = await sendChat({
        message: userMsg.content,
        user_id: user.user_id,
        session_id: String(activeId || sessionId),  // convert to string
        subject,
        intent: 'teach',
        extra: { detail_level: detailLevel, file_ids: chatFiles.map(f => f.id) },
      });
      const finalMsgs = [...trimmed, { role: 'assistant', content: data.content }];
      setMessages(finalMsgs);
      persistCurrentChat(finalMsgs);
    } catch (err) {
      console.error('Regenerate error:', err);
      toast.error('Failed to regenerate');
      setMessages(trimmed);
    } finally {
      setLoading(false);
    }
  };

  // ── edit user message ──────────────────────────────────────────────────────
  const startEdit = (idx, content) => { setEditingIdx(idx); setEditText(content); };
  const cancelEdit = () => { setEditingIdx(null); setEditText(''); };

  const submitEdit = async () => {
    if (!editText.trim() || loading) return;
    // keep messages up to (not including) the edited message, then re-send
    const trimmed = messages.slice(0, editingIdx);
    setMessages(trimmed);
    setEditingIdx(null);
    await send(editText.trim());
  };

  // ── upload ─────────────────────────────────────────────────────────────────
  const handleUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    
    for (const file of files) {
      try {
        const { data } = await uploadDocument(file, user.user_id);
        toast.success(data.message);
        const newFile = { name: data.source, id: data.file_id, uploadedAt: new Date().toISOString() };
        setChatFiles(prev => [...prev, newFile]);
      } catch { 
        toast.error(`Failed to upload ${file.name}`); 
      }
    }
    e.target.value = ''; // reset input
  };

  const removeFile = (fileId) => {
    setChatFiles(prev => prev.filter(f => f.id !== fileId));
    toast.success('File removed from chat');
  };

  // ── render ─────────────────────────────────────────────────────────────────
  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>

      {/* ── History Sidebar ── */}
      <div style={{
        width: 240, background: 'var(--bg-card)', borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column', padding: '16px 10px', gap: 8, overflowY: 'auto',
      }}>
        <button className="btn btn-primary" onClick={newChat} style={{ justifyContent: 'center', marginBottom: 4 }}>
          <Plus size={15} /> New Chat
        </button>

        {history.length === 0 && (
          <p style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', marginTop: 16 }}>
            No history yet
          </p>
        )}

        {history.map(session => (
          <div key={session.id} onClick={() => loadSession(session)}
            style={{
              display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px',
              borderRadius: 8, cursor: 'pointer', fontSize: 13,
              background: activeId === session.id ? 'rgba(99,102,241,0.15)' : 'transparent',
              border: `1px solid ${activeId === session.id ? 'var(--primary)' : 'transparent'}`,
              transition: 'all 0.15s',
            }}
            onMouseEnter={e => { if (activeId !== session.id) e.currentTarget.style.background = 'var(--bg-card2)'; }}
            onMouseLeave={e => { if (activeId !== session.id) e.currentTarget.style.background = 'transparent'; }}
          >
            <MessageSquare size={14} color="var(--text-muted)" style={{ flexShrink: 0 }} />
            <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text)' }}>
              {session.title}
            </span>
            <button onClick={(e) => deleteSession(session.id, e)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, color: 'var(--text-muted)', flexShrink: 0 }}
              title="Delete">
              <X size={13} />
            </button>
          </div>
        ))}
      </div>

      {/* ── Main Chat Area ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: 24, gap: 16, overflow: 'hidden' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700 }}>🎓 Teacher Agent</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Ask anything — get clear explanations with examples</p>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <select className="input" style={{ width: 'auto' }} value={subject} onChange={e => setSubject(e.target.value)}>
              {SUBJECTS.map(s => <option key={s}>{s}</option>)}
            </select>
            <select className="input" style={{ width: 'auto' }} value={detailLevel} onChange={e => setDetailLevel(e.target.value)}>
              {DETAIL_LEVELS.map(l => <option key={l} value={l}>{l.charAt(0).toUpperCase() + l.slice(1)}</option>)}
            </select>
            <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
              <Upload size={16} /> Upload Files
              <input type="file" accept=".pdf,.txt,.md" multiple hidden onChange={handleUpload} />
            </label>
          </div>
        </div>

        {chatFiles.length > 0 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 500 }}>Attached files:</span>
            {chatFiles.map(file => (
              <span key={file.id} className="badge badge-primary" style={{ 
                display: 'flex', alignItems: 'center', gap: 6, paddingRight: 6 
              }}>
                📄 {file.name}
                <button onClick={() => removeFile(file.id)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, 
                    color: 'inherit', display: 'flex', alignItems: 'center' }}
                  title="Remove file">
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Messages */}
        <div className="card" style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16, padding: 20 }}>
          {messages.map((msg, i) => (
            <div key={i} className="fade-in" style={{
              display: 'flex', gap: 12, alignItems: 'flex-start',
              flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
            }}>
              {/* Avatar */}
              <div style={{
                background: msg.role === 'user' ? 'var(--primary)' : 'var(--bg-card2)',
                borderRadius: '50%', padding: 8, flexShrink: 0,
              }}>
                {msg.role === 'user' ? <User size={16} /> : <Bot size={16} color="var(--primary)" />}
              </div>

              {/* Bubble + action buttons */}
              <div style={{ maxWidth: '75%', display: 'flex', flexDirection: 'column', gap: 6,
                alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>

                {/* Edit mode for user messages */}
                {msg.role === 'user' && editingIdx === i ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
                    <textarea
                      className="input"
                      rows={3}
                      value={editText}
                      onChange={e => setEditText(e.target.value)}
                      style={{ resize: 'vertical', fontSize: 14 }}
                      autoFocus
                    />
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button className="btn btn-secondary" onClick={cancelEdit} style={{ padding: '6px 12px', fontSize: 13 }}>
                        <X size={13} /> Cancel
                      </button>
                      <button className="btn btn-primary" onClick={submitEdit} disabled={loading} style={{ padding: '6px 12px', fontSize: 13 }}>
                        <Check size={13} /> Send
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div style={{
                      background: msg.role === 'user' ? 'var(--primary)' : 'var(--bg-card2)',
                      borderRadius: 12, padding: '12px 16px', fontSize: 14, lineHeight: 1.7,
                    }}>
                      {msg.role === 'assistant'
                        ? <ReactMarkdown>{msg.content}</ReactMarkdown>
                        : msg.content}
                    </div>

                    {/* Action buttons below bubble */}
                    <div style={{ display: 'flex', gap: 6 }}>
                      {/* Edit — user messages only */}
                      {msg.role === 'user' && (
                        <button onClick={() => startEdit(i, msg.content)}
                          title="Edit message"
                          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4,
                            color: 'var(--text-muted)', borderRadius: 6, transition: 'color 0.15s' }}
                          onMouseEnter={e => e.currentTarget.style.color = 'var(--primary)'}
                          onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}>
                          <Pencil size={13} />
                        </button>
                      )}
                      {/* Regenerate — assistant messages only (not the welcome msg) */}
                      {msg.role === 'assistant' && i > 0 && (
                        <button onClick={() => regenerate(i)}
                          title="Regenerate response"
                          disabled={loading}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4,
                            color: 'var(--text-muted)', borderRadius: 6, transition: 'color 0.15s',
                            opacity: loading ? 0.4 : 1 }}
                          onMouseEnter={e => e.currentTarget.style.color = 'var(--primary)'}
                          onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}>
                          <RefreshCw size={13} />
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          ))}

          {/* Typing indicator */}
          {loading && (
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <div style={{ background: 'var(--bg-card2)', borderRadius: '50%', padding: 8 }}>
                <Bot size={16} color="var(--primary)" />
              </div>
              <div style={{ background: 'var(--bg-card2)', borderRadius: 12, padding: '12px 16px' }}>
                <div style={{ display: 'flex', gap: 4 }}>
                  {[0,1,2].map(i => (
                    <div key={i} style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--primary)',
                      animation: `bounce 1s ${i * 0.2}s infinite` }} />
                  ))}
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div style={{ display: 'flex', gap: 10 }}>
          <input className="input" placeholder="Ask a question... (e.g. 'Explain recursion with examples')"
            value={input} onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()} />
          <button className="btn btn-primary" onClick={() => send()} disabled={loading || !input.trim()}>
            <Send size={16} />
          </button>
          <button className="btn btn-secondary" onClick={newChat} title="Clear chat">
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <style>{`
        @keyframes bounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-6px)} }
      `}</style>
    </div>
  );
}
