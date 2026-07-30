import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getResidents, createResident, deleteResident } from '../api';
import { useAuth } from '../context/AuthContext';

const statusBadge = { Stable: 'badge-green', 'Needs Attention': 'badge-yellow', Critical: 'badge-red' };
const statusDot = { Stable: 'var(--teal)', 'Needs Attention': 'var(--amber)', Critical: 'var(--danger)' };

const emptyForm = {
  name: '', dateOfBirth: '', roomNumber: '', allergies: '', medicalConditions: '',
  dietaryRequirements: 'Standard', mobilityStatus: 'Independent', status: 'Stable',
  notes: '', photo: '',
  emergencyContact: { name: '', phone: '', relationship: '' }
};

export default function ResidentsPage() {
  const [residents, setResidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin' || user?.role === 'manager';

  useEffect(() => {
    getResidents().then(r => setResidents(r.data)).finally(() => setLoading(false));
  }, []);

  const filtered = residents.filter(r => {
    const matchSearch = r.name.toLowerCase().includes(search.toLowerCase()) || r.roomNumber.includes(search);
    const matchStatus = !statusFilter || r.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const handleChange = e => {
    const { name, value } = e.target;
    if (name.startsWith('ec_')) {
      const field = name.replace('ec_', '');
      setForm(f => ({ ...f, emergencyContact: { ...f.emergencyContact, [field]: value } }));
    } else {
      setForm(f => ({ ...f, [name]: value }));
    }
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        allergies: form.allergies ? form.allergies.split(',').map(s => s.trim()) : [],
        medicalConditions: form.medicalConditions ? form.medicalConditions.split(',').map(s => s.trim()) : [],
      };
      const res = await createResident(payload);
      setResidents(r => [...r, res.data]);
      setShowModal(false);
      setForm(emptyForm);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add resident');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Remove ${name} from active residents?`)) return;
    await deleteResident(id);
    setResidents(r => r.filter(x => x._id !== id));
  };

  const getAge = dob => dob
    ? Math.floor((new Date() - new Date(dob)) / (365.25 * 24 * 60 * 60 * 1000))
    : '?';

  return (
    <div>
      {/* Toolbar */}
      <div className="flex-between mb-3">
        <div className="flex gap-2">
          <div style={{ position: 'relative' }}>
            <i className="ti ti-search" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)', fontSize: 15 }} />
            <input
              className="form-control"
              style={{ paddingLeft: 34, width: 240 }}
              placeholder="Search by name or room..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select className="form-control" style={{ width: 160 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="Stable">Stable</option>
            <option value="Needs Attention">Needs Attention</option>
            <option value="Critical">Critical</option>
          </select>
        </div>
        <div className="flex gap-2" style={{ alignItems: 'center' }}>
          <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>{filtered.length} resident{filtered.length !== 1 ? 's' : ''}</span>
          {isAdmin && (
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              <i className="ti ti-plus" /> Add Resident
            </button>
          )}
        </div>
      </div>

      {/* Stats row */}
      <div className="flex gap-2 mb-3">
        {[
          { label: 'Stable', color: 'var(--teal)', bg: 'var(--teal-bg)', count: residents.filter(r => r.status === 'Stable').length },
          { label: 'Needs Attention', color: 'var(--amber)', bg: 'var(--amber-bg)', count: residents.filter(r => r.status === 'Needs Attention').length },
          { label: 'Critical', color: 'var(--danger)', bg: 'var(--danger-bg)', count: residents.filter(r => r.status === 'Critical').length },
        ].map(s => (
          <div key={s.label} onClick={() => setStatusFilter(statusFilter === s.label ? '' : s.label)}
            style={{ background: s.bg, border: `1.5px solid ${statusFilter === s.label ? s.color : 'transparent'}`, borderRadius: 8, padding: '8px 14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: s.color, flexShrink: 0 }} />
            <span style={{ fontSize: 12.5, fontWeight: 600, color: s.color }}>{s.count} {s.label}</span>
          </div>
        ))}
      </div>

      {/* Resident Cards Grid */}
      {loading ? (
        <div className="loading-page"><div className="spinner" /></div>
      ) : filtered.length === 0 ? (
        <div className="card"><div className="empty-state"><i className="ti ti-users" /><p>No residents found</p></div></div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {filtered.map(r => (
            <div key={r._id} className="card" style={{ cursor: 'pointer', transition: 'box-shadow 0.15s, transform 0.15s' }}
              onMouseEnter={e => { e.currentTarget.style.boxShadow = 'var(--shadow)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
              onMouseLeave={e => { e.currentTarget.style.boxShadow = ''; e.currentTarget.style.transform = ''; }}
            >
              {/* Status bar */}
              <div style={{ height: 4, background: statusDot[r.status] || 'var(--border)' }} />

              <div style={{ padding: '18px 18px 14px' }}>
                {/* Header */}
                <div style={{ display: 'flex', gap: 13, marginBottom: 14 }}>
                  {/* Photo */}
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    {r.photo ? (
                      <img
                        src={r.photo}
                        alt={r.name}
                        style={{ width: 60, height: 60, borderRadius: 12, objectFit: 'cover', border: '2px solid var(--border)' }}
                        onError={e => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                      />
                    ) : null}
                    <div style={{
                      width: 60, height: 60, borderRadius: 12,
                      background: 'var(--primary-light)',
                      display: r.photo ? 'none' : 'flex',
                      alignItems: 'center', justifyContent: 'center',
                      fontSize: 22, fontWeight: 700, color: 'var(--primary)'
                    }}>
                      {r.name.charAt(0)}
                    </div>
                    {/* Online dot = status */}
                    <div style={{
                      position: 'absolute', bottom: 2, right: 2,
                      width: 12, height: 12, borderRadius: '50%',
                      background: statusDot[r.status],
                      border: '2px solid white'
                    }} />
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                      <span className="mono">Room {r.roomNumber}</span> · Age {getAge(r.dateOfBirth)}
                    </div>
                    <span className={`badge ${statusBadge[r.status] || 'badge-gray'}`} style={{ marginTop: 6 }}>{r.status}</span>
                  </div>
                </div>

                {/* Details */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 12px', marginBottom: 14 }}>
                  {[
                    { icon: 'ti-wheelchair', label: r.mobilityStatus },
                    { icon: 'ti-salad', label: r.dietaryRequirements },
                    { icon: 'ti-pill', label: r.allergies?.length ? r.allergies.join(', ') : 'No allergies' },
                    { icon: 'ti-stethoscope', label: r.medicalConditions?.length ? r.medicalConditions[0] + (r.medicalConditions.length > 1 ? ` +${r.medicalConditions.length - 1}` : '') : 'None' },
                  ].map((item, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <i className={`ti ${item.icon}`} style={{ fontSize: 13, color: 'var(--ink-muted)', flexShrink: 0 }} />
                      <span style={{ fontSize: 11.5, color: 'var(--ink-mid)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: 8, borderTop: '1px solid var(--border-soft)', paddingTop: 12 }}>
                  <button className="btn btn-outline btn-sm" style={{ flex: 1, justifyContent: 'center' }} onClick={() => navigate(`/residents/${r._id}`)}>
                    <i className="ti ti-eye" /> View Profile
                  </button>
                  {isAdmin && (
                    <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(r._id, r.name)}>
                      <i className="ti ti-trash" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Resident Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span><i className="ti ti-user-plus" style={{ marginRight: 8, color: 'var(--primary)' }} />Add New Resident</span>
              <button className="modal-close" onClick={() => setShowModal(false)}><i className="ti ti-x" /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Full Name *</label>
                    <input className="form-control" name="name" value={form.name} onChange={handleChange} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth *</label>
                    <input className="form-control" type="date" name="dateOfBirth" value={form.dateOfBirth} onChange={handleChange} required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Room Number *</label>
                    <input className="form-control" name="roomNumber" value={form.roomNumber} onChange={handleChange} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-control" name="status" value={form.status} onChange={handleChange}>
                      <option>Stable</option><option>Needs Attention</option><option>Critical</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Photo URL (optional)</label>
                  <input className="form-control" name="photo" value={form.photo} onChange={handleChange} placeholder="https://example.com/photo.jpg" />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Mobility Status</label>
                    <select className="form-control" name="mobilityStatus" value={form.mobilityStatus} onChange={handleChange}>
                      <option>Independent</option><option>Needs Assistance</option><option>Wheelchair</option><option>Bedbound</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Dietary Requirements</label>
                    <select className="form-control" name="dietaryRequirements" value={form.dietaryRequirements} onChange={handleChange}>
                      <option>Standard</option><option>Diabetic</option><option>Soft Food</option><option>Low Sodium</option><option>Vegetarian</option><option>Halal</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Allergies (comma separated)</label>
                  <input className="form-control" name="allergies" value={form.allergies} onChange={handleChange} placeholder="e.g. Penicillin, Aspirin" />
                </div>
                <div className="form-group">
                  <label className="form-label">Medical Conditions (comma separated)</label>
                  <input className="form-control" name="medicalConditions" value={form.medicalConditions} onChange={handleChange} placeholder="e.g. Diabetes, Hypertension" />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-control" name="notes" value={form.notes} onChange={handleChange} rows={2} />
                </div>
                <p style={{ fontWeight: 700, fontSize: 11.5, marginBottom: 10, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Emergency Contact</p>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Contact Name</label>
                    <input className="form-control" name="ec_name" value={form.emergencyContact.name} onChange={handleChange} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-control" name="ec_phone" value={form.emergencyContact.phone} onChange={handleChange} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Relationship</label>
                  <input className="form-control" name="ec_relationship" value={form.emergencyContact.relationship} onChange={handleChange} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? <><i className="ti ti-loader" /> Saving...</> : <><i className="ti ti-check" /> Add Resident</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}