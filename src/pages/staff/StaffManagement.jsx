import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Search, Plus, Filter, MoreVertical, Edit2, Trash2, Mail, Phone, Clock, AlertTriangle, CheckCircle, X, BookOpen, Eye, EyeOff } from 'lucide-react';
import { getStaff, createStaff, updateStaff, deleteStaff, approveStaff, getSubjects, getDepartments } from '../../api/index';
import useRealtimeSync from '../../hooks/useRealtimeSync';
import CustomSelect from '../../components/CustomSelect';
import { cleanPhoneInput, cleanEmailInput, getMobileValidationError, getEmailValidationError } from '../../utils/validationHelper';
import './StaffManagement.css';

const EMPTY_FORM = { name: '', email: '', phone: '', dept: '', designation: 'Assistant Prof.', workload: '', attendance: '95', status: 'Active' };

const getInitials = (name) => name.replace('Dr. ', '').replace('Prof. ', '').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
const AVATAR_COLORS = ['bg-gradient-blue', 'bg-gradient-purple', 'bg-gradient-orange', 'bg-gradient-green', 'bg-gradient-teal'];

const StaffManagement = () => {
  const [loading, setLoading] = useState(true);
  const [staff, setStaff] = useState([]);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [dbDepartments, setDbDepartments] = useState([]);

  useEffect(() => {
    fetchStaff();
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    try {
      const res = await getDepartments();
      setDbDepartments(res.data || []);
    } catch (err) {
      console.error('Failed to fetch departments:', err);
    }
  };

  // Auto-refresh when staff data changes on another dashboard
  useRealtimeSync(useCallback(() => { fetchStaff(false); }, []), 'staff');

  const fetchStaff = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const res = await getStaff();
      let allStaff = res.data || [];
      
      const local = localStorage.getItem('erp_staff');
      if (local) {
        const parsed = JSON.parse(local);
        const dbIds = new Set(allStaff.map(s => s.id || s._id));
        parsed.forEach(s => { if (!dbIds.has(s.id)) allStaff.push(s); });
      }
      setStaff(allStaff);
    } catch (err) {
      console.error('Failed to fetch staff:', err);
      const local = localStorage.getItem('erp_staff');
      setStaff(local ? JSON.parse(local) : []);
    } finally {
      setLoading(false);
    }
  };

  const filtered = staff.filter(s => {
    const isHod = s.designation === 'HOD' || (s.id && s.id.startsWith('HOD')) || (s.role === 'HOD');
    if (isHod) return false;
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase()) || (s.id && s.id.toLowerCase().includes(search.toLowerCase()));
    const matchDept = deptFilter === 'All' || s.dept === deptFilter;
    return matchSearch && matchDept;
  });

  const openAdd = () => { 
    const activeDepts = dbDepartments.length > 0 ? dbDepartments.map(d => d.name) : [];
    setForm({ ...EMPTY_FORM, dept: activeDepts[0] || '' }); 
    setEditTarget(null); 
    setModalOpen(true); 
  };
  const openEdit = (s) => { setForm({ ...s }); setEditTarget(s.id); setModalOpen(true); };
  const closeModal = () => { setModalOpen(false); setEditTarget(null); setForm(EMPTY_FORM); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const emailErr = getEmailValidationError(form.email, 'Staff Email');
    if (emailErr) {
      alert(emailErr);
      return;
    }
    if (form.phone && form.phone.trim()) {
      const phoneErr = getMobileValidationError(form.phone, 'Mobile number');
      if (phoneErr) {
        alert(phoneErr);
        return;
      }
    }
    if (editTarget) {
      const updatedStaff = staff.map(s => s.id === editTarget ? { ...s, ...form } : s);
      try {
        await updateStaff(editTarget, form);
      } catch (err) {
        console.warn('Backend update failed, saving locally.');
      }
      setStaff(updatedStaff);
    } else {
      const newId = `STF${String(staff.length + 1).padStart(3, '0')}`;
      const payload = { id: newId, ...form };
      const updatedStaff = [...staff, payload];
      try {
        const res = await createStaff(payload);
        updatedStaff[updatedStaff.length - 1] = res.data;
        setStaff(updatedStaff);
        closeModal();
      } catch (err) {
        console.error('Backend create failed:', err);
        alert(`Failed to save staff: ${err.response?.data?.message || err.message}`);
      }
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this staff member?')) {
      try {
        await deleteStaff(id);
        setStaff(prev => prev.filter(s => s.id !== id));
      } catch (err) {
        console.error('Delete failed:', err);
        alert('Failed to delete staff.');
      }
    }
  };

  const handleApprove = async (id) => {
    if (window.confirm('Approve this staff onboarding request?')) {
      try {
        try {
          await approveStaff(id);
        } catch {
          await updateStaff(id, { status: 'Active' });
        }
        setStaff(prev => prev.map(s => (s._id === id || s.id === id) ? { ...s, status: 'Active' } : s));
      } catch (err) {
        console.error('Approval failed:', err);
        alert('Failed to approve staff.');
      }
    }
  };

  const getWorkloadColor = (w) => w > 18 ? 'text-danger' : w > 14 ? 'text-warning-cgpa' : 'text-success';

  return (
    <div className="staff-management animate-fade-in">
      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
            <h1>Staff Management 👨‍🏫</h1>
            <div className="erp-live-sync-pill">
              <span className="erp-live-pulse-dot"></span>
              <span>Real-Time ERP Synced</span>
            </div>
          </div>
          <p className="text-muted">Centralized faculty registry, workload allocation, and department assignments.</p>
        </div>
        <button className="btn-primary shadow-glow" onClick={openAdd}><Plus size={18} /> Add Staff</button>
      </div>

      {/* Summary */}
      <div className="sm-summary-row">
        <div className="sm-summary-card glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <span className="sm-summary-label">Total Staff</span>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: 'rgba(79, 70, 229, 0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <BookOpen size={18} color="#4f46e5" />
            </div>
          </div>
          <span className="sm-summary-value">{staff.length}</span>
        </div>
        <div className="sm-summary-card glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <span className="sm-summary-label">Professors</span>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: 'rgba(139, 92, 246, 0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle size={18} color="#8b5cf6" />
            </div>
          </div>
          <span className="sm-summary-value gradient-text">{staff.filter(s => s.designation === 'Professor').length}</span>
        </div>
        <div className="sm-summary-card glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <span className="sm-summary-label">Avg Attendance</span>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: 'rgba(16, 185, 129, 0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Clock size={18} color="#10b981" />
            </div>
          </div>
          <span className="sm-summary-value text-success">
            {staff.length ? (staff.reduce((a, b) => a + (Number(b.attendance) || 0), 0) / staff.length).toFixed(1) + '%' : '—'}
          </span>
        </div>
        <div className="sm-summary-card glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <span className="sm-summary-label">Overloaded (&gt;18h)</span>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: 'rgba(239, 68, 68, 0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <AlertTriangle size={18} color="#ef4444" />
            </div>
          </div>
          <span className="sm-summary-value text-danger">{staff.filter(s => Number(s.workload) > 18).length}</span>
        </div>
      </div>

      <div className="glass-card table-wrapper">
        <div className="filters-row">
          <div className="search-box">
            <Search size={18} className="text-muted" />
            <input type="text" placeholder="Search by name or ID..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="filter-select-wrapper" style={{ width: '220px' }}>
            <CustomSelect 
              value={deptFilter} 
              onChange={e => setDeptFilter(e.target.value)}
              options={[
                { value: 'All', label: 'All Departments' },
                ...dbDepartments.map(d => ({ value: d.name, label: d.name }))
              ]}
            />
          </div>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>#</th><th>Staff Name</th><th>Staff ID</th><th>Department</th>
                <th>Subject</th><th>Email</th><th>Phone</th><th>Workload</th><th>Status</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>{Array.from({ length: 10 }).map((_, j) => <td key={j}><div className="skeleton" style={{ height: '16px', borderRadius: '4px', width: j === 1 ? '160px' : '70px' }}></div></td>)}</tr>
              )) : filtered.map((s, idx) => (
                <tr key={s.id}>
                  <td className="text-muted">{idx + 1}</td>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className={`avatar-sm ${AVATAR_COLORS[idx % AVATAR_COLORS.length]}`}>{getInitials(s.name)}</div>
                      <span className="font-semibold">{s.name}</span>
                    </div>
                  </td>
                  <td><span className="roll-no">{s.id}</span></td>
                  <td>{s.dept}</td>
                  <td className="text-muted">
                    Managed via Faculty Allocation module.
                  </td>
                  <td><span className="text-sm font-semibold">{s.email}</span></td>
                  <td><span className="text-sm">{s.phone || '—'}</span></td>
                  <td><span className={`font-semibold ${getWorkloadColor(s.workload)}`}>{s.workload}h</span></td>
                  <td>
                    <span className={`status-badge ${s.status === 'Active' ? 'badge-active' : s.status === 'Pending Approval' ? 'badge-warning' : 'badge-inactive'}`}
                          style={s.status === 'Pending Approval' ? { backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#d97706', border: '1px solid rgba(245, 158, 11, 0.3)' } : {}}>
                      {s.status || 'Active'}
                    </span>
                  </td>
                  <td>
                    <div className="action-buttons">
                      {s.status === 'Pending Approval' && (
                        <button
                          className="btn-icon text-success"
                          title="Approve Staff"
                          onClick={() => handleApprove(s._id || s.id)}
                          style={{ width: 'auto', padding: '4px 10px', gap: '4px', backgroundColor: '#dcfce7', color: '#15803d', fontWeight: 600, fontSize: '12px' }}
                        >
                          <CheckCircle size={14} /> Approve
                        </button>
                      )}
                      <button className="btn-icon" onClick={() => openEdit(s)}><Edit2 size={15} /></button>
                      <button className="btn-icon btn-icon-danger" onClick={() => handleDelete(s.id)}><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && <div className="table-footer">Showing {filtered.length} of {staff.length} staff members</div>}
      </div>

      {/* Modal */}
      {modalOpen && createPortal(
        <div 
          className="modal-overlay erp-ref-modal-overlay" 
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div 
            className="modal-card glass-card erp-ref-modal" 
            onMouseDown={e => e.stopPropagation()}
            onClick={e => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>{editTarget ? 'Edit Staff Member' : 'Add New Staff'}</h2>
                <p>Configure faculty profile, department assignment, workload, and portal access.</p>
              </div>
              <button className="btn-icon" type="button" onClick={closeModal}><X size={20} /></button>
            </div>
            <form 
              onSubmit={handleSubmit} 
              className="modal-form"
              autoComplete="off"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'submit') {
                  e.preventDefault();
                }
              }}
            >
              <div className="modal-body">
              <div className="form-grid">
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label>Full Name *</label>
                  <input 
                    required 
                    placeholder="e.g. Dr. Ananya Rao" 
                    value={form.name || ''} 
                    onChange={e => {
                      const val = e.target.value;
                      setForm(prev => ({ ...prev, name: val }));
                    }}
                    autoComplete="off"
                  />
                </div>
                <div className="form-group">
                  <label>Email *</label>
                  <input 
                    type="email" 
                    required 
                    placeholder="staff@college.edu" 
                    value={form.email || ''} 
                    onChange={e => {
                      const val = cleanEmailInput(e.target.value);
                      setForm(prev => ({ ...prev, email: val }));
                    }}
                    autoCapitalize="none"
                    style={{ textTransform: 'lowercase' }}
                    autoComplete="off"
                  />
                </div>
                <div className="form-group">
                  <label>Login Password {editTarget ? '' : '*'}</label>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input 
                      type={showPassword ? 'text' : 'password'} 
                      required={!editTarget} 
                      placeholder={editTarget ? "Leave blank to keep current" : "e.g. password123"} 
                      value={form.password || ''} 
                      onChange={e => {
                        const val = e.target.value;
                        setForm(prev => ({ ...prev, password: val }));
                      }}
                      autoComplete="new-password"
                      style={{ paddingRight: '2.5rem' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(p => !p)}
                      style={{ position: 'absolute', right: '8px', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted, #64748b)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4px' }}
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <div className="form-group">
                  <label><Phone size={13} /> Phone</label>
                  <input 
                    placeholder="10-digit number" 
                    value={form.phone || ''} 
                    onChange={e => {
                      const val = cleanPhoneInput(e.target.value);
                      setForm(prev => ({ ...prev, phone: val }));
                    }}
                    maxLength={10}
                    inputMode="numeric"
                    autoComplete="off"
                  />
                </div>
                <div className="form-group">
                  <label>Department *</label>
                  <CustomSelect 
                    value={form.dept}
                    onChange={e => {
                      const val = e.target.value;
                      setForm(prev => ({ ...prev, dept: val }));
                    }}
                    options={dbDepartments.map(d => ({ value: d.name, label: d.name }))}
                    placeholder="Select Department"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Weekly Workload (hrs)</label>
                  <input 
                    type="number" 
                    min="1" 
                    max="30" 
                    placeholder="e.g. 16" 
                    value={form.workload || ''} 
                    onChange={e => {
                      const val = e.target.value;
                      setForm(prev => ({ ...prev, workload: val }));
                    }}
                  />
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <CustomSelect 
                    value={form.status || 'Active'}
                    onChange={e => {
                      const val = e.target.value;
                      setForm(prev => ({ ...prev, status: val }));
                    }}
                    options={[
                      { value: 'Active', label: 'Active' },
                      { value: 'Inactive', label: 'Inactive' }
                    ]}
                  />
                </div>
              </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-ghost" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn-primary">{editTarget ? 'Save Changes' : 'Add Staff'}</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default StaffManagement;
