import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { getDashboard, getAlerts, resolveAlert } from '../api';

const typeIcon = {
  medication: 'ti-pill',
  meal: 'ti-salad',
  activity: 'ti-run',
  incident: 'ti-alert-triangle',
  observation: 'ti-eye',
  personal_care: 'ti-heart'
};
const typeLabel = {
  medication: 'Medication',
  meal: 'Meal',
  activity: 'Activity',
  incident: 'Incident',
  observation: 'Observation',
  personal_care: 'Personal Care'
};
const typeColor = {
  medication: 'medication',
  meal: 'meal',
  activity: 'activity',
  incident: 'incident',
  observation: 'observation',
  personal_care: 'personal_care'
};
const COLORS = ['#3D8B6E', '#C97A2B', '#B5453D'];

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([getDashboard(), getAlerts()])
      .then(([d, a]) => { setData(d.data); setAlerts(a.data); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleResolve = async (id) => {
    await resolveAlert(id);
    setAlerts(a => a.filter(x => x._id !== id));
  };

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;

  const pieData = [
    { name: 'Stable', value: data?.residentsStable || 0 },
    { name: 'Needs Attention', value: data?.residentsNeedAttention || 0 },
    { name: 'Critical', value: data?.residentsCritical || 0 },
  ];

  return (
    <div>
      <div className="stat-grid">
        <div className="stat-card blue">
          <div className="stat-icon blue"><i className="ti ti-users" /></div>
          <div><div className="stat-value">{data?.totalResidents ?? 0}</div><div className="stat-label">Total Residents</div></div>
        </div>
        <div className="stat-card green">
          <div className="stat-icon green"><i className="ti ti-circle-check" /></div>
          <div><div className="stat-value">{data?.residentsStable ?? 0}</div><div className="stat-label">Stable</div></div>
        </div>
        <div className="stat-card amber">
          <div className="stat-icon amber"><i className="ti ti-alert-triangle" /></div>
          <div><div className="stat-value">{data?.residentsNeedAttention ?? 0}</div><div className="stat-label">Need Attention</div></div>
        </div>
        <div className="stat-card red">
          <div className="stat-icon red"><i className="ti ti-bell-ringing" /></div>
          <div><div className="stat-value">{data?.pendingAlerts ?? 0}</div><div className="stat-label">Active Alerts</div></div>
        </div>
        <div className="stat-card blue">
          <div className="stat-icon blue"><i className="ti ti-clipboard-list" /></div>
          <div><div className="stat-value">{data?.todayRecords ?? 0}</div><div className="stat-label">Records Today</div></div>
        </div>
        <div className="stat-card green">
          <div className="stat-icon green"><i className="ti ti-user-circle" /></div>
          <div><div className="stat-value">{data?.totalStaff ?? 0}</div><div className="stat-label">Active Staff</div></div>
        </div>
      </div>

      <div className="grid-2 mb-3">
        <div className="card">
          <div className="card-header">
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <i className="ti ti-chart-donut" style={{ color: 'var(--primary)' }} />
              Resident Status
            </span>
          </div>
          <div className="card-body" style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%" cy="50%"
                  innerRadius={55} outerRadius={82}
                  paddingAngle={3}
                  dataKey="value"
                  label={({ name, value }) => value > 0 ? `${name}: ${value}` : ''}
                  labelLine={false}
                >
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', fontSize: 12.5 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <i className="ti ti-bell-ringing" style={{ color: 'var(--danger)' }} />
              Active Alerts
            </span>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/alerts')}>
              View all <i className="ti ti-arrow-right" />
            </button>
          </div>
          <div className="card-body" style={{ maxHeight: 220, overflowY: 'auto' }}>
            {alerts.length === 0 ? (
              <div className="empty-state">
                <i className="ti ti-circle-check" style={{ fontSize: 36, color: 'var(--teal)' }} />
                <p>No active alerts</p>
              </div>
            ) : alerts.slice(0, 4).map(a => (
              <div key={a._id} className={`alert-item ${a.severity}`}>
                <i className={`ti ${a.severity === 'high' ? 'ti-alert-circle' : 'ti-alert-triangle'} alert-icon`} />
                <div className="alert-content">
                  <div className="alert-message">{a.message}</div>
                  <div className="alert-meta">{a.residentId?.name} · Room {a.residentId?.roomNumber}</div>
                </div>
                <button className="btn btn-success btn-sm" onClick={() => handleResolve(a._id)}>
                  Resolve
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className="ti ti-activity" style={{ color: 'var(--primary)' }} />
            Recent Care Activity
          </span>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/care-records')}>
            View all <i className="ti ti-arrow-right" />
          </button>
        </div>
        <div className="card-body" style={{ padding: '8px 20px' }}>
          {!data?.recentRecords?.length ? (
            <div className="empty-state"><i className="ti ti-clipboard-list" /><p>No care records yet</p></div>
          ) : (
            <ul className="timeline" style={{ paddingTop: 8 }}>
              {data.recentRecords.map(r => (
                <li key={r._id} className="timeline-item">
                  <div className={`timeline-dot ${typeColor[r.type]}`}>
                    <i className={`ti ${typeIcon[r.type] || 'ti-clipboard'}`} />
                  </div>
                  <div className="timeline-content">
                    <div className="timeline-title">{r.residentId?.name} — {typeLabel[r.type]}</div>
                    <div className="timeline-sub">{r.notes?.substring(0, 80)}{r.notes?.length > 80 ? '…' : ''}</div>
                    <div className="timeline-time">by {r.staffId?.name} · {new Date(r.timestamp).toLocaleString('en-GB')}</div>
                  </div>
                  <span className={`badge ${r.status === 'completed' ? 'badge-green' : 'badge-yellow'}`}>
                    {r.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}