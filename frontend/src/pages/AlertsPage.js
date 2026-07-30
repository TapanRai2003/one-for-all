import React, { useEffect, useState } from 'react';
import { getAlerts, resolveAlert, createAlert, getResidents } from '../api';
import { useAuth } from '../context/AuthContext';

const severityBadge = { high: 'badge-red', medium: 'badge-yellow', low: 'badge-green' };
const severityIcon = { high: '🚨', medium: '⚠️', low: '🔵' };

export default function AlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [residents, setResidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ residentId: '', type: 'general', message: '', severity: 'medium' });
  const { user } = useAuth();

  useEffect(() => {
    Promise.all([getAlerts(), getResidents()])
      .then(([a, r]) => { setAlerts(a.data); setResidents(r.data); })
      .finally(() => setLoading(false));
  }, []);

  const handleResolve = async (id) => {
    await resolveAlert(id);
    setAlerts(a => a.filter(x => x._id !== id));
  };

  const handleCreate = async e => {
    e.preventDefault();
    const res = await createAlert(form);
    setAlerts(a => [res.data, ...a]);
    setShowModal(false);
    setForm({ residentId: '', type: 'general', message: '', severity: 'medium' });
  };

  return (
    <div>
      <div className="flex-between mb-3">
        <div>
          <span className="badge badge-red" style={{ marginRight: 8 }}>{alerts.filter(a => a.severity === 'high').length} High</span>
          <span className="badge badge-yellow" style={{ marginRight: 8 }}>{alerts.filter(a => a.severity === 'medium').length} Medium</span>
          <span className="badge badge-green">{alerts.filter(a => a.severity === 'low').length} Low</span>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Create Alert</button>
      </div>

      {loading ? <div className="loading-page"><div className="spinner" /></div> :
        alerts.length === 0 ? (
          <div className="card"><div className="empty-state"><div className="icon">✅</div><p>No active alerts — all clear!</p></div></div>
        ) : (
          <div>
            {alerts.map(a => (
              <div key={a._id} className={`alert-item ${a.severity}`} style={{ marginBottom: 12, borderRadius: 10 }}>
                <span className="alert-icon" style={{ fontSize: 24 }}>{severityIcon[a.severity]}</span>
                <div className="alert-content">
                  <div className="alert-message">{a.message}</div>
                  <div className="alert-meta">
                    {a.residentId?.name && <>Resident: {a.residentId.name} · Room {a.residentId.roomNumber} · </>}
                    Type: {a.type.replace('_', ' ')} · {new Date(a.timestamp).toLocaleString('en-GB')}
                  </div>
                </div>
                <div className="flex gap-2" style={{ flexShrink: 0 }}>
                  <span className={`badge ${severityBadge[a.severity]}`}>{a.severity}</span>
                  <button className="btn btn-success btn-sm" onClick={() => handleResolve(a._id)}>Resolve</button>
                </div>
              </div>
            ))}
          </div>
        )
      }

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">Create Alert <button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Resident</label>
                  <select className="form-control" value={form.residentId} onChange={e => setForm(f => ({ ...f, residentId: e.target.value }))} required>
                    <option value="">Select resident…</option>
                    {residents.map(r => <option key={r._id} value={r._id}>{r.name} (Room {r.roomNumber})</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Alert Type</label>
                    <select className="form-control" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                      <option value="general">General</option>
                      <option value="medication_due">Medication Due</option>
                      <option value="overdue_task">Overdue Task</option>
                      <option value="incident">Incident</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Severity</label>
                    <select className="form-control" value={form.severity} onChange={e => setForm(f => ({ ...f, severity: e.target.value }))}>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Message *</label>
                  <textarea className="form-control" value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))} rows={3} required placeholder="Describe the alert…" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Alert</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}