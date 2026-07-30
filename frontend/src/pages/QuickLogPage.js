import React, { useEffect, useState } from 'react';
import { getResidents, createCareRecord } from '../api';
import { useAuth } from '../context/AuthContext';

const careTypes = [
  { type: 'medication', icon: 'ti-pill', label: 'Medication', color: 'var(--primary)', bg: 'var(--primary-light)', note: 'Medication administered' },
  { type: 'meal', icon: 'ti-salad', label: 'Meal', color: 'var(--teal)', bg: 'var(--teal-bg)', note: 'Meal consumed' },
  { type: 'personal_care', icon: 'ti-bath', label: 'Personal Care', color: '#C2547A', bg: '#FBE9F0', note: 'Personal care completed' },
  { type: 'observation', icon: 'ti-eye', label: 'Observation', color: '#7B5EA7', bg: '#F0EBF7', note: 'Observation recorded' },
  { type: 'activity', icon: 'ti-run', label: 'Activity', color: 'var(--amber)', bg: 'var(--amber-bg)', note: 'Activity completed' },
  { type: 'incident', icon: 'ti-alert-triangle', label: 'Incident', color: 'var(--danger)', bg: 'var(--danger-bg)', note: 'Incident recorded' },
];

export default function QuickLogPage() {
  const [residents, setResidents] = useState([]);
  const [selectedResident, setSelectedResident] = useState(null);
  const [selectedType, setSelectedType] = useState(null);
  const [note, setNote] = useState('');
  const [step, setStep] = useState(1); // 1: select resident, 2: select type, 3: confirm
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(null);
  const [recentLogs, setRecentLogs] = useState([]);
  const { user } = useAuth();

  useEffect(() => {
    getResidents().then(r => setResidents(r.data));
  }, []);

  const handleResidentSelect = (resident) => {
    setSelectedResident(resident);
    setStep(2);
  };

  const handleTypeSelect = (type) => {
    setSelectedType(type);
    setNote(type.note);
    setStep(3);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      await createCareRecord({
        residentId: selectedResident._id,
        type: selectedType.type,
        notes: note,
        status: 'completed'
      });

      // Add to recent logs
      setRecentLogs(prev => [{
        resident: selectedResident.name,
        type: selectedType,
        note,
        time: new Date(),
        room: selectedResident.roomNumber
      }, ...prev.slice(0, 4)]);

      setSuccess(`${selectedType.label} logged for ${selectedResident.name}`);
      setTimeout(() => {
        setSuccess(null);
        setStep(1);
        setSelectedResident(null);
        setSelectedType(null);
        setNote('');
      }, 2000);
    } catch (err) {
      alert('Failed to log care activity');
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setStep(1);
    setSelectedResident(null);
    setSelectedType(null);
    setNote('');
  };

  const statusColor = {
    Stable: 'var(--teal)',
    'Needs Attention': 'var(--amber)',
    Critical: 'var(--danger)'
  };

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      {/* Header */}
      <div className="card mb-3" style={{ borderLeft: '3px solid var(--primary)' }}>
        <div className="card-body" style={{ padding: '16px 20px' }}>
          <div className="flex-between">
            <div>
              <div style={{ fontSize: 17, fontWeight: 700, color: 'var(--ink)' }}>
                <i className="ti ti-bolt" style={{ color: 'var(--amber)', marginRight: 8 }} />
                Quick Care Log
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 3 }}>
                Log care activities in under 10 seconds — no forms needed
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {/* Step indicator */}
              {[1, 2, 3].map(s => (
                <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: '50%',
                    background: step >= s ? 'var(--primary)' : 'var(--border)',
                    color: step >= s ? '#fff' : 'var(--ink-muted)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 12, fontWeight: 700, transition: 'all 0.2s'
                  }}>
                    {step > s ? <i className="ti ti-check" style={{ fontSize: 13 }} /> : s}
                  </div>
                  {s < 3 && (
                    <div style={{ width: 24, height: 2, background: step > s ? 'var(--primary)' : 'var(--border)', transition: 'all 0.2s' }} />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Success message */}
      {success && (
        <div style={{
          background: 'var(--teal-bg)', border: '1.5px solid var(--teal)',
          borderRadius: 12, padding: '18px 22px', marginBottom: 20,
          display: 'flex', alignItems: 'center', gap: 12,
          animation: 'fadeIn 0.3s ease'
        }}>
          <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--teal)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <i className="ti ti-check" style={{ fontSize: 22, color: '#fff' }} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--teal)' }}>Care logged successfully</div>
            <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 2 }}>{success}</div>
          </div>
        </div>
      )}

      <div className="grid-2" style={{ gap: 20 }}>
        {/* Main quick log panel */}
        <div style={{ gridColumn: '1 / -1' }}>

          {/* STEP 1: Select Resident */}
          {step === 1 && (
            <div className="card">
              <div className="card-header">
                <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <i className="ti ti-user-search" style={{ color: 'var(--primary)' }} />
                  Step 1 — Select Resident
                </span>
                <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                  {residents.length} residents
                </span>
              </div>
              <div className="card-body">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
                  {residents.map(r => (
                    <button
                      key={r._id}
                      onClick={() => handleResidentSelect(r)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 11,
                        padding: '12px 14px',
                        background: 'var(--bg)', border: '1.5px solid var(--border)',
                        borderRadius: 10, cursor: 'pointer',
                        transition: 'all 0.15s', textAlign: 'left',
                        borderLeft: `3px solid ${statusColor[r.status] || 'var(--border)'}`,
                        fontFamily: 'inherit'
                      }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--primary)'; e.currentTarget.style.background = 'var(--primary-light)'; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--bg)'; e.currentTarget.style.borderLeftColor = statusColor[r.status] || 'var(--border)'; }}
                    >
                      {r.photo ? (
                        <img src={r.photo} alt={r.name}
                          style={{ width: 38, height: 38, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                          onError={e => e.target.style.display = 'none'}
                        />
                      ) : (
                        <div style={{ width: 38, height: 38, borderRadius: 8, background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: 'var(--primary)', flexShrink: 0 }}>
                          {r.name.charAt(0)}
                        </div>
                      )}
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.name}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', fontFamily: 'JetBrains Mono, monospace' }}>Room {r.roomNumber}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Select Care Type */}
          {step === 2 && (
            <div className="card">
              <div className="card-header">
                <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {selectedResident?.photo && (
                    <img src={selectedResident.photo} alt={selectedResident.name}
                      style={{ width: 28, height: 28, borderRadius: 6, objectFit: 'cover' }}
                      onError={e => e.target.style.display = 'none'}
                    />
                  )}
                  <i className="ti ti-clipboard-plus" style={{ color: 'var(--primary)' }} />
                  Step 2 — What care did {selectedResident?.name} receive?
                </span>
                <button className="btn btn-ghost btn-sm" onClick={reset}>
                  <i className="ti ti-arrow-left" /> Back
                </button>
              </div>
              <div className="card-body">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
                  {careTypes.map(type => (
                    <button
                      key={type.type}
                      onClick={() => handleTypeSelect(type)}
                      style={{
                        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                        gap: 12, padding: '28px 16px',
                        background: type.bg, border: `2px solid transparent`,
                        borderRadius: 12, cursor: 'pointer',
                        transition: 'all 0.15s', fontFamily: 'inherit'
                      }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = type.color; e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = 'var(--shadow)'; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = 'transparent'; e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = ''; }}
                    >
                      <div style={{
                        width: 56, height: 56, borderRadius: 14,
                        background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                      }}>
                        <i className={`ti ${type.icon}`} style={{ fontSize: 26, color: type.color }} />
                      </div>
                      <span style={{ fontSize: 14, fontWeight: 700, color: type.color }}>{type.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Confirm */}
          {step === 3 && (
            <div className="card">
              <div className="card-header">
                <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <i className="ti ti-check" style={{ color: 'var(--teal)' }} />
                  Step 3 — Confirm and Log
                </span>
                <button className="btn btn-ghost btn-sm" onClick={() => setStep(2)}>
                  <i className="ti ti-arrow-left" /> Back
                </button>
              </div>
              <div className="card-body">
                {/* Summary */}
                <div style={{
                  display: 'flex', gap: 16, alignItems: 'center',
                  background: 'var(--bg)', borderRadius: 12, padding: '18px 20px', marginBottom: 20
                }}>
                  {selectedResident?.photo && (
                    <img src={selectedResident.photo} alt={selectedResident.name}
                      style={{ width: 54, height: 54, borderRadius: 12, objectFit: 'cover', border: '2px solid var(--border)', flexShrink: 0 }}
                      onError={e => e.target.style.display = 'none'}
                    />
                  )}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--ink)' }}>{selectedResident?.name}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', fontFamily: 'JetBrains Mono, monospace' }}>Room {selectedResident?.roomNumber}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: selectedType?.bg, padding: '10px 16px', borderRadius: 10 }}>
                    <i className={`ti ${selectedType?.icon}`} style={{ fontSize: 22, color: selectedType?.color }} />
                    <span style={{ fontWeight: 700, fontSize: 15, color: selectedType?.color }}>{selectedType?.label}</span>
                  </div>
                </div>

                {/* Note */}
                <div className="form-group">
                  <label className="form-label">
                    Note <span style={{ fontWeight: 400, color: 'var(--ink-muted)' }}>(pre-filled — edit if needed)</span>
                  </label>
                  <textarea
                    className="form-control"
                    rows={3}
                    value={note}
                    onChange={e => setNote(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    className="btn btn-primary"
                    style={{ flex: 1, justifyContent: 'center', padding: '13px' }}
                    onClick={handleSubmit}
                    disabled={saving || !note.trim()}
                  >
                    {saving ? (
                      <><i className="ti ti-loader" style={{ animation: 'spin 0.65s linear infinite' }} /> Logging...</>
                    ) : (
                      <><i className="ti ti-bolt" /> Log Care Now</>
                    )}
                  </button>
                  <button className="btn btn-ghost" onClick={reset}>Cancel</button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Recent logs sidebar */}
        {recentLogs.length > 0 && (
          <div style={{ gridColumn: '1 / -1' }}>
            <div className="card">
              <div className="card-header">
                <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <i className="ti ti-history" style={{ color: 'var(--primary)' }} />
                  Logged This Session
                </span>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {recentLogs.map((log, i) => (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'center', gap: 14,
                    padding: '12px 20px',
                    borderBottom: i < recentLogs.length - 1 ? '1px solid var(--border-soft)' : 'none'
                  }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: 9,
                      background: log.type.bg,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <i className={`ti ${log.type.icon}`} style={{ fontSize: 17, color: log.type.color }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{log.resident} — {log.type.label}</div>
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{log.note}</div>
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-faint)', fontFamily: 'JetBrains Mono, monospace' }}>
                      {log.time.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <span className="badge badge-green">
                      <i className="ti ti-check" style={{ fontSize: 11 }} /> Logged
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}