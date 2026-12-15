import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ClipboardList, Search, Calendar, Users, FileText, ArrowLeft, BookOpen, Layers, X, Eye, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getAssignments, getAssignmentSubmissions, getStudents, getDepartments, downloadAssignmentSubmission } from '../../api/index';
import useRealtimeSync from '../../hooks/useRealtimeSync';
import '../admin/UserManagementCommon.css';

const AdminAssignments = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [assignments, setAssignments] = useState([]);
  const [dbDepartments, setDbDepartments] = useState([]);
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('All Departments');

  const [viewingAssignment, setViewingAssignment] = useState(null);
  const [submissionsModalOpen, setSubmissionsModalOpen] = useState(false);
  const [assignmentSubmissions, setAssignmentSubmissions] = useState([]);
  const [classStudents, setClassStudents] = useState([]);
  const [subsLoading, setSubsLoading] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState(null);

  const handleDownloadSubmission = async (sub) => {
    if (!sub) return;
    const name = sub.fileName || `${sub.studentName || 'submission'}_assignment`;
    if (sub.fileData) {
      const a = document.createElement('a');
      a.href = sub.fileData;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }
    if (!sub._id) return;
    try {
      const res = await downloadAssignmentSubmission(sub._id);
      const blob = new Blob([res.data], { type: res.headers?.['content-type'] || 'application/octet-stream' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.headers?.['content-type']?.includes('text/plain') && !name.endsWith('.txt') ? `${name}.txt` : name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Download failed:', err);
      alert('Failed to download student submission.');
    }
  };

  const handleViewSubmission = async (sub) => {
    if (!sub) return;
    setSelectedSubmission(sub);
    if (sub.fileData && typeof sub.fileData === 'string' && sub.fileData.startsWith('data:')) {
      return;
    }
    if (sub._id && !sub.previewUrl) {
      try {
        const res = await downloadAssignmentSubmission(sub._id);
        const contentType = res.headers?.['content-type'] || 'application/octet-stream';
        const blob = new Blob([res.data], { type: contentType });
        const url = window.URL.createObjectURL(blob);
        setSelectedSubmission(prev => prev && prev._id === sub._id ? { ...prev, previewUrl: url, previewType: contentType } : prev);
      } catch {
        // Keep metadata details visible even if binary preview fails
      }
    }
  };

  const normalizeSem = (val) => {
    const s = String(val || '').trim().toLowerCase();
    const m = s.match(/\d+/);
    return m ? m[0] : s;
  };

  const openSubmissions = async (assignment) => {
    setViewingAssignment(assignment);
    setSelectedSubmission(null);
    setSubmissionsModalOpen(true);
    setSubsLoading(true);
    try {
      const subRes = await getAssignmentSubmissions(assignment._id || assignment.id);
      const subs = Array.isArray(subRes.data) ? subRes.data : [];
      setAssignmentSubmissions(subs);

      const stuRes = await getStudents();
      const allStuds = Array.isArray(stuRes.data) ? stuRes.data : [];
      const assignDept = String(assignment.department || '').trim().toLowerCase();
      const assignSem = normalizeSem(assignment.class || assignment.semester);

      const targetStudents = allStuds.filter(s => {
        const sDept = String(s.dept || s.department || s.courseName || s.course || '').trim().toLowerCase();
        const sSem = normalizeSem(s.sem || s.semester);
        const deptOk = !assignDept || sDept === assignDept || sDept.includes(assignDept) || assignDept.includes(sDept);
        const semOk = !assignSem || sSem === assignSem;
        return deptOk && semOk;
      });

      // Ensure every submitted student is also represented in the student list
      const merged = [...targetStudents];
      subs.forEach((sub, idx) => {
        const subId = String(sub.studentId || sub.student || sub.studentRollNo || '').trim().toLowerCase();
        const subName = String(sub.studentName || sub.name || '').trim().toLowerCase();
        const alreadyIn = merged.some(st => {
          const stIds = [st._id, st.id, st.referenceId, st.rollNo].filter(Boolean).map(v => String(v).trim().toLowerCase());
          const stName = String(st.name || '').trim().toLowerCase();
          return (subId && stIds.includes(subId)) || (subName && stName === subName);
        });
        if (!alreadyIn) {
          merged.push({
            _id: sub.studentId || `sub-${idx}`,
            id: sub.studentRollNo || sub.studentId || '',
            rollNo: sub.studentRollNo || sub.studentId || '',
            name: sub.studentName || sub.name || `Student (${sub.studentId || idx + 1})`
          });
        }
      });

      setClassStudents(merged);
    } catch (err) {
      console.error(err);
    } finally {
      setSubsLoading(false);
    }
  };

  const loadData = useCallback(async () => {
    try {
      const [res, deptsRes] = await Promise.all([
        getAssignments().catch(() => ({ data: [] })),
        getDepartments().catch(() => ({ data: [] }))
      ]);
      setAssignments(res.data || []);
      setDbDepartments(Array.isArray(deptsRes?.data) ? deptsRes.data : []);
    } catch (err) {
      console.error('Failed to load assignments', err);
      const savedAssignments = localStorage.getItem(`erp_assignments_${sessionStorage.getItem('tenantId') || 'mock_college_id'}`);
      if (savedAssignments) {
        setAssignments(JSON.parse(savedAssignments));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const session = sessionStorage.getItem('admin_session');
    if (!session) {
      navigate('/login');
      return;
    }
    loadData();
  }, [navigate, loadData]);

  useRealtimeSync(loadData, 'assignments');

  const departments = [
    'All Departments',
    ...Array.from(
      new Set([
        ...dbDepartments.map(d => d.name || d.departmentName || d),
        ...assignments.map(a => a.department).filter(Boolean)
      ])
    )
  ];

  // Filter assignments by selected department
  let filteredAssignments = assignments;
  if (filterDept !== 'All Departments') {
    filteredAssignments = filteredAssignments.filter(a => {
      let dept = a.department;
      if (dept === 'Computer Science') dept = 'Computer Science Engineering';
      else if (dept === 'Electronics & Comm.') dept = 'Electronics & Communication Engineering';
      else if (dept === 'Electrical Engg.') dept = 'Electrical & Electronics Engineering';
      else if (dept === 'Mechanical Engg.') dept = 'Mechanical Engineering';
      else if (dept === 'Civil Engg.') dept = 'Civil Engineering';
      else if (dept === 'Information Tech.') dept = 'Information Technology';
      return dept === filterDept;
    });
  }

  filteredAssignments = filteredAssignments.filter(a =>
    a.title.toLowerCase().includes(search.toLowerCase()) ||
    a.subject.toLowerCase().includes(search.toLowerCase()) ||
    a.faculty.toLowerCase().includes(search.toLowerCase()) ||
    (a.department && a.department.toLowerCase().includes(search.toLowerCase()))
  );

  const getDaysLeft = (dueDate) => {
    const today = new Date();
    const due = new Date(dueDate);
    const diffTime = due - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return 'Overdue';
    if (diffDays === 0) return 'Due Today';
    return `${diffDays} days left`;
  };

  return (
    <div className="assignments-management-staff animate-fade-in" style={{ padding: '2rem' }}>
      <div className="page-header-staff" style={{ background: 'transparent', padding: '0 0 1.5rem 0' }}>
        <div className="header-left">
          <div>
            <h1 style={{ fontSize: '1.8rem', fontWeight: '700', color: 'var(--text-main)' }}>College-Wide Assignments Oversight</h1>
            <p className="text-muted" style={{ marginTop: '0.3rem' }}>Monitor coursework and homework assigned by faculty across all departments.</p>
          </div>
        </div>
      </div>

      <div className="glass-card search-card-assignments" style={{ marginBottom: '1.5rem', borderRadius: '12px' }}>
        <div className="table-filters-bar" style={{ borderBottom: 'none', padding: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div className="search-box-attendance" style={{ flex: '1 1 200px', minWidth: '0' }}>
            <Search size={17} className="search-icon" />
            <input
              type="text"
              placeholder="Search by faculty, subject, title, or department..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="search-box-attendance" style={{ flex: '1 1 180px', minWidth: '0' }}>
            <Layers size={17} className="search-icon" />
            <select
              value={filterDept}
              onChange={e => setFilterDept(e.target.value)}
              style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-main)', width: '100%', paddingLeft: '0.5rem' }}
            >
              {departments.map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="assignments-grid">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="glass-card assignment-skeleton-card">
              <div className="skeleton" style={{ height: '24px', width: '40%', marginBottom: '1rem' }}></div>
              <div className="skeleton" style={{ height: '16px', width: '80%', marginBottom: '0.6rem' }}></div>
              <div className="skeleton" style={{ height: '36px', width: '100%' }}></div>
            </div>
          ))
        ) : filteredAssignments.length === 0 ? (
          <div className="glass-card no-assignments-banner col-span-full" style={{ padding: '3rem', textAlign: 'center' }}>
            <ClipboardList size={40} className="text-muted" style={{ marginBottom: '1rem', margin: '0 auto' }} />
            <h3>No Active Assignments</h3>
            <p className="text-muted">No assignments matching your filters have been posted.</p>
          </div>
        ) : (
          filteredAssignments.map(a => {
            const daysLeftStr = getDaysLeft(a.dueDate);
            const isOverdue = daysLeftStr === 'Overdue';
            const isDueToday = daysLeftStr === 'Due Today';

            return (
              <div key={a._id || a.id} className="glass-card assignment-card" onClick={() => openSubmissions(a)} style={{ display: 'flex', flexDirection: 'column', cursor: 'pointer' }}>
                <div className="assignment-card-header">
                  <span className="assignment-class-badge" style={{ background: 'var(--primary-light)', color: 'var(--primary)' }}>
                    {(() => {
                      let dept = a.department || 'General';
                      if (dept === 'Computer Science') dept = 'Computer Science Engineering';
                      else if (dept === 'Electronics & Comm.') dept = 'Electronics & Communication Engineering';
                      else if (dept === 'Electrical Engg.') dept = 'Electrical & Electronics Engineering';
                      else if (dept === 'Mechanical Engg.') dept = 'Mechanical Engineering';
                      else if (dept === 'Civil Engg.') dept = 'Civil Engineering';
                      else if (dept === 'Information Tech.') dept = 'Information Technology';
                      return dept;
                    })()} - {a.class}
                  </span>
                  <span className="instructor-label" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>By: {a.faculty}</span>
                </div>

                <div className="assignment-card-body" style={{ flex: 1 }}>
                  <h3 className="assignment-title" style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>{a.title}</h3>
                  <p className="assignment-subject-tag" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                    <BookOpen size={13} /> {a.subject}
                  </p>
                  <p className="assignment-desc" style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>"{a.description}"</p>
                </div>

                <div className="assignment-card-footer" style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <div className="assignment-meta-item" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      <Calendar size={14} className="meta-icon" />
                      <span>Due: <strong>{a.dueDate}</strong></span>
                    </div>

                    <div className="assignment-meta-item" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      <Users size={14} className="meta-icon" />
                      <span>Subs: <strong>{a.submissionsCount || 0}</strong></span>
                    </div>
                  </div>

                  <div className={`assignment-deadline-badge ${isOverdue ? 'overdue' : isDueToday ? 'today' : 'active'}`} style={{ 
                    padding: '0.2rem 0.6rem', 
                    borderRadius: '4px', 
                    fontSize: '0.75rem', 
                    fontWeight: '600',
                    background: isOverdue ? 'rgba(239, 68, 68, 0.1)' : isDueToday ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                    color: isOverdue ? '#ef4444' : isDueToday ? '#f59e0b' : '#10b981'
                  }}>
                    {daysLeftStr}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {submissionsModalOpen && viewingAssignment && typeof document !== 'undefined' && createPortal(
        <div
          className="mgmt-modal-overlay"
          style={{ zIndex: 9999 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSubmissionsModalOpen(false);
          }}
        >
          <div
            className="mgmt-modal-card"
            style={{ maxWidth: '520px', maxHeight: '82vh' }}
            onMouseDown={e => e.stopPropagation()}
            onClick={e => e.stopPropagation()}
          >
            <div className="mgmt-modal-hd">
              <div>
                <h3>Submissions: {viewingAssignment.title}</h3>
                <p>{viewingAssignment.department} • {viewingAssignment.class}</p>
              </div>
              <button
                type="button"
                onClick={() => setSubmissionsModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <div className="mgmt-modal-form" style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto' }}>
              {subsLoading ? (
                <p style={{ textAlign: 'center', padding: '16px 0', color: 'var(--text-muted)' }}>Loading submissions...</p>
              ) : (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '10px' }}>
                    <div style={{ background: 'var(--bg-secondary, #f8fafc)', padding: '10px 8px', borderRadius: '8px', textAlign: 'center', border: '1px solid var(--border-color, #e2e8f0)' }}>
                      <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted, #64748b)', textTransform: 'uppercase' }}>Total Students</div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main, #0f172a)', marginTop: '2px' }}>{classStudents.length}</div>
                    </div>
                    <div style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', padding: '10px 8px', borderRadius: '8px', textAlign: 'center', border: '1px solid rgba(16, 185, 129, 0.25)' }}>
                      <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase' }}>Submitted</div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 800, marginTop: '2px' }}>{assignmentSubmissions.length}</div>
                    </div>
                    <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '10px 8px', borderRadius: '8px', textAlign: 'center', border: '1px solid rgba(239, 68, 68, 0.25)' }}>
                      <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase' }}>Pending</div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 800, marginTop: '2px' }}>{Math.max(0, classStudents.length - assignmentSubmissions.length)}</div>
                    </div>
                  </div>

                  <div>
                    <h4 style={{ margin: '4px 0 8px', fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>Student List</h4>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, border: '1px solid var(--border-color, #e2e8f0)', borderRadius: '8px', overflow: 'hidden' }}>
                      {classStudents.length === 0 ? (
                        <li className="text-muted" style={{ padding: '14px', textAlign: 'center', fontSize: '0.84rem' }}>No students found in this class.</li>
                      ) : (
                        classStudents.map((student, idx) => {
                          const stIds = [student._id, student.id, student.referenceId, student.rollNo].filter(Boolean).map(v => String(v).trim().toLowerCase());
                          const stName = String(student.name || '').trim().toLowerCase();
                          const matchingSub = assignmentSubmissions.find(sub => {
                            const subId = String(sub.studentId || sub.student || sub.studentRollNo || '').trim().toLowerCase();
                            const subName = String(sub.studentName || sub.name || '').trim().toLowerCase();
                            return (subId && stIds.includes(subId)) || (subName && subName === stName);
                          });
                          const hasSubmitted = Boolean(matchingSub);
                          return (
                            <li key={student._id || student.id || idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', padding: '10px 12px', borderBottom: idx < classStudents.length - 1 ? '1px solid var(--border-color, #f1f5f9)' : 'none', fontSize: '0.84rem' }}>
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontWeight: 600, color: 'var(--text-main, #0f172a)' }}>
                                  {student.name}{student.rollNo || student.id ? ` (${student.rollNo || student.id})` : ''}
                                </div>
                                {hasSubmitted && matchingSub?.fileName && (
                                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted, #64748b)', marginTop: '2px' }}>
                                    {matchingSub.fileName}
                                  </div>
                                )}
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                                {hasSubmitted && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleViewSubmission(matchingSub)}
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        padding: '4px 9px',
                                        borderRadius: '6px',
                                        border: '1px solid #bfdbfe',
                                        background: '#eff6ff',
                                        color: '#102F5E',
                                        fontWeight: 700,
                                        fontSize: '0.74rem',
                                        cursor: 'pointer'
                                      }}
                                    >
                                      <Eye size={13} /> View
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDownloadSubmission(matchingSub)}
                                      title="Download submitted file"
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        padding: '4px 9px',
                                        borderRadius: '6px',
                                        border: '1px solid #cbd5e1',
                                        background: '#ffffff',
                                        color: '#334155',
                                        fontWeight: 700,
                                        fontSize: '0.74rem',
                                        cursor: 'pointer'
                                      }}
                                    >
                                      <Download size={13} /> Download
                                    </button>
                                  </>
                                )}
                                <span style={{
                                  color: hasSubmitted ? '#15803d' : '#dc2626',
                                  background: hasSubmitted ? '#dcfce7' : '#fee2e2',
                                  padding: '3px 9px',
                                  borderRadius: '12px',
                                  fontWeight: 700,
                                  fontSize: '0.74rem',
                                  flexShrink: 0
                                }}>
                                  {hasSubmitted ? '✓ Submitted' : 'Pending'}
                                </span>
                              </div>
                            </li>
                          );
                        })
                      )}
                    </ul>
                  </div>

                  {selectedSubmission && (
                    <div style={{ marginTop: '10px', padding: '12px', borderRadius: '10px', border: '1px solid #bfdbfe', background: '#f8fafc' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                        <strong style={{ fontSize: '0.84rem', color: '#0f172a' }}>
                          Submission Details: {selectedSubmission.studentName || selectedSubmission.studentId}
                        </strong>
                        <button
                          type="button"
                          onClick={() => setSelectedSubmission(null)}
                          style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600 }}
                        >
                          Hide
                        </button>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#475569', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div><strong>File:</strong> {selectedSubmission.fileName || 'Submitted Document'}</div>
                        {selectedSubmission.submittedAt && (
                          <div><strong>Submitted At:</strong> {new Date(selectedSubmission.submittedAt).toLocaleString()}</div>
                        )}
                        {selectedSubmission.remarks && (
                          <div><strong>Notes:</strong> {selectedSubmission.remarks}</div>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
                        {(selectedSubmission.previewUrl || selectedSubmission.fileData) && (
                          <a
                            href={selectedSubmission.previewUrl || selectedSubmission.fileData}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '5px 10px',
                              borderRadius: '6px',
                              background: '#0B2348',
                              color: '#ffffff',
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              textDecoration: 'none'
                            }}
                          >
                            <Eye size={13} /> Open in New Tab
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDownloadSubmission(selectedSubmission)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '5px 10px',
                            borderRadius: '6px',
                            border: '1px solid #cbd5e1',
                            background: '#ffffff',
                            color: '#1e293b',
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          <Download size={13} /> Download File
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="mgmt-modal-ft" style={{ padding: '12px 20px', margin: 0, borderTop: '1px solid var(--border-color, #e2e8f0)', flexShrink: 0 }}>
              <button
                type="button"
                onClick={() => setSubmissionsModalOpen(false)}
                style={{ padding: '0.55rem 1.15rem', borderRadius: '8px', border: '1px solid var(--border-color, #cbd5e1)', background: 'transparent', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main, #0f172a)', cursor: 'pointer', fontFamily: 'inherit' }}
              >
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

export default AdminAssignments;
