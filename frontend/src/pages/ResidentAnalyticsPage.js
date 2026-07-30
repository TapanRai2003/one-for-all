import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend
} from 'recharts';
import { getResident, getCareRecords } from '../api';
import { getWellbeing } from '../api';

const COLORS = ['var(--primary)', 'var(--teal)', 'var(--amber)', 'var(--danger)', '#7B5EA7', '#C2547A'];

const typeLabel = {
  medication: 'Medication', meal: 'Meal', activity: 'Activity',
  incident: 'Incident', observation: 'Observation', personal_care: 'Personal Care'
};

export default function ResidentAnalyticsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [resident, setResident] = useState(null);
  const [records, setRecords] = useState([]);
  const [wellbeing, setWellbeing] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getResident(id),
      getCareRecords({ residentId: id }),
      getWellbeing(id)
    ]).then(([r, cr, wb]) => {
      setResident(r.data);
      setRecords(cr.data);
      setWellbeing(wb.data);
    }).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;

  // Last 7 days daily activity
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toLocaleDateString('en-GB');
    const dayRecords = records.filter(r =>
      new Date(r.timestamp).toLocaleDateString('en-GB') === dateStr
    );
    last7Days.push({
      day: date.toLocaleDateString('en-GB', { weekday: 'short' }),
      total: dayRecords.length,
      medication: dayRecords.filter(r => r.type === 'medication').length,
      meal: dayRecords.filter(r => r.type === 'meal').length,
      incident: dayRecords.filter(r => r.type === 'incident').length,
      observation: dayRecords.filter(r => r.type === 'observation').length,
    });
  }

  // Care type distribution
  const typeCounts = {};
  records.forEach(r => { typeCounts[r.type] = (typeCounts[r.type] || 0) + 1; });
  const pieData = Object.entries(typeCounts).map(([type, count]) => ({
    name: typeLabel[type] || type,
    value: count
  }));

  // Weekly totals (last 4 weeks)
  const weeklyData = [];
  for (let w = 3; w >= 0; w--) {
    const start = new Date();
    start.setDate(start.getDate() - (w + 1) * 7);
    const end = new Date();
    end.setDate(end.getDate() - w * 7);
    const weekRecords = records.filter(r => {
      const t = new Date(r.timestamp);
      return t >= start && t < end;
    });
    weeklyData.push({
      week: `Week ${4 - w}`,
      records: weekRecords.length,
      incidents: weekRecords.filter(r => r.type === 'incident').length
    });
  }

  return (
    <div>
      <div className="flex-between mb-3">
        <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/residents/${id}`)}>
          <i className="ti ti-arrow-left" /> Back to Profile
        </button>
        <span style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
          Analytics for {resident?.name} — Room {resident?.roomNumber}
        </span>
      </div>

      {/* Summary stats */}
      <div className="stat-grid mb-3">
        <div className="stat-card blue">
          <div className="stat-icon blue"><i className="ti ti-clipboard-list" /></div>
          <div>
            <div className="stat-value">{records.length}</div>
            <div className="stat-label">Total Records</div>
          </div>
        </div>
        <div className="stat-card red">
          <div className="stat-icon red"><i className="ti ti-alert-triangle" /></div>
          <div>
            <div className="stat-value">{records.filter(r => r.type === 'incident').length}</div>
            <div className="stat-label">Total Incidents</div>
          </div>
        </div>
        <div className="stat-card green">
          <div className="stat-icon green"><i className="ti ti-heart-rate-monitor" /></div>
          <div>
            <div className="stat-value">{wellbeing?.todayScore?.toFixed(1) || '—'}</div>
            <div className="stat-label">Wellbeing Score</div>
          </div>
        </div>
        <div className="stat-card amber">
          <div className="stat-icon amber"><i className="ti ti-trending-up" /></div>
          <div>
            <div className="stat-value" style={{ textTransform: 'capitalize', fontSize: 18 }}>
              {wellbeing?.trend || '—'}
            </div>
            <div className="stat-label">Wellbeing Trend</div>
          </div>
        </div>
      </div>

      <div className="grid-2 mb-3">
        {/* Daily activity chart */}
        <div className="card">
          <div className="card-header">
            <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <i className="ti ti-chart-bar" style={{ color: 'var(--primary)' }} />
              Daily Care Activity — Last 7 Days
            </span>
          </div>
          <div className="card-body" style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={last7Days} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-soft)" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--ink-muted)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--ink-muted)' }} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', fontSize: 12 }} />
                <Bar dataKey="medication" stackId="a" fill="var(--primary)" name="Medication" radius={[0,0,0,0]} />
                <Bar dataKey="meal" stackId="a" fill="var(--teal)" name="Meal" />
                <Bar dataKey="observation" stackId="a" fill="#7B5EA7" name="Observation" />
                <Bar dataKey="incident" stackId="a" fill="var(--danger)" name="Incident" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Care type distribution */}
        <div className="card">
          <div className="card-header">
            <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <i className="ti ti-chart-donut" style={{ color: 'var(--primary)' }} />
              Care Type Distribution
            </span>
          </div>
          <div className="card-body" style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', fontSize: 12 }} />
                <Legend iconType="circle" iconSize={10} wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Wellbeing trend */}
      <div className="card mb-3">
        <div className="card-header">
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <i className="ti ti-heart-rate-monitor" style={{ color: 'var(--danger)' }} />
            Wellbeing Score Trend — Last 7 Days
          </span>
        </div>
        <div className="card-body" style={{ height: 220 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={wellbeing?.dailyScores?.map(d => ({ day: d.dayLabel, score: d.overallScore, mood: d.moodScore, pain: d.painScore })) || []} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-soft)" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--ink-muted)' }} />
              <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: 'var(--ink-muted)' }} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', fontSize: 12 }} formatter={(v) => v?.toFixed(1) || 'N/A'} />
              <Line type="monotone" dataKey="score" stroke="var(--primary)" strokeWidth={2.5} dot={{ fill: 'var(--primary)', r: 4 }} name="Overall" connectNulls />
              <Line type="monotone" dataKey="mood" stroke="var(--teal)" strokeWidth={1.5} strokeDasharray="4 4" dot={false} name="Mood" connectNulls />
              <Line type="monotone" dataKey="pain" stroke="var(--amber)" strokeWidth={1.5} strokeDasharray="4 4" dot={false} name="Pain Relief" connectNulls />
              <Legend iconSize={10} wrapperStyle={{ fontSize: 12 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Weekly summary */}
      <div className="card">
        <div className="card-header">
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <i className="ti ti-calendar-stats" style={{ color: 'var(--primary)' }} />
            Weekly Care Summary — Last 4 Weeks
          </span>
        </div>
        <div className="card-body" style={{ height: 200 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyData} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-soft)" />
              <XAxis dataKey="week" tick={{ fontSize: 11, fill: 'var(--ink-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--ink-muted)' }} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', fontSize: 12 }} />
              <Bar dataKey="records" fill="var(--primary)" name="Total Records" radius={[4,4,0,0]} />
              <Bar dataKey="incidents" fill="var(--danger)" name="Incidents" radius={[4,4,0,0]} />
              <Legend iconSize={10} wrapperStyle={{ fontSize: 12 }} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}