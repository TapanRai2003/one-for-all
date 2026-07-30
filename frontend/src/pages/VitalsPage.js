import React, { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { getResidents, getVitals, recordVitals } from '../api';

const emptyForm = {
  residentId: '',
  bloodPressureSystolic: '',
  bloodPressureDiastolic: '',
  heartRate: '',
  oxygenSaturation: '',
  temperature: '',
  respiratoryRate: '',
  weight: '',
  bloodGlucose: '',
  painLevel: 0,
  notes: ''
};

const vitalRanges = {
  bloodPressureSystolic: { low: 90, high: 140, unit: 'mmHg', label: 'Systolic BP' },
  bloodPressureDiastolic: { low: 60, high: 90, unit: 'mmHg', label: 'Diastolic BP' },
  heartRate: { low: 60, high: 100, unit: 'bpm', label: 'Heart Rate' },
  oxygenSaturation: { low: 95, high: 100, unit: '%', label: 'SpO2' },
  temperature: { low: 36.1, high: 37.2, unit: '°C', label: 'Temperature' },
  respiratoryRate: { low: 12, high: 20, unit: '/min', label: 'Resp. Rate' },
  bloodGlucose: { low: 4, high: 8, unit: 'mmol/L', label: 'Blood Glucose' }
};

const getVitalStatus = (key, value) => {
  const range = vitalRanges[key];
  if (!range || !value) return 'normal';
  if (value < range.low || value > range.high) return 'abnormal';
  return 'normal';
};

export default function VitalsPage() {
  const [residents, setResidents] = useState([]);
  const [selectedResident, setSelectedResident] = useState('');
  const [vitals, setVitals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getResidents().then(r => {
      setResidents(r.data);
      if (r.data.length > 0) setSelectedResident(r.data[0]._id);
    });
  }, []);

  useEffect(() => {
    if (!selectedResident) return;
    setLoading(true);
    getVitals(selectedResident)
      .then(r => setVitals(r.data))
      .finally(() => setLoading(false));
  }, [selectedResident]);

  const currentResident = residents.find(r => r._id === selectedResident);
  const latest = vitals[0];

  const handleSubmit = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, residentId: selectedResident };
      Object.keys(payload).forEach(k => {
        if (payload[k] === '') delete payload[k];
      });
      const res = await recordVitals(payload);
      setVitals(v => [res.data, ...v]);
      setShowModal(false);
      setForm(emptyForm);
    } catch (err) {
      alert('Failed to record vitals');
    } finally {
      setSaving(false);
    }
  };

  const chartData = vitals.slice(0, 10).reverse().map(v => ({
    time: new Date(v.timestamp).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
    systolic: v.bloodPressureSystolic,
    diastolic: v.bloodPressureDiastolic,
    heartRate: v.heartRate,
    oxygen: v.oxygenSaturation,
    temperature: v.temperature,
    glucose: v.bloodGlucose
  }));

  return (
    <div>
      {/* Resident selector */}
      <div className="card mb-3">
        <div className="card-body" style={{ padding: '16px 20px' }}>
          <div className="flex-between" style={{ flexWrap: 'wrap', gap: 12 }}>
            <div className="flex gap-3" style={{ alignItems: 'center' }}>
              {currentResident?.photo && (
                <img src={currentResident.photo} alt={currentResident.name}
                  style={{ width: 44, height: 44, borderRadius: 10, objectFit: 'cover', border: '2px solid var(--border)' }}
                  onError={e => e.target.style.display = 'none'}
                />
              )}
              <div>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5 }}>
                  Viewing Vitals for
                </div>
                <select className="form-control" style={{ width: 260, fontWeight: 600 }}
                  value={selectedResident} onChange={e => setSelectedResident(e.target.value)}>
                  {residents.map(r => (
                    <option key={r._id} value={r._id}>{r.name} — Room {r.roomNumber}</option>
                  ))}
                </select>
              </div>
              {currentResident && (
                <div className="flex gap-2">
                  {currentResident.allergies?.length > 0 && (
                    <span className="badge badge-yellow">
                      <i className="ti ti-alert-triangle" style={{ fontSize: 11 }} /> {currentResident.allergies.join(', ')}
                    </span>
                  )}
                  {currentResident.medicalConditions?.slice(0, 1).map(c => (
                    <span key={c} className="badge badge-gray">{c}</span>
                  ))}
                </div>
              )}
            </div>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              <i className="ti ti-plus" /> Record Vitals
            </button>
          </div>
        </div>
      </div>

      {/* Latest vitals overview */}
      {latest && (
        <div className="stat-grid mb-3">
          {[
            { key: 'bloodPressureSystolic', value: latest.bloodPressureSystolic ? `${latest.bloodPressureSystolic}/${latest.bloodPressureDiastolic}` : null, label: 'Blood Pressure', unit: 'mmHg', icon: 'ti-heart-rate-monitor' },
            { key: 'heartRate', value: latest.heartRate, label: 'Heart Rate', unit: 'bpm', icon: 'ti-heart' },
            { key: 'oxygenSaturation', value: latest.oxygenSaturation, label: 'Oxygen Sat.', unit: '%', icon: 'ti-lungs' },
            { key: 'temperature', value: latest.temperature, label: 'Temperature', unit: '°C', icon: 'ti-thermometer' },
            { key: 'bloodGlucose', value: latest.bloodGlucose, label: 'Blood Glucose', unit: 'mmol/L', icon: 'ti-droplet' },
            { key: 'weight', value: latest.weight, label: 'Weight', unit: 'kg', icon: 'ti-scale' },
          ].map(item => {
            const status = item.key === 'bloodPressureSystolic'
              ? getVitalStatus('bloodPressureSystolic', latest.bloodPressureSystolic)
              : getVitalStatus(item.key, item.value);
            const color = status === 'abnormal' ? 'var(--danger)' : 'var(--teal)';
            const bg = status === 'abnormal' ? 'var(--danger-bg)' : 'var(--teal-bg)';
            return (
              <div key={item.key} className={`stat-card ${status === 'abnormal' ? 'red' : 'green'}`}>
                <div className={`stat-icon ${status === 'abnormal' ? 'red' : 'green'}`}>
                  <i className={`ti ${item.icon}`} />
                </div>
                <div>
                  <div className="stat-value" style={{ fontSize: item.value ? 22 : 18, color }}>
                    {item.value || '—'}
                    {item.value && <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--ink-muted)', marginLeft: 3 }}>{item.unit}</span>}
                  </div>
                  <div className="stat-label">{item.label}</div>
                  {status === 'abnormal' && item.value && (
                    <div style={{ fontSize: 10.5, color: 'var(--danger)', fontWeight: 600, marginTop: 2 }}>⚠️ Out of range</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Charts */}
      {chartData.length > 0 && (
        <div className="grid-2 mb-3">
          <div className="card">
            <div className="card-header">
              <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <i className="ti ti-heart-rate-monitor" style={{ color: 'var(--danger)' }} />
                Blood Pressure & Heart Rate
              </span>
            </div>
            <div className="card-body" style={{ height: 200 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-soft)" />
                  <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                  <Line type="monotone" dataKey="systolic" stroke="var(--danger)" strokeWidth={2} name="Systolic" dot={{ r: 3 }} connectNulls />
                  <Line type="monotone" dataKey="diastolic" stroke="var(--amber)" strokeWidth={2} name="Diastolic" dot={{ r: 3 }} connectNulls />
                  <Line type="monotone" dataKey="heartRate" stroke="var(--primary)" strokeWidth={2} name="Heart Rate" dot={{ r: 3 }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <i className="ti ti-droplet" style={{ color: 'var(--primary)' }} />
                Oxygen & Blood Glucose
              </span>
            </div>
            <div className="card-body" style={{ height: 200 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-soft)" />
                  <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                  <Line type="monotone" dataKey="oxygen" stroke="var(--teal)" strokeWidth={2} name="SpO2 %" dot={{ r: 3 }} connectNulls />
                  <Line type="monotone" dataKey="glucose" stroke="var(--amber)" strokeWidth={2} name="Glucose mmol/L" dot={{ r: 3 }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Vitals history table */}
      <div className="card">
        <div className="card-header">
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <i className="ti ti-history" style={{ color: 'var(--primary)' }} />
            Vitals History
          </span>
          <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{vitals.length} records</span>
        </div>
        {loading ? (
          <div className="card-body"><div className="spinner" /></div>
        ) : vitals.length === 0 ? (
          <div className="empty-state">
            <i className="ti ti-heart-rate-monitor" />
            <p>No vitals recorded yet for this resident</p>
            <button className="btn btn-primary mt-2" onClick={() => setShowModal(true)}>
              <i className="ti ti-plus" /> Record First Vitals
            </button>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Date/Time</th>
                  <th>BP (mmHg)</th>
                  <th>Heart Rate</th>
                  <th>SpO2</th>
                  <th>Temp</th>
                  <th>Glucose</th>
                  <th>Weight</th>
                  <th>Pain</th>
                  <th>Recorded By</th>
                </tr>
              </thead>
              <tbody>
                {vitals.map(v => (
                  <tr key={v._id}>
                    <td className="mono" style={{ fontSize: 12 }}>
                      {new Date(v.timestamp).toLocaleString('en-GB')}
                    </td>
                    <td>
                      {v.bloodPressureSystolic ? (
                        <span style={{ color: getVitalStatus('bloodPressureSystolic', v.bloodPressureSystolic) === 'abnormal' ? 'var(--danger)' : 'var(--ink)', fontWeight: 600 }}>
                          {v.bloodPressureSystolic}/{v.bloodPressureDiastolic}
                        </span>
                      ) : '—'}
                    </td>
                    <td>
                      {v.heartRate ? (
                        <span style={{ color: getVitalStatus('heartRate', v.heartRate) === 'abnormal' ? 'var(--danger)' : 'var(--ink)' }}>
                          {v.heartRate} bpm
                        </span>
                      ) : '—'}
                    </td>
                    <td>
                      {v.oxygenSaturation ? (
                        <span style={{ color: v.oxygenSaturation < 95 ? 'var(--danger)' : 'var(--teal)', fontWeight: 600 }}>
                          {v.oxygenSaturation}%
                        </span>
                      ) : '—'}
                    </td>
                    <td>{v.temperature ? `${v.temperature}°C` : '—'}</td>
                    <td>
                      {v.bloodGlucose ? (
                        <span style={{ color: getVitalStatus('bloodGlucose', v.bloodGlucose) === 'abnormal' ? 'var(--danger)' : 'var(--ink)' }}>
                          {v.bloodGlucose} mmol/L
                        </span>
                      ) : '—'}
                    </td>
                    <td>{v.weight ? `${v.weight} kg` : '—'}</td>
                    <td>
                      {v.painLevel > 0 ? (
                        <span className={`badge ${v.painLevel >= 7 ? 'badge-red' : v.painLevel >= 4 ? 'badge-yellow' : 'badge-green'}`}>
                          {v.painLevel}/10
                        </span>
                      ) : <span className="badge badge-green">0/10</span>}
                    </td>
                    <td style={{ fontSize: 12 }}>{v.staffId?.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Record Vitals Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span>
                <i className="ti ti-heart-rate-monitor" style={{ marginRight: 8, color: 'var(--danger)' }} />
                Record Vital Signs — {currentResident?.name}
              </span>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                <i className="ti ti-x" />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginBottom: 16 }}>
                  Fill in the available readings. Leave blank any values not measured.
                </p>
                <p style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>
                  Cardiovascular
                </p>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Systolic BP (mmHg)</label>
                    <input className="form-control" type="number" placeholder="e.g. 128"
                      value={form.bloodPressureSystolic} onChange={e => setForm(f => ({ ...f, bloodPressureSystolic: e.target.value }))} />
                    <p style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 3 }}>Normal: 90–140</p>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Diastolic BP (mmHg)</label>
                    <input className="form-control" type="number" placeholder="e.g. 82"
                      value={form.bloodPressureDiastolic} onChange={e => setForm(f => ({ ...f, bloodPressureDiastolic: e.target.value }))} />
                    <p style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 3 }}>Normal: 60–90</p>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Heart Rate (bpm)</label>
                    <input className="form-control" type="number" placeholder="e.g. 72"
                      value={form.heartRate} onChange={e => setForm(f => ({ ...f, heartRate: e.target.value }))} />
                    <p style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 3 }}>Normal: 60–100</p>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Respiratory Rate (/min)</label>
                    <input className="form-control" type="number" placeholder="e.g. 16"
                      value={form.respiratoryRate} onChange={e => setForm(f => ({ ...f, respiratoryRate: e.target.value }))} />
                    <p style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 3 }}>Normal: 12–20</p>
                  </div>
                </div>

                <p style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10, marginTop: 8 }}>
                  Respiratory & Metabolic
                </p>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Oxygen Saturation (%)</label>
                    <input className="form-control" type="number" placeholder="e.g. 97" min="50" max="100"
                      value={form.oxygenSaturation} onChange={e => setForm(f => ({ ...f, oxygenSaturation: e.target.value }))} />
                    <p style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 3 }}>Normal: 95–100%</p>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Temperature (°C)</label>
                    <input className="form-control" type="number" step="0.1" placeholder="e.g. 36.6"
                      value={form.temperature} onChange={e => setForm(f => ({ ...f, temperature: e.target.value }))} />
                    <p style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 3 }}>Normal: 36.1–37.2°C</p>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Blood Glucose (mmol/L)</label>
                    <input className="form-control" type="number" step="0.1" placeholder="e.g. 7.2"
                      value={form.bloodGlucose} onChange={e => setForm(f => ({ ...f, bloodGlucose: e.target.value }))} />
                    <p style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 3 }}>Normal: 4–8 mmol/L</p>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Weight (kg)</label>
                    <input className="form-control" type="number" step="0.1" placeholder="e.g. 68.5"
                      value={form.weight} onChange={e => setForm(f => ({ ...f, weight: e.target.value }))} />
                  </div>
                </div>

                <p style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10, marginTop: 8 }}>
                  Pain & Notes
                </p>
                <div className="form-group">
                  <label className="form-label">Pain Level (0–10)</label>
                  <input className="form-control" type="number" min="0" max="10"
                    value={form.painLevel} onChange={e => setForm(f => ({ ...f, painLevel: e.target.value }))} />
                  <p style={{ fontSize: 11.5, marginTop: 4, fontWeight: 600, color: form.painLevel >= 7 ? 'var(--danger)' : form.painLevel >= 4 ? 'var(--amber)' : 'var(--teal)' }}>
                    {form.painLevel == 0 ? 'No pain' : form.painLevel <= 3 ? 'Mild' : form.painLevel <= 6 ? 'Moderate' : 'Severe'}
                  </p>
                </div>
                <div className="form-group">
                  <label className="form-label">Clinical Notes</label>
                  <textarea className="form-control" rows={3}
                    value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                    placeholder="Any relevant observations about this reading..." />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : <><i className="ti ti-check" /> Save Vitals</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}