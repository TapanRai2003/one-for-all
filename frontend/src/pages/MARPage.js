import React, { useEffect, useState } from 'react';
import { getResidents, getMedications, addMedication, recordDose, deleteMedication } from '../api';
import { useAuth } from '../context/AuthContext';

const frequencyTimes = {
  'Once Daily': ['08:00'],
  'Twice Daily': ['08:00', '20:00'],
  'Three Times Daily': ['08:00', '14:00', '20:00'],
  'Four Times Daily': ['08:00', '12:00', '16:00', '20:00'],
  'As Required': [],
  'Weekly': ['08:00']
};

const statusStyle = {
  administered: { bg: 'var(--teal-bg)', color: 'var(--teal)', icon: 'ti-circle-check', label: 'Given' },
  refused: { bg: 'var(--danger-bg)', color: 'var(--danger)', icon: 'ti-circle-x', label: 'Refused' },
  missed: { bg: '#F0EBF7', color: '#7B5EA7', icon: 'ti-clock-x', label: 'Missed' },
  pending: { bg: 'var(--amber-bg)', color: 'var(--amber)', icon: 'ti-clock', label: 'Pending' }
};

const emptyMedForm = {
  name: '', dosage: '', frequency: 'Once Daily', route: 'Oral',
  prescribedBy: '', stockLevel: 28, notes: ''
};

export default function MARPage() {
  const [residents, setResidents] = useState([]);
  const [selectedResident, setSelectedResident] = useState('');
  const [medications, setMedications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAddMed, setShowAddMed] = useState(false);
  const [medForm, setMedForm] = useState(emptyMedForm);
  const [saving, setSaving] = useState(false);
  const [recordingDose, setRecordingDose] = useState(null);
  const [doseNote, setDoseNote] = useState('');
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role === 'manager';

  useEffect(() => {
    getResidents().then(r => {
      setResidents(r.data);
      if (r.data.length > 0) setSelectedResident(r.data[0]._id);
    });
  }, []);

  useEffect(() => {
    if (!selectedResident) return;
    setLoading(true);
    getMedications(selectedResident)
      .then(r => setMedications(r.data))
      .finally(() => setLoading(false));
  }, [selectedResident]);

  const currentResident = residents.find(r => r._id === selectedResident);

  const handleAddMed = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      const times = frequencyTimes[medForm.frequency] || [];
      const res = await addMedication({
        ...medForm,
        residentId: selectedResident,
        scheduledTimes: times,
        stockLevel: parseInt(medForm.stockLevel)
      });
      setMedications(m => [...m, res.data]);
      setShowAddMed(false);
      setMedForm(emptyMedForm);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add medication');
    } finally {
      setSaving(false);
    }
  };

  const handleRecordDose = async (medId, status, scheduledTime) => {
    try {
      const res = await recordDose(medId, { status, scheduledTime, notes: doseNote });
      setMedications(m => m.map(med => med._id === medId ? res.data : med));
      setRecordingDose(null);
      setDoseNote('');
    } catch (err) {
      alert('Failed to record dose');
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Remove ${name} from this resident's medications?`)) return;
    await deleteMedication(id);
    setMedications(m => m.filter(med => med._id !== id));
  };

  const getTodayDoses = (med) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return med.doseRecords?.filter(d => new Date(d.timestamp) >= today) || [];
  };

  return (
    <div>
      {/* Resident selector */}
      <div className="card mb-3">
        <div className="card-body" style={{ padding: '16px 20px' }}>
          <div className="flex-between" style={{ flexWrap: 'wrap', gap: 12 }}>
            <div className="flex gap-3" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
              {currentResident?.photo && (
                <img src={currentResident.photo} alt={currentResident.name}
                  style={{ width: 44, height: 44, borderRadius: 10, objectFit: 'cover', border: '2px solid var(--border)' }}
                  onError={e => e.target.style.display = 'none'}
                />
              )}
              <div>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5 }}>
                  Viewing MAR for
                </div>
                <select
                  className="form-control"
                  style={{ width: 260, fontWeight: 600 }}
                  value={selectedResident}
                  onChange={e => setSelectedResident(e.target.value)}
                >
                  {residents.map(r => (
                    <option key={r._id} value={r._id}>{r.name} — Room {r.roomNumber}</option>
                  ))}
                </select>
              </div>
              {currentResident && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <span className="badge badge-blue">{currentResident.mobilityStatus}</span>
                  {currentResident.allergies?.length > 0 && (
                    <span className="badge badge-yellow">
                      <i className="ti ti-alert-triangle" style={{ fontSize: 11 }} /> {currentResident.allergies.join(', ')}
                    </span>
                  )}
                </div>
              )}
            </div>
            {isAdmin && (
              <button className="btn btn-primary" onClick={() => setShowAddMed(true)}>
                <i className="ti ti-plus" /> Add Medication
              </button>
            )}
          </div>
        </div>
      </div>

      {/* MAR Sheet */}
      {loading ? (
        <div className="loading-page"><div className="spinner" /></div>
      ) : medications.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <i className="ti ti-pill" />
            <p>No medications on record for this resident</p>
            {isAdmin && (
              <button className="btn btn-primary mt-2" onClick={() => setShowAddMed(true)}>
                <i className="ti ti-plus" /> Add First Medication
              </button>
            )}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {medications.map(med => {
            const todayDoses = getTodayDoses(med);
            const isLowStock = med.stockLevel <= med.lowStockThreshold;

            return (
              <div key={med._id} className="card" style={{ borderLeft: `3px solid ${isLowStock ? 'var(--danger)' : 'var(--primary)'}` }}>
                <div className="card-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <i className="ti ti-pill" style={{ fontSize: 20, color: 'var(--primary)' }} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>{med.name}</div>
                      <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 2 }}>
                        <span><i className="ti ti-pill" style={{ fontSize: 11 }} /> {med.dosage}</span>
                        <span><i className="ti ti-refresh" style={{ fontSize: 11 }} /> {med.frequency}</span>
                        <span><i className="ti ti-route" style={{ fontSize: 11 }} /> {med.route}</span>
                        {med.prescribedBy && <span><i className="ti ti-stethoscope" style={{ fontSize: 11 }} /> Dr. {med.prescribedBy}</span>}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    {/* Stock level */}
                    <div style={{ textAlign: 'center', background: isLowStock ? 'var(--danger-bg)' : 'var(--bg)', padding: '6px 12px', borderRadius: 8 }}>
                      <div style={{ fontSize: 18, fontWeight: 800, color: isLowStock ? 'var(--danger)' : 'var(--ink)' }}>{med.stockLevel}</div>
                      <div style={{ fontSize: 10.5, color: isLowStock ? 'var(--danger)' : 'var(--ink-muted)', fontWeight: 500 }}>
                        {isLowStock ? '⚠️ Low Stock' : 'doses left'}
                      </div>
                    </div>
                    {isAdmin && (
                      <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(med._id, med.name)}>
                        <i className="ti ti-trash" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="card-body">
                  {/* Scheduled times + dose buttons */}
                  {med.scheduledTimes?.length > 0 && (
                    <div style={{ marginBottom: 16 }}>
                      <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>
                        Scheduled Doses — Today
                      </div>
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        {med.scheduledTimes.map(time => {
                          const doseForTime = todayDoses.find(d => d.scheduledTime === time);
                          const style = doseForTime ? statusStyle[doseForTime.status] : statusStyle.pending;
                          return (
                            <div key={time} style={{ background: style.bg, borderRadius: 10, padding: '12px 16px', minWidth: 110, textAlign: 'center' }}>
                              <div style={{ fontSize: 18, fontWeight: 800, color: style.color, fontFamily: 'JetBrains Mono, monospace' }}>{time}</div>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: 4 }}>
                                <i className={`ti ${style.icon}`} style={{ fontSize: 13, color: style.color }} />
                                <span style={{ fontSize: 12, fontWeight: 600, color: style.color }}>{style.label}</span>
                              </div>
                              {!doseForTime && (
                                <div style={{ display: 'flex', gap: 4, marginTop: 8, justifyContent: 'center' }}>
                                  <button
                                    className="btn btn-sm"
                                    style={{ background: 'var(--teal)', color: '#fff', padding: '3px 8px', fontSize: 11 }}
                                    onClick={() => handleRecordDose(med._id, 'administered', time)}
                                  >
                                    Given
                                  </button>
                                  <button
                                    className="btn btn-sm"
                                    style={{ background: 'var(--danger)', color: '#fff', padding: '3px 8px', fontSize: 11 }}
                                    onClick={() => setRecordingDose({ medId: med._id, time, status: 'refused' })}
                                  >
                                    Refused
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Today's dose history */}
                  {todayDoses.length > 0 && (
                    <div>
                      <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
                        Today's Administration Log
                      </div>
                      <table style={{ width: '100%', fontSize: 12.5 }}>
                        <thead>
                          <tr>
                            <th style={{ padding: '6px 10px', background: 'var(--bg)', borderRadius: 6, textAlign: 'left', fontWeight: 600, fontSize: 11, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Time</th>
                            <th style={{ padding: '6px 10px', background: 'var(--bg)', textAlign: 'left', fontWeight: 600, fontSize: 11, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status</th>
                            <th style={{ padding: '6px 10px', background: 'var(--bg)', textAlign: 'left', fontWeight: 600, fontSize: 11, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Administered By</th>
                            <th style={{ padding: '6px 10px', background: 'var(--bg)', textAlign: 'left', fontWeight: 600, fontSize: 11, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Notes</th>
                          </tr>
                        </thead>
                        <tbody>
                          {todayDoses.map((dose, i) => {
                            const ds = statusStyle[dose.status];
                            return (
                              <tr key={i}>
                                <td style={{ padding: '8px 10px', fontFamily: 'JetBrains Mono, monospace', color: 'var(--ink)' }}>
                                  {new Date(dose.timestamp).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                                </td>
                                <td style={{ padding: '8px 10px' }}>
                                  <span style={{ background: ds.bg, color: ds.color, padding: '3px 9px', borderRadius: 20, fontSize: 11.5, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                    <i className={`ti ${ds.icon}`} style={{ fontSize: 11 }} /> {ds.label}
                                  </span>
                                </td>
                                <td style={{ padding: '8px 10px', color: 'var(--ink-muted)', fontSize: 12 }}>
                                  {dose.administeredBy?.name || 'Unknown'}
                                </td>
                                <td style={{ padding: '8px 10px', color: 'var(--ink-muted)', fontSize: 12 }}>
                                  {dose.notes || '—'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {med.notes && (
                    <div style={{ marginTop: 12, background: 'var(--bg)', borderRadius: 8, padding: '9px 12px', fontSize: 12.5, borderLeft: '3px solid var(--primary-light)' }}>
                      <i className="ti ti-notes" style={{ fontSize: 12, marginRight: 5, color: 'var(--ink-muted)' }} />
                      {med.notes}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Medication Modal */}
      {showAddMed && (
        <div className="modal-overlay" onClick={() => setShowAddMed(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span><i className="ti ti-pill" style={{ marginRight: 8, color: 'var(--primary)' }} />Add Medication</span>
              <button className="modal-close" onClick={() => setShowAddMed(false)}><i className="ti ti-x" /></button>
            </div>
            <form onSubmit={handleAddMed}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Medication Name *</label>
                    <input className="form-control" value={medForm.name} onChange={e => setMedForm(f => ({ ...f, name: e.target.value }))} required placeholder="e.g. Metformin" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Dosage *</label>
                    <input className="form-control" value={medForm.dosage} onChange={e => setMedForm(f => ({ ...f, dosage: e.target.value }))} required placeholder="e.g. 500mg" />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Frequency</label>
                    <select className="form-control" value={medForm.frequency} onChange={e => setMedForm(f => ({ ...f, frequency: e.target.value }))}>
                      {Object.keys(frequencyTimes).map(f => <option key={f}>{f}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Route</label>
                    <select className="form-control" value={medForm.route} onChange={e => setMedForm(f => ({ ...f, route: e.target.value }))}>
                      {['Oral', 'Topical', 'Injection', 'Inhaler', 'Patch', 'Drops'].map(r => <option key={r}>{r}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Prescribed By</label>
                    <input className="form-control" value={medForm.prescribedBy} onChange={e => setMedForm(f => ({ ...f, prescribedBy: e.target.value }))} placeholder="Doctor's name" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Initial Stock (doses)</label>
                    <input className="form-control" type="number" min="1" value={medForm.stockLevel} onChange={e => setMedForm(f => ({ ...f, stockLevel: e.target.value }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-control" rows={2} value={medForm.notes} onChange={e => setMedForm(f => ({ ...f, notes: e.target.value }))} placeholder="Any special instructions..." />
                </div>
                {medForm.frequency !== 'As Required' && (
                  <div style={{ background: 'var(--primary-light)', borderRadius: 8, padding: '10px 14px', fontSize: 12.5, color: 'var(--primary)' }}>
                    <i className="ti ti-clock" style={{ marginRight: 6 }} />
                    Scheduled times: {frequencyTimes[medForm.frequency]?.join(', ') || 'None'}
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowAddMed(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Adding...' : <><i className="ti ti-check" /> Add Medication</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Refused dose note modal */}
      {recordingDose && (
        <div className="modal-overlay" onClick={() => setRecordingDose(null)}>
          <div className="modal" style={{ maxWidth: 400 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span><i className="ti ti-circle-x" style={{ marginRight: 8, color: 'var(--danger)' }} />Record Refusal</span>
              <button className="modal-close" onClick={() => setRecordingDose(null)}><i className="ti ti-x" /></button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: 13, color: 'var(--ink-muted)', marginBottom: 14 }}>
                Recording a dose refusal at {recordingDose.time}. Please add a reason below.
              </p>
              <div className="form-group">
                <label className="form-label">Reason for refusal</label>
                <textarea className="form-control" rows={3} value={doseNote} onChange={e => setDoseNote(e.target.value)} placeholder="e.g. Resident refused, complained of nausea..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setRecordingDose(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={() => handleRecordDose(recordingDose.medId, 'refused', recordingDose.time)}>
                <i className="ti ti-circle-x" /> Confirm Refusal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}