import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCompliance } from '../api';

const statusConfig = {
  critical: { color: 'var(--danger)', bg: 'var(--danger-bg)', label: 'Critical', icon: 'ti-alert-circle' },
  warning: { color: 'var(--amber)', bg: 'var(--amber-bg)', label: 'Needs Attention', icon: 'ti-alert-triangle' },
  good: { color: 'var(--teal)', bg: 'var(--teal-bg)', label: 'On Track', icon: 'ti-circle-check' }
};

function ComplianceBar({ value }) {
  const color = value < 50 ? 'var(--danger)' : value < 80 ? 'var(--amber)' : 'var(--teal)';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ flex: 1, height: 8, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ width: `${value}%`, height: '100%', background: color, borderRadius: 4, transition: 'width 0.6s ease' }} />
      </div>
      <span style={{ fontSize: 12.5, fontWeight: 700, color, width: 36, textAlign: 'right' }}>{value}%</span>
    </div>
  );
}

export default function CompliancePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [filter, setFilter] = useState('all');
  const navigate = useNavigate();

  const load = useCallback(async () => {
    try {
      const res = await getCompliance();
      setData(res.data);
      setLastRefresh(new Date());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Auto-refresh every 60 seconds
  useEffect(() => {
    const interval = setInterval(load, 60000);
    return () => clearInterval(interval);
  }, [load]);

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;

  const filtered = filter === 'all'
    ? data?.residents
    : data?.residents?.filter(r => r.status === filter);

  return (
    <div>
      {/* Header */}
      <div className="flex-between mb-3">
        <div className="flex gap-2" style={{ alignItems: 'center' }}>
          <div style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--teal)', animation: 'pulse 2s infinite' }} />
          <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
            Live compliance — auto-refreshes every 60s
          </span>
          <span style={{ fontSize: 11.5, color: 'var(--ink-faint)', fontFamily: 'JetBrains Mono, monospace' }}>
            {lastRefresh.toLocaleTimeString('en-GB')}
          </span>
        </div>
        <button className="btn btn-outline btn-sm" onClick={load}>
          <i className="ti ti-refresh" /> Refresh
        </button>
      </div>

      {/* Summary stat cards */}
      <div className="stat-grid mb-3">
        <div className="stat-card blue">
          <div className="stat-icon blue"><i className="ti ti-users" /></div>
          <div>
            <div className="stat-value">{data?.summary?.total}</div>
            <div className="stat-label">Total Residents</div>
          </div>
        </div>
        <div className="stat-card green">
          <div className="stat-icon green"><i className="ti ti-chart-line" /></div>
          <div>
            <div className="stat-value">{data?.summary?.averageCompliance}%</div>
            <div className="stat-label">Avg Compliance Today</div>
          </div>
        </div>
        <div className="stat-card red">
          <div className="stat-icon red"><i className="ti ti-alert-circle" /></div>
          <div>
            <div className="stat-value">{data?.summary?.critical}</div>
            <div className="stat-label">Critical</div>
          </div>
        </div>
        <div className="stat-card amber">
          <div className="stat-icon amber"><i className="ti ti-alert-triangle" /></div>
          <div>
            <div className="stat-value">{data?.summary?.warning}</div>
            <div className="stat-label">Need Attention</div>
          </div>
        </div>
        <div className="stat-card green">
          <div className="stat-icon green"><i className="ti ti-circle-check" /></div>
          <div>
            <div className="stat-value">{data?.summary?.good}</div>
            <div className="stat-label">On Track</div>
          </div>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-3">
        {[
          { key: 'all', label: 'All Residents', count: data?.summary?.total },
          { key: 'critical', label: 'Critical', count: data?.summary?.critical },
          { key: 'warning', label: 'Needs Attention', count: data?.summary?.warning },
          { key: 'good', label: 'On Track', count: data?.summary?.good },
        ].map(tab => (
          <button
            key={tab.key}
            className={`btn btn-sm ${filter === tab.key ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setFilter(tab.key)}
          >
            {tab.label}
            <span style={{
              background: filter === tab.key ? 'rgba(255,255,255,0.2)' : 'var(--border)',
              color: filter === tab.key ? '#fff' : 'var(--ink-muted)',
              padding: '1px 7px', borderRadius: 10, fontSize: 11, fontWeight: 700, marginLeft: 4
            }}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Compliance table */}
      <div className="card">
        <div className="card-header">
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <i className="ti ti-table" style={{ color: 'var(--primary)' }} />
            Care Compliance — {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
          </span>
          <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
            {filtered?.length} resident{filtered?.length !== 1 ? 's' : ''}
          </span>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Resident</th>
                <th>Status</th>
                <th>Dependency</th>
                <th>Compliance Today</th>
                <th>Records Today</th>
                <th>Last Care</th>
                <th>Active Alerts</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered?.map(({ resident, todayRecords, compliance, activeAlerts, hoursSinceLastCare, lastCareTime, lastCareBy, status }) => {
                const cfg = statusConfig[status];
                return (
                  <tr key={resident._id}>
                    {/* Resident */}
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {resident.photo ? (
                          <img src={resident.photo} alt={resident.name}
                            style={{ width: 34, height: 34, borderRadius: 8, objectFit: 'cover', border: '1.5px solid var(--border)', flexShrink: 0 }}
                            onError={e => e.target.style.display = 'none'}
                          />
                        ) : (
                          <div style={{ width: 34, height: 34, borderRadius: 8, background: cfg.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: cfg.color, flexShrink: 0 }}>
                            {resident.name.charAt(0)}
                          </div>
                        )}
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 13.5 }}>{resident.name}</div>
                          <div className="mono" style={{ fontSize: 11.5 }}>Room {resident.roomNumber}</div>
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: cfg.bg, color: cfg.color, padding: '4px 9px', borderRadius: 20, fontSize: 11.5, fontWeight: 600 }}>
                        <i className={`ti ${cfg.icon}`} style={{ fontSize: 12 }} />
                        {cfg.label}
                      </span>
                    </td>

                    {/* Dependency Score */}
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <div style={{
                          width: 36, height: 36, borderRadius: '50%',
                          background: resident.dependencyScore >= 75 ? 'var(--danger-bg)' : resident.dependencyScore >= 50 ? 'var(--amber-bg)' : 'var(--teal-bg)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 12, fontWeight: 800,
                          color: resident.dependencyScore >= 75 ? 'var(--danger)' : resident.dependencyScore >= 50 ? 'var(--amber)' : 'var(--teal)'
                        }}>
                          {resident.dependencyScore}
                        </div>
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink)' }}>{resident.dependencyLevel}</div>
                          <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>dependency</div>
                        </div>
                      </div>
                    </td>

                    {/* Compliance bar */}
                    <td style={{ minWidth: 160 }}>
                      <ComplianceBar value={compliance} />
                    </td>

                    {/* Records today */}
                    <td>
                      <span style={{ fontWeight: 700, fontSize: 14, color: todayRecords === 0 ? 'var(--danger)' : 'var(--ink)' }}>
                        {todayRecords}
                      </span>
                      <span style={{ fontSize: 12, color: 'var(--ink-muted)', marginLeft: 4 }}>record{todayRecords !== 1 ? 's' : ''}</span>
                    </td>

                    {/* Last care */}
                    <td>
                      {lastCareTime ? (
                        <div>
                          <div style={{ fontSize: 12, fontFamily: 'JetBrains Mono, monospace', color: 'var(--ink)' }}>
                            {new Date(lastCareTime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                            {hoursSinceLastCare !== null ? `${hoursSinceLastCare}h ago` : ''} · {lastCareBy}
                          </div>
                        </div>
                      ) : (
                        <span style={{ fontSize: 12, color: 'var(--danger)', fontWeight: 600 }}>
                          <i className="ti ti-alert-circle" style={{ fontSize: 13 }} /> None today
                        </span>
                      )}
                    </td>

                    {/* Alerts */}
                    <td>
                      {activeAlerts > 0 ? (
                        <span style={{ background: 'var(--danger-bg)', color: 'var(--danger)', padding: '3px 9px', borderRadius: 20, fontSize: 12, fontWeight: 700 }}>
                          <i className="ti ti-bell-ringing" style={{ fontSize: 12 }} /> {activeAlerts}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--ink-faint)', fontSize: 12 }}>—</span>
                      )}
                    </td>

                    {/* Action */}
                    <td>
                      <button className="btn btn-outline btn-sm" onClick={() => navigate(`/residents/${resident._id}`)}>
                        <i className="ti ti-eye" /> View
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
      `}</style>
    </div>
  );
}