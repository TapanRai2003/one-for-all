import React, { useEffect, useState } from 'react';
import { getCareRecords, createCareRecord, deleteCareRecord, getResidents } from '../api';
import { useAuth } from '../context/AuthContext';

const typeIcon = { medication: '💊', meal: '🍽️', activity: '🏃', incident: '⚠️', observation: '👁️', personal_care: '🛁' };
const typeLabel = { medication: 'Medication', meal: 'Meal', activity: 'Activity', incident: 'Incident', observation: 'Observation', personal_care: 'Personal Care' };

const emptyForm = { residentId: '', type: 'medication', notes: '', medicationAdministered: '', mealConsumed: '', activityPerformed: '', dailyAssessment: '', status: 'completed' };

export default function CareRecordsPage() {
  const [records, setRecords] = useState([]);
  const [residents, setResidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [filterResident, setFilterResident] = useState('');
  const [filterType, setFilterType] = useState('');
  const { user } = useAuth();

  const load = async () => {
    const [r, res] = await Promise.all([
      getCareRecords({ residentId: filterResident || undefined, type: filterType || undefined }),
      getResidents()
    ]);
    setRecords(r.data);
    setResidents(res.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, [filterResident, filterType]);

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    if (!form.residentId) return alert('Please select a resident');
    setSaving(true);
    try {
      const res = await createCareRecord(form);
      setRecords(r => [res.data, ...r]);
      setShowModal(false);
      setForm(emptyForm);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save record');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this care record?')) return;
    await deleteCareRecord(id);
    setRecords(r => r.filter(x => x._id !== id));
  };

  return (
    <div>
      <div className="flex-between mb-3">
        <div className="flex gap-2">
          <select className="form-control" style={{ width: 200 }} value={filterResident} onChange={e => setFilterResident(e.target.value)}>
            <option value="">All Residents</option>
            {residents.map(r => <option key={r._id} value={r._id}>{r.name}</option>)}
          </select>
          <select className="form-control" style={{ width: 180 }} value={filterType} onChange={e => setFilterType(e.target.value)}>
            <option value="">All Types</option>
            {Object.entries(typeLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Care Record</button>
      </div>

      <div className="card">
        {loading ? (
          <div className="card-body"><div className="spinner" /></div>
        ) : records.length === 0 ? (
          <div className="empty-state"><div className="icon">📋</div><p>No care records found</p></div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr><th>Type</th><th>Resident</th><th>Notes</th><th>Recorded By</th><th>Date/Time</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {records.map(r => (
                  <tr key={r._id}>
                    <td><span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{typeIcon[r.type]} {typeLabel[r.type]}</span></td>
                    <td style={{ fontWeight: 500 }}>{r.residentId?.name}<br /><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Room {r.residentId?.roomNumber}</span></td>
                    <td style={{ maxWidth: 220 }}><span style={{ fontSize: 13 }}>{r.notes?.substring(0, 70)}{r.notes?.length > 70 ? '…' : ''}</span></td>
                    <td>{r.staffId?.name}</td>
                    <td style={{ fontSize: 13 }}>{new Date(r.timestamp).toLocaleString('en-GB')}</td>
                    <td><span className={`badge ${r.status === 'completed' ? 'badge-green' : r.status === 'pending' ? 'badge-yellow' : 'badge-red'}`}>{r.status}</span></td>
                    <td>
                      {(user?.role === 'admin' || user?._id === r.staffId?._id) && (
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(r._id)}>Delete</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              Add Care Record
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Resident *</label>
                  <select className="form-control" name="residentId" value={form.residentId} onChange={handleChange} required>
                    <option value="">Select resident…</option>
                    {residents.map(r => <option key={r._id} value={r._id}>{r.name} (Room {r.roomNumber})</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Record Type *</label>
                    <select className="form-control" name="type" value={form.type} onChange={handleChange}>
                      {Object.entries(typeLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-control" name="status" value={form.status} onChange={handleChange}>
                      <option value="completed">Completed</option>
                      <option value="pending">Pending</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes *</label>
                  <textarea className="form-control" name="notes" value={form.notes} onChange={handleChange} rows={3} required placeholder="Describe the care activity in detail…" />
                </div>
                {form.type === 'medication' && (
                  <div className="form-group">
                    <label className="form-label">Medication Administered</label>
                    <input className="form-control" name="medicationAdministered" value={form.medicationAdministered} onChange={handleChange} placeholder="e.g. Metformin 500mg" />
                  </div>
                )}
                {form.type === 'meal' && (
                  <div className="form-group">
                    <label className="form-label">Meal / Fluid Consumed</label>
                    <input className="form-control" name="mealConsumed" value={form.mealConsumed} onChange={handleChange} placeholder="e.g. Porridge, orange juice — fully consumed" />
                  </div>
                )}
                {form.type === 'activity' && (
                  <div className="form-group">
                    <label className="form-label">Activity Performed</label>
                    <input className="form-control" name="activityPerformed" value={form.activityPerformed} onChange={handleChange} placeholder="e.g. Chair exercises — 20 minutes" />
                  </div>
                )}
                {(form.type === 'observation' || form.type === 'personal_care') && (
                  <div className="form-group">
                    <label className="form-label">Daily Assessment</label>
                    <textarea className="form-control" name="dailyAssessment" value={form.dailyAssessment} onChange={handleChange} rows={2} placeholder="Overall condition and any observations…" />
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save Record'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}