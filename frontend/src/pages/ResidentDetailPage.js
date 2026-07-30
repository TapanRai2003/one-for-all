import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getResident, getCareRecords, updateResident, getNotes, createNote, deleteNote } from '../api';
import WellbeingWidget from '../components/WellbeingWidget';
import { useAuth } from '../context/AuthContext';

const statusBadge = { Stable: 'badge-green', 'Needs Attention': 'badge-yellow', Critical: 'badge-red' };
const statusColor = { Stable: 'var(--teal)', 'Needs Attention': 'var(--amber)', Critical: 'var(--danger)' };
const typeIcon = {
  medication: 'ti-pill', meal: 'ti-salad', activity: 'ti-run',
  incident: 'ti-alert-triangle', observation: 'ti-eye', personal_care: 'ti-heart'
};
const typeLabel = {
  medication: 'Medication', meal: 'Meal', activity: 'Activity',
  incident: 'Incident', observation: 'Observation', personal_care: 'Personal Care'
};

export default function ResidentDetailPage() {
  const { id } = useParams();
  const [resident, setResident] = useState(null);
  const [records, setRecords] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editStatus, setEditStatus] = useState(false);
  const [status, setStatus] = useState('');
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [noteForm, setNoteForm] = useState({
    noteType: 'general', content: '', mood: 'N/A', painLevel: 0, tags: ''
  });
  const [savingNote, setSavingNote] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin' || user?.role === 'manager';

  useEffect(() => {
    Promise.all([
      getResident(id),
      getCareRecords({ residentId: id }),
      getNotes(id)
    ])
      .then(([r, cr, n]) => {
        setResident(r.data);
        setStatus(r.data.status);
        setRecords(cr.data);
        setNotes(n.data);
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleStatusSave = async () => {
    const res = await updateResident(id, { status });
    setResident(res.data);
    setEditStatus(false);
  };

  const handleNoteSubmit = async e => {
    e.preventDefault();
    setSavingNote(true);
    try {
      const payload = {
        residentId: id,
        ...noteForm,
        tags: noteForm.tags ? noteForm.tags.split(',').map(t => t.trim()) : [],
        painLevel: parseInt(noteForm.painLevel)
      };
      const res = await createNote(payload);
      setNotes(n => [res.data, ...n]);
      setShowNoteModal(false);
      setNoteForm({ noteType: 'general', content: '', mood: 'N/A', painLevel: 0, tags: '' });
    } catch (err) {
      alert('Failed to save note');
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (noteId) => {
    if (!window.confirm('Delete this note?')) return;
    await deleteNote(noteId);
    setNotes(n => n.filter(x => x._id !== noteId));
  };

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;
  if (!resident) return <div><p>Resident not found.</p></div>;

  const age = resident.dateOfBirth
    ? Math.floor((new Date() - new Date(resident.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000))
    : '—';

  return (
    <div>
      {/* Back button */}
      <button className="btn btn-ghost btn-sm mb-3" onClick={() => navigate('/residents')}>
        <i className="ti ti-arrow-left" /> Back to Residents
      </button>

      <div className="flex gap-2 mb-3">
        <button className="btn btn-ghost btn-sm" onClick={() => navigate('/residents')}>
          <i className="ti ti-arrow-left" /> Back to Residents
        </button>
        <button className="btn btn-outline btn-sm" onClick={() => navigate(`/residents/${id}/analytics`)}>
          <i className="ti ti-chart-bar" /> View Analytics
        </button>
      </div>

      {/* ── Profile Header Banner ── */}
      <div className="card mb-3">
        <div style={{ height: 6, background: statusColor[resident.status] || 'var(--border)', borderRadius: '10px 10px 0 0' }} />
        <div style={{ padding: '24px', display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>

          {/* Photo */}
          <div style={{ position: 'relative', flexShrink: 0 }}>
            {resident.photo ? (
              <img
                src={resident.photo}
                alt={resident.name}
                style={{ width: 100, height: 100, borderRadius: 16, objectFit: 'cover', border: '3px solid var(--border)' }}
                onError={e => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
              />
            ) : null}
            <div style={{
              width: 100, height: 100, borderRadius: 16,
              background: 'var(--primary-light)',
              display: resident.photo ? 'none' : 'flex',
              alignItems: 'center', justifyContent: 'center',
              fontSize: 36, fontWeight: 800, color: 'var(--primary)',
              border: '3px solid var(--border)'
            }}>
              {resident.name.charAt(0)}
            </div>
            <div style={{
              position: 'absolute', bottom: 4, right: 4,
              width: 16, height: 16, borderRadius: '50%',
              background: statusColor[resident.status],
              border: '3px solid white'
            }} />
          </div>

          {/* Name + info */}
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--ink)', letterSpacing: '-0.01em' }}>
                  {resident.name}
                </h1>
                <p style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 4 }}>
                  <span className="mono">Room {resident.roomNumber}</span>
                  <span style={{ margin: '0 8px', color: 'var(--border)' }}>|</span>
                  Age {age}
                  <span style={{ margin: '0 8px', color: 'var(--border)' }}>|</span>
                  Admitted {new Date(resident.admissionDate).toLocaleDateString('en-GB')}
                </p>
              </div>

              {/* Status editor */}
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {editStatus ? (
                  <>
                    <select
                      className="form-control"
                      value={status}
                      onChange={e => setStatus(e.target.value)}
                      style={{ width: 180 }}
                    >
                      <option>Stable</option>
                      <option>Needs Attention</option>
                      <option>Critical</option>
                    </select>
                    <button className="btn btn-primary btn-sm" onClick={handleStatusSave}>
                      <i className="ti ti-check" /> Save
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => setEditStatus(false)}>
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <span className={`badge ${statusBadge[resident.status] || 'badge-gray'}`}
                      style={{ fontSize: 13, padding: '5px 12px' }}>
                      {resident.status}
                    </span>
                    {isAdmin && (
                      <button className="btn btn-ghost btn-sm" onClick={() => setEditStatus(true)}>
                        <i className="ti ti-edit" /> Edit Status
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Quick tags */}
            <div className="flex gap-2 mt-2" style={{ flexWrap: 'wrap' }}>
              <span className="badge badge-blue">
                <i className="ti ti-wheelchair" style={{ fontSize: 12 }} /> {resident.mobilityStatus}
              </span>
              <span className="badge badge-gray">
                <i className="ti ti-salad" style={{ fontSize: 12 }} /> {resident.dietaryRequirements}
              </span>
              {resident.allergies?.length > 0 && (
                <span className="badge badge-yellow">
                  <i className="ti ti-alert-triangle" style={{ fontSize: 12 }} /> {resident.allergies.join(', ')}
                </span>
              )}
              {resident.medicalConditions?.slice(0, 2).map(c => (
                <span key={c} className="badge badge-gray">{c}</span>
              ))}
              {resident.medicalConditions?.length > 2 && (
                <span className="badge badge-gray">+{resident.medicalConditions.length - 2} more</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Row 1: Medical Info + Emergency Contact + Stats ── */}
      <div className="grid-2 mb-3">

        {/* Medical Information */}
        <div className="card">
          <div className="card-header">
            <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <i className="ti ti-stethoscope" style={{ color: 'var(--primary)' }} />
              Medical Information
            </span>
          </div>
          <div className="card-body">
            <table style={{ width: '100%', fontSize: 13 }}>
              <tbody>
                {[
                  ['Date of Birth', new Date(resident.dateOfBirth).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })],
                  ['Medical Conditions', resident.medicalConditions?.join(', ') || 'None recorded'],
                  ['Allergies', resident.allergies?.join(', ') || 'No known allergies'],
                  ['Dietary Requirements', resident.dietaryRequirements],
                  ['Mobility', resident.mobilityStatus],
                ].map(([k, v]) => (
                  <tr key={k} style={{ borderBottom: '1px solid var(--border-soft)' }}>
                    <td style={{ padding: '9px 0', color: 'var(--ink-muted)', width: 160, fontWeight: 500, verticalAlign: 'top' }}>{k}</td>
                    <td style={{ padding: '9px 0', color: 'var(--ink)', fontWeight: 500 }}>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {resident.notes && (
              <div style={{
                background: 'var(--bg)', borderRadius: 8,
                padding: '10px 12px', fontSize: 13, marginTop: 14,
                borderLeft: '3px solid var(--primary-light)'
              }}>
                <span style={{ fontWeight: 600, color: 'var(--ink-muted)', fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Care Notes
                </span>
                <p style={{ marginTop: 4, color: 'var(--ink)', lineHeight: 1.6 }}>{resident.notes}</p>
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Emergency Contact */}
          <div className="card">
            <div className="card-header">
              <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <i className="ti ti-phone-call" style={{ color: 'var(--danger)' }} />
                Emergency Contact
              </span>
            </div>
            <div className="card-body">
              {resident.emergencyContact?.name ? (
                <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                  <div style={{
                    width: 44, height: 44, borderRadius: '50%',
                    background: 'var(--danger-bg)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 18, flexShrink: 0
                  }}>
                    <i className="ti ti-user" style={{ color: 'var(--danger)' }} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{resident.emergencyContact.name}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>{resident.emergencyContact.relationship}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--primary)', fontFamily: 'JetBrains Mono, monospace', marginTop: 2 }}>
                      {resident.emergencyContact.phone}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-muted">No emergency contact on file.</p>
              )}
            </div>
          </div>

          {/* Activity Summary */}
          <div className="card">
            <div className="card-header">
              <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <i className="ti ti-chart-bar" style={{ color: 'var(--primary)' }} />
                Activity Summary
              </span>
            </div>
            <div className="card-body">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10 }}>
                {[
                  { icon: 'ti-clipboard-list', value: records.length, label: 'Total Records', color: 'var(--primary)', bg: 'var(--primary-light)' },
                  { icon: 'ti-alert-triangle', value: records.filter(r => r.type === 'incident').length, label: 'Incidents', color: 'var(--danger)', bg: 'var(--danger-bg)' },
                  { icon: 'ti-pill', value: records.filter(r => r.type === 'medication').length, label: 'Medications', color: 'var(--teal)', bg: 'var(--teal-bg)' },
                  { icon: 'ti-salad', value: records.filter(r => r.type === 'meal').length, label: 'Meals', color: 'var(--amber)', bg: 'var(--amber-bg)' },
                  { icon: 'ti-eye', value: records.filter(r => r.type === 'observation').length, label: 'Observations', color: '#7B5EA7', bg: '#F0EBF7' },
                  { icon: 'ti-notes', value: notes.length, label: 'Clinical Notes', color: 'var(--primary)', bg: 'var(--primary-light)' },
                ].map(s => (
                  <div key={s.label} style={{ textAlign: 'center', padding: '10px 6px', background: s.bg, borderRadius: 8 }}>
                    <i className={`ti ${s.icon}`} style={{ fontSize: 16, color: s.color, display: 'block', marginBottom: 5 }} />
                    <div style={{ fontSize: 20, fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.value}</div>
                    <div style={{ fontSize: 10.5, color: s.color, marginTop: 3, fontWeight: 500 }}>{s.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      
      {/* Wellbeing Score */}
       <div className="mb-3">
        <WellbeingWidget residentId={id} residentName={resident.name} />
       </div>

      {/* ── Care Record History ── */}
      <div className="card mb-3">
        <div className="card-header">
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <i className="ti ti-history" style={{ color: 'var(--primary)' }} />
            Care Record History
          </span>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/care-records')}>
            <i className="ti ti-plus" /> Add Record
          </button>
        </div>
        <div className="card-body" style={{ padding: '12px 20px' }}>
          {records.length === 0 ? (
            <div className="empty-state">
              <i className="ti ti-clipboard-list" />
              <p>No care records yet</p>
            </div>
          ) : (
            <ul className="timeline">
              {records.map(r => (
                <li key={r._id} className="timeline-item">
                  <div className={`timeline-dot ${r.type}`}>
                    <i className={`ti ${typeIcon[r.type] || 'ti-clipboard'}`} />
                  </div>
                  <div className="timeline-content">
                    <div className="timeline-title">{typeLabel[r.type] || r.type}</div>
                    <div className="timeline-sub">{r.notes}</div>
                    {r.medicationAdministered && (
                      <div className="timeline-sub">
                        <i className="ti ti-pill" style={{ fontSize: 11 }} /> {r.medicationAdministered}
                      </div>
                    )}
                    {r.mealConsumed && (
                      <div className="timeline-sub">
                        <i className="ti ti-salad" style={{ fontSize: 11 }} /> {r.mealConsumed}
                      </div>
                    )}
                    {r.activityPerformed && (
                      <div className="timeline-sub">
                        <i className="ti ti-run" style={{ fontSize: 11 }} /> {r.activityPerformed}
                      </div>
                    )}
                    {r.dailyAssessment && (
                      <div className="timeline-sub">
                        <i className="ti ti-notes" style={{ fontSize: 11 }} /> {r.dailyAssessment}
                      </div>
                    )}
                    <div className="timeline-time">
                      By {r.staffId?.name} · {new Date(r.timestamp).toLocaleString('en-GB')}
                    </div>
                  </div>
                  <span className={`badge ${r.status === 'completed' ? 'badge-green' : r.status === 'pending' ? 'badge-yellow' : 'badge-red'}`}>
                    {r.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* ── Clinical Notes Journal ── */}
      <div className="card">
        <div className="card-header">
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <i className="ti ti-notes" style={{ color: 'var(--primary)' }} />
            Clinical Notes Journal
            <span style={{ fontSize: 11.5, color: 'var(--ink-muted)', fontWeight: 400 }}>
              — unstructured observations &amp; free-text notes
            </span>
          </span>
          <button className="btn btn-primary btn-sm" onClick={() => setShowNoteModal(true)}>
            <i className="ti ti-plus" /> Add Note
          </button>
        </div>
        <div className="card-body">
          {notes.length === 0 ? (
            <div className="empty-state">
              <i className="ti ti-notes" />
              <p>No clinical notes yet — add free-text observations, behaviour notes, or family visit summaries</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {notes.map(note => (
                <div key={note._id} style={{
                  background: 'var(--bg)', borderRadius: 10,
                  padding: '14px 16px',
                  borderLeft: '3px solid var(--primary-light)',
                  position: 'relative'
                }}>
                  {/* Note header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                      <span className="badge badge-blue" style={{ textTransform: 'capitalize' }}>
                        {note.noteType.replace('_', ' ')}
                      </span>
                      {note.mood !== 'N/A' && (
                        <span className="badge badge-gray">
                          <i className="ti ti-mood-happy" style={{ fontSize: 11 }} /> {note.mood}
                        </span>
                      )}
                      {note.painLevel > 0 && (
                        <span className={`badge ${note.painLevel >= 7 ? 'badge-red' : note.painLevel >= 4 ? 'badge-yellow' : 'badge-green'}`}>
                          <i className="ti ti-activity-heartbeat" style={{ fontSize: 11 }} /> Pain: {note.painLevel}/10
                        </span>
                      )}
                      {note.tags?.map(tag => (
                        <span key={tag} className="badge badge-gray">#{tag}</span>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                      <span style={{ fontSize: 11, color: 'var(--ink-faint)', fontFamily: 'JetBrains Mono, monospace' }}>
                        {new Date(note.timestamp).toLocaleString('en-GB')}
                      </span>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleDeleteNote(note._id)}
                        style={{ padding: '3px 7px' }}
                      >
                        <i className="ti ti-trash" style={{ fontSize: 13 }} />
                      </button>
                    </div>
                  </div>

                  {/* Note content */}
                  <p style={{ fontSize: 13.5, color: 'var(--ink)', lineHeight: 1.75, marginBottom: 8 }}>
                    {note.content}
                  </p>

                  {/* Author */}
                  <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <i className="ti ti-user-circle" style={{ fontSize: 13 }} />
                    {note.staffId?.name}
                    <span style={{ color: 'var(--border)' }}>·</span>
                    <span style={{ textTransform: 'capitalize' }}>{note.staffId?.role?.replace('_', ' ')}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Add Note Modal ── */}
      {showNoteModal && (
        <div className="modal-overlay" onClick={() => setShowNoteModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span>
                <i className="ti ti-notes" style={{ marginRight: 8, color: 'var(--primary)' }} />
                Add Clinical Note
              </span>
              <button className="modal-close" onClick={() => setShowNoteModal(false)}>
                <i className="ti ti-x" />
              </button>
            </div>
            <form onSubmit={handleNoteSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Note Type</label>
                    <select
                      className="form-control"
                      value={noteForm.noteType}
                      onChange={e => setNoteForm(f => ({ ...f, noteType: e.target.value }))}
                    >
                      <option value="general">General</option>
                      <option value="observation">Observation</option>
                      <option value="behaviour">Behaviour</option>
                      <option value="family_visit">Family Visit</option>
                      <option value="medical">Medical</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Resident Mood</label>
                    <select
                      className="form-control"
                      value={noteForm.mood}
                      onChange={e => setNoteForm(f => ({ ...f, mood: e.target.value }))}
                    >
                      <option>N/A</option>
                      <option>Happy</option>
                      <option>Calm</option>
                      <option>Anxious</option>
                      <option>Agitated</option>
                      <option>Confused</option>
                      <option>Unresponsive</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Clinical Note *</label>
                  <textarea
                    className="form-control"
                    rows={5}
                    required
                    placeholder="Write your free-text clinical observation here. Include any relevant details about the resident's condition, behaviour, interactions, or concerns. This is unstructured — write as much detail as needed..."
                    value={noteForm.content}
                    onChange={e => setNoteForm(f => ({ ...f, content: e.target.value }))}
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Pain Level (0 = none, 10 = severe)</label>
                    <input
                      className="form-control"
                      type="number"
                      min="0" max="10"
                      value={noteForm.painLevel}
                      onChange={e => setNoteForm(f => ({ ...f, painLevel: e.target.value }))}
                    />
                    <p style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 5 }}>
                      Current: {noteForm.painLevel}/10
                      {noteForm.painLevel >= 7 ? ' 🔴 Severe' : noteForm.painLevel >= 4 ? ' 🟡 Moderate' : noteForm.painLevel > 0 ? ' 🟢 Mild' : ''}
                    </p>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Tags (comma separated)</label>
                    <input
                      className="form-control"
                      placeholder="e.g. fall-risk, agitation, family"
                      value={noteForm.tags}
                      onChange={e => setNoteForm(f => ({ ...f, tags: e.target.value }))}
                    />
                    <p style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 5 }}>
                      Tags help filter and search notes later
                    </p>
                  </div>
                </div>

                <div style={{
                  background: 'var(--primary-light)', borderRadius: 8,
                  padding: '10px 14px', fontSize: 12.5, color: 'var(--primary)'
                }}>
                  <i className="ti ti-info-circle" style={{ marginRight: 6 }} />
                  This note will be timestamped and attributed to your account automatically.
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowNoteModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingNote}>
                  {savingNote
                    ? <><i className="ti ti-loader" style={{ animation: 'spin 0.65s linear infinite' }} /> Saving...</>
                    : <><i className="ti ti-check" /> Save Note</>
                  }
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}