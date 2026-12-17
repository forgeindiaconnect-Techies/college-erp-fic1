import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { 
  ClipboardList, Search, Calendar, Users, FileText, ArrowLeft, 
  BookOpen, CheckCircle2, Clock, AlertCircle, Download, User, X, Eye 
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getAssignments, getAssignmentSubmissions, getStudents, downloadAssignmentSubmission } from '../../api/index';
import useRealtimeSync from '../../hooks/useRealtimeSync';

const getHodSession = () => {
  try { return JSON.parse(sessionStorage.getItem('hod_session')) || { dept: 'Computer Science' }; }
  catch { return { dept: 'Computer Science' }; }
};

const HodAssignments = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const hod = getHodSession();
  const DEPT = hod.dept || hod.department || 'Computer Science';

  const [assignments, setAssignments] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Submissions Modal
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

  const openSubmissions = async (assignment) => {
    setViewingAssignment(assignment);
    setSelectedSubmission(null);
    setSubmissionsModalOpen(true);
    setSubsLoading(true);
    try {
      const subRes = await getAssignmentSubmissions(assignment._id || assignment.id);
      setAssignmentSubmissions(subRes.data || []);
      
      const stuRes = await getStudents();
      const allStuds = stuRes.data || [];
      const targetStudents = allStuds.filter(s => 
        (s.dept === assignment.department || s.department === assignment.department) && 
        (s.sem === assignment.class || s.semester === assignment.class)
      );
      setClassStudents(targetStudents);
    } catch (err) {
      console.error(err);
    } finally {
      setSubsLoading(false);
    }
  };

  const fetchAssignments = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getAssignments();
      setAssignments(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.warn('Failed to fetch hod assignments');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAssignments();
  }, [fetchAssignments]);

  useRealtimeSync(fetchAssignments, 'assignments');

  const formatDate = (dateString) => {
    if (!dateString) return 'No due date';
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const getDaysLeft = (dueDate) => {
    if (!dueDate) return { text: 'Ongoing', color: '#0B2348', bg: '#eff6ff' };
    const today = new Date();
    const due = new Date(dueDate);
    const diffTime = due - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return { text: 'Overdue', color: '#e11d48', bg: '#ffe4e6' };
    if (diffDays === 0) return { text: 'Due Today', color: '#d97706', bg: '#fef3c7' };
    return { text: `${diffDays} days left`, color: '#15803d', bg: '#dcfce7' };
  };

  const filteredAssignments = useMemo(() => {
    return assignments.filter(a => {
      const q = search.toLowerCase();
      const matchSearch = (a.title || '').toLowerCase().includes(q) ||
                          (a.subject || '').toLowerCase().includes(q) ||
                          (a.faculty || '').toLowerCase().includes(q);
      const isOverdue = new Date(a.dueDate) < new Date();
      const matchStatus = statusFilter === 'All' || 
                          (statusFilter === 'Overdue' && isOverdue) || 
                          (statusFilter === 'Active' && !isOverdue);
      return matchSearch && matchStatus;
    });
  }, [assignments, search, statusFilter]);

  const totalSubmissionsCount = useMemo(() => assignments.reduce((a, b) => a + (Number(b.submissionsCount || b.submissions || 0)), 0), [assignments]);
  const overdueCount = useMemo(() => assignments.filter(a => new Date(a.dueDate) < new Date()).length, [assignments]);
  const uniqueFacultyCount = useMemo(() => new Set(assignments.map(a => a.faculty)).size, [assignments]);

  const handleExportCSV = () => {
    let csv = 'data:text/csv;charset=utf-8,';
    csv += `DEPARTMENT OF ${DEPT.toUpperCase()} - ASSIGNMENTS & HOMEWORK REPORT\n`;
    csv += `Generated On: ${new Date().toLocaleString('en-IN')}\n\n`;
    csv += 'Assignment Title,Subject,Faculty,Target Class / Sem,Due Date,Submissions,Status\n';
    filteredAssignments.forEach(a => {
      const status = getDaysLeft(a.dueDate).text;
      csv += `"${a.title}","${a.subject}","${a.faculty}","${a.class || a.department || 'All'}","${formatDate(a.dueDate)}",${a.submissionsCount || 0},"${status}"\n`;
    });
    const link = document.createElement('a');
    link.href = encodeURI(csv);
    link.download = `${DEPT.replace(/\s+/g, '_')}_Assignments_Report.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="hod-assignments-page animate-fade-in" style={{ maxWidth: '1400px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '22px' }}>
      
      {/* Top Header */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', borderBottom: '1px solid var(--border-color, #e2e8f0)', paddingBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(11, 35, 72,0.1)', color: '#0B2348', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ClipboardList size={24} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
              Coursework & Assignments — {DEPT}
            </h1>
            <p style={{ margin: '3px 0 0 0', fontSize: '0.85rem', color: 'var(--text-muted, #64748b)' }}>
              Oversight of homework, continuous assessment tasks, and student submission rates.
            </p>
          </div>
        </div>

        <div className="hod-header-actions" style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button 
            type="button" 
            onClick={handleExportCSV}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', fontSize: '0.82rem', fontWeight: 700, background: 'var(--bg-card, #ffffff)', color: 'var(--text-main, #0f172a)', border: '1px solid var(--border-color, #e2e8f0)', borderRadius: '10px', cursor: 'pointer' }}
          >
            <Download size={14} /> Export Assignments (.CSV)
          </button>
        </div>
      </div>

      {/* 4-KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '14px' }}>
        <div style={{ background: 'var(--bg-card, #ffffff)', padding: '18px 20px', borderRadius: '14px', border: '1px solid #bfdbfe' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0B2348', textTransform: 'uppercase' }}>Active Tasks</span>
            <div style={{ width: '34px', height: '34px', borderRadius: '8px', background: 'rgba(11, 35, 72,0.1)', color: '#0B2348', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <BookOpen size={17} />
            </div>
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main, #0f172a)', marginTop: '6px' }}>
            {assignments.length}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted, #64748b)', marginTop: '2px' }}>
            Total Coursework Assigned
          </div>
        </div>

        <div style={{ background: 'var(--bg-card, #ffffff)', padding: '18px 20px', borderRadius: '14px', border: '1px solid #bbf7d0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#16a34a', textTransform: 'uppercase' }}>Submissions Logged</span>
            <div style={{ width: '34px', height: '34px', borderRadius: '8px', background: 'rgba(22,163,74,0.1)', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle2 size={17} />
            </div>
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#15803d', marginTop: '6px' }}>
            {totalSubmissionsCount}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#16a34a', marginTop: '2px', fontWeight: 600 }}>
            Student Turn-ins Verified
          </div>
        </div>

        <div style={{ background: 'var(--bg-card, #ffffff)', padding: '18px 20px', borderRadius: '14px', border: '1px solid #fecdd3' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#e11d48', textTransform: 'uppercase' }}>Overdue Deadlines</span>
            <div style={{ width: '34px', height: '34px', borderRadius: '8px', background: 'rgba(225,29,72,0.1)', color: '#e11d48', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Clock size={17} />
            </div>
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#be123c', marginTop: '6px' }}>
            {overdueCount}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#e11d48', marginTop: '2px', fontWeight: 600 }}>
            Past Due Date
          </div>
        </div>

        <div style={{ background: 'var(--bg-card, #ffffff)', padding: '18px 20px', borderRadius: '14px', border: '1px solid #ddd6fe' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#7c3aed', textTransform: 'uppercase' }}>Faculty Assigned</span>
            <div style={{ width: '34px', height: '34px', borderRadius: '8px', background: 'rgba(124,58,237,0.1)', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User size={17} />
            </div>
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#6d28d9', marginTop: '6px' }}>
            {uniqueFacultyCount} Staff
          </div>
          <div style={{ fontSize: '0.75rem', color: '#7c3aed', marginTop: '2px', fontWeight: 600 }}>
            Active Instructors
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div style={{
        background: 'var(--bg-card, #ffffff)',
        borderRadius: '14px',
        border: '1px solid var(--border-color, #e2e8f0)',
        padding: '16px 20px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          background: 'var(--bg-secondary, #f8fafc)',
          border: '1px solid var(--border-color, #e2e8f0)',
          borderRadius: '8px',
          padding: '7px 14px',
          flex: 1,
          minWidth: '260px'
        }}>
          <Search size={15} color="var(--text-muted, #64748b)" />
          <input 
            type="text" 
            placeholder="Search by assignment title, subject, or faculty instructor..." 
            value={search} 
            onChange={e => setSearch(e.target.value)}
            style={{ background: 'transparent', border: 'none', outline: 'none', fontSize: '0.85rem', color: 'var(--text-main, #0f172a)', width: '100%' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <select 
            value={statusFilter} 
            onChange={e => setStatusFilter(e.target.value)}
            style={{ background: 'var(--bg-secondary, #f8fafc)', border: '1px solid var(--border-color, #e2e8f0)', borderRadius: '8px', padding: '7px 14px', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main, #0f172a)', outline: 'none', cursor: 'pointer' }}
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active Deadlines</option>
            <option value="Overdue">Overdue Deadlines</option>
          </select>
        </div>
      </div>

      {/* Assignments Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
        {loading ? (
          <div style={{ gridColumn: '1 / -1', padding: '40px', textAlign: 'center', color: 'var(--text-muted, #64748b)' }}>Loading coursework data...</div>
        ) : filteredAssignments.length === 0 ? (
          <div style={{ gridColumn: '1 / -1', padding: '40px', textAlign: 'center', background: 'var(--bg-card, #ffffff)', borderRadius: '14px', border: '1px solid var(--border-color, #e2e8f0)', color: 'var(--text-muted, #64748b)' }}>
            No coursework assignments found matching your filter.
          </div>
        ) : (
          filteredAssignments.map((a, idx) => {
            const daysLeft = getDaysLeft(a.dueDate);
            return (
              <div 
                key={a._id || a.id || idx}
                style={{
                  background: 'var(--bg-card, #ffffff)',
                  borderRadius: '14px',
                  border: '1px solid var(--border-color, #e2e8f0)',
                  padding: '20px',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '14px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', gap: '8px' }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: '#eff6ff', color: '#0B2348' }}>
                      {a.class || DEPT}
                    </span>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: daysLeft.bg, color: daysLeft.color }}>
                      {daysLeft.text}
                    </span>
                  </div>

                  <h3 style={{ margin: '0 0 6px 0', fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
                    {a.title}
                  </h3>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', fontWeight: 600, color: '#0B2348', marginBottom: '8px' }}>
                    <BookOpen size={14} />
                    <span>{a.subject}</span>
                  </div>

                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted, #64748b)', lineHeight: '1.4', background: 'var(--bg-secondary, #f8fafc)', padding: '10px', borderRadius: '8px' }}>
                    {a.description ? a.description.replace(/^"|"$/g, '') : 'No additional instructions provided.'}
                  </p>
                </div>

                <div style={{ borderTop: '1px solid var(--border-color, #f1f5f9)', paddingTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted, #64748b)' }}>
                    <Calendar size={14} />
                    <span>Due: <strong>{formatDate(a.dueDate)}</strong></span>
                  </div>

                  <button 
                    onClick={() => openSubmissions(a)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '5px 10px',
                      borderRadius: '6px',
                      border: '1px solid #bfdbfe',
                      background: '#eff6ff',
                      color: '#0B2348',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    <Eye size={13} /> {a.submissionsCount || a.submissions || 0} Submissions
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Submissions Inspector Modal */}
      {submissionsModalOpen && viewingAssignment && typeof document !== 'undefined' && createPortal(
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSubmissionsModalOpen(false);
          }}
        >
          <div
            style={{ background: 'var(--bg-card, #ffffff)', borderRadius: '16px', width: '100%', maxWidth: '660px', maxHeight: '85vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 20px 30px rgba(0,0,0,0.22)' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color, #e2e8f0)', padding: '16px 20px', flexShrink: 0 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
                  {viewingAssignment.title} — Submissions
                </h2>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted, #64748b)', marginTop: '2px' }}>
                  Subject: {viewingAssignment.subject} • Faculty: {viewingAssignment.faculty}
                </div>
              </div>
              <button onClick={() => setSubmissionsModalOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted, #64748b)' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: '16px 20px', overflowY: 'auto', flex: '1 1 auto', minHeight: 0 }}>
              {subsLoading ? (
                <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted, #64748b)' }}>Loading submissions...</div>
              ) : assignmentSubmissions.length === 0 ? (
                <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted, #64748b)' }}>
                  No students have submitted this assignment yet.
                </div>
              ) : (
                <>
                  <div className="table-container" style={{ maxHeight: '320px', overflowY: 'auto', overflowX: 'auto', width: '100%', WebkitOverflowScrolling: 'touch', border: '1px solid var(--border-color, #e2e8f0)', borderRadius: '10px' }}>
                    <table style={{ width: '100%', minWidth: '580px', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                      <thead>
                        <tr style={{ background: 'var(--bg-secondary, #f8fafc)', borderBottom: '1px solid var(--border-color, #e2e8f0)', color: 'var(--text-muted, #64748b)', textTransform: 'uppercase', fontSize: '0.7rem', fontWeight: 700 }}>
                          <th style={{ padding: '10px 12px', textAlign: 'left' }}>Student Name</th>
                          <th style={{ padding: '10px 12px', textAlign: 'left' }}>Submitted At</th>
                          <th style={{ padding: '10px 12px', textAlign: 'center' }}>Grade / Marks</th>
                          <th style={{ padding: '10px 12px', textAlign: 'center' }}>Status</th>
                          <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {assignmentSubmissions.map((s, idx) => (
                          <tr key={s._id || idx} style={{ borderBottom: '1px solid var(--border-color, #f1f5f9)' }}>
                            <td style={{ padding: '10px 12px', fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>
                              <div>{s.studentName || s.studentId}</div>
                              {s.fileName && (
                                <div style={{ fontSize: '0.72rem', fontWeight: 500, color: 'var(--text-muted, #64748b)' }}>{s.fileName}</div>
                              )}
                            </td>
                            <td style={{ padding: '10px 12px', color: 'var(--text-muted, #64748b)' }}>{formatDate(s.submittedAt || s.createdAt)}</td>
                            <td style={{ padding: '10px 12px', textAlign: 'center', fontWeight: 700, color: '#0B2348' }}>{s.marks !== undefined ? `${s.marks} / 100` : 'Pending Evaluation'}</td>
                            <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                              <span style={{ padding: '3px 9px', borderRadius: '12px', background: '#dcfce7', color: '#15803d', fontWeight: 700, fontSize: '0.72rem' }}>
                                ✓ Submitted
                              </span>
                            </td>
                            <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                <button
                                  type="button"
                                  onClick={() => handleViewSubmission(s)}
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
                                  onClick={() => handleDownloadSubmission(s)}
                                  title="Download submitted assignment"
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
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {selectedSubmission && (
                    <div style={{ marginTop: '12px', padding: '12px', borderRadius: '10px', border: '1px solid #bfdbfe', background: '#f8fafc' }}>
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

            <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '12px 20px', borderTop: '1px solid var(--border-color, #e2e8f0)', flexShrink: 0 }}>
              <button onClick={() => setSubmissionsModalOpen(false)} style={{ padding: '8px 18px', borderRadius: '8px', border: '1px solid var(--border-color, #cbd5e1)', background: 'transparent', fontWeight: 700, cursor: 'pointer' }}>Close</button>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
};

export default HodAssignments;
