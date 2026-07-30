import React, { useEffect, useState } from 'react';
import { getAuditLogs, getStaff } from '../api';

const actionConfig = {
  LOGIN: { icon: 'ti-login', color: 'var(--teal)', bg: 'var(--teal-bg)', label: 'Login' },
  LOGOUT: { icon: 'ti-logout', color: 'var(--ink-muted)', bg: '#F1F3F5', label: 'Logout' },
  CREATE_RESIDENT: { icon: 'ti-user-plus', color: 'var(--primary)', bg: 'var(--primary-light)', label: 'Add Resident' },
  UPDATE_RESIDENT: { icon: 'ti-user-edit', color: 'var(--amber)', bg: 'var(--amber-bg)', label: 'Update Resident' },
  DELETE_RESIDENT: { icon: 'ti-user-minus', color: 'var(--danger)', bg: 'var(--danger-bg)', label: 'Remove Resident' },
  CREATE_CARE_RECORD: { icon: 'ti-clipboard-plus', color: 'var(--teal)', bg: 'var(--teal-bg)', label: 'Care Record' },
  DELETE_CARE_RECORD: { icon: 'ti-clipboard-x', color: 'var(--danger)', bg: 'var(--danger-bg)', label: 'Delete Record' },
  CREATE_ALERT: { icon: 'ti-bell-plus', color: 'var(--amber)', bg: 'var(--amber-bg)', label: 'Alert Created' },
  RESOLVE_ALERT: { icon: 'ti-bell-check', color: 'var(--teal)', bg: 'var(--teal-bg)', label: 'Alert Resolved' },
  CREATE_NOTE: { icon: 'ti-notes', color: 'var(--primary)', bg: 'var(--primary-light)', label: 'Note Added' },
  DELETE_NOTE: { icon: 'ti-notes-off', color: 'var(--danger)', bg: 'var(--danger-bg)', label: 'Note Deleted' },
  CREATE_STAFF: { icon: 'ti-user-plus', color: 'var(--primary)', bg: 'var(--primary-light)', label: 'Staff Created' },
  UPDATE_STAFF: { icon: 'ti-user-edit', color: 'var(--amber)', bg: 'var(--amber-bg)', label: 'Staff Updated' },
  DEACTIVATE_STAFF: { icon: 'ti-user-off', color: 'var(--danger)', bg: 'var(--danger-bg)', label: 'Staff Deactivated' },
  CREATE_MEDICATION: { icon: 'ti-pill', color: 'var(--primary)', bg: 'var(--primary-light)', label: 'Medication Added' },
  RECORD_DOSE: { icon: 'ti-pill', color: 'var(--teal)', bg: 'var(--teal-bg)', label: 'Dose Recorded' },
  DELETE_MEDICATION: { icon: 'ti-pill-off', color: 'var(--danger)', bg: 'var(--danger-bg)', label: 'Medication Removed' },
  SEND_MESSAGE: { icon: 'ti-message-plus', color: '#7B5EA7', bg: '#F0EBF7', label: 'Message Sent' },
  AUTO_EVAL: { icon: 'ti-robot', color: 'var(--ink-muted)', bg: '#F1F3F5', label: 'Auto Evaluation' },
};

export default function AuditLogPage() {
  const [logs, setLogs] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterAction, setFilterAction] = useState('');
  const [filterStaff, setFilterStaff] = useState('');
  const [limit, setLimit] = useState(50);

  const load = async () => {
    setLoading(true);
    try {
      const params = { limit };
      if (filterAction) params.action = filterAction;
      if (filterStaff) params.staffId = filterStaff;
      const [l, s] = await Promise.all([getAuditLogs(params), getStaff()]);
      setLogs(l.data);
      setStaff(s.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [filterAction, filterStaff, limit]);

  return (
    <div>
      {/* Filters */}
      <div className="flex-between mb-3">
        <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
          <select
            className="form-control"
            style={{ width: 200 }}
            value={filterAction}
            onChange={e => setFilterAction(e.target.value)}
          >
            <option value="">All Actions</option>
            {Object.entries(actionConfig).map(([key, val]) => (
              <option key={key} value={key}>{val.label}</option>
            ))}
          </select>
          <select
            className="form-control"
            style={{ width: 200 }}
            value={filterStaff}
            onChange={e => setFilterStaff(e.target.value)}
          >
            <option value="">All Staff</option>
            {staff.map(s => (
              <option key={s._id} value={s._id}>{s.name}</option>
            ))}
          </select>
          <select
            className="form-control"
            style={{ width: 120 }}
            value={limit}
            onChange={e => setLimit(e.target.value)}
          >
            <option value={25}>Last 25</option>
            <option value={50}>Last 50</option>
            <option value={100}>Last 100</option>
          </select>
        </div>
        <div className="flex gap-2" style={{ alignItems: 'center' }}>
          <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>{logs.length} entries</span>
          <button className="btn btn-outline btn-sm" onClick={load}>
            <i className="ti ti-refresh" /> Refresh
          </button>
        </div>
      </div>

      {/* Log entries */}
      <div className="card">
        {loading ? (
          <div className="card-body"><div className="spinner" /></div>
        ) : logs.length === 0 ? (
          <div className="empty-state">
            <i className="ti ti-list-search" />
            <p>No audit log entries found</p>
          </div>
        ) : (
          <div>
            {logs.map((entry, i) => {
              const cfg = actionConfig[entry.action] || {
                icon: 'ti-activity',
                color: 'var(--ink-muted)',
                bg: '#F1F3F5',
                label: entry.action
              };
              return (
                <div
                  key={entry._id || i}
                  style={{
                    display: 'flex',
                    gap: 14,
                    padding: '13px 20px',
                    borderBottom: '1px solid var(--border-soft)',
                    alignItems: 'flex-start'
                  }}
                >
                  {/* Action icon */}
                  <div style={{
                    width: 36, height: 36, borderRadius: 9,
                    background: cfg.bg,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <i className={`ti ${cfg.icon}`} style={{ fontSize: 17, color: cfg.color }} />
                  </div>

                  {/* Content */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{
                        background: cfg.bg, color: cfg.color,
                        fontSize: 11.5, fontWeight: 700,
                        padding: '2px 8px', borderRadius: 12
                      }}>
                        {cfg.label}
                      </span>
                      <span style={{ fontSize: 13, color: 'var(--ink)', fontWeight: 500 }}>
                        {entry.staffName || 'System'}
                      </span>
                      {entry.entity && (
                        <span className="badge badge-gray" style={{ fontSize: 11 }}>
                          {entry.entity}
                        </span>
                      )}
                    </div>
                    {entry.details && (
                      <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 3 }}>
                        {entry.details}
                      </p>
                    )}
                  </div>

                  {/* Timestamp */}
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{
                      fontSize: 11.5, color: 'var(--ink-faint)',
                      fontFamily: 'JetBrains Mono, monospace'
                    }}>
                      {new Date(entry.timestamp).toLocaleString('en-GB')}
                    </div>
                    {entry.ipAddress && (
                      <div style={{ fontSize: 11, color: 'var(--ink-faint)', marginTop: 2 }}>
                        {entry.ipAddress}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}