import React, { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { getWellbeing, recordWellbeing } from '../api';

const scoreColor = (score) => {
  if (score === null) return 'var(--ink-faint)';
  if (score >= 8) return 'var(--teal)';
  if (score >= 5) return 'var(--amber)';
  return 'var(--danger)';
};

const scoreLabel = (score) => {
  if (score === null) return 'No data';
  if (score >= 8) return 'Good';
  if (score >= 5) return 'Fair';
  return 'Poor';
};

const trendIcon = {
  improving: { icon: 'ti-trending-up', color: 'var(--teal)', label: 'Improving' },
  declining: { icon: 'ti-trending-down', color: 'var(--danger)', label: 'Declining' },
  stable: { icon: 'ti-minus', color: 'var(--amber)', label: 'Stable' },
  'insufficient data': { icon: 'ti-question-mark', color: 'var(--ink-faint)', label: 'Insufficient data' }
};

export default function WellbeingWidget({ residentId, residentName }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCheckin, setShowCheckin] = useState(false);
  const [checkinForm, setCheckinForm] = useState({
    mood: 'Calm', painLevel: 0, appetite: 'Good', sleep: 'Good', notes: ''
  });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const res = await getWellbeing(residentId);
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (residentId) load(); }, [residentId]);

  const handleCheckin = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      await recordWellbeing(residentId, checkinForm);
      await load();
      setShowCheckin(false);
      setCheckinForm({ mood: 'Calm', painLevel: 0, appetite: 'Good', sleep: 'Good', notes: '' });
    } catch (err) {
      alert('Failed to record wellbeing check-in');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div style={{ padding: 20 }}><div className="spinner" /></div>;

  const score = data?.todayScore;
  const trend = data?.trend;
  const trendCfg = trendIcon[trend] || trendIcon['insufficient data'];
  const chartData = data?.dailyScores?.map(d => ({
    day: d.dayLabel,
    score: d.overallScore,
    mood: d.moodScore,
    pain: d.painScore,
    care: d.careScore
  })) || [];

  return (
    <div className="card">
      <div className="card-header">
        <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <i className="ti ti-heart-rate-monitor" style={{ color: 'var(--danger)' }} />
          Wellbeing Score
        </span>
        <button className="btn btn-primary btn-sm" onClick={() => setShowCheckin(true)}>
          <i className="ti ti-plus" /> Daily Check-in
        </button>
      </div>
      <div className="card-body">
        {/* Today's score gauge */}
        <div style={{ display: 'flex', gap: 20, alignItems: 'center', marginBottom: 20 }}>
          {/* Score circle */}
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <svg width="100" height="100" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" fill="none" stroke="var(--border)" strokeWidth="10" />
              <circle
                cx="50" cy="50" r="42"
                fill="none"
                stroke={scoreColor(score)}
                strokeWidth="10"
                strokeDasharray={`${(score || 0) / 10 * 264} 264`}
                strokeLinecap="round"
                transform="rotate(-90 50 50)"
                style={{ transition: 'stroke-dasharray 0.8s ease' }}
              />
              <text x="50" y="46" textAnchor="middle" fontSize="20" fontWeight="800" fill={scoreColor(score)}>
                {score !== null ? score.toFixed(1) : '—'}
              </text>
              <text x="50" y="62" textAnchor="middle" fontSize="10" fill="var(--ink-muted)">
                / 10
              </text>
            </svg>
          </div>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800, color: scoreColor(score) }}>
              {scoreLabel(score)}
            </div>
            <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 4 }}>
              Today's wellbeing
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8 }}>
              <i className={`ti ${trendCfg.icon}`} style={{ fontSize: 16, color: trendCfg.color }} />
              <span style={{ fontSize: 13, fontWeight: 600, color: trendCfg.color }}>
                {trendCfg.label}
              </span>
              <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>vs 3 days ago</span>
            </div>

            {/* Score breakdown */}
            <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
              {[
                { label: 'Mood', value: data?.dailyScores?.[6]?.moodScore },
                { label: 'Pain', value: data?.dailyScores?.[6]?.painScore },
                { label: 'Care', value: data?.dailyScores?.[6]?.careScore },
              ].map(item => (
                <div key={item.label} style={{ textAlign: 'center', background: 'var(--bg)', borderRadius: 8, padding: '6px 12px' }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: scoreColor(item.value) }}>
                    {item.value !== null && item.value !== undefined ? item.value : '—'}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{item.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 7-day trend chart */}
        <div style={{ height: 160 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            7-Day Wellbeing Trend
          </div>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-soft)" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--ink-muted)' }} />
              <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: 'var(--ink-muted)' }} />
              <Tooltip
                contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', fontSize: 12 }}
                formatter={(value, name) => [value?.toFixed(1) || 'N/A', name]}
              />
              <Line type="monotone" dataKey="score" stroke="var(--primary)" strokeWidth={2.5} dot={{ fill: 'var(--primary)', r: 4 }} name="Overall" connectNulls />
              <Line type="monotone" dataKey="mood" stroke="var(--teal)" strokeWidth={1.5} dot={false} strokeDasharray="4 4" name="Mood" connectNulls />
              <Line type="monotone" dataKey="pain" stroke="var(--amber)" strokeWidth={1.5} dot={false} strokeDasharray="4 4" name="Pain Relief" connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Daily Check-in Modal */}
      {showCheckin && (
        <div className="modal-overlay" onClick={() => setShowCheckin(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span>
                <i className="ti ti-heart-rate-monitor" style={{ marginRight: 8, color: 'var(--danger)' }} />
                Daily Wellbeing Check-in — {residentName}
              </span>
              <button className="modal-close" onClick={() => setShowCheckin(false)}>
                <i className="ti ti-x" />
              </button>
            </div>
            <form onSubmit={handleCheckin}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Mood</label>
                    <select className="form-control" value={checkinForm.mood} onChange={e => setCheckinForm(f => ({ ...f, mood: e.target.value }))}>
                      <option>Happy</option>
                      <option>Calm</option>
                      <option>Anxious</option>
                      <option>Agitated</option>
                      <option>Confused</option>
                      <option>Unresponsive</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Pain Level (0–10)</label>
                    <input className="form-control" type="number" min="0" max="10"
                      value={checkinForm.painLevel}
                      onChange={e => setCheckinForm(f => ({ ...f, painLevel: e.target.value }))}
                    />
                    <p style={{ fontSize: 11.5, color: scoreColor(10 - checkinForm.painLevel), marginTop: 4, fontWeight: 600 }}>
                      {checkinForm.painLevel == 0 ? 'No pain' : checkinForm.painLevel <= 3 ? 'Mild pain' : checkinForm.painLevel <= 6 ? 'Moderate pain' : 'Severe pain'}
                    </p>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Appetite</label>
                    <select className="form-control" value={checkinForm.appetite} onChange={e => setCheckinForm(f => ({ ...f, appetite: e.target.value }))}>
                      <option>Excellent</option>
                      <option>Good</option>
                      <option>Fair</option>
                      <option>Poor</option>
                      <option>Refused</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Sleep Quality</label>
                    <select className="form-control" value={checkinForm.sleep} onChange={e => setCheckinForm(f => ({ ...f, sleep: e.target.value }))}>
                      <option>Excellent</option>
                      <option>Good</option>
                      <option>Fair</option>
                      <option>Poor</option>
                      <option>Disturbed</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Additional Notes</label>
                  <textarea className="form-control" rows={3}
                    value={checkinForm.notes}
                    onChange={e => setCheckinForm(f => ({ ...f, notes: e.target.value }))}
                    placeholder="Any additional observations about the resident's wellbeing today..."
                  />
                </div>
                <div style={{ background: 'var(--primary-light)', borderRadius: 8, padding: '10px 14px', fontSize: 12.5, color: 'var(--primary)' }}>
                  <i className="ti ti-info-circle" style={{ marginRight: 6 }} />
                  This check-in will update {residentName}'s wellbeing score and 7-day trend chart automatically.
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowCheckin(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : <><i className="ti ti-check" /> Save Check-in</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}