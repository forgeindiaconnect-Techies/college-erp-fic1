import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import useRealtimeSync from '../hooks/useRealtimeSync';
import { 
  Users, 
  GraduationCap, 
  Wallet, 
  Building2,
  TrendingUp,
  UserPlus,
  FileText,
  Settings,
  Briefcase,
  BookOpen,
  Calendar,
  CalendarCheck,
  Megaphone,
  ShieldCheck,
  Clock,
  Activity,
  Heart,
  Inbox,
  Crown,
  ClipboardList,
  Rocket,
  Layers,
  Award,
  Building,
  Bus,
  ArrowRight,
  ChevronRight,
  Zap,
  BarChart3,
  Bell,
  Trophy,
  IndianRupee,
  Library,
  CheckCircle2,
  Network
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, LineChart, Line, Legend, LabelList
} from 'recharts';
import { getStudents, getStaff, getDepartments, getCourses, getAllFees, getAllAttendance, getExams, getActivityLogs, getAllTimetables, getPendingApprovals, getAnalytics, getPlacementJobs } from '../api/index';
import api from '../api';
import './Dashboard.css';
import CollegeInfoCard from '../components/common/CollegeInfoCard';
import EmployeeAttendanceCard from '../components/common/EmployeeAttendanceCard';

// Real-time zeroed weekly structure
const DEFAULT_WEEK_ATTENDANCE = [
  { name: 'Mon', students: 0, staff: 0 },
  { name: 'Tue', students: 0, staff: 0 },
  { name: 'Wed', students: 0, staff: 0 },
  { name: 'Thu', students: 0, staff: 0 },
  { name: 'Fri', students: 0, staff: 0 },
  { name: 'Sat', students: 0, staff: 0 },
];

const Dashboard = () => {
  const navigate = useNavigate();
  const [attendanceRange, setAttendanceRange] = useState('week');
  const [students, setStudents] = useState([]);
  const [staff, setStaff] = useState([]);
  const [depts, setDepts] = useState([]);
  const [courses, setCourses] = useState([]);
  const [hods, setHods] = useState([]);
  const [fees, setFees] = useState([]);
  const [exams, setExams] = useState([]);
  const [activeTimetablesCount, setActiveTimetablesCount] = useState(0);
  const [leavesCount, setLeavesCount] = useState(0);
  const [activityLogs, setActivityLogs] = useState([]);
  const [attendanceTrends, setAttendanceTrends] = useState([]);
  const [placementJobs, setPlacementJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Live subscription state — always fetched fresh from backend
  const [subscription, setSubscription] = useState(null);
  const [subLoading, setSubLoading] = useState(true);

  const fetchAllData = useCallback(async () => {
    try {
      setLoading(true);
      const [studentsRes, staffRes, deptsRes, coursesRes, feesRes, examsRes, logsRes, timetablesRes, approvalsRes, analyticsRes, jobsRes] = await Promise.all([
        getStudents().catch(() => ({ data: [] })),
        getStaff().catch(() => ({ data: [] })),
        getDepartments().catch(() => ({ data: [] })),
        getCourses().catch(() => ({ data: [] })),
        getAllFees().catch(() => ({ data: [] })),
        getExams().catch(() => ({ data: [] })),
        getActivityLogs().catch(() => ({ data: [] })),
        getAllTimetables().catch(() => ({ data: [] })),
        getPendingApprovals().catch(() => ({ data: [] })),
        getAnalytics().catch(() => ({ data: {} })),
        getPlacementJobs().catch(() => ({ data: [] }))
      ]);

      const sData = studentsRes?.data || [];
      const fData = staffRes?.data || [];
      const dData = deptsRes?.data || [];
      const rawCourses = coursesRes?.data?.courses || coursesRes?.data || [];
      const cData = Array.isArray(rawCourses) ? rawCourses : [];
      const feesData = feesRes?.data || [];
      const examsData = examsRes?.data || [];
      const logsData = logsRes?.data || [];
      const timetablesData = timetablesRes?.data || [];
      const approvalsData = approvalsRes?.data || [];
      const analyticsResData = analyticsRes?.data || {};

      const adminSession = JSON.parse(sessionStorage.getItem('admin_session') || sessionStorage.getItem('user_session') || '{}');
      const tenantId = sessionStorage.getItem('tenantId') || adminSession.tenantId || 'mock_college_id';

      // Merge placement jobs strictly for this tenant
      let rawJobs = Array.isArray(jobsRes?.data) ? jobsRes.data : (jobsRes?.data?.jobs || []);
      const jobMap = new Map();
      rawJobs.forEach(j => jobMap.set(String(j._id || j.jobId || j.id), j));
      try {
        const tenantLocalJobs = JSON.parse(localStorage.getItem(`erp_placement_jobs_${tenantId}`) || '[]');
        if (Array.isArray(tenantLocalJobs)) {
          tenantLocalJobs.forEach(j => {
            const id = String(j._id || j.jobId || j.id);
            if (id && !jobMap.has(id)) jobMap.set(id, j);
          });
        }
      } catch (e) {}
      setPlacementJobs(Array.from(jobMap.values()));

      // Merge student records from localStorage
      const localStudents = JSON.parse(localStorage.getItem(`erp_students_${tenantId}`) || '[]');
      const mergedStudents = [...sData];
      localStudents.forEach(ls => {
        if (ls && !mergedStudents.find(s => s.id === ls.id || s._id === ls._id || s.rollNo === ls.rollNo)) {
          mergedStudents.push(ls);
        }
      });
      setStudents(mergedStudents);

      setStaff(fData);
      setDepts(dData);
      setCourses(cData);
      setFees(feesData);
      setExams(examsData);
      setActivityLogs(logsData);
      setActiveTimetablesCount(timetablesData.length);
      setLeavesCount(approvalsData.filter(a => a.type === 'Leave Request').length);
      
      if (analyticsResData.attendanceTrends) {
        setAttendanceTrends(analyticsResData.attendanceTrends);
      }

      const hodsList = fData.filter(s => s.designation === 'HOD' || s.role === 'HOD' || s.email?.includes('hod'));
      setHods(hodsList.length > 0 ? hodsList : dData.filter(d => d.hod));
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Real-time sync: re-fetch when Accounts / any module emits dataUpdated
  useRealtimeSync(fetchAllData, ['fees', 'salaries', 'students', 'staff', 'expenses', 'users']);

  useEffect(() => {
    const session = sessionStorage.getItem('admin_session');
    if (!session) { navigate('/login'); return; }
    fetchAllData();

    const fetchSub = () => {
      // Always fetch fresh subscription from backend (never trust stale sessionStorage)
      setSubLoading(true);
      api.get('/admin/my-subscription')
        .then(res => {
          if (res.data && res.data.subscription) {
            setSubscription(res.data.subscription);
          }
        })
        .catch(err => console.error('Failed to fetch subscription status:', err))
        .finally(() => setSubLoading(false));
    };

    fetchSub();

    const onFocus = () => {
      fetchAllData();
      fetchSub();
    };

    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [navigate, fetchAllData]);

  // Aggregate Metrics Calculations
  const totalStudentsCount = students.length;
  const totalStaffCount = staff.filter(s => s.designation !== 'HOD' && s.role !== 'HOD' && !s.email?.includes('hod')).length;
  const totalDeptsCount = depts.length;
  const totalCoursesCount = courses.length;
  const totalHodsCount = hods.length;
  const totalParentsCount = students.length;
  // Dynamic Subjects: Calculate based on unique subjects taught by staff or approximate by department
  const uniqueSubjects = new Set(staff.flatMap(s => s.subjects || []));
  const totalSubjectsCount = uniqueSubjects.size > 0 ? uniqueSubjects.size : depts.length * 5; 
  const leaveRequestsCount = leavesCount;
  const activeExamsCount = exams.length;

  // Calculate dynamic fees collected
  const totalFeesCollected = fees.reduce((sum, f) => sum + (Number(f.paidAmount) || 0), 0);
  
  const feesDisplay = totalFeesCollected >= 100000 
    ? `₹${(totalFeesCollected / 100000).toFixed(2)}L`
    : `₹${totalFeesCollected.toLocaleString('en-IN')}`;

  // Calculate dynamic average attendance
  const averageAttendance = students.length > 0
    ? (students.reduce((sum, s) => sum + (s.attendance || 0), 0) / students.length).toFixed(1)
    : '0';

  // Calculate dynamic department scores for chart strictly from real database departments
  const deptScores = depts.map(d => {
    const deptStudents = students.filter(s => s.dept === d.name || s.department === d.name);
    const avgScore = deptStudents.length > 0 
      ? (deptStudents.reduce((sum, s) => sum + (s.cgpa || 0), 0) / deptStudents.length) * 10
      : 0;
    const deptStaff = staff.filter(s => s.dept === d.name || s.department === d.name);
    const totalLoad = deptStaff.reduce((sum, s) => sum + (s.workload || 0), 0);
    return {
      name: d.code || d.name.slice(0, 4).toUpperCase(),
      fullName: d.name,
      score: parseFloat(avgScore.toFixed(1)),
      staff: totalLoad || 0
    };
  });

  // Real-time Department & Courses breakdown mapping
  const deptBreakdown = depts.map(d => {
    const deptStudents = students.filter(s => (s.dept || s.department) === d.name);
    const deptStaff = staff.filter(s => (s.dept || s.department) === d.name);
    const deptCourses = courses.filter(c => 
      c.departmentId === d.id || 
      c.departmentId === d._id || 
      c.department === d.name || 
      c.dept === d.name || 
      (c.code && d.code && c.code.startsWith(d.code))
    );
    return {
      id: d.id || d._id,
      name: d.name,
      code: d.code || d.name.slice(0, 4).toUpperCase(),
      hod: d.hod || staff.find(s => (s.dept === d.name || s.department === d.name) && (s.designation === 'HOD' || s.role === 'HOD'))?.name || 'Unassigned',
      studentsCount: deptStudents.length || d.students || 0,
      staffCount: deptStaff.length || d.staff || 0,
      coursesCount: deptCourses.length,
      courses: deptCourses
    };
  });

  // Use real attendance trends, fallback to zeroed week if empty
  const attendanceData = attendanceTrends && attendanceTrends.length > 0 ? attendanceTrends : DEFAULT_WEEK_ATTENDANCE;

  // Dynamically calculate CGPA data from real student records
  const semestersList = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Sem 5', 'Sem 6'];
  const cgpaData = semestersList.map(sem => {
    const semStudents = students.filter(s => (s.sem || s.semester) === sem);
    const avg = semStudents.length > 0 
      ? Number((semStudents.reduce((sum, s) => sum + (Number(s.cgpa) || 0), 0) / semStudents.length).toFixed(1))
      : 0;
    const top = semStudents.length > 0 
      ? Math.max(...semStudents.map(s => Number(s.cgpa) || 0))
      : 0;
    return { semester: sem, avg, top };
  });

  // Always use live subscription from backend API
  const isTrial = subscription?.isTrial ?? false;
  const isGracePeriod = subscription?.isGracePeriod ?? false;
  const isActivePlan = subscription?.status === 'Active';
  const isExpired = subscription?.status === 'Expired';
  const activePlanName = subscription?.planName ?? '';
  const daysToRenew = subscription?.daysRemaining ?? 0;

  // Derive session data for page-level checks only
  const sessionStr = sessionStorage.getItem('admin_session');
  let sessionData = null;
  try {
    if (sessionStr) sessionData = JSON.parse(sessionStr);
  } catch (e) { /* ignore */ }

  const displayCollegeName = sessionData?.collegeName || 'Oxford College';
  const currentYear = new Date().getFullYear();
  const academicYearLabel = `${currentYear} – ${currentYear + 1}`;

  // Prepare Attendance chart data based on selected timeframe
  const weeklyAttendanceData = (attendanceData && attendanceData.length > 0 ? attendanceData : DEFAULT_WEEK_ATTENDANCE).map((item) => ({
    name: item.name || item.day || 'Mon',
    students: Number(item.students ?? item.studentAttendance ?? 0),
    staff: Number(item.staff ?? item.staffAttendance ?? 0),
  }));

  const avgStudentVal = Math.round(Number(averageAttendance) || 0);
  const avgStaffVal = weeklyAttendanceData.length > 0
    ? Math.round(weeklyAttendanceData.reduce((sum, d) => sum + d.staff, 0) / weeklyAttendanceData.length)
    : 0;

  const chartAttendanceData =
    attendanceRange === 'month'
      ? [
          { name: 'Week 1', students: weeklyAttendanceData[0]?.students ?? avgStudentVal, staff: weeklyAttendanceData[0]?.staff ?? avgStaffVal },
          { name: 'Week 2', students: weeklyAttendanceData[2]?.students ?? avgStudentVal, staff: weeklyAttendanceData[2]?.staff ?? avgStaffVal },
          { name: 'Week 3', students: weeklyAttendanceData[4]?.students ?? avgStudentVal, staff: weeklyAttendanceData[4]?.staff ?? avgStaffVal },
          { name: 'Week 4', students: avgStudentVal, staff: avgStaffVal },
        ]
      : attendanceRange === 'overall'
        ? (deptBreakdown.length > 0
            ? deptBreakdown.map((d) => {
                const deptSt = students.filter((s) => (s.dept || s.department) === d.name);
                const stAvg = deptSt.length > 0
                  ? Math.round(deptSt.reduce((sum, s) => sum + (Number(s.attendance) || 0), 0) / deptSt.length)
                  : avgStudentVal;
                return { name: d.code, students: stAvg, staff: avgStaffVal };
              })
            : [{ name: 'Overall', students: avgStudentVal, staff: avgStaffVal }])
        : weeklyAttendanceData;

  const quickAccessItems = [
    { label: 'Student Management', path: '/admin/students', icon: <Users size={18} />, bg: '#dbeafe', cardBg: 'linear-gradient(145deg, #f0f7ff 0%, #e0efff 100%)', color: '#2563eb' },
    { label: 'Fee Collection', path: '/admin/fees', icon: <IndianRupee size={18} />, bg: '#dcfce7', cardBg: 'linear-gradient(145deg, #f0fdf4 0%, #dcfce7 100%)', color: '#16a34a' },
    { label: 'Library', path: '/admin/library', icon: <Library size={18} />, bg: '#f3e8ff', cardBg: 'linear-gradient(145deg, #faf5ff 0%, #f3e8ff 100%)', color: '#7c3aed' },
    { label: 'Transport', path: '/admin/transport', icon: <Bus size={18} />, bg: '#ffedd5', cardBg: 'linear-gradient(145deg, #fff7ed 0%, #ffedd5 100%)', color: '#ea580c' },
    { label: 'Reports', path: '/admin/reports', icon: <BarChart3 size={18} />, bg: '#d1fae5', cardBg: 'linear-gradient(145deg, #ecfdf5 0%, #d1fae5 100%)', color: '#059669' },
    { label: 'Attendance', path: '/admin/attendance', icon: <CalendarCheck size={18} />, bg: '#e0e7ff', cardBg: 'linear-gradient(145deg, #eef2ff 0%, #e0e7ff 100%)', color: '#4f46e5' },
    { label: 'Results', path: '/admin/marks', icon: <Trophy size={18} />, bg: '#ede9fe', cardBg: 'linear-gradient(145deg, #f5f3ff 0%, #ede9fe 100%)', color: '#6d28d9' },
    { label: 'Settings', path: '/admin/settings', icon: <Settings size={18} />, bg: '#f1f5f9', cardBg: 'linear-gradient(145deg, #f8fafc 0%, #e2e8f0 100%)', color: '#334155' },
  ];

  const pendingApprovalItems = [
    {
      title: 'Student Registration Approval',
      count: students.filter(s => s.status === 'Pending' || s.approvalStatus === 'Pending').length,
      pillBg: '#dbeafe',
      pillColor: '#1d4ed8',
      dotColor: '#2563eb',
      path: '/admin/students',
    },
    {
      title: 'Leave Request Approval',
      count: leaveRequestsCount,
      pillBg: '#fef3c7',
      pillColor: '#b45309',
      dotColor: '#f59e0b',
      path: '/admin/leaves',
    },
    {
      title: 'Fee Concession Request',
      count: fees.filter(f => f.concessionStatus === 'Pending' || f.status === 'Pending').length,
      pillBg: '#dcfce7',
      pillColor: '#15803d',
      dotColor: '#16a34a',
      path: '/admin/quota-management',
    },
  ];

  return (
    <div className="dashboard animate-fade-in">
      {(isTrial && isActivePlan) && (
        <div style={{
          background: 'var(--primary)',
          color: 'white',
          padding: '12px 24px',
          borderRadius: '8px',
          marginBottom: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          boxShadow: '0 4px 12px rgba(239,68,68,0.2)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontWeight: 600 }}>
            <Activity size={20} />
            <span>Trial Version</span>
          </div>
          <div style={{ fontSize: '14px', fontWeight: 500 }}>
            Expires in {daysToRenew} Days
          </div>
          <button 
            onClick={() => navigate('/upgrade-plan')}
            style={{
              background: 'rgba(255,255,255,0.2)', border: '1px solid rgba(255,255,255,0.4)', color: 'white', padding: '6px 16px', borderRadius: '20px', cursor: 'pointer', fontWeight: 600, fontSize: '13px', transition: 'all 0.2s'
            }}>
            Upgrade Plan
          </button>
        </div>
      )}

      {isGracePeriod && (
        <div style={{
          background: 'var(--primary)',
          color: 'white',
          padding: '12px 24px',
          borderRadius: '8px',
          marginBottom: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          boxShadow: '0 4px 12px rgba(239,68,68,0.4)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontWeight: 600 }}>
            <Activity size={20} />
            <span>{isTrial ? 'Trial Expired' : 'Plan Expired'}</span>
          </div>
          <div style={{ fontSize: '14px', fontWeight: 500 }}>
            Grace Period: {daysToRenew} Days Left
          </div>
          <button 
            onClick={() => navigate('/upgrade-plan')}
            style={{
              background: 'white', color: '#b91c1c', padding: '6px 16px', borderRadius: '20px', cursor: 'pointer', fontWeight: 600, fontSize: '13px', border: 'none'
            }}>
            Renew Now
          </button>
        </div>
      )}

      {isExpired && !isGracePeriod && (
        <div style={{
          background: 'var(--primary)',
          color: 'white',
          padding: '12px 24px',
          borderRadius: '8px',
          marginBottom: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          boxShadow: '0 4px 12px rgba(153,27,27,0.4)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontWeight: 600 }}>
            <Activity size={20} />
            <span>Subscription Expired</span>
          </div>
          <div style={{ fontSize: '14px', fontWeight: 500 }}>
            Your account has been restricted. Please renew to restore access.
          </div>
          <button 
            onClick={() => navigate('/upgrade-plan')}
            style={{
              background: 'white', color: '#7f1d1d', padding: '6px 16px', borderRadius: '20px', cursor: 'pointer', fontWeight: 600, fontSize: '13px', border: 'none'
            }}>
            Renew Now
          </button>
        </div>
      )}

      {/* Subscription Urgent Expiry / Renewal Notice (Only when <= 7 days) */}
      {!isTrial && isActivePlan && daysToRenew <= 7 && (
        <div style={{
          background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
          color: 'white',
          padding: '10px 20px',
          borderRadius: '10px',
          marginBottom: '16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          boxShadow: '0 4px 12px rgba(217,119,6,0.25)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 600, fontSize: '0.9rem' }}>
            <Crown size={18} />
            <span>{activePlanName} Plan Subscription expires in {daysToRenew} Days</span>
          </div>
          <button 
            onClick={() => navigate('/upgrade-plan')}
            style={{
              background: 'white',
              color: '#b45309',
              border: 'none',
              padding: '5px 14px',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '12px'
            }}>
            Renew Now
          </button>
        </div>
      )}

      {/* Mockup Row 1: Hero Banner + Academic Year Summary */}
      <div className="hero-overview-grid">
        <div className="hero-banner-card">
          <div className="hero-banner-content">
            <h1 className="hero-banner-title">
              Smart College Management
              <span className="hero-highlight">Starts Here</span>
            </h1>
            <p className="hero-banner-subtitle">
              Manage your institution with ease, efficiency and complete control.
            </p>
            <button
              type="button"
              className="hero-cta-btn"
              onClick={() => {
                const el = document.getElementById('quick-access-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
                else navigate('/admin/reports');
              }}
            >
              Explore Features <ArrowRight size={16} />
            </button>
          </div>

          {/* Modern Campus Building Photo blended into Hero Banner */}
          <div className="hero-banner-art" aria-hidden="true">
            <img
              src="/college_campus_hero.jpg"
              alt="College Campus"
              className="hero-banner-photo"
              onError={(e) => {
                if (!e.currentTarget.dataset.fallback) {
                  e.currentTarget.dataset.fallback = '1';
                  e.currentTarget.src = '/hero_banner_art.jpg';
                }
              }}
            />
          </div>
        </div>

        {/* Right Academic Year & College Info Card */}
        <div className="academic-summary-card">
          <svg className="academic-people-watermark" viewBox="0 0 80 60" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <circle cx="24" cy="20" r="8" fill="#60a5fa" />
            <path d="M10 52 C10 38 38 38 38 52 Z" fill="#60a5fa" />
            <circle cx="52" cy="18" r="9" fill="#3b82f6" />
            <path d="M36 52 C36 36 68 36 68 52 Z" fill="#3b82f6" />
          </svg>
          <div className="academic-row">
            <div className="academic-icon-badge" style={{ background: '#dbeafe', color: '#2563eb' }}>
              <Calendar size={18} />
            </div>
            <div>
              <div className="academic-label">Academic Year</div>
              <div className="academic-value-row">
                <span className="academic-value-lg">{academicYearLabel}</span>
                <span className="status-pill-active">
                  <CheckCircle2 size={12} /> Active
                </span>
              </div>
            </div>
          </div>

          <div className="academic-row">
            <div className="academic-icon-badge" style={{ background: '#e0e7ff', color: '#4f46e5' }}>
              <Building2 size={18} />
            </div>
            <div>
              <div className="academic-label">College</div>
              <div className="academic-value-md">{displayCollegeName}</div>
            </div>
          </div>

          <div className="academic-row">
            <div className="academic-icon-badge" style={{ background: '#dcfce7', color: '#16a34a' }}>
              <Users size={18} />
            </div>
            <div>
              <div className="academic-label">Total Students</div>
              <div className="academic-value-row">
                <span className="academic-value-lg">{totalStudentsCount.toLocaleString()}</span>
                <span className="trend-pill-up">↑ Live</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mockup Row 2: 4 Primary KPI Cards */}
      <div className="kpi-mockup-grid">
        <div
          className="kpi-mockup-card"
          onClick={() => navigate('/admin/students')}
          style={{ cursor: 'pointer', '--kpi-wave': 'rgba(37, 99, 235, 0.1)', background: 'linear-gradient(135deg, #ffffff 60%, #eff6ff 100%)' }}
        >
          <div className="kpi-mockup-icon" style={{ background: 'linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)', boxShadow: '0 4px 12px rgba(37,99,235,0.28)' }}>
            <GraduationCap size={24} />
          </div>
          <div className="kpi-mockup-info">
            <div className="kpi-mockup-label">Total Students</div>
            <div className="kpi-mockup-value-row">
              <span className="kpi-mockup-value">{totalStudentsCount.toLocaleString()}</span>
              <span className="trend-pill-up">↑ Active</span>
            </div>
          </div>
        </div>

        <div
          className="kpi-mockup-card"
          onClick={() => navigate('/admin/staff')}
          style={{ cursor: 'pointer', '--kpi-wave': 'rgba(22, 163, 74, 0.1)', background: 'linear-gradient(135deg, #ffffff 60%, #ecfdf5 100%)' }}
        >
          <div className="kpi-mockup-icon" style={{ background: 'linear-gradient(135deg, #16a34a 0%, #22c55e 100%)', boxShadow: '0 4px 12px rgba(22,163,74,0.28)' }}>
            <Users size={24} />
          </div>
          <div className="kpi-mockup-info">
            <div className="kpi-mockup-label">Total Staff</div>
            <div className="kpi-mockup-value-row">
              <span className="kpi-mockup-value">{totalStaffCount}</span>
              <span className="trend-pill-up">↑ Faculty</span>
            </div>
          </div>
        </div>

        <div
          className="kpi-mockup-card"
          onClick={() => navigate('/admin/departments')}
          style={{ cursor: 'pointer', '--kpi-wave': 'rgba(124, 58, 237, 0.1)', background: 'linear-gradient(135deg, #ffffff 60%, #f5f3ff 100%)' }}
        >
          <div className="kpi-mockup-icon" style={{ background: 'linear-gradient(135deg, #7c3aed 0%, #8b5cf6 100%)', boxShadow: '0 4px 12px rgba(124,58,237,0.28)' }}>
            <Network size={24} />
          </div>
          <div className="kpi-mockup-info">
            <div className="kpi-mockup-label">Total Departments</div>
            <div className="kpi-mockup-value-row">
              <span className="kpi-mockup-value">{totalDeptsCount}</span>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#7c3aed' }}>Divisions</span>
            </div>
          </div>
        </div>

        <div
          className="kpi-mockup-card"
          onClick={() => navigate('/admin/academic')}
          style={{ cursor: 'pointer', '--kpi-wave': 'rgba(245, 158, 11, 0.12)', background: 'linear-gradient(135deg, #ffffff 60%, #fffbeb 100%)' }}
        >
          <div className="kpi-mockup-icon" style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)', boxShadow: '0 4px 12px rgba(245,158,11,0.28)' }}>
            <BookOpen size={24} />
          </div>
          <div className="kpi-mockup-info">
            <div className="kpi-mockup-label">Total Courses</div>
            <div className="kpi-mockup-value-row">
              <span className="kpi-mockup-value">{totalCoursesCount}</span>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#d97706' }}>Programs</span>
            </div>
          </div>
        </div>
      </div>

      {/* Mockup Row 3: Attendance Overview Chart + Quick Access 4x2 */}
      <div className="analytics-quick-grid">
        <div className="mockup-panel-card">
          <div className="mockup-panel-header" style={{ marginBottom: '0.35rem' }}>
            <h3 className="mockup-panel-title">
              <BarChart3 size={18} color="#2563eb" />
              Attendance Overview
            </h3>
            <select
              aria-label="Select Attendance Timeframe"
              value={attendanceRange}
              onChange={(e) => setAttendanceRange(e.target.value)}
              style={{
                padding: '5px 10px',
                borderRadius: '8px',
                border: '1px solid var(--border-color, #e2e8f0)',
                background: 'var(--bg-primary, #f8fafc)',
                fontSize: '0.76rem',
                fontWeight: 600,
                color: 'var(--text-main, #334155)',
                cursor: 'pointer',
                outline: 'none'
              }}
            >
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="overall">By Department</option>
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '18px', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: 'var(--text-main)' }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#2563eb' }} /> Students
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: 'var(--text-main)' }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#f59e0b' }} /> Staff
            </span>
          </div>
          <div style={{ width: '100%', minWidth: 0, height: 175 }}>
            <ResponsiveContainer width="100%" height={175} minWidth={0}>
              <AreaChart data={chartAttendanceData} margin={{ top: 22, right: 16, left: -14, bottom: 16 }}>
                <defs>
                  <linearGradient id="studentAttGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="staffAttGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} dy={10} />
                <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(value) => `${value}%`} />
                <Area type="linear" dataKey="students" name="Students" stroke="#2563eb" strokeWidth={2.5} fill="url(#studentAttGrad)" dot={{ r: 3.5, fill: '#2563eb' }}>
                  <LabelList dataKey="students" position="top" offset={8} formatter={(v) => `${v}%`} style={{ fontSize: 10, fontWeight: 700, fill: '#1e3a8a' }} />
                </Area>
                <Area type="linear" dataKey="staff" name="Staff" stroke="#f59e0b" strokeWidth={2.2} fill="url(#staffAttGrad)" dot={{ r: 3.5, fill: '#f59e0b' }}>
                  <LabelList dataKey="staff" position="top" offset={6} formatter={(v) => (v > 0 ? `${v}%` : '')} style={{ fontSize: 10, fontWeight: 700, fill: '#b45309' }} />
                </Area>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div id="quick-access-section" className="mockup-panel-card">
          <div className="mockup-panel-header">
            <h3 className="mockup-panel-title">
              <Zap size={18} color="#f59e0b" />
              Quick Access
            </h3>
            <button type="button" className="mockup-view-all" onClick={() => navigate('/admin/settings')}>
              View All <ArrowRight size={14} />
            </button>
          </div>
          <div className="quick-access-4x2">
            {quickAccessItems.map((item, idx) => (
              <button
                key={idx}
                type="button"
                className="quick-tile-btn"
                style={{ background: item.cardBg }}
                onClick={() => navigate(item.path)}
              >
                <div className="quick-tile-icon" style={{ background: item.bg, color: item.color }}>
                  {item.icon}
                </div>
                <span className="quick-tile-label">{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mockup Row 4: Recent Activities + Pending Approvals + Better Education Card */}
      <div className="bottom-insights-grid">
        <div className="mockup-panel-card">
          <div className="mockup-panel-header">
            <h3 className="mockup-panel-title">
              <Clock size={18} color="#2563eb" />
              Recent Activities
            </h3>
            <button type="button" className="mockup-view-all" onClick={() => navigate('/admin/activity-logs')}>
              View All <ArrowRight size={14} />
            </button>
          </div>
          <ul className="activity-feed-list">
            {activityLogs.length > 0 ? (
              activityLogs.slice(0, 4).map((log, i) => {
                const logDate = new Date(log.createdAt);
                const isToday = new Date().toDateString() === logDate.toDateString();
                const timeStr = isToday ? logDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : logDate.toLocaleDateString();
                const dotColors = ['#2563eb', '#16a34a', '#f59e0b', '#7c3aed'];
                return (
                  <li key={log._id || i} className="activity-feed-item">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                      <span className="activity-dot" style={{ background: dotColors[i % dotColors.length] }} />
                      <span style={{ color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {log.action}
                      </span>
                    </div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', flexShrink: 0 }}>{timeStr}</span>
                  </li>
                );
              })
            ) : (
              <li style={{ padding: '1rem 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                No recent activities recorded yet.
              </li>
            )}
          </ul>
        </div>

        <div className="mockup-panel-card">
          <div className="mockup-panel-header">
            <h3 className="mockup-panel-title">
              <Bell size={18} color="#2563eb" />
              Pending Approvals
            </h3>
            <button type="button" className="mockup-view-all" onClick={() => navigate('/admin/leaves')}>
              View All <ArrowRight size={14} />
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {pendingApprovalItems.map((item, idx) => (
              <div
                key={idx}
                className="approval-row-item"
                onClick={() => navigate(item.path)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  <span className="activity-dot" style={{ background: item.dotColor }} />
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)' }}>{item.title}</span>
                </div>
                <span className="approval-pill" style={{ background: item.pillBg, color: item.pillColor }}>
                  {item.count} pending
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="education-quote-card">
          <h3 className="education-quote-title">
            Together for a<br />Better Education
          </h3>
          <svg viewBox="0 0 280 112" preserveAspectRatio="none" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '106px', display: 'block', marginTop: '-16px' }} aria-hidden="true">
            <defs>
              <linearGradient id="gradBlue1" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1d4ed8" />
                <stop offset="100%" stopColor="#081d45" />
              </linearGradient>
              <linearGradient id="goldSwoosh" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#fbbf24" />
                <stop offset="100%" stopColor="#f59e0b" />
              </linearGradient>
            </defs>

            {/* Pointed gold swoosh under title */}
            <path d="M26 44 Q92 16 164 6 Q116 20 28 48 Z" fill="url(#goldSwoosh)" />

            {/* Left Graduate Silhouette */}
            <g fill="url(#gradBlue1)">
              <circle cx="96" cy="60" r="7.5" />
              <polygon points="96,44 111,50 96,55 81,50" />
              <line x1="83" y1="51" x2="83" y2="61" stroke="#0f2c5c" strokeWidth="1.4" />
              <polygon points="71,54 81,51 75,61 65,58" opacity="0.9" />
              <path d="M78 112 L84 71 Q96 67 108 71 L114 112 Z" />
              <path d="M105 74 L118 51 L122 53 L109 78 Z" />
              <rect x="118" y="40" width="3.2" height="14" rx="1" transform="rotate(14 118 40)" />
            </g>

            {/* Center Graduate Silhouette */}
            <g fill="#2563eb" opacity="0.92">
              <circle cx="132" cy="67" r="6.5" />
              <polygon points="132,54 144,59 132,63 120,59" />
              <path d="M118 112 L123 76 Q132 73 141 76 L146 112 Z" />
              <path d="M139 79 L151 57 L154 59 L143 82 Z" />
              <rect x="150" y="47" width="2.6" height="12" rx="1" transform="rotate(18 150 47)" />
            </g>

            {/* Foreground Right Graduate Silhouette */}
            <g fill="url(#gradBlue1)">
              <circle cx="192" cy="48" r="10" />
              <polygon points="192,27 214,35 192,43 170,35" />
              <line x1="174" y1="36" x2="174" y2="51" stroke="#081d45" strokeWidth="1.8" />
              <line x1="210" y1="36" x2="210" y2="49" stroke="#081d45" strokeWidth="1.8" />
              <path d="M160 112 L172 64 Q192 58 212 64 L224 112 Z" />
              {/* Raised arm holding diploma */}
              <path d="M208 68 L238 36 L245 42 L214 78 Z" />
              <path d="M238 28 L246 16 L250 19 L242 31 Z" fill="#081d45" />
              <polygon points="229,14 241,28 238,31 226,17" fill="#1e3a8a" />
            </g>

            {/* Flush Bottom Gold & Navy Waves */}
            <path d="M0 78 Q52 106 135 112 L0 112 Z" fill="url(#goldSwoosh)" />
            <path d="M0 89 Q55 109 135 112 L0 112 Z" fill="#071b3f" />
            <path d="M280 82 Q232 104 168 112 L280 112 Z" fill="url(#goldSwoosh)" />
            <path d="M280 92 Q235 108 168 112 L280 112 Z" fill="#071b3f" />
          </svg>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
