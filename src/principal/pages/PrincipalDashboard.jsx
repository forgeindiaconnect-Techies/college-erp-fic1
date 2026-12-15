import React, { useState, useEffect, useCallback } from 'react';
import { getUsers, getStaffSupportRequests, getClassMonitoringDailyStatus, getPrincipalClassSummary, getPlacementJobs, getMeetings, updateMeetingStatus } from '../../api/index';
import useRealtimeSync from '../../hooks/useRealtimeSync';
import { 
  Building2, Users, GraduationCap, UserCheck, 
  Sparkles, Search, Filter, ChevronRight, Briefcase, LifeBuoy, CheckCircle2, Clock, Play, Calendar, BookOpen, AlertCircle, Activity,
  Zap, FileCheck, Award, CreditCard, Megaphone
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import '../../pages/Dashboard.css';
import CollegeInfoCard from '../../components/common/CollegeInfoCard';
import EmployeeAttendanceCard from '../../components/common/EmployeeAttendanceCard';
import { RoleHeroSection } from '../../components/common/RoleDashboardUI';

export default function PrincipalDashboard() {
  const navigate = useNavigate();
  const [userName, setUserName] = useState('Principal');
  const [loading, setLoading] = useState(true);
  
  // Data State
  const [allUsers, setAllUsers] = useState([]);
  const [placementJobs, setPlacementJobs] = useState([]);
  const [scheduledMeetings, setScheduledMeetings] = useState([]);
  const [metrics, setMetrics] = useState({
    students: 0,
    staff: 0,
    hods: 0,
    depts: 0
  });
  const [departmentData, setDepartmentData] = useState({});
  const [selectedDept, setSelectedDept] = useState('All');
  const [academicSummary, setAcademicSummary] = useState({
    scheduled: 0,
    completed: 0,
    running: 0,
    pending: 0,
    attendanceSubmitted: 0,
    pendingAttendance: 0
  });

  // Fetch Users and Placement Data from Database
  const fetchData = useCallback(() => {
    getPrincipalClassSummary()
      .then(res => { if (res?.data) setAcademicSummary(res.data); })
      .catch(err => console.error(err));

    getPlacementJobs()
      .then(res => {
        const principalSession = JSON.parse(sessionStorage.getItem('principal_session') || sessionStorage.getItem('user_session') || '{}');
        const tenantId = sessionStorage.getItem('tenantId') || principalSession.tenantId || 'mock_college_id';
        let rawJobs = Array.isArray(res?.data) ? res.data : (res?.data?.jobs || []);
        const jobMap = new Map();
        rawJobs.forEach(j => jobMap.set(String(j._id || j.jobId || j.id), j));
        try {
          const localItems = JSON.parse(localStorage.getItem(`erp_placement_jobs_${tenantId}`) || '[]');
          if (Array.isArray(localItems)) {
            localItems.forEach(lj => {
              const ljId = String(lj._id || lj.jobId || lj.id);
              if (ljId && !jobMap.has(ljId)) jobMap.set(ljId, lj);
            });
          }
        } catch (err) {}
        setPlacementJobs(Array.from(jobMap.values()));
      })
      .catch(err => console.error(err));

    Promise.all([
      getUsers().catch(() => ({ data: [] })),
      import('../../api/index').then(m => m.getStudents().catch(() => ({ data: [] }))),
      import('../../api/index').then(m => m.getStaff().catch(() => ({ data: [] }))),
      import('../../api/index').then(m => m.getDepartments().catch(() => ({ data: [] })))
    ])
      .then(([usersRes, studentsRes, staffRes, deptsRes]) => {
        const users = Array.isArray(usersRes.data) ? usersRes.data : (Array.isArray(usersRes) ? usersRes : []);
        const sList = Array.isArray(studentsRes.data) ? studentsRes.data : (Array.isArray(studentsRes) ? studentsRes : []);
        const fList = Array.isArray(staffRes.data) ? staffRes.data : (Array.isArray(staffRes) ? staffRes : []);
        const dList = Array.isArray(deptsRes.data) ? deptsRes.data : (Array.isArray(deptsRes) ? deptsRes : []);

        setAllUsers(users);

        const students = [...users.filter(u => u.role === 'Student'), ...sList.filter(s => !users.find(u => u.referenceId === s.id || u._id === s._id))];
        const staff = [...users.filter(u => u.role === 'Staff'), ...fList.filter(f => f.role !== 'HOD' && f.designation !== 'HOD' && !users.find(u => u._id === f._id))];
        const hods = users.filter(u => u.role === 'HOD' || u.designation === 'HOD');

        // Group by department
        const grouped = {};
        users.forEach(user => {
          if (!user.department || user.department === 'None' || user.role === 'Admin' || user.role === 'Principal') return;
          if (!grouped[user.department]) {
            grouped[user.department] = { HOD: [], Staff: [], Student: [] };
          }
          if (grouped[user.department][user.role]) {
            grouped[user.department][user.role].push(user);
          }
        });

        dList.forEach(d => {
          const dName = d.name || d.departmentName;
          if (dName && !grouped[dName]) {
            grouped[dName] = { HOD: [], Staff: [], Student: [] };
          }
        });

        setDepartmentData(grouped);
        setMetrics({
          students: students.length,
          staff: staff.length,
          hods: hods.length,
          depts: Math.max(Object.keys(grouped).length, dList.length)
        });
      })
      .catch(err => {
        console.error('Failed to load institutional roster:', err);
        setMetrics({ students: 0, staff: 0, hods: 0, depts: 0 });
      })
      .finally(() => setLoading(false));
  }, []);

  const fetchMeetings = useCallback(async () => {
    try {
      const res = await getMeetings();
      const list = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
      setScheduledMeetings(list);
    } catch (err) {
      console.error('Failed to load meetings in Principal Dashboard:', err);
    }
  }, []);

  const handleUpdateMeetingStatus = async (meetingId, newStatus) => {
    try {
      await updateMeetingStatus(meetingId, { status: newStatus });
      setScheduledMeetings(prev => prev.map(m => m._id === meetingId ? { ...m, status: newStatus } : m));
    } catch (err) {
      console.error('Failed to update meeting status:', err);
      alert('Could not update meeting status: ' + (err.response?.data?.message || err.message));
    }
  };

  useRealtimeSync(fetchData, ['users', 'students', 'staff', 'substitutions', 'timetable', 'class_started']);
  useRealtimeSync(fetchMeetings, ['meetings', 'notifications']);

  useEffect(() => {
    fetchData();
    fetchMeetings();
    const sessionData = sessionStorage.getItem('principal_session');
    if (sessionData) {
      try {
        const parsed = JSON.parse(sessionData);
        setUserName(parsed.name || 'Principal');
      } catch (e) {
        console.error(e);
      }
    }

    const handlePlacementRefresh = () => {
      fetchData();
      fetchMeetings();
    };
    window.addEventListener('erp_placement_updated', handlePlacementRefresh);
    window.addEventListener('storage', handlePlacementRefresh);
    return () => {
      window.removeEventListener('erp_placement_updated', handlePlacementRefresh);
      window.removeEventListener('storage', handlePlacementRefresh);
    };
  }, [fetchData, fetchMeetings]);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 'calc(100vh - 70px)', background: 'var(--bg-primary)' }}>
        <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          <Sparkles size={40} className="animate-spin" style={{ color: '#163B75', marginBottom: 12, opacity: 0.8 }} />
          <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>Loading Institutional Roster...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container principal-dashboard animate-fade-in" style={{ background: 'var(--bg-primary)', minHeight: '100vh' }}>
      
      <RoleHeroSection
        title="Institution Executive"
        highlight="Overview"
        subtitle={`Welcome back, ${userName}. Real-time academic execution, faculty schedules, and student engagement.`}
        ctaLabel="Approvals Hub"
        onCta={() => navigate('/principal/approvals')}
        summaryRows={[
          { icon: <Calendar size={18} />, iconBg: '#dbeafe', iconColor: '#2563eb', label: 'Academic Session', value: '2026 – 2027', pillText: 'Active' },
          { icon: <Users size={18} />, iconBg: '#e0e7ff', iconColor: '#4f46e5', label: 'Total Students', value: String(metrics?.students ?? 0) },
          { icon: <Sparkles size={18} />, iconBg: '#dcfce7', iconColor: '#16a34a', label: 'Total Faculty', value: String(metrics?.staff ?? 0), pillText: '↑ Live', pillTone: 'trend' },
        ]}
      />

      {/* TODAY'S ACADEMIC SUMMARY */}
      <div style={{
        background: 'var(--bg-card)',
        borderRadius: '16px',
        padding: '1.5rem',
        marginBottom: '1.5rem',
        boxShadow: 'var(--shadow-card)',
        border: '1px solid var(--border-color)',
        transition: 'var(--transition)'
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.25rem',
          paddingBottom: '1rem',
          borderBottom: '1px solid var(--border-color)'
        }}>
          <div>
            <h2 style={{
              fontSize: '1.15rem',
              fontWeight: 700,
              color: 'var(--text-main)',
              margin: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}>
              <div style={{
                width: 34,
                height: 34,
                borderRadius: '10px',
                background: 'rgba(59, 130, 246, 0.14)',
                color: '#3b82f6',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Calendar size={18} />
              </div>
              Today's Academic Summary
            </h2>
            <p style={{ margin: '4px 0 0 44px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              College-wide live class execution & attendance metrics.
            </p>
          </div>
          <span style={{
            fontSize: '0.78rem',
            fontWeight: 600,
            color: 'var(--text-main, #0B2348)',
            background: 'var(--bg-primary, #EFF5FF)',
            border: '1px solid var(--border-color, #CBD5E1)',
            padding: '6px 14px',
            borderRadius: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}>
            <Calendar size={14} /> Today ({new Date().toISOString().split('T')[0]})
          </span>
        </div>

        {/* Principal Duty Attendance Card */}
        <div style={{ marginBottom: '1.25rem' }}>
          <EmployeeAttendanceCard />
        </div>

        {/* Principal Executive Quick Actions */}
        <div style={{
          background: 'var(--bg-primary, #ffffff)',
          border: '1px solid var(--border-color, #e2e8f0)',
          borderRadius: '16px',
          padding: '1.25rem 1.5rem',
          marginBottom: '1.25rem',
          boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: 32, height: 32, borderRadius: '8px', background: 'rgba(245, 158, 11, 0.12)', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Zap size={18} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
                  Principal Executive Quick Actions
                </h3>
                <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted, #64748b)' }}>
                  Institutional oversight, pending approvals, syllabus tracking, and college announcements.
                </p>
              </div>
            </div>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '3px 10px', borderRadius: '12px', background: 'rgba(11, 35, 72, 0.1)', color: '#0B2348' }}>
              Executive Shortcuts
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
            <button 
              type="button"
              onClick={() => navigate('/principal/approvals')}
              style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', borderRadius: '10px', background: 'var(--bg-secondary, #f8fafc)', border: '1px solid var(--border-color, #e2e8f0)', cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s ease' }}
            >
              <div style={{ width: 34, height: 34, borderRadius: '8px', background: 'rgba(16, 185, 129, 0.12)', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <FileCheck size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--text-main, #0f172a)' }}>Approvals Hub</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted, #64748b)' }}>Leave & proposals</div>
              </div>
            </button>

            <button 
              type="button"
              onClick={() => navigate('/principal/attendance')}
              style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', borderRadius: '10px', background: 'var(--bg-secondary, #f8fafc)', border: '1px solid var(--border-color, #e2e8f0)', cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s ease' }}
            >
              <div style={{ width: 34, height: 34, borderRadius: '8px', background: 'rgba(16, 47, 94, 0.12)', color: '#0B2348', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Activity size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--text-main, #0f172a)' }}>Live Attendance</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted, #64748b)' }}>Campus-wide analytics</div>
              </div>
            </button>

            <button 
              type="button"
              onClick={() => navigate('/principal/faculty-performance')}
              style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', borderRadius: '10px', background: 'var(--bg-secondary, #f8fafc)', border: '1px solid var(--border-color, #e2e8f0)', cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s ease' }}
            >
              <div style={{ width: 34, height: 34, borderRadius: '8px', background: 'rgba(147, 51, 234, 0.12)', color: '#9333ea', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <GraduationCap size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--text-main, #0f172a)' }}>Faculty Radar</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted, #64748b)' }}>Teaching & syllabus</div>
              </div>
            </button>

            <button 
              type="button"
              onClick={() => navigate('/principal/fees')}
              style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', borderRadius: '10px', background: 'var(--bg-secondary, #f8fafc)', border: '1px solid var(--border-color, #e2e8f0)', cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s ease' }}
            >
              <div style={{ width: 34, height: 34, borderRadius: '8px', background: 'rgba(245, 158, 11, 0.12)', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <CreditCard size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--text-main, #0f172a)' }}>Fees & Recovery</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted, #64748b)' }}>Institutional revenue</div>
              </div>
            </button>

            <button 
              type="button"
              onClick={() => navigate('/principal/exams')}
              style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', borderRadius: '10px', background: 'var(--bg-secondary, #f8fafc)', border: '1px solid var(--border-color, #e2e8f0)', cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s ease' }}
            >
              <div style={{ width: 34, height: 34, borderRadius: '8px', background: 'rgba(239, 68, 68, 0.12)', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Award size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--text-main, #0f172a)' }}>Exams & Results</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted, #64748b)' }}>Academic evaluation</div>
              </div>
            </button>

            <button 
              type="button"
              onClick={() => navigate('/principal/announcements')}
              style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', borderRadius: '10px', background: 'var(--bg-secondary, #f8fafc)', border: '1px solid var(--border-color, #e2e8f0)', cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s ease' }}
            >
              <div style={{ width: 34, height: 34, borderRadius: '8px', background: 'rgba(6, 182, 212, 0.12)', color: '#0891b2', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Megaphone size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--text-main, #0f172a)' }}>Announcements</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted, #64748b)' }}>Official circulars</div>
              </div>
            </button>
          </div>
        </div>

        {/* 6 Summary Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '1rem'
        }}>
          {/* Card 1: Classes Scheduled */}
          <div style={{
            background: 'var(--bg-primary)',
            borderRadius: '14px',
            padding: '1.1rem',
            border: '1px solid var(--border-color)',
            borderTop: '3px solid #163B75',
            transition: 'transform 0.2s ease, box-shadow 0.2s ease',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Classes Scheduled
              </span>
              <div style={{ width: 30, height: 30, borderRadius: '8px', background: 'rgba(16, 47, 94, 0.12)', color: '#163B75', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <BookOpen size={16} />
              </div>
            </div>
            <div style={{ marginTop: '0.75rem' }}>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1 }}>
                {academicSummary.scheduled}
              </div>
              <span style={{ fontSize: '0.72rem', color: '#163B75', fontWeight: 600, marginTop: '4px', display: 'block' }}>
                All departments
              </span>
            </div>
          </div>

          {/* Card 2: Completed */}
          <div style={{
            background: 'var(--bg-primary)',
            borderRadius: '14px',
            padding: '1.1rem',
            border: '1px solid var(--border-color)',
            borderTop: '3px solid #10B981',
            transition: 'transform 0.2s ease, box-shadow 0.2s ease',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Completed
              </span>
              <div style={{ width: 30, height: 30, borderRadius: '8px', background: 'rgba(16, 185, 129, 0.12)', color: '#10B981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <CheckCircle2 size={16} />
              </div>
            </div>
            <div style={{ marginTop: '0.75rem' }}>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1 }}>
                {academicSummary.completed}
              </div>
              <span style={{ fontSize: '0.72rem', color: '#10B981', fontWeight: 600, marginTop: '4px', display: 'block' }}>
                Sessions closed
              </span>
            </div>
          </div>

          {/* Card 3: Running Now */}
          <div style={{
            background: 'var(--bg-primary)',
            borderRadius: '14px',
            padding: '1.1rem',
            border: '1px solid var(--border-color)',
            borderTop: '3px solid #8B5CF6',
            transition: 'transform 0.2s ease, box-shadow 0.2s ease',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Running Now
              </span>
              <div style={{ width: 30, height: 30, borderRadius: '8px', background: 'rgba(139, 92, 246, 0.12)', color: '#8B5CF6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Activity size={16} />
              </div>
            </div>
            <div style={{ marginTop: '0.75rem' }}>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1, display: 'flex', alignItems: 'center', gap: '8px' }}>
                {academicSummary.running}
                {academicSummary.running > 0 && (
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10B981', display: 'inline-block', boxShadow: '0 0 8px #10B981' }} />
                )}
              </div>
              <span style={{ fontSize: '0.72rem', color: '#8B5CF6', fontWeight: 600, marginTop: '4px', display: 'block' }}>
                Live in progress
              </span>
            </div>
          </div>

          {/* Card 4: Pending */}
          <div style={{
            background: 'var(--bg-primary)',
            borderRadius: '14px',
            padding: '1.1rem',
            border: '1px solid var(--border-color)',
            borderTop: '3px solid #F59E0B',
            transition: 'transform 0.2s ease, box-shadow 0.2s ease',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Pending
              </span>
              <div style={{ width: 30, height: 30, borderRadius: '8px', background: 'rgba(245, 158, 11, 0.12)', color: '#F59E0B', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Clock size={16} />
              </div>
            </div>
            <div style={{ marginTop: '0.75rem' }}>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1 }}>
                {academicSummary.pending}
              </div>
              <span style={{ fontSize: '0.72rem', color: '#F59E0B', fontWeight: 600, marginTop: '4px', display: 'block' }}>
                Upcoming periods
              </span>
            </div>
          </div>

          {/* Card 5: Attendance Submitted */}
          <div style={{
            background: 'var(--bg-primary)',
            borderRadius: '14px',
            padding: '1.1rem',
            border: '1px solid var(--border-color)',
            borderTop: '3px solid #14B8A6',
            transition: 'transform 0.2s ease, box-shadow 0.2s ease',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Attendance Done
              </span>
              <div style={{ width: 30, height: 30, borderRadius: '8px', background: 'rgba(20, 184, 166, 0.12)', color: '#14B8A6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <UserCheck size={16} />
              </div>
            </div>
            <div style={{ marginTop: '0.75rem' }}>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1 }}>
                {academicSummary.attendanceSubmitted}
              </div>
              <span style={{ fontSize: '0.72rem', color: '#14B8A6', fontWeight: 600, marginTop: '4px', display: 'block' }}>
                Recorded
              </span>
            </div>
          </div>

          {/* Card 6: Pending Attendance */}
          <div style={{
            background: 'var(--bg-primary)',
            borderRadius: '14px',
            padding: '1.1rem',
            border: '1px solid var(--border-color)',
            borderTop: '3px solid #EF4444',
            transition: 'transform 0.2s ease, box-shadow 0.2s ease',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Pending Attendance
              </span>
              <div style={{ width: 30, height: 30, borderRadius: '8px', background: 'rgba(239, 68, 68, 0.12)', color: '#EF4444', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <AlertCircle size={16} />
              </div>
            </div>
            <div style={{ marginTop: '0.75rem' }}>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1 }}>
                {academicSummary.pendingAttendance}
              </div>
              <span style={{ fontSize: '0.72rem', color: '#EF4444', fontWeight: 600, marginTop: '4px', display: 'block' }}>
                Awaiting submit
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
        <div className="glass-card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', borderLeft: '4px solid #163B75' }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(11, 35, 72, 0.1)', color: '#163B75', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Building2 size={22} />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Departments</p>
            <h3 style={{ margin: '2px 0 0', fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)' }}>{metrics.depts}</h3>
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', borderLeft: '4px solid #F59E0B' }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(245, 158, 11, 0.1)', color: '#F59E0B', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <UserCheck size={22} />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>HODs Appointed</p>
            <h3 style={{ margin: '2px 0 0', fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)' }}>{metrics.hods}</h3>
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', borderLeft: '4px solid #10B981' }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(16, 185, 129, 0.1)', color: '#10B981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <GraduationCap size={22} />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Faculty / Staff</p>
            <h3 style={{ margin: '2px 0 0', fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)' }}>{metrics.staff}</h3>
          </div>
        </div>

        <div className="glass-card" onClick={() => navigate('/principal/placement')} style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', borderLeft: '4px solid #0B2348', cursor: 'pointer' }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(11, 35, 72, 0.1)', color: '#0B2348', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Briefcase size={22} />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Placement Drives</p>
            <h3 style={{ margin: '2px 0 0', fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)' }}>{placementJobs.length}</h3>
          </div>
        </div>
      </div>

      {/* Principal–HOD Executive Review Meetings Console */}
      <div style={{
        background: 'var(--bg-card, #ffffff)',
        borderRadius: '16px',
        border: '1px solid var(--border-color, #e2e8f0)',
        padding: '20px 24px',
        boxShadow: 'var(--shadow-card, 0 2px 10px rgba(0,0,0,0.02))',
        marginBottom: '1.5rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: 40, height: 40, borderRadius: '10px', background: 'linear-gradient(135deg, #0B2348 0%, #3730a3 100%)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(11, 35, 72,0.25)' }}>
              <Calendar size={20} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
                  Scheduled Principal–HOD Executive Reviews
                </h3>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '2px 8px', borderRadius: '10px', background: 'rgba(11, 35, 72, 0.1)', color: '#0B2348' }}>
                  {scheduledMeetings.length} Total
                </span>
              </div>
              <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-muted, #64748b)' }}>
                Official department performance reviews, academic audits, and strategic meetings dispatched to HODs.
              </p>
            </div>
          </div>

          <button 
            type="button" 
            onClick={() => navigate('/principal/hods')}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', background: '#0B2348', color: '#ffffff', border: 'none', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer', transition: 'all 0.15s ease' }}
          >
            + Schedule New HOD Review
          </button>
        </div>

        {scheduledMeetings.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '14px' }}>
            {scheduledMeetings.map((mtg, idx) => {
              const isScheduled = mtg.status === 'Scheduled';
              const isCompleted = mtg.status === 'Completed';
              const isCancelled = mtg.status === 'Cancelled';

              const statusBg = isCompleted ? 'rgba(16, 185, 129, 0.1)' : isCancelled ? 'rgba(239, 68, 68, 0.1)' : 'rgba(245, 158, 11, 0.12)';
              const statusColor = isCompleted ? '#059669' : isCancelled ? '#dc2626' : '#d97706';
              const statusBorder = isCompleted ? 'rgba(16, 185, 129, 0.25)' : isCancelled ? 'rgba(239, 68, 68, 0.25)' : 'rgba(245, 158, 11, 0.25)';

              return (
                <div 
                  key={mtg._id || idx}
                  style={{
                    background: 'var(--bg-primary, #f8fafc)',
                    border: '1px solid var(--border-color, #e2e8f0)',
                    borderLeft: `4px solid ${statusColor}`,
                    borderRadius: '12px',
                    padding: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '12px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 800, fontSize: '0.94rem', color: 'var(--text-main, #0f172a)' }}>
                          {mtg.hodName || 'Department Head'}
                        </span>
                        <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: '6px', background: 'rgba(11, 35, 72, 0.1)', color: '#0B2348' }}>
                          {mtg.hodDept || 'Department'}
                        </span>
                      </div>
                      <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: 'var(--text-muted, #64748b)' }}>
                        Recipient: <strong>{mtg.hodEmail || 'Assigned HOD'}</strong>
                      </p>
                    </div>

                    <span style={{
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      padding: '3px 10px',
                      borderRadius: '12px',
                      background: statusBg,
                      color: statusColor,
                      border: `1px solid ${statusBorder}`,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      whiteSpace: 'nowrap'
                    }}>
                      {isCompleted ? <CheckCircle2 size={12} /> : isCancelled ? <AlertCircle size={12} /> : <Clock size={12} />}
                      {mtg.status || 'Scheduled'}
                    </span>
                  </div>

                  {/* Agenda Callout */}
                  <div style={{ background: 'var(--bg-card, #ffffff)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-color, #e2e8f0)' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted, #64748b)', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: '3px' }}>
                      Agenda
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-main, #1e293b)', fontWeight: 600, lineHeight: 1.4 }}>
                      {mtg.agenda || 'Academic progress & faculty review session'}
                    </div>
                  </div>

                  {/* Date, Time, Venue Footer & Actions */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', paddingTop: '8px', borderTop: '1px dashed var(--border-color, #e2e8f0)', fontSize: '0.78rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--text-muted, #475569)' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                        <Calendar size={13} color="#0B2348" /> {mtg.date}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                        <Clock size={13} color="#d97706" /> {mtg.time}
                      </span>
                    </div>

                    {/* Status Action Buttons */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {isScheduled && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleUpdateMeetingStatus(mtg._id, 'Completed')}
                            style={{ padding: '4px 8px', fontSize: '0.72rem', fontWeight: 700, borderRadius: '6px', background: 'rgba(16, 185, 129, 0.1)', color: '#059669', border: '1px solid rgba(16, 185, 129, 0.3)', cursor: 'pointer' }}
                            title="Mark as Completed"
                          >
                            ✓ Mark Done
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateMeetingStatus(mtg._id, 'Cancelled')}
                            style={{ padding: '4px 8px', fontSize: '0.72rem', fontWeight: 700, borderRadius: '6px', background: 'rgba(239, 68, 68, 0.1)', color: '#dc2626', border: '1px solid rgba(239, 68, 68, 0.3)', cursor: 'pointer' }}
                            title="Cancel Meeting"
                          >
                            ✕ Cancel
                          </button>
                        </>
                      )}
                      {!isScheduled && (
                        <button
                          type="button"
                          onClick={() => handleUpdateMeetingStatus(mtg._id, 'Scheduled')}
                          style={{ padding: '4px 8px', fontSize: '0.72rem', fontWeight: 600, borderRadius: '6px', background: 'var(--bg-secondary, #e2e8f0)', color: 'var(--text-muted, #475569)', border: 'none', cursor: 'pointer' }}
                        >
                          Reopen
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ padding: '24px', textAlign: 'center', background: 'var(--bg-primary, #f8fafc)', borderRadius: '12px', border: '1px dashed var(--border-color, #cbd5e1)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
            <Calendar size={32} color="#94a3b8" />
            <p style={{ margin: 0, fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted, #64748b)' }}>
              No executive meetings currently scheduled with Department Heads.
            </p>
            <button
              type="button"
              onClick={() => navigate('/principal/hods')}
              style={{ marginTop: '4px', padding: '6px 14px', borderRadius: '6px', background: '#0B2348', color: '#ffffff', border: 'none', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
            >
              Schedule First Review Session →
            </button>
          </div>
        )}
      </div>

      {/* Institutional Campus Placements & Hiring Drives Showcase */}
      <div style={{
        background: 'var(--bg-card, #ffffff)',
        borderRadius: '16px',
        border: '1px solid var(--border-color, #e2e8f0)',
        padding: '20px 24px',
        boxShadow: 'var(--shadow-card, 0 2px 10px rgba(0,0,0,0.02))',
        marginBottom: '1.5rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: 40, height: 40, borderRadius: '10px', background: 'linear-gradient(135deg, #0B2348 0%, #102F5E 100%)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(11, 35, 72,0.2)' }}>
              <Briefcase size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
                Institutional Campus Placements & Hiring Drives ({placementJobs.length})
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-muted, #64748b)' }}>
                College-wide corporate recruitment drives, CTC packages, eligibility thresholds, and campus hiring offers.
              </p>
            </div>
          </div>

          <button 
            type="button" 
            onClick={() => navigate('/principal/placement')}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', background: '#0B2348', color: '#ffffff', border: 'none', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}
          >
            Institutional Placement Console ({placementJobs.length} Drives) →
          </button>
        </div>

        {placementJobs.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px' }}>
            {placementJobs.slice(0, 3).map((job, idx) => (
              <div 
                key={job._id || job.jobId || idx}
                onClick={() => navigate('/principal/placement')}
                style={{
                  background: 'var(--bg-primary, #f8fafc)',
                  border: '1px solid var(--border-color, #e2e8f0)',
                  borderRadius: '12px',
                  padding: '14px 16px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
                      {job.company || job.companyName || 'Corporate Recruiter'}
                    </h4>
                    <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-muted, #64748b)', fontWeight: 600 }}>
                      {job.role || job.title || job.designation || 'Graduate Engineer / Associate'}
                    </p>
                  </div>
                  <span style={{
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    padding: '3px 8px',
                    borderRadius: '6px',
                    background: job.status === 'Active' || job.status === 'Ongoing' || !job.status ? 'rgba(16,185,129,0.1)' : 'rgba(100,116,139,0.1)',
                    color: job.status === 'Active' || job.status === 'Ongoing' || !job.status ? '#059669' : '#64748b',
                    whiteSpace: 'nowrap'
                  }}>
                    {job.status || 'Active Drive'}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--text-muted, #475569)', paddingTop: '8px', borderTop: '1px dashed var(--border-color, #e2e8f0)' }}>
                  <span>Package: <strong style={{ color: '#059669' }}>{job.package || job.ctc || job.salary || '4.5 - 8.0 LPA'}</strong></span>
                  <span>Min CGPA: <strong>{job.minCgpa || job.eligibilityCgpa || '6.0'}</strong></span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ padding: '20px', textAlign: 'center', background: 'var(--bg-primary, #f8fafc)', borderRadius: '10px', border: '1px dashed var(--border-color, #cbd5e1)' }}>
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted, #64748b)' }}>No active campus placement drives found.</p>
          </div>
        )}
      </div>

    </div>
  );
}
