import React, { useEffect, useState } from 'react';
import { getResidents, getHousekeeping, createHousekeepingTask, updateHousekeepingTask, deleteHousekeepingTask } from '../api';
import { useAuth } from '../context/AuthContext';

const taskTypes = {
  room_clean: { label: 'Room Clean', icon: 'ti-home', color: 'var(--primary)' },
  laundry: { label: 'Laundry', icon: 'ti-wash', color: 'var(--teal)' },
  bed_change: { label: 'Bed Change', icon: 'ti-bed', color: '#7B5EA7' },
  bathroom_clean: { label: 'Bathroom Clean', icon: 'ti-droplet', color: 'var(--amber)' },
  maintenance_request: { label: 'Maintenance', icon: 'ti-tool', color: 'var(--danger)' },
  general: { label: 'General', icon: 'ti-list-check', color: 'var(--ink-muted)' }
};

const statusBadge = {
  completed: 'badge-green',
  pending: 'badge-yellow',
  in_progress: 'badge-blue'
};

export default function HousekeepingPage() {
  const [tasks, setTasks] = useState([]);
  const [residents, setResidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ residentId: '', taskType: 'room_clean', notes: '', priority: 'low', status: 'completed' });
  const [saving, setSaving] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const { user } = useAuth();

  const load = async () => {
    const [t, r] = await Promise.all([
      getHousekeeping(filterStatus ? { status: filterStatus } : {}),
      getResidents()
    ]);
    setTasks(t.data);
    setResidents(r.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, [filterStatus]);

  const handleSubmit = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await createHousekeepingTask(form);
      setTasks(t => [res.data, ...t]);
      setShowModal(false);
      setForm({ residentId: '', taskType: 'room_clean', notes: '', priority: 'low', status: 'completed' });
    } catch (err) {
      alert('Failed to create task');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusUpdate = async (id, status) => {
    const res = await updateHousekeepingTask(id, { status });
    setTasks(t => t.map(x => x._id === id ? res.data : x));
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this task?')) return;
    await deleteHousekeepingTask(id);
    setTasks(t => t.filter(x => x._id !== id));
  };

  const pending = tasks.filter(t => t.status === 'pending' || t.status === 'in_progress').length;

  return (
    <div>
      <div className="stat-grid mb-3">
        <div className="stat-card blue">
          <div className="stat-icon blue"><i className="ti ti-list-check" /></div>
          <div><div className="stat-value">{tasks.length}</div><div className="stat-label">Total Tasks</div></div>
        </div>
        <div className="stat-card amber">
          <div className="stat-icon amber"><i className="ti ti-clock" /></div>
          <div><div className="stat-value">{pending}</div><div className="stat-label">Pending</div></div>
        </div>
        <div className="stat-card green">
          <div className="stat-icon green"><i className="ti ti-circle-check" /></div>
          <div><div className="stat-value">{tasks.filter(t => t.status === 'completed').length}</div><div className="stat-label">Completed</div></div>
        </div>
      </div>

      <div className="flex-between mb-3">
        <div className="flex gap-2">
          {['', 'pending', 'in_progress', 'completed'].map(s => (
            <button key={s} className={`btn btn-sm ${filterStatus === s ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setFilterStatus(s)}>
              {s === '' ? 'All' : s.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
            </button>
          ))}
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <i className="ti ti-plus" /> Log Task
        </button>
      </div>

      <div className="card">
        {loading ? (
          <div className="card-body"><div className="spinner" /></div>
        ) : tasks.length === 0 ? (
          <div className="empty-state"><i className="ti ti-home-check" /><p>No housekeeping tasks found</p></div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr><th>Task</th><th>Resident / Room</th><th>Priority</th><th>Status</th><th>Staff</th><th>Time</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {tasks.map(task => {
                  const cfg = taskTypes[task.taskType] || taskTypes.general;
                  return (
                    <tr key={task._id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <i className={`ti ${cfg.icon}`} style={{ fontSize: 16, color: cfg.color }} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 13 }}>{cfg.label}</div>
                            {task.notes && <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{task.notes.substring(0, 40)}...</div>}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 500 }}>{task.residentId?.name}</div>
                        <div className="mono" style={{ fontSize: 11.5 }}>Room {task.residentId?.roomNumber}</div>
                      </td>
                      <td>
                        <span className={`badge ${task.priority === 'high' ? 'badge-red' : task.priority === 'medium' ? 'badge-yellow' : 'badge-gray'}`}>
                          {task.priority}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${statusBadge[task.status] || 'badge-gray'}`}>
                          {task.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td style={{ fontSize: 13 }}>{task.staffId?.name}</td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {new Date(task.timestamp).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td>
                        <div className="flex gap-2">
                          {task.status !== 'completed' && (
                            <button className="btn btn-success btn-sm" onClick={() => handleStatusUpdate(task._id, 'completed')}>
                              <i className="ti ti-check" /> Done
                            </button>
                          )}
                          {task.status === 'pending' && (
                            <button className="btn btn-outline btn-sm" onClick={() => handleStatusUpdate(task._id, 'in_progress')}>
                              Start
                            </button>
                          )}
                          <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(task._id)}>
                            <i className="ti ti-trash" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span><i className="ti ti-home-check" style={{ marginRight: 8, color: 'var(--primary)' }} />Log Housekeeping Task</span>
              <button className="modal-close" onClick={() => setShowModal(false)}><i className="ti ti-x" /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Resident / Room *</label>
                  <select className="form-control" value={form.residentId}
                    onChange={e => setForm(f => ({ ...f, residentId: e.target.value }))} required>
                    <option value="">Select resident...</option>
                    {residents.map(r => <option key={r._id} value={r._id}>{r.name} — Room {r.roomNumber}</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Task Type *</label>
                    <select className="form-control" value={form.taskType}
                      onChange={e => setForm(f => ({ ...f, taskType: e.target.value }))}>
                      {Object.entries(taskTypes).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select className="form-control" value={form.priority}
                      onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-control" value={form.status}
                      onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                      <option value="completed">Completed</option>
                      <option value="in_progress">In Progress</option>
                      <option value="pending">Pending</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-control" rows={2} value={form.notes}
                    onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                    placeholder="Any additional details about this task..." />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : <><i className="ti ti-check" /> Log Task</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}