import React, { useEffect, useState } from 'react';
import { getInbox, getSent, sendMessage, getStaff, markRead } from '../api';
import { useAuth } from '../context/AuthContext';

export default function MessagesPage() {
  const [tab, setTab] = useState('inbox');
  const [inbox, setInbox] = useState([]);
  const [sent, setSent] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ recipientId: '', content: '' });
  const { user } = useAuth();

  const load = async () => {
    const [i, s, st] = await Promise.all([getInbox(), getSent(), getStaff()]);
    setInbox(i.data);
    setSent(s.data);
    setStaff(st.data.filter(x => x._id !== user._id));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleSend = async e => {
    e.preventDefault();
    if (!form.recipientId || !form.content) return;
    const res = await sendMessage(form);
    setSent(s => [res.data, ...s]);
    setShowModal(false);
    setForm({ recipientId: '', content: '' });
  };

  const handleOpen = async (msg) => {
    if (!msg.isRead) {
      await markRead(msg._id);
      setInbox(i => i.map(m => m._id === msg._id ? { ...m, isRead: true } : m));
    }
  };

  const list = tab === 'inbox' ? inbox : sent;

  return (
    <div>
      <div className="flex-between mb-3">
        <div className="flex gap-2">
          <button className={`btn ${tab === 'inbox' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('inbox')}>
            📥 Inbox {inbox.filter(m => !m.isRead).length > 0 && <span className="badge badge-red" style={{ marginLeft: 4 }}>{inbox.filter(m => !m.isRead).length}</span>}
          </button>
          <button className={`btn ${tab === 'sent' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('sent')}>📤 Sent</button>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Message</button>
      </div>

      <div className="card">
        {loading ? (
          <div className="card-body"><div className="spinner" /></div>
        ) : list.length === 0 ? (
          <div className="empty-state"><div className="icon">✉️</div><p>No messages {tab === 'inbox' ? 'received' : 'sent'} yet</p></div>
        ) : (
          <div>
            {list.map(m => (
              <div
                key={m._id}
                onClick={() => tab === 'inbox' && handleOpen(m)}
                style={{
                  padding: '16px 22px',
                  borderBottom: '1px solid var(--border)',
                  cursor: tab === 'inbox' ? 'pointer' : 'default',
                  background: tab === 'inbox' && !m.isRead ? 'var(--primary-light)' : 'white'
                }}
              >
                <div className="flex-between">
                  <span style={{ fontWeight: tab === 'inbox' && !m.isRead ? 700 : 600, fontSize: 14 }}>
                    {tab === 'inbox' ? `From: ${m.senderId?.name}` : `To: ${m.recipientId?.name}`}
                    <span className="text-muted" style={{ fontWeight: 400, marginLeft: 6, fontSize: 12 }}>
                      ({roleLabelFor(tab === 'inbox' ? m.senderId?.role : m.recipientId?.role)})
                    </span>
                  </span>
                  <span className="text-muted" style={{ fontSize: 12 }}>{new Date(m.timestamp).toLocaleString('en-GB')}</span>
                </div>
                <p style={{ fontSize: 14, marginTop: 4 }}>{m.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">New Message <button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <form onSubmit={handleSend}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">To *</label>
                  <select className="form-control" value={form.recipientId} onChange={e => setForm(f => ({ ...f, recipientId: e.target.value }))} required>
                    <option value="">Select recipient…</option>
                    {staff.map(s => <option key={s._id} value={s._id}>{s.name} ({roleLabelFor(s.role)})</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Message *</label>
                  <textarea className="form-control" value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} rows={4} required placeholder="Type your secure message…" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Send Message</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function roleLabelFor(role) {
  const map = { admin: 'Administrator', manager: 'Manager', care_worker: 'Care Worker' };
  return map[role] || role || '';
}