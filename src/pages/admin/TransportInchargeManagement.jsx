import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  ShieldCheck, Plus, Trash2, Edit2, Search, RefreshCw, X, Mail, Phone,
  UserCheck, Users, CheckCircle, XCircle, Eye, EyeOff, Bus, AlertTriangle
} from 'lucide-react';
import {
  getDriverIncharges,
  createDriverIncharge,
  updateDriverIncharge,
  toggleDriverInchargeStatus,
  deleteDriverIncharge
} from '../../api/index';
import useRealtimeSync from '../../hooks/useRealtimeSync';
import {
  cleanPhoneInput,
  cleanEmailInput,
  getMobileValidationError,
  getEmailValidationError
} from '../../utils/validationHelper';
import './UserManagementCommon.css';

const EMPTY_FORM = {
  name: '',
  email: '',
  password: '',
  phone: '',
  employeeId: '',
  status: 'Active'
};

const TransportInchargeManagement = () => {
  const [incharges, setIncharges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [viewDriversTarget, setViewDriversTarget] = useState(null);

  const fetchIncharges = useCallback(async (isManual = false) => {
    try {
      if (isManual) setRefreshing(true);
      const res = await getDriverIncharges();
      setIncharges(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to load transport incharges:', err);
      setIncharges([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useRealtimeSync(fetchIncharges, ['transport', 'drivers', 'transport-drivers', 'users']);

  useEffect(() => {
    fetchIncharges();
  }, [fetchIncharges]);

  const openAdd = () => {
    setEditTarget(null);
    setFormData(EMPTY_FORM);
    setShowPassword(false);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditTarget(item);
    setFormData({
      name: item.name || '',
      email: item.email || '',
      password: '',
      phone: item.phone || '',
      employeeId: item.referenceId || '',
      status: item.status || 'Active'
    });
    setShowPassword(false);
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!formData.name.trim() || !formData.email.trim() || (!editTarget && !formData.password.trim())) {
      setFormError('Full name, login email, and password are required.');
      return;
    }

    const emailErr = getEmailValidationError(formData.email, 'Login Email');
    if (emailErr) {
      setFormError(emailErr);
      return;
    }

    if (formData.phone && formData.phone.trim()) {
      const phoneErr = getMobileValidationError(formData.phone, 'Contact Phone', false);
      if (phoneErr) {
        setFormError(phoneErr);
        return;
      }
    }

    try {
      setSubmitting(true);
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone ? formData.phone.trim() : '',
        employeeId: formData.employeeId ? formData.employeeId.trim() : '',
        status: formData.status || 'Active'
      };
      if (formData.password && formData.password.trim()) {
        payload.password = formData.password.trim();
      }

      if (editTarget) {
        await updateDriverIncharge(editTarget._id, payload);
      } else {
        await createDriverIncharge(payload);
      }

      setModalOpen(false);
      setFormData(EMPTY_FORM);
      await fetchIncharges(true);
    } catch (err) {
      setFormError(err.response?.data?.message || err.message || 'Failed to save Transport Incharge.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (item) => {
    const nextStatus = (item.status || 'Active') === 'Active' ? 'Inactive' : 'Active';
    try {
      await toggleDriverInchargeStatus(item._id, nextStatus);
      await fetchIncharges(true);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status.');
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Remove Transport Incharge "${item.name}"?`)) return;
    try {
      await deleteDriverIncharge(item._id);
      await fetchIncharges(true);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete Transport Incharge.');
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incharges.filter((u) => {
      const matchSearch = !q ||
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q) ||
        (u.referenceId || '').toLowerCase().includes(q);
      const isAct = (u.status || 'Active') === 'Active';
      const matchStatus = statusFilter === 'All' || (statusFilter === 'Active' ? isAct : !isAct);
      return matchSearch && matchStatus;
    });
  }, [incharges, search, statusFilter]);

  const totalActive = incharges.filter((u) => (u.status || 'Active') === 'Active').length;
  const totalInactive = incharges.length - totalActive;
  const totalDriversAdded = incharges.reduce((sum, u) => sum + (u.driversCount || 0), 0);

  return (
    <div className="management-page">
      {/* Header Card */}
      <div className="mgmt-header-card">
        <div className="mgmt-header-bar" style={{ background: 'linear-gradient(90deg, #0f766e, #0284c7)' }} />
        <div className="mgmt-header-top">
          <div className="mgmt-header-title-area">
            <div className="mgmt-sync-badge">
              <span className="mgmt-sync-dot" />
              <span>Real-Time Transport Sync</span>
            </div>
            <h1>Transport Incharge Management</h1>
            <p>
              Provision Transport Incharge credentials, control portal access, and monitor drivers added by each incharge.
            </p>
          </div>
          <div className="mgmt-header-actions">
            <button
              type="button"
              onClick={() => fetchIncharges(true)}
              className="btn-ghost"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <RefreshCw size={15} className={refreshing ? 'spinning' : ''} /> Refresh
            </button>
            <button
              type="button"
              onClick={openAdd}
              className="btn-primary shadow-glow"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Plus size={16} /> Add Transport Incharge
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mgmt-kpi-grid-4">
        <div className="mgmt-kpi-card">
          <div className="mgmt-kpi-icon" style={{ background: 'rgba(15, 118, 110, 0.12)', color: '#0f766e' }}>
            <UserCheck size={20} />
          </div>
          <div className="mgmt-kpi-info">
            <span className="mgmt-kpi-label">Total Incharges</span>
            <span className="mgmt-kpi-value">{incharges.length}</span>
          </div>
        </div>
        <div className="mgmt-kpi-card">
          <div className="mgmt-kpi-icon" style={{ background: 'rgba(16, 185, 129, 0.12)', color: '#10b981' }}>
            <CheckCircle size={20} />
          </div>
          <div className="mgmt-kpi-info">
            <span className="mgmt-kpi-label">Active Portals</span>
            <span className="mgmt-kpi-value">{totalActive}</span>
          </div>
        </div>
        <div className="mgmt-kpi-card">
          <div className="mgmt-kpi-icon" style={{ background: 'rgba(239, 68, 68, 0.12)', color: '#ef4444' }}>
            <XCircle size={20} />
          </div>
          <div className="mgmt-kpi-info">
            <span className="mgmt-kpi-label">Inactive</span>
            <span className="mgmt-kpi-value">{totalInactive}</span>
          </div>
        </div>
        <div className="mgmt-kpi-card">
          <div className="mgmt-kpi-icon" style={{ background: 'rgba(37, 99, 235, 0.12)', color: '#2563eb' }}>
            <Bus size={20} />
          </div>
          <div className="mgmt-kpi-info">
            <span className="mgmt-kpi-label">Drivers Added</span>
            <span className="mgmt-kpi-value">{totalDriversAdded}</span>
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="mgmt-table-card">
        <div className="mgmt-filters-row">
          <div className="mgmt-search-box">
            <Search size={16} className="text-muted" />
            <input
              type="text"
              placeholder="Search by name, email, phone, or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="mgmt-search-input"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ padding: '0.5rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-color, #e2e8f0)', fontSize: '0.84rem' }}
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <div className="mgmt-table-wrapper">
          <table className="mgmt-table">
            <thead>
              <tr>
                <th>Incharge Profile</th>
                <th>Login Email</th>
                <th>Phone</th>
                <th>Drivers Added</th>
                <th>Status</th>
                <th style={{ textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                    Loading Transport Incharges...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                    <ShieldCheck size={34} style={{ margin: '0 auto 8px', opacity: 0.4 }} />
                    <p style={{ margin: 0, fontWeight: 700, color: 'var(--text-main)' }}>No Transport Incharges Found</p>
                    <p style={{ margin: '4px 0 0', fontSize: '0.8rem' }}>Click "Add Transport Incharge" to create login credentials.</p>
                  </td>
                </tr>
              ) : (
                filtered.map((user) => {
                  const isActive = (user.status || 'Active') === 'Active';
                  return (
                    <tr key={user._id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'linear-gradient(135deg, #0f766e, #0284c7)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
                            {(user.name || 'T').charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>{user.name}</div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted, #64748b)' }}>{user.referenceId || 'DIN'}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Mail size={13} className="text-muted" />
                          <span>{user.email}</span>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)' }}>
                          <Phone size={13} />
                          <span>{user.phone || 'Not Provided'}</span>
                        </div>
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => setViewDriversTarget(user)}
                          style={{
                            padding: '0.25rem 0.65rem',
                            borderRadius: '6px',
                            border: '1px solid rgba(37, 99, 235, 0.25)',
                            background: 'rgba(37, 99, 235, 0.08)',
                            color: '#2563eb',
                            fontWeight: 700,
                            fontSize: '0.76rem',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px'
                          }}
                        >
                          <Users size={13} /> {user.driversCount || 0} Driver{(user.driversCount || 0) === 1 ? '' : 's'}
                        </button>
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(user)}
                          title="Click to toggle Active / Inactive"
                          style={{
                            padding: '0.25rem 0.65rem',
                            borderRadius: '999px',
                            border: 'none',
                            cursor: 'pointer',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            background: isActive ? 'rgba(16, 185, 129, 0.14)' : 'rgba(239, 68, 68, 0.14)',
                            color: isActive ? '#059669' : '#dc2626'
                          }}
                        >
                          {isActive ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                          <button
                            type="button"
                            onClick={() => openEdit(user)}
                            className="btn-icon"
                            title="Edit Transport Incharge"
                          >
                            <Edit2 size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(user)}
                            className="btn-icon btn-icon-danger"
                            title="Delete Transport Incharge"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Transport Incharge Modal */}
      {modalOpen && createPortal(
        <div
          className="mgmt-modal-overlay erp-ref-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div
            className="mgmt-modal-card erp-ref-modal"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mgmt-modal-hd">
              <div>
                <h3>{editTarget ? 'Edit Transport Incharge' : 'Provision Transport Incharge'}</h3>
                <p>
                  {editTarget
                    ? 'Update Transport Incharge details, status, and portal credentials.'
                    : 'Create secure login credentials for the Driver Incharge Portal.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {formError && (
                  <div style={{ marginBottom: '10px', padding: '9px 12px', borderRadius: '8px', background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: '0.82rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <AlertTriangle size={15} />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="form-grid">
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label>Full Name *</label>
                    <input
                      type="text"
                      placeholder="e.g. Karthik M"
                      value={formData.name}
                      onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Login Email *</label>
                    <input
                      type="email"
                      placeholder="incharge@college.edu"
                      value={formData.email}
                      onChange={(e) => setFormData((p) => ({ ...p, email: cleanEmailInput(e.target.value) }))}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Portal Password {editTarget ? '(Optional)' : '*'}</label>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder={editTarget ? 'Leave blank to keep current' : 'Enter password'}
                        value={formData.password}
                        onChange={(e) => setFormData((p) => ({ ...p, password: e.target.value }))}
                        required={!editTarget}
                        style={{ paddingRight: '2.5rem' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        style={{ position: 'absolute', right: '8px', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted, #64748b)' }}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Contact Phone</label>
                    <input
                      type="tel"
                      maxLength={10}
                      inputMode="numeric"
                      placeholder="e.g. 9876543210"
                      value={formData.phone}
                      onChange={(e) => setFormData((p) => ({ ...p, phone: cleanPhoneInput(e.target.value) }))}
                    />
                  </div>

                  <div className="form-group">
                    <label>Employee ID</label>
                    <input
                      type="text"
                      placeholder="e.g. DIN-001"
                      value={formData.employeeId}
                      onChange={(e) => setFormData((p) => ({ ...p, employeeId: e.target.value }))}
                    />
                  </div>

                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label>Account Status</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData((p) => ({ ...p, status: e.target.value }))}
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-ghost" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary shadow-glow" disabled={submitting}>
                  {submitting ? 'Saving...' : editTarget ? 'Save Changes' : 'Create Transport Incharge'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* View Drivers Added by This Transport Incharge */}
      {viewDriversTarget && createPortal(
        <div
          className="mgmt-modal-overlay erp-ref-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setViewDriversTarget(null);
          }}
        >
          <div
            className="mgmt-modal-card erp-ref-modal"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mgmt-modal-hd">
              <div>
                <h3>Drivers Added by {viewDriversTarget.name}</h3>
                <p>{viewDriversTarget.email} • {viewDriversTarget.driversCount || 0} driver(s)</p>
              </div>
              <button
                type="button"
                onClick={() => setViewDriversTarget(null)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              {(!viewDriversTarget.driversCreated || viewDriversTarget.driversCreated.length === 0) ? (
                <p style={{ textAlign: 'center', color: 'var(--text-muted)', margin: '1.5rem 0' }}>
                  No drivers have been added by this Transport Incharge yet.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {viewDriversTarget.driversCreated.map((d) => (
                    <div key={d._id || d.driverId} style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-color, #e2e8f0)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{d.name}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          {d.driverId} · Lic: {d.license || 'N/A'} · {d.phone || 'N/A'}
                        </div>
                      </div>
                      <span style={{
                        padding: '2px 8px',
                        borderRadius: '999px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        background: (d.status || 'Active') === 'Active' ? 'rgba(16, 185, 129, 0.14)' : 'rgba(239, 68, 68, 0.14)',
                        color: (d.status || 'Active') === 'Active' ? '#059669' : '#dc2626'
                      }}>
                        {d.status || 'Active'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="modal-actions">
              <button type="button" className="btn-ghost" onClick={() => setViewDriversTarget(null)}>
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default TransportInchargeManagement;
