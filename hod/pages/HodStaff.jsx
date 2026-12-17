import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Search, Edit2, Mail, Phone, X, BookOpen, Clock, CheckCircle, Plus } from 'lucide-react';
import {
  getStaff,
  updateStaff,
  createStaff,
  getEmployeeAttendanceStats,
  getFacultyAllocations,
  getSubjects
} from '../../api/index';
import { io } from 'socket.io-client';
import { getBackendURL } from '../../utils/backendUrl';
import './HodStaff.css';

// Try to grab logged in HOD session
const getHodSession = () => {
  try {
    const raw = sessionStorage.getItem('hod_session') || localStorage.getItem('erp_user');
    if (raw) return JSON.parse(raw);
    return { name: 'HOD', dept: 'TAMIL', role: 'HOD' };
  } catch (e) {
    return { name: 'HOD', dept: 'TAMIL', role: 'HOD' };
  }
};

const EMPTY_FORM = { id: '', name: '', email: '', phone: '', designation: 'Assistant Prof.', workload: '16', subjects: [], attendance: 0 };

const getInitials = (name) => name.replace('Dr. ', '').replace('Prof. ', '').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
const AVATAR_COLORS = ['bg-gradient-blue', 'bg-gradient-purple', 'bg-gradient-orange', 'bg-gradient-green', 'bg-gradient-teal'];

const HodStaff = () => {
  const hodSession = getHodSession();
  const HOD_DEPT = hodSession.dept;

  const [loading, setLoading] = useState(true);
  const [staff, setStaff] = useState([]);
  const [availableSubjects, setAvailableSubjects] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7)
  );

  /* Edit Modal state */
  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchStaff();

    const socket = io(getBackendURL());
    socket.on('staffUpdated', () => {
      fetchStaff();
    });

    return () => socket.disconnect();
  }, [selectedMonth]);

  const fetchStaff = async () => {
    try {
      const [resStaff, resAttStats, resSubs] = await Promise.all([
        getStaff().catch(() => ({ data: [] })),
        getEmployeeAttendanceStats({ month: selectedMonth })
          .catch(() => ({ data: {} })),
        getSubjects({ dept: HOD_DEPT }).catch(() => ({ data: [] }))
      ]);

      const backendData = resStaff.data || [];
      const attStats = resAttStats.data || {};
      const subsData = resSubs.data || [];
      const loadedSubNames = subsData.map(s => s.subjectName || s.name || s.subjectCode).filter(Boolean);
      setAvailableSubjects(loadedSubNames);

      const processed = backendData
        .filter(s => s.dept === HOD_DEPT || s.department === HOD_DEPT)
        .map(s => {
          const matchedKey = Object.keys(attStats).find(
            k =>
              k === s._id ||
              k === s.id ||
              k.toLowerCase() === s.email?.toLowerCase()
          );
          const stat = matchedKey ? attStats[matchedKey] : null;
          let calculatedAtt = 0;
          if (stat && stat.total > 0) {
            calculatedAtt = Math.round((stat.present / stat.total) * 100);
          }
          return {
            ...s,
            attendance: calculatedAtt,
            totalDays: stat?.total || 0,
            presentDays: stat?.present || 0,
            absentDays: stat?.absent || 0,
            lateDays: stat?.late || 0,
            leaveDays: stat?.leave || 0,
            lopDays: stat?.lop || 0
          };
        });

      setStaff(processed);
      setLoading(false);
    } catch (err) {
      console.warn('Backend staff load failed:', err.message);
      setStaff([]);
      setLoading(false);
    }
  };

  /* Backend already scoped to HOD dept – just apply search filter */
  const filtered = staff
    .filter(s => s.name.toLowerCase().includes(search.toLowerCase()) || s.id.toLowerCase().includes(search.toLowerCase()));

  const openAdd = () => {
    const nextNum = staff.length + 1;
    setForm({
      ...EMPTY_FORM,
      id: `STF${String(nextNum).padStart(3, '0')}`
    });
    setEditTarget(null);
    setSaved(false);
    setModalOpen(true);
  };

  const openEdit = (s) => {
    const targetId = s.id || s.staffId || s._id;
    setForm({
      id: targetId || '',
      name: s.name || '',
      email: s.email || '',
      phone: s.phone || '',
      designation: s.designation || 'Assistant Prof.',
      workload: s.workload ?? 16,
      attendance: s.attendance !== undefined ? s.attendance : 100,
      subjects: Array.isArray(s.subjects) ? [...s.subjects] : []
    });
    setEditTarget(targetId);
    setSaved(false);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditTarget(null);
    setForm(EMPTY_FORM);
  };

  const toggleSubject = (sub) => {
    setForm(f => ({
      ...f,
      subjects: f.subjects.includes(sub)
        ? f.subjects.filter(s => s !== sub)
        : [...f.subjects, sub]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (editTarget) {
      const updatedStaff = staff.map(s =>
        s.id === editTarget ? { ...s, workload: +form.workload, attendance: +form.attendance, subjects: form.subjects } : s
      );
      try {
        await updateStaff(editTarget, { workload: +form.workload, attendance: +form.attendance, subjects: form.subjects });
      } catch (err) {
        console.warn('Backend update failed, saving locally.');
      }
      setStaff(updatedStaff);
    } else {
      const newStaff = { ...form, workload: +form.workload, dept: HOD_DEPT, status: 'Pending Approval' };
      const updatedStaff = [newStaff, ...staff];
      try {
        await createStaff(newStaff);
      } catch (err) {
        console.warn('Backend create failed, saving locally.');
      }
      setStaff(updatedStaff);
    }
    
    setSaved(true);
    setTimeout(() => { closeModal(); setSaved(false); }, 800);
  };

  const getWorkloadColor = (w) => w > 18 ? 'text-danger' : w > 14 ? 'text-warning-cgpa' : 'text-success';

  return (
    <div className="staff-management animate-fade-in">
      <div className="page-header flex justify-between items-center">
        <div>
          <h1>Department Faculty</h1>
          <p className="text-muted">Manage subjects assignment and workloads for faculty in <strong>{HOD_DEPT}</strong>.</p>
        </div>
        <div className="header-actions flex items-center gap-3">
          <div className="filter-select-wrapper">
            <label htmlFor="attendance-month">Attendance Month</label>
            <input
              id="attendance-month"
              type="month"
              className="date-input"
              value={selectedMonth}
              onChange={e => setSelectedMonth(e.target.value)}
            />
          </div>

          <button
            className="btn-primary shadow-glow flex items-center gap-2"
            onClick={openAdd}
          >
            <Plus size={18} /> Add Faculty
          </button>
        </div>
      </div>

      {/* Summary Row */}
      <div className="sm-summary-row">
        <div className="sm-summary-card glass-card">
          <span className="sm-summary-label">Total Faculty</span>
          <span className="sm-summary-value">{filtered.length}</span>
        </div>
        <div className="sm-summary-card glass-card">
          <span className="sm-summary-label">Average Workload</span>
          <span className="sm-summary-value gradient-text">
            {filtered.length ? (filtered.reduce((a, b) => a + b.workload, 0) / filtered.length).toFixed(1) + 'h' : '—'}
          </span>
        </div>
        <div className="sm-summary-card glass-card">
          <span className="sm-summary-label">Avg Attendance</span>
          <span className="sm-summary-value text-success">
            {filtered.length ? (filtered.reduce((a, b) => a + b.attendance, 0) / filtered.length).toFixed(1) + '%' : '—'}
          </span>
        </div>
        <div className="sm-summary-card glass-card">
          <span className="sm-summary-label">Overloaded Faculty</span>
          <span className="sm-summary-value text-danger">{filtered.filter(s => s.workload > 18).length}</span>
        </div>
      </div>

      {/* Staff Table */}
      <div className="glass-card table-wrapper">
        <div className="filters-row">
          <div className="search-box">
            <Search size={18} className="text-muted" />
            <input type="text" placeholder="Search faculty by name or ID..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>#</th><th>Staff ID</th><th>Name</th><th>Designation</th>
                <th>Assigned Subjects</th><th>Weekly Workload</th><th>Attendance</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 3 }).map((_, i) => (
                <tr key={i}>{Array.from({ length: 8 }).map((_, j) => <td key={j}><div className="skeleton" style={{ height: '16px', borderRadius: '4px', width: j === 2 ? '150px' : '60px' }}></div></td>)}</tr>
              )) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="no-data">No faculty registered in this department.</td></tr>
              ) : filtered.map((s, idx) => (
                <tr key={s.id}>
                  <td className="text-muted">{idx + 1}</td>
                  <td><span className="roll-no">{s.id}</span></td>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className={`avatar-sm ${AVATAR_COLORS[idx % AVATAR_COLORS.length]}`}>{getInitials(s.name)}</div>
                      <div>
                        <p className="student-name-cell">{s.name}</p>
                        <div className="staff-contact">
                          <Mail size={11} />{s.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td><span className={`designation-badge ${s.designation === 'HOD' ? 'badge-hod' : ''}`}>{s.designation}</span></td>
                  <td>
                    <div className="subjects-list">
                      {s.subjects.length > 0 ? s.subjects.map(sub => (
                        <span key={sub} className="subject-tag">{sub}</span>
                      )) : <span className="no-subj-assigned">None Assigned</span>}
                    </div>
                  </td>
                  <td><span className={`font-semibold ${getWorkloadColor(s.workload)}`}>{s.workload}h</span></td>
                  <td>
                    <div
                      className="att-cell"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        gap: '5px',
                        minWidth: '190px'
                      }}
                    >
                      <strong style={{ color: s.attendance >= 75 ? '#059669' : '#dc2626' }}>
                        {s.attendance}%
                      </strong>

                      <span style={{ fontSize: '12px', color: 'var(--text-main)' }}>
                        {s.presentDays} Present · {s.absentDays} Absent
                      </span>

                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {s.lateDays} Late · {s.leaveDays} Leave · {s.lopDays} LOP
                      </span>
                    </div>
                  </td>
                  <td>
                    <span style={{
                      padding: '4px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold',
                      background: s.status === 'Pending Approval' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                      color: s.status === 'Pending Approval' ? '#d97706' : '#059669',
                      border: `1px solid ${s.status === 'Pending Approval' ? 'rgba(245, 158, 11, 0.3)' : 'rgba(16, 185, 129, 0.3)'}`
                    }}>
                      {s.status || 'Active'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && <div className="table-footer">Showing {filtered.length} faculty members under your department</div>}
      </div>

      {/* EDIT MODAL */}
      {modalOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="modal-overlay"
          style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
          onClick={closeModal}
        >
          <div
            className="modal-card glass-card"
            style={{ maxHeight: '82vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', width: '100%', maxWidth: '520px' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="modal-header" style={{ flexShrink: 0, padding: '14px 20px' }}>
              <div>
                <h2 style={{ fontSize: '1.08rem', margin: 0 }}>{editTarget ? 'Edit Faculty Load' : 'Add Department Faculty'}</h2>
                <p className="text-muted" style={{ fontSize: '0.8rem', marginTop: '2px', marginBottom: 0 }}>
                  {editTarget ? `Assign subjects and modify weekly hours${form.name ? ` for ${form.name}` : ''}.` : `Register a new faculty member in ${HOD_DEPT}.`}
                </p>
              </div>
              <button className="btn-icon" onClick={closeModal}><X size={18} /></button>
            </div>

            {saved && (
              <div className="modal-success-flash" style={{display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.6rem 1.25rem', background: 'rgba(16,185,129,0.1)', color: '#059669', fontSize: '0.85rem', fontWeight: 600, borderBottom: '1px solid rgba(16,185,129,0.2)', flexShrink: 0}}>
                <CheckCircle size={16} /> Workload settings saved!
              </div>
            )}

            <form onSubmit={handleSubmit} className="modal-form" style={{ overflowY: 'auto', flex: 1, minHeight: 0, padding: '16px 20px' }}>
              <div className="form-grid" style={{ gap: '12px' }}>
                <div className="form-group">
                  <label>Faculty Name</label>
                  <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} disabled={!!editTarget} style={editTarget ? { opacity: 0.6, cursor: 'not-allowed' } : {}} />
                </div>
                <div className="form-group">
                  <label>Staff ID</label>
                  <input required value={form.id} disabled style={{ opacity: 0.6, cursor: 'not-allowed' }} />
                </div>
                {!editTarget && (
                  <>
                    <div className="form-group">
                      <label>Email Address</label>
                      <input type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>Phone Number</label>
                      <input type="tel" required value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
                    </div>
                  </>
                )}
                <div className="form-group">
                  <label>Designation</label>
                  <select value={form.designation} onChange={e => setForm({ ...form, designation: e.target.value })} disabled={!!editTarget} style={editTarget ? { opacity: 0.6, cursor: 'not-allowed' } : {}}>
                    <option>Assistant Prof.</option>
                    <option>Associate Prof.</option>
                    <option>Professor</option>
                  </select>
                </div>
                <div className="form-group">
                  <label><Clock size={13} /> Weekly Workload (hours) *</label>
                  <input type="number" min="0" max="30" required value={form.workload} onChange={e => setForm({ ...form, workload: e.target.value })} />
                </div>
                {editTarget && (
                  <div className="form-group">
                    <label>Attendance %</label>
                    <input type="number" min="0" max="100" required value={form.attendance || ''} onChange={e => setForm({ ...form, attendance: e.target.value })} />
                  </div>
                )}
              </div>

              <div className="form-group" style={{ marginTop: '1.25rem' }}>
                <label><BookOpen size={13} /> Subjects Assignment</label>
                <div className="subjects-picker" style={{display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem', maxHeight: '180px', overflowY: 'auto', padding: '0.2rem'}}>
                  {availableSubjects.length > 0 ? (
                    availableSubjects.map(sub => (
                      <button type="button" key={sub}
                        className={`subject-pick-btn ${form.subjects.includes(sub) ? 'selected' : ''}`}
                        onClick={() => toggleSubject(sub)}
                        style={{
                          padding: '0.4rem 0.8rem', borderRadius: '20px', border: '1px solid var(--border-color)',
                          background: form.subjects.includes(sub) ? 'rgba(11, 35, 72,0.1)' : 'var(--bg-primary)',
                          borderColor: form.subjects.includes(sub) ? 'var(--primary)' : 'var(--border-color)',
                          color: form.subjects.includes(sub) ? 'var(--primary)' : 'var(--text-muted)',
                          fontSize: '0.82rem', fontWeight: form.subjects.includes(sub) ? '600' : '400',
                          cursor: 'pointer', transition: 'all 0.15s ease'
                        }}
                      >{sub}</button>
                    ))
                  ) : (
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted, #64748b)', fontStyle: 'italic', padding: '6px' }}>
                      No subjects configured for {HOD_DEPT}. Please add department subjects first.
                    </div>
                  )}
                </div>
              </div>

              <div className="modal-actions" style={{display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem', paddingTop: '0.85rem'}}>
                <button type="button" className="btn-ghost" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn-primary">Save Settings</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default HodStaff;
