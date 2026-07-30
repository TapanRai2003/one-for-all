import React, { useEffect, useState } from 'react';
import { getResidents, getCareRecords, createCareRecord } from '../api';

export default function KitchenPage() {
  const [residents, setResidents] = useState([]);
  const [mealRecords, setMealRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    residentId: '', mealType: 'Breakfast', mealConsumed: '',
    dietaryIntakePercentage: 100, fluidIntakeMl: 200,
    notes: '', status: 'completed'
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([getResidents(), getCareRecords({ type: 'meal' })])
      .then(([r, cr]) => { setResidents(r.data); setMealRecords(cr.data); })
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await createCareRecord({
        residentId: form.residentId,
        type: 'meal',
        notes: `${form.mealType}: ${form.mealConsumed}`,
        mealConsumed: form.mealConsumed,
        dietaryIntakePercentage: parseInt(form.dietaryIntakePercentage),
        fluidIntakeMl: parseInt(form.fluidIntakeMl),
        status: 'completed'
      });
      setMealRecords(m => [res.data, ...m]);
      setShowModal(false);
      setForm({ residentId: '', mealType: 'Breakfast', mealConsumed: '', dietaryIntakePercentage: 100, fluidIntakeMl: 200, notes: '', status: 'completed' });
    } catch (err) {
      alert('Failed to log meal');
    } finally {
      setSaving(false);
    }
  };

  const intakeColor = (pct) => pct >= 75 ? 'var(--teal)' : pct >= 50 ? 'var(--amber)' : 'var(--danger)';

  return (
    <div>
      {/* Dietary requirements overview */}
      <div className="card mb-3">
        <div className="card-header">
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <i className="ti ti-tools-kitchen-2" style={{ color: 'var(--amber)' }} />
            Resident Dietary Requirements
          </span>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
            {residents.map(r => (
              <div key={r._id} style={{
                display: 'flex', gap: 10, alignItems: 'center',
                padding: '10px 12px', background: 'var(--bg)',
                borderRadius: 9, borderLeft: '3px solid var(--amber)'
              }}>
                {r.photo && (
                  <img src={r.photo} alt={r.name}
                    style={{ width: 32, height: 32, borderRadius: 7, objectFit: 'cover', flexShrink: 0 }}
                    onError={e => e.target.style.display = 'none'}
                  />
                )}
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.name}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                    <span className="mono">Room {r.roomNumber}</span>
                  </div>
                  <span className="badge badge-yellow" style={{ fontSize: 11, marginTop: 3 }}>
                    <i className="ti ti-salad" style={{ fontSize: 10 }} /> {r.dietaryRequirements}
                  </span>
                  {r.allergies?.length > 0 && (
                    <div style={{ fontSize: 11, color: 'var(--danger)', marginTop: 2, fontWeight: 600 }}>
                      ⚠️ {r.allergies.join(', ')}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Meal log */}
      <div className="flex-between mb-3">
        <span style={{ fontSize: 13, color: 'var(--ink-muted)' }}>{mealRecords.length} meal records</span>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <i className="ti ti-plus" /> Log Meal
        </button>
      </div>

      <div className="card">
        {loading ? (
          <div className="card-body"><div className="spinner" /></div>
        ) : mealRecords.length === 0 ? (
          <div className="empty-state"><i className="ti ti-salad" /><p>No meal records yet</p></div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr><th>Resident</th><th>Meal</th><th>Intake</th><th>Fluid</th><th>Recorded By</th><th>Time</th></tr>
              </thead>
              <tbody>
                {mealRecords.map(r => (
                  <tr key={r._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{r.residentId?.name}</div>
                      <div className="mono" style={{ fontSize: 11.5 }}>Room {r.residentId?.roomNumber}</div>
                    </td>
                    <td style={{ fontSize: 13 }}>{r.mealConsumed || r.notes}</td>
                    <td>
                      {r.dietaryIntakePercentage != null ? (
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ flex: 1, height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden', minWidth: 60 }}>
                              <div style={{ width: `${r.dietaryIntakePercentage}%`, height: '100%', background: intakeColor(r.dietaryIntakePercentage), borderRadius: 3 }} />
                            </div>
                            <span style={{ fontSize: 12, fontWeight: 700, color: intakeColor(r.dietaryIntakePercentage) }}>
                              {r.dietaryIntakePercentage}%
                            </span>
                          </div>
                        </div>
                      ) : '—'}
                    </td>
                    <td>{r.fluidIntakeMl ? `${r.fluidIntakeMl}ml` : '—'}</td>
                    <td style={{ fontSize: 12 }}>{r.staffId?.name}</td>
                    <td className="mono" style={{ fontSize: 12 }}>
                      {new Date(r.timestamp).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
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
              <span><i className="ti ti-salad" style={{ marginRight: 8, color: 'var(--amber)' }} />Log Meal</span>
              <button className="modal-close" onClick={() => setShowModal(false)}><i className="ti ti-x" /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Resident *</label>
                  <select className="form-control" value={form.residentId}
                    onChange={e => setForm(f => ({ ...f, residentId: e.target.value }))} required>
                    <option value="">Select resident...</option>
                    {residents.map(r => (
                      <option key={r._id} value={r._id}>
                        {r.name} — Room {r.roomNumber} ({r.dietaryRequirements})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Meal Type</label>
                    <select className="form-control" value={form.mealType}
                      onChange={e => setForm(f => ({ ...f, mealType: e.target.value }))}>
                      <option>Breakfast</option>
                      <option>Morning Snack</option>
                      <option>Lunch</option>
                      <option>Afternoon Snack</option>
                      <option>Dinner</option>
                      <option>Evening Snack</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Dietary Intake %</label>
                    <input className="form-control" type="number" min="0" max="100"
                      value={form.dietaryIntakePercentage}
                      onChange={e => setForm(f => ({ ...f, dietaryIntakePercentage: e.target.value }))} />
                    <p style={{ fontSize: 11.5, marginTop: 3, color: intakeColor(form.dietaryIntakePercentage), fontWeight: 600 }}>
                      {form.dietaryIntakePercentage >= 75 ? 'Good intake' : form.dietaryIntakePercentage >= 50 ? 'Moderate intake' : 'Poor intake — flag for review'}
                    </p>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Meal Description *</label>
                  <input className="form-control" value={form.mealConsumed}
                    onChange={e => setForm(f => ({ ...f, mealConsumed: e.target.value }))}
                    placeholder="e.g. Chicken soup, bread roll, orange juice" required />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Fluid Intake (ml)</label>
                    <input className="form-control" type="number"
                      value={form.fluidIntakeMl}
                      onChange={e => setForm(f => ({ ...f, fluidIntakeMl: e.target.value }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Additional Notes</label>
                  <textarea className="form-control" rows={2} value={form.notes}
                    onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                    placeholder="Any observations about the resident during the meal..." />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : <><i className="ti ti-check" /> Log Meal</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}