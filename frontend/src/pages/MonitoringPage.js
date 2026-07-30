import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMonitoring } from '../api';

const riskColor = {
  critical: { color: 'var(--danger)', bg: 'var(--danger-bg)', label: 'Critical' },
  high: { color: 'var(--amber)', bg: 'var(--amber-bg)', label: 'High Risk' },
  medium: { color: '#7B5EA7', bg: '#F0EBF7', label: 'Monitor' },
  low: { color: 'var(--teal)', bg: 'var(--teal-bg)', label: 'Stable' }
};

const typeIcon = {
  medication: 'ti-pill', meal: 'ti-salad', activity: 'ti-run',
  incident: 'ti-alert-triangle', observation: 'ti-eye', personal_care: 'ti-heart'
};

export default function MonitoringPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [autoRefresh, setAutoRefresh] = useState(true);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    try {
      const res = await getMonitoring();
      setData(res.data);
      setLastRefresh(new Date());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, [autoRefresh, load]);

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;

  return (
    <div>
      {/* Header bar */}
      <div className="flex-between mb-3">
        <div className="flex gap-2" style={{ alignItems: 'center' }}>
          <div style={{ width: 10, height: 10, borderRadius: '50%', background: autoRefresh ? 'var(--teal)' : 'var(--ink-muted)', animation: autoRefresh ? 'pulse 2s infinite' : 'none' }} />
          <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
            {autoRefresh ? 'Live — auto-refreshes every 30s' : 'Paused'}
          </span>
          <span style={{ fontSize: 12, color: 'var(--ink-faint)', fontFamily: 'JetBrains Mono, monospace' }}>
            Last updated: {lastRefresh.toLocaleTimeString('en-GB')}
          </span>
        </div>
        <div className="flex gap-2">
          <button className={`btn btn-sm ${autoRefresh ? 'btn-success' : 'btn-ghost'}`} onClick={() => setAutoRefresh(a => !a)}>
            <i className={`ti ${autoRefresh ? 'ti-player-pause' : 'ti-refresh'}`} />
            {autoRefresh ? 'Pause' : 'Resume'} Auto-refresh
          </button>
          <button className="btn btn-outline btn-sm" onClick={load}>
            <i className="ti ti-refresh" /> Refresh Now
          </button>
        </div>
      </div>

      {/* Summary stats */}
      <div className="stat-grid mb-3">
        <div className="stat-card blue">
          <div className="stat-icon blue"><i className="ti ti-users" /></div>
          <div><div className="stat-value">{data?.totalResidents}</div><div className="stat-label">Total Residents</div></div>
        </div>
        <div className="stat-card red">
          <div className="stat-icon red"><i className="ti ti-urgent" /></div>
          <div><div className="stat-value">{data?.criticalCount}</div><div className="stat-label">Critical</div></div>
        </div>
        <div className="stat-card amber">
          <div className="stat-icon amber"><i className="ti ti-alert-triangle" /></div>
          <div><div className="stat-value">{data?.highRiskCount}</div><div className="stat-label">High Risk</div></div>
        </div>
        <div className="stat-card green">
          <div className="stat-icon green"><i className="ti ti-circle-check" /></div>
          <div>
            <div className="stat-value">{data?.totalResidents - data?.criticalCount - data?.highRiskCount}</div>
            <div className="stat-label">Stable / Monitor</div>
          </div>
        </div>
      </div>

      {/* Monitoring grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14 }}>
        {data?.residents?.map(({ resident, lastRecord, activeAlerts, recentRecords, hoursSinceLastCare, riskLevel }) => {
          const risk = riskColor[riskLevel];
          return (
            <div key={resident._id} className="card" style={{ borderTop: `3px solid ${risk.color}` }}>
              <div style={{ padding: '14px 16px' }}>
                {/* Resident header */}
                <div style={{ display: 'flex', gap: 11, alignItems: 'center', marginBottom: 12 }}>
                  {resident.photo ? (
                    <img src={resident.photo} alt={resident.name}
                      style={{ width: 44, height: 44, borderRadius: 10, objectFit: 'cover', border: '2px solid var(--border)', flexShrink: 0 }}
                      onError={e => { e.target.style.display = 'none'; }}
                    />
                  ) : (
                    <div style={{ width: 44, height: 44, borderRadius: 10, background: risk.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, fontWeight: 700, color: risk.color, flexShrink: 0 }}>
                      {resident.name.charAt(0)}
                    </div>
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{resident.name}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', fontFamily: 'JetBrains Mono, monospace' }}>Room {resident.roomNumber}</div>
                  </div>
                  <span style={{ background: risk.bg, color: risk.color, fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 20, flexShrink: 0 }}>
                    {risk.label}
                  </span>
                </div>

                {/* Last care */}
                <div style={{ background: 'var(--bg)', borderRadius: 8, padding: '9px 12px', marginBottom: 10 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Last Care Activity</div>
                  {lastRecord ? (
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: 5 }}>
                        <i className={`ti ${typeIcon[lastRecord.type] || 'ti-clipboard'}`} style={{ color: risk.color }} />
                        {lastRecord.type.replace('_', ' ')} by {lastRecord.staffId?.name}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 2, fontFamily: 'JetBrains Mono, monospace' }}>
                        {new Date(lastRecord.timestamp).toLocaleString('en-GB')}
                        {hoursSinceLastCare !== null && (
                          <span style={{ marginLeft: 8, color: hoursSinceLastCare > 4 ? 'var(--danger)' : hoursSinceLastCare > 2 ? 'var(--amber)' : 'var(--teal)', fontWeight: 600 }}>
                            ({hoursSinceLastCare}h ago)
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div style={{ fontSize: 12.5, color: 'var(--danger)', fontWeight: 600 }}>
                      <i className="ti ti-alert-circle" /> No care recorded yet
                    </div>
                  )}
                </div>

                {/* Alert count */}
                {activeAlerts > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--danger-bg)', borderRadius: 7, padding: '7px 10px', marginBottom: 10 }}>
                    <i className="ti ti-bell-ringing" style={{ color: 'var(--danger)', fontSize: 14 }} />
                    <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--danger)' }}>{activeAlerts} active alert{activeAlerts > 1 ? 's' : ''}</span>
                  </div>
                )}

                {/* Recent activity mini-timeline */}
                {recentRecords.length > 0 && (
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>Recent Activity</div>
                    {recentRecords.map(r => (
                      <div key={r._id} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '4px 0', borderBottom: '1px solid var(--border-soft)' }}>
                        <i className={`ti ${typeIcon[r.type] || 'ti-clipboard'}`} style={{ fontSize: 13, color: 'var(--ink-muted)', width: 16, flexShrink: 0 }} />
                        <span style={{ fontSize: 12, color: 'var(--ink)', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.notes?.substring(0, 35)}...</span>
                        <span style={{ fontSize: 11, color: 'var(--ink-faint)', fontFamily: 'JetBrains Mono, monospace', flexShrink: 0 }}>{new Date(r.timestamp).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Action button */}
                <button className="btn btn-outline btn-sm" style={{ width: '100%', justifyContent: 'center' }} onClick={() => navigate(`/residents/${resident._id}`)}>
                  <i className="ti ti-eye" /> View Full Profile
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
}