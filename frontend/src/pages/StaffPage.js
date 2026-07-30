import React, { useEffect, useState } from 'react';
import { getStaff, createStaff, updateStaff, deactivateStaff } from '../api';
import { useAuth } from '../context/AuthContext';

const roleBadge = {
  admin: 'badge-red',
  manager: 'badge-blue',
  nurse: 'badge-yellow',
  care_worker: 'badge-green',
  kitchen_staff: 'badge-gray',
  housekeeper: 'badge-gray'
};

const roleLabel = {
  admin: 'Administrator',
  manager: 'Manager',
  nurse: 'Nurse',
  care_worker: 'Care Worker',
  kitchen_staff: 'Kitchen Staff',
  housekeeper: 'Housekeeper'
};

const emptyForm = {
  name: '', email: '', password: '',
  role: 'care_worker', contactNumber: '', shiftSchedule: 'Day'
};

export default function StaffPage() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editForm, setEditForm] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    getStaff()
      .then(r => setStaff(r.data))
      .finally(() => setLoading(false));
  }, []);

  const handleAdd = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await createStaff(form);
      setStaff(s => [...s, res.data]);
      setShowAddModal(false);
      setForm(emptyForm);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create staff member');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateStaff(editingId, editForm);
      setStaff(s => s.map(x => x._id === editingId ? res.data : x));
      setShowEditModal(false);
      setEditingId(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update staff member');
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (member) => {
    setEditingId(member._id);
    setEditForm({
      name: member.name,
      role: member.role,
      contactNumber: member.contactNumber || '',
      shiftSchedule: member.shiftSchedule || 'Day'
    });
    setShowEditModal(true);
  };

  const handleDeactivate = async (id, name) => {
    if (!window.confirm(`Deactivate ${name}? They will no longer be able to log in.`)) return;
    await deactivateStaff(id);
    setStaff(s => s.filter(x => x._id !== id));
  };

  return (
    <div>
      {/* Summary cards */}
      <div className="stat-grid mb-3">
        <div className="stat-card blue">
          <div className="stat-icon blue"><i className="ti ti-users" /></div>
          <div>
            <div className="stat-value">{staff.length}</div>
            <div className="stat-label">Total Staff</div>
          </div>
        </div>
        <div className="stat-card red">
          <div className="stat-icon red"><i className="ti ti-shield" /></div>
          <div>
            <div className="stat-value">{staff.filter(s => s.role === 'admin').length}</div>
            <div className="stat-label">Administrators</div>
          </div>
        </div>
        <div className="stat-card green">
          <div className="stat-icon green"><i className="ti ti-heart" /></div>
          <div>
            <div className="stat-value">{staff.filter(s => s.role === 'care_worker').length}</div>
            <div className="stat-label">Care Workers</div>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex-between mb-3">
        <span style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
          {staff.length} active staff member{staff.length !== 1 ? 's' : ''}
        </span>
        {isAdmin && (
          <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
            <i className="ti ti-user-plus" /> Add Staff Member
          </button>
        )}
      </div>

      {/* Staff table */}
      <div className="card">
        {loading ? (
          <div className="card-body"><div className="spinner" /></div>
        ) : staff.length === 0 ? (
          <div className="empty-state"><i className="ti ti-users" /><p>No staff members found</p></div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Contact</th>
                  <th>Shift</th>
                  <th>Member Since</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {staff.map(s => (
                  <tr key={s._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 34, height: 34, borderRadius: '50%',
                          background: 'var(--primary-light)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontWeight: 700, color: 'var(--primary)', fontSize: 13, flexShrink: 0
                        }}>
                          {s.name.charAt(0)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600 }}>{s.name}</div>
                          {s._id === user._id && (
                            <div style={{ fontSize: 11, color: 'var(--teal)', fontWeight: 500 }}>You</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="mono">{s.email}</td>
                    <td>
                      <span className={`badge ${roleBadge[s.role] || 'badge-gray'}`}>
                        {roleLabel[s.role] || s.role}
                      </span>
                    </td>
                    <td className="mono">{s.contactNumber || '—'}</td>
                    <td>
                      <span className="badge badge-gray">
                        <i className="ti ti-clock" style={{ fontSize: 11 }} /> {s.shiftSchedule}
                      </span>
                    </td>
                    <td className="mono" style={{ fontSize: 12 }}>
                      {new Date(s.createdAt).toLocaleDateString('en-GB')}
                    </td>
                    {isAdmin && (
                      <td>
                        <div className="flex gap-2">
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => openEdit(s)}
                          >
                            <i className="ti ti-edit" /> Edit
                          </button>
                          {s._id !== user._id && (
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeactivate(s._id, s.name)}
                            >
                              <i className="ti ti-user-minus" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Staff Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span>
                <i className="ti ti-user-plus" style={{ marginRight: 8, color: 'var(--primary)' }} />
                Add Staff Member
              </span>
              <button className="modal-close" onClick={() => setShowAddModal(false)}>
                <i className="ti ti-x" />
              </button>
            </div>
            <form onSubmit={handleAdd}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Full Name *</label>
                    <input
                      className="form-control"
                      value={form.name}
                      onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                      required
                      placeholder="e.g. Sarah Jones"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email Address *</label>
                    <input
                      className="form-control"
                      type="email"
                      value={form.email}
                      onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                      required
                      placeholder="e.g. sarah@oneforall.com"
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Password *</label>
                    <input
                      className="form-control"
                      type="password"
                      value={form.password}
                      onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                      required
                      placeholder="Minimum 6 characters"
                      minLength={6}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Role *</label>
                    <select
                      className="form-control"
                      value={form.role}
                      onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                    >
                      <option value="care_worker">Care Worker</option>
                      <option value="manager">Manager</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Contact Number</label>
                    <input
                      className="form-control"
                      value={form.contactNumber}
                      onChange={e => setForm(f => ({ ...f, contactNumber: e.target.value }))}
                      placeholder="e.g. 07700900123"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Shift Schedule</label>
                    <select
                      className="form-control"
                      value={form.shiftSchedule}
                      onChange={e => setForm(f => ({ ...f, shiftSchedule: e.target.value }))}
                    >
                      <option value="Day">Day</option>
                      <option value="Night">Night</option>
                      <option value="Rotating">Rotating</option>
                    </select>
                  </div>
                </div>
                <div style={{
                  background: 'var(--primary-light)', borderRadius: 8,
                  padding: '10px 14px', fontSize: 12.5, color: 'var(--primary)'
                }}>
                  <i className="ti ti-info-circle" style={{ marginRight: 6 }} />
                  The new staff member will be able to log in immediately using their email and password.
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving
                    ? 'Creating...'
                    : <><i className="ti ti-check" /> Create Staff Member</>
                  }
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Staff Modal */}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span>
                <i className="ti ti-edit" style={{ marginRight: 8, color: 'var(--primary)' }} />
                Edit Staff Member
              </span>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>
                <i className="ti ti-x" />
              </button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Full Name *</label>
                    <input
                      className="form-control"
                      value={editForm.name}
                      onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Role *</label>
                    <select
                      className="form-control"
                      value={editForm.role}
                      onChange={e => setEditForm(f => ({ ...f, role: e.target.value }))}
                    >
                      <option value="care_worker">Care Worker</option>
                      <option value="manager">Manager</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Contact Number</label>
                    <input
                      className="form-control"
                      value={editForm.contactNumber}
                      onChange={e => setEditForm(f => ({ ...f, contactNumber: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Shift Schedule</label>
                    <select
                      className="form-control"
                      value={editForm.shiftSchedule}
                      onChange={e => setEditForm(f => ({ ...f, shiftSchedule: e.target.value }))}
                    >
                      <option value="Day">Day</option>
                      <option value="Night">Night</option>
                      <option value="Rotating">Rotating</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving
                    ? 'Saving...'
                    : <><i className="ti ti-check" /> Save Changes</>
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