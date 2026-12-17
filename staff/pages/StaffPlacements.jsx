import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, CheckCircle, FileText, Calendar, TrendingUp, BookOpen, Search, Bell, Briefcase, Award,
  Download, Building, CheckCircle2, XCircle, MapPin, ExternalLink, Filter, ShieldCheck, ChevronRight, X
} from 'lucide-react';
import { 
  getStudents, getPlacementJobs, getPlacementApplications, 
  getPlacementInterviews, getPlacementSelections, getMyProfile,
  updatePlacementApplicationStatus, getAllMarks, getAllAttendance,
  createNotification
} from '../../api/index';
import '../../pages/Dashboard.css';

const isSameDepartment = (candidateDept, staffDept) => {
  if (!candidateDept || !staffDept) return true;
  const c = String(candidateDept).trim().toLowerCase();
  const s = String(staffDept).trim().toLowerCase();
  if (c === s) return true;

  const cleanTokens = (str) => str.replace(/[^a-z0-9]/g, ' ').split(/\s+/).filter(Boolean);
  const cTokens = cleanTokens(c);
  const sTokens = cleanTokens(s);

  const isCS = (tokens) => tokens.some(t => ['cs', 'cse', 'computer', 'software', 'bca', 'mca', 'it', 'information'].includes(t));
  const isCommerce = (tokens) => tokens.some(t => ['commerce', 'bcom', 'mcom', 'finance', 'accounting', 'corporate'].includes(t));
  const isArts = (tokens) => tokens.some(t => ['arts', 'history', 'tamil', 'english', 'literature', 'economics'].includes(t));

  if (isCS(sTokens)) return isCS(cTokens) && !isCommerce(cTokens) && !isArts(cTokens);
  if (isCommerce(sTokens)) return isCommerce(cTokens) && !isCS(cTokens);
  if (isArts(sTokens)) return isArts(cTokens) && !isCS(cTokens);

  return cTokens.some(t => sTokens.includes(t) && !['engineering', 'department', 'dept', 'of'].includes(t));
};

export default function StaffPlacements() {
  const [tab, setTab] = useState('drives'); // 'drives', 'students', 'applications', 'interviews', 'evaluator'
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [notifiedJobIds, setNotifiedJobIds] = useState([]);
  const [selectedStudentArrears, setSelectedStudentArrears] = useState(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const handleNotifyStudents = async (job) => {
    const tenantId = sessionStorage.getItem('tenantId') || 'mock_college_id';
    const notifObj = {
      _id: `NOTIF_STAFF_PLACE_${Date.now()}`,
      id: `NOTIF_STAFF_PLACE_${Date.now()}`,
      title: `Campus Recruitment Drive: ${job.company}`,
      message: `Staff Coordinator (${myDept || 'Placement Cell'}) has announced recruitment drive updates for ${job.company} (${job.role || 'Graduates'}). Package CTC: ${job.ctc || job.package || '4.5 LPA'}. Registration deadline: ${job.deadline ? new Date(job.deadline).toLocaleDateString() : 'Open'}. Please review criteria and apply on your student placement portal.`,
      type: 'Placement',
      target: 'Students',
      targetRoles: ['Student', 'student'],
      receiverRole: 'Student',
      category: 'placement',
      department: myDept,
      priority: 'High',
      link: '/student/placements',
      metadata: {
        jobId: job._id || job.jobId || job.id,
        company: job.company,
        role: job.role,
        ctc: job.ctc || job.package
      },
      createdAt: new Date().toISOString()
    };

    // 1. Post to backend DB so notifications endpoint returns it and Socket.IO pushes it
    try {
      await createNotification(notifObj);
    } catch (e) {}

    // 2. Persist to localStorage for multi-tab / immediate offline sync
    try {
      const exist = JSON.parse(localStorage.getItem(`erp_notifications_${tenantId}`) || '[]');
      localStorage.setItem(`erp_notifications_${tenantId}`, JSON.stringify([notifObj, ...exist]));
      const existGlobal = JSON.parse(localStorage.getItem('erp_notifications') || '[]');
      localStorage.setItem('erp_notifications', JSON.stringify([notifObj, ...existGlobal]));
    } catch (e) {}

    // 3. Dispatch events for NotificationContext and storage listeners
    window.dispatchEvent(new CustomEvent('erp_notification_received', { detail: notifObj }));
    window.dispatchEvent(new CustomEvent('erp_notification_updated', { detail: notifObj }));
    window.dispatchEvent(new Event('storage'));

    setNotifiedJobIds(prev => [...prev, String(job._id || job.jobId || job.id)]);
    showToast(`✓ Broadcasted notification to all ${myDept} students regarding ${job.company} drive!`);
  };
  
  const [myDept, setMyDept] = useState('');
  const [students, setStudents] = useState([]);
  const [applications, setApplications] = useState([]);
  const [selections, setSelections] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [selectedRoundIndex, setSelectedRoundIndex] = useState(0);
  const [historyModalApp, setHistoryModalApp] = useState(null);

  // Dynamic rounds from selected job
  const currentJob = useMemo(() => {
    if (!selectedJobId && jobs.length > 0) return jobs[0];
    return jobs.find(j => (j._id || j.jobId || j.id) === selectedJobId) || jobs[0] || null;
  }, [jobs, selectedJobId]);

  const currentJobRounds = useMemo(() => {
    if (!currentJob) return [{ roundNumber: 1, name: 'Round 1: Aptitude Test', type: 'Aptitude' }];
    if (Array.isArray(currentJob.rounds) && currentJob.rounds.length > 0) return currentJob.rounds;
    const num = Number(currentJob.totalRounds) || 3;
    const presets = [
      { name: 'Round 1: Aptitude Test', type: 'Aptitude' },
      { name: 'Round 2: Technical Interview', type: 'Technical' },
      { name: 'Round 3: HR Interview', type: 'HR' },
      { name: 'Round 4: Management Fitment', type: 'HR' }
    ];
    return Array.from({ length: num }, (_, i) => ({
      roundNumber: i + 1,
      name: presets[i]?.name || `Round ${i + 1}: Assessment Round`,
      type: presets[i]?.type || 'Technical'
    }));
  }, [currentJob]);



  useEffect(() => {
    fetchData();
    const handlePlacementUpdate = () => {
      console.log('⚡ Staff Placement data updated - refreshing');
      fetchData();
    };
    window.addEventListener('erp_placement_updated', handlePlacementUpdate);
    window.addEventListener('erp_marks_updated', handlePlacementUpdate);
    window.addEventListener('erp_attendance_updated', handlePlacementUpdate);
    window.addEventListener('storage', handlePlacementUpdate);
    return () => {
      window.removeEventListener('erp_placement_updated', handlePlacementUpdate);
      window.removeEventListener('erp_marks_updated', handlePlacementUpdate);
      window.removeEventListener('erp_attendance_updated', handlePlacementUpdate);
      window.removeEventListener('storage', handlePlacementUpdate);
    };
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const tenantId = sessionStorage.getItem('tenantId') || 'mock_college_id';
    try {
      // 1. Get Staff's department
      let department = 'TAMIL';
      try {
        const profileRes = await getMyProfile();
        department = profileRes.data.department || profileRes.data.dept || department;
      } catch {
        const staffSession = sessionStorage.getItem('staff_session');
        if (staffSession) {
          const parsed = JSON.parse(staffSession);
          department = parsed.dept || parsed.department || department;
        }
      }
      setMyDept(department);

      // 2. Fetch all real data
      const [studentsRes, appsRes, selRes, intRes, jobsRes, marksRes, attRes] = await Promise.all([
        getStudents().catch(() => ({ data: [] })),
        getPlacementApplications().catch(() => ({ data: [] })),
        getPlacementSelections().catch(() => ({ data: [] })),
        getPlacementInterviews().catch(() => ({ data: [] })),
        getPlacementJobs().catch(() => ({ data: [] })),
        getAllMarks().catch(() => ({ data: [] })),
        getAllAttendance().catch(() => ({ data: [] }))
      ]);

      // 3. Filter data for THIS Staff's department
      let rawStudents = Array.isArray(studentsRes.data) ? studentsRes.data : (studentsRes.data?.students || []);
      if (rawStudents.length === 0) {
        try {
          const local = localStorage.getItem(`erp_students_${tenantId}`);
          if (local) rawStudents = JSON.parse(local);
        } catch {}
      }

      const deptStudents = rawStudents.filter(s => isSameDepartment(s.dept || s.department || s.course, department));

      // Merge all marks & local marks
      const allMarks = Array.isArray(marksRes.data) ? marksRes.data : (marksRes.data?.marks || []);
      let localMarks = [];
      try {
        const rawM = localStorage.getItem(`erp_marks_${tenantId}`) || localStorage.getItem('erp_marks');
        if (rawM) localMarks = JSON.parse(rawM);
      } catch {}
      try {
        const rawSubs = localStorage.getItem(`erp_marks_submissions_${tenantId}`) || localStorage.getItem('erp_marks_submissions');
        if (rawSubs) {
          const subs = JSON.parse(rawSubs);
          subs.forEach(b => {
            if (b.records && Array.isArray(b.records)) {
              b.records.forEach(r => localMarks.push({ ...r, resultStatus: b.status || r.resultStatus }));
            }
          });
        }
      } catch {}
      const combinedMarks = [...allMarks, ...localMarks];

      // Merge all attendance & local attendance
      const allAtt = Array.isArray(attRes.data) ? attRes.data : (attRes.data?.attendance || []);
      let localAtt = [];
      try {
        const rawA = localStorage.getItem(`erp_attendance_${tenantId}`) || localStorage.getItem('erp_attendance');
        if (rawA) localAtt = JSON.parse(rawA);
      } catch {}
      const combinedAtt = [...allAtt, ...localAtt];

      // Enrich deptStudents with live CGPA, Arrears, and Attendance
      const enrichedStudents = deptStudents.map(st => {
        const sRoll = String(st.id || st.rollNo || st.regNo || '').toLowerCase();
        const sName = String(st.name || '').toLowerCase();

        // 1. Marks & CGPA & Arrears
        const stMarks = combinedMarks.filter(m => {
          const mId = String(m.studentId || m._id || m.id || '').toLowerCase();
          const mRoll = String(m.registerNo || m.rollNo || '').toLowerCase();
          const mName = String(m.studentName || m.name || '').toLowerCase();
          return (mId && sRoll && mId === sRoll) || (mRoll && sRoll && mRoll === sRoll) || (mName && sName && (mName === sName || mName.includes(sName)));
        });

        let computedCgpa = Number(st.cgpa ?? 0);
        let computedArrears = Number(st.arrears ?? 0);
        let failedMarks = [];

        if (stMarks.length > 0) {
          const validGpas = stMarks.map(m => {
            const tot = Number(m.totalMarks ?? (Number(m.internalMarks || 0) + Number(m.semesterMarks || 0)) ?? m.marksObtained ?? 0);
            return Number(m.cgpa || m.gpa || (tot > 0 ? (tot / 10).toFixed(2) : 0));
          }).filter(g => g > 0);

          if (validGpas.length > 0 && computedCgpa === 0) {
            computedCgpa = Number((validGpas.reduce((a, b) => a + b, 0) / validGpas.length).toFixed(2));
          }

          failedMarks = stMarks.filter(m => {
            const tot = Number(m.totalMarks ?? (Number(m.internalMarks || 0) + Number(m.semesterMarks || 0)) ?? m.marksObtained ?? 0);
            return m.arrearStatus === 'Arrear' || (m.totalMarks !== undefined && tot < 40);
          });
          computedArrears = failedMarks.length;
        }

        // 2. Attendance
        const stAtt = combinedAtt.filter(r => 
          String(r.studentId || '').toLowerCase() === sRoll || 
          String(r.studentName || '').toLowerCase() === sName
        );

        let computedAttendance = st.attendance !== undefined && st.attendance !== null ? st.attendance : '100%';
        if (stAtt.length > 0) {
          const presents = stAtt.filter(r => ['Present', 'Late'].includes(r.status)).length;
          computedAttendance = `${Math.round((presents / stAtt.length) * 100)}%`;
        }

        return {
          ...st,
          cgpa: computedCgpa,
          arrears: computedArrears,
          attendance: computedAttendance,
          arrearSubjects: failedMarks
        };
      });

      setStudents(enrichedStudents);

      const deptStudentRegNos = enrichedStudents.map(s => (s.id || s.rollNo || s.regNo || '').toLowerCase());
      
      // Jobs with multi-key scanning across all localStorage keys
      let rawJobs = Array.isArray(jobsRes.data) ? jobsRes.data : (jobsRes.data?.jobs || []);
      const jobMap = new Map();
      rawJobs.forEach(j => jobMap.set(String(j._id || j.jobId || j.id), j));

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('erp_placement_jobs')) {
          try {
            const localItems = JSON.parse(localStorage.getItem(key) || '[]');
            if (Array.isArray(localItems)) {
              localItems.forEach(lj => {
                const ljId = String(lj._id || lj.jobId || lj.id);
                if (ljId && !jobMap.has(ljId)) jobMap.set(ljId, lj);
              });
            }
          } catch (e) {}
        }
      }
      setJobs(Array.from(jobMap.values()));

      // Applications strictly for this tenant
      let rawApps = Array.isArray(appsRes.data) ? appsRes.data : (appsRes.data?.applications || []);
      const appMap = new Map();
      rawApps.forEach(a => appMap.set(String(a._id || a.appId || a.id || `${a.regNo}_${a.jobId}`), a));
      try {
        const localItems = JSON.parse(localStorage.getItem(`erp_placement_applications_${tenantId}`) || '[]');
        if (Array.isArray(localItems)) {
          localItems.forEach(la => {
            const laId = String(la._id || la.appId || la.id || `${la.regNo}_${la.jobId}`);
            if (laId && !appMap.has(laId)) appMap.set(laId, la);
          });
        }
      } catch (e) {}
      const deptApps = Array.from(appMap.values()).filter(app => 
        isSameDepartment(app.dept || app.department, department) || deptStudentRegNos.includes((app.regNo || '').toLowerCase())
      );
      setApplications(deptApps);

      // Selections strictly for this tenant
      let rawSelections = Array.isArray(selRes.data) ? selRes.data : (selRes.data?.selections || []);
      const selMap = new Map();
      rawSelections.forEach(s => selMap.set(String(s._id || s.selId || s.id || `${s.regNo}_${s.company}`), s));
      try {
        const localItems = JSON.parse(localStorage.getItem(`erp_placement_selections_${tenantId}`) || '[]');
        if (Array.isArray(localItems)) {
          localItems.forEach(ls => {
            const lsId = String(ls._id || ls.selId || ls.id || `${ls.regNo}_${ls.company}`);
            if (lsId && !selMap.has(lsId)) selMap.set(lsId, ls);
          });
        }
      } catch (e) {}
      const deptSelections = Array.from(selMap.values()).filter(sel => 
        isSameDepartment(sel.dept || sel.department, department) || deptStudentRegNos.includes((sel.regNo || '').toLowerCase())
      );
      setSelections(deptSelections);

      // Interviews with multi-key scanning
      let rawInt = Array.isArray(intRes.data) ? intRes.data : (intRes.data?.interviews || []);
      const intMap = new Map();
      rawInt.forEach(it => intMap.set(String(it._id || it.intId || it.id || `${it.candidateName}_${it.company}`), it));
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('erp_placement_interviews')) {
          try {
            const localItems = JSON.parse(localStorage.getItem(key) || '[]');
            if (Array.isArray(localItems)) {
              localItems.forEach(lit => {
                const litId = String(lit._id || lit.intId || lit.id || `${lit.candidateName}_${lit.company}`);
                if (litId && !intMap.has(litId)) intMap.set(litId, lit);
              });
            }
          } catch (e) {}
        }
      }
      setInterviews(Array.from(intMap.values()));

    } catch (err) {
      console.error("Failed to fetch Staff placement data", err);
    } finally {
      setLoading(false);
    }
  };

  const handleTrainingStatusChange = (studentId, trainingId, status) => {
    setStudentTrainingStatus(prev => ({
      ...prev,
      [`${studentId}-${trainingId}`]: status
    }));
  };

  // Derived Statistics
  const totalStudents = students.length;
  const eligibleStudents = students.filter(s => Number(s.cgpa ?? 0) >= 6.0 && Number(s.arrears ?? 0) === 0);
  const appliedRegNos = [...new Set(applications.map(app => (app.regNo || '').toLowerCase()))];
  const appliedStudentsCount = appliedRegNos.length;
  const uniquePlacedRegNos = [...new Set(selections.map(s => (s.regNo || s.student || '').toLowerCase()))];
  const uniquePlacedCount = uniquePlacedRegNos.length;
  const totalOffersCount = selections.length;
  const placementPercentage = totalStudents > 0 
    ? Math.min(100, Math.round((uniquePlacedCount / totalStudents) * 100)) 
    : 0;

  // Export CSV
  const handleExportCSV = () => {
    let csv = 'data:text/csv;charset=utf-8,';
    csv += `DEPARTMENT OF ${myDept.toUpperCase()} - PLACEMENT COORDINATION REPORT\n`;
    csv += `Generated On: ${new Date().toLocaleString('en-IN')}\n\n`;

    if (tab === 'drives') {
      csv += 'Company Name,Job Role,Package CTC,Work Location,Registration Deadline,Min CGPA,Status\n';
      jobs.forEach(j => {
        csv += `"${j.company}","${j.role}","${j.ctc || 'N/A'}","${j.location || 'Pan India'}","${j.deadline ? new Date(j.deadline).toLocaleDateString() : 'Open'}",${j.minCgpa ?? 'N/A'},"${j.status || 'Active'}"\n`;
      });
    } else if (tab === 'applications') {
      csv += 'Student Name,Register No,Company,Job Role,Application Status\n';
      applications.forEach(a => {
        csv += `"${a.student}","${a.regNo}","${a.company}","${a.role}","${a.status}"\n`;
      });
    } else {
      csv += 'Student Name,Roll No,Semester,CGPA,Arrears,Attendance,Eligibility Status\n';
      students.forEach(s => {
        const isEligible = Number(s.cgpa ?? 0) >= 6.0 && Number(s.arrears ?? 0) === 0;
        csv += `"${s.name}","${s.rollNo || s.id || s.regNo}","${s.sem || s.semester || 'N/A'}",${s.cgpa ?? 'N/A'},${s.arrears ?? 0},"${s.attendance ?? 'N/A'}","${isEligible ? 'Eligible' : 'Not Eligible'}"\n`;
      });
    }

    const link = document.createElement('a');
    link.href = encodeURI(csv);
    link.download = `${myDept.replace(/\s+/g, '_')}_Staff_Placement_Report.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderStats = () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '22px' }}>
      
      {/* Metric 1: Total Enrolled */}
      <div style={{ background: 'var(--bg-card, #ffffff)', padding: '18px 20px', borderRadius: '14px', border: '1px solid #bfdbfe', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0B2348', textTransform: 'uppercase' }}>Department Students</span>
          <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(11, 35, 72,0.1)', color: '#0B2348', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Users size={18} />
          </div>
        </div>
        <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main, #0f172a)', marginTop: '6px' }}>
          {totalStudents}
        </div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted, #64748b)', marginTop: '2px' }}>
          Total in {myDept} Department
        </div>
      </div>

      {/* Metric 2: Drive Eligible */}
      <div style={{ background: 'var(--bg-card, #ffffff)', padding: '18px 20px', borderRadius: '14px', border: '1px solid #bbf7d0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#16a34a', textTransform: 'uppercase' }}>Criteria Met (Eligible)</span>
          <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(22,163,74,0.1)', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CheckCircle size={18} />
          </div>
        </div>
        <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#15803d', marginTop: '6px' }}>
          {eligibleStudents.length}
        </div>
        <div style={{ fontSize: '0.75rem', color: '#16a34a', marginTop: '2px', fontWeight: 600 }}>
          CGPA ≥ 6.0 & Zero Arrears
        </div>
      </div>

      {/* Metric 3: Active Applications */}
      <div style={{ background: 'var(--bg-card, #ffffff)', padding: '18px 20px', borderRadius: '14px', border: '1px solid #ddd6fe', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#7c3aed', textTransform: 'uppercase' }}>Participating / Applied</span>
          <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(124,58,237,0.1)', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FileText size={18} />
          </div>
        </div>
        <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#6d28d9', marginTop: '6px' }}>
          {appliedStudentsCount}
        </div>
        <div style={{ fontSize: '0.75rem', color: '#7c3aed', marginTop: '2px', fontWeight: 600 }}>
          {applications.length} Total Job Applications
        </div>
      </div>

      {/* Metric 4: Placed Offers */}
      <div style={{ background: 'var(--bg-card, #ffffff)', padding: '18px 20px', borderRadius: '14px', border: '1px solid #fde68a', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#d97706', textTransform: 'uppercase' }}>Students Placed</span>
          <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(217,119,6,0.1)', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Award size={18} />
          </div>
        </div>
        <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#b45309', marginTop: '6px' }}>
          {uniquePlacedCount} <span style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-muted)' }}>({placementPercentage}%)</span>
        </div>
        <div style={{ fontSize: '0.75rem', color: '#d97706', marginTop: '2px', fontWeight: 600 }}>
          {totalOffersCount} Official Corporate Offers
        </div>
      </div>

    </div>
  );

  const renderStudentsRoster = () => {
    const filtered = students.filter(s => 
      (s.name || '').toLowerCase().includes(search.toLowerCase()) || 
      (s.id || s.rollNo || s.regNo || '').toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div style={{ background: 'var(--bg-card, #ffffff)', borderRadius: '14px', border: '1px solid var(--border-color, #e2e8f0)', overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color, #e2e8f0)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
              Department Placement Eligibility Roster
            </h3>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: 'var(--text-muted, #64748b)' }}>
              Live evaluation of student eligibility for campus recruitment based on academic performance and arrears.
            </p>
          </div>
          <span style={{ fontSize: '0.8rem', fontWeight: 700, padding: '4px 10px', borderRadius: '8px', background: '#f1f5f9', color: '#475569' }}>
            Showing {filtered.length} of {students.length} Students
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ background: 'var(--bg-secondary, #f8fafc)', borderBottom: '1px solid var(--border-color, #e2e8f0)', color: 'var(--text-muted, #64748b)', textTransform: 'uppercase', fontSize: '0.72rem', fontWeight: 700 }}>
                <th style={{ padding: '12px 18px', textAlign: 'left' }}>Register No</th>
                <th style={{ padding: '12px 18px', textAlign: 'left' }}>Student Name</th>
                <th style={{ padding: '12px 18px', textAlign: 'center' }}>Semester</th>
                <th style={{ padding: '12px 18px', textAlign: 'center' }}>CGPA</th>
                <th style={{ padding: '12px 18px', textAlign: 'center' }}>Arrears</th>
                <th style={{ padding: '12px 18px', textAlign: 'center' }}>Attendance</th>
                <th style={{ padding: '12px 18px', textAlign: 'center' }}>Recruitment Status</th>
                <th style={{ padding: '12px 18px', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(s => {
                const isEligible = Number(s.cgpa ?? 0) >= 6.0 && Number(s.arrears ?? 0) === 0;
                return (
                  <tr key={s.id || s.rollNo || s.regNo} style={{ borderBottom: '1px solid var(--border-color, #f1f5f9)' }}>
                    <td style={{ padding: '12px 18px', fontFamily: 'monospace', fontWeight: 600, color: 'var(--text-muted, #64748b)' }}>
                      {s.id || s.rollNo || s.regNo}
                    </td>
                    <td style={{ padding: '12px 18px', fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>
                      {s.name}
                    </td>
                    <td style={{ padding: '12px 18px', textAlign: 'center', color: 'var(--text-muted, #64748b)' }}>
                      {s.sem || s.semester || 'N/A'}
                    </td>
                    <td style={{ padding: '12px 18px', textAlign: 'center', fontWeight: 800, color: '#0B2348' }}>
                      {s.cgpa ?? 'N/A'}
                    </td>
                    <td style={{ padding: '12px 18px', textAlign: 'center' }}>
                      {Number(s.arrears ?? 0) > 0 ? (
                        <button
                          type="button"
                          onClick={() => setSelectedStudentArrears(s)}
                          style={{
                            background: '#fee2e2',
                            color: '#dc2626',
                            border: '1px solid #fca5a5',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontWeight: 800,
                            fontSize: '0.76rem',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                          title="Click to view standing arrear papers"
                        >
                          <span>{s.arrears} Arrear{Number(s.arrears) > 1 ? 's' : ''}</span>
                          <ExternalLink size={11} />
                        </button>
                      ) : (
                        <span style={{ fontWeight: 700, color: '#10b981' }}>0</span>
                      )}
                    </td>
                    <td style={{ padding: '12px 18px', textAlign: 'center', fontWeight: 600, color: '#15803d' }}>
                      {s.attendance !== undefined && s.attendance !== null ? (typeof s.attendance === 'number' ? `${s.attendance}%` : s.attendance) : 'N/A'}
                    </td>
                    <td style={{ padding: '12px 18px', textAlign: 'center' }}>
                      <span style={{ 
                        padding: '4px 10px', 
                        borderRadius: '6px', 
                        background: isEligible ? '#dcfce7' : '#fee2e2', 
                        color: isEligible ? '#15803d' : '#991b1b', 
                        fontWeight: 700, 
                        fontSize: '0.75rem' 
                      }}>
                        {isEligible ? '✓ Drive Eligible' : 'Criteria Pending'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 18px', textAlign: 'right' }}>
                      <button 
                        type="button"
                        onClick={() => showToast(`Profile and eligibility verified for ${s.name}`)}
                        style={{ padding: '5px 12px', fontSize: '0.75rem', fontWeight: 700, borderRadius: '8px', background: '#eff6ff', color: '#0B2348', border: '1px solid #bfdbfe', cursor: 'pointer' }}
                      >
                        Verify Roster
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted, #64748b)' }}>
                    No students found in {myDept} department matching "{search}".
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderDrives = () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
      {jobs.map((job, idx) => (
        <div
          key={job.id || job._id || idx}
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: '#eff6ff', color: '#0B2348' }}>
                {job.ctc || 'Not Disclosed'}
              </span>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: '#dcfce7', color: '#15803d' }}>
                {job.status || 'Active Registration'}
              </span>
            </div>

            <h3 style={{ margin: '0 0 4px 0', fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
              {job.company}
            </h3>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', fontWeight: 600, color: '#475569', marginBottom: '8px' }}>
              <Briefcase size={14} color="#0B2348" />
              <span>{job.role}</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-muted, #64748b)' }}>
              <MapPin size={13} />
              <span>{job.location || 'Campus / Multiple Locations'}</span>
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border-color, #f1f5f9)', paddingTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem' }}>
            <div style={{ color: 'var(--text-muted, #64748b)' }}>
              <span>Min CGPA: <strong>{job.minCgpa ?? 'N/A'}</strong></span>
              <div style={{ fontSize: '0.72rem' }}>Deadline: {job.deadline ? new Date(job.deadline).toLocaleDateString() : 'Open'}</div>
            </div>

            {(() => {
              const jobId = String(job._id || job.jobId || job.id);
              const isNotified = notifiedJobIds.includes(jobId);
              return (
                <button 
                  type="button"
                  onClick={() => handleNotifyStudents(job)}
                  style={{ 
                    padding: '6px 14px', 
                    borderRadius: '8px', 
                    background: isNotified ? '#059669' : '#0B2348', 
                    color: '#ffffff', 
                    fontWeight: 700, 
                    fontSize: '0.75rem', 
                    border: 'none', 
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                  }}
                >
                  {isNotified ? '✓ Students Notified' : 'Notify Students'}
                </button>
              );
            })()}
          </div>
        </div>
      ))}
      {jobs.length === 0 && (
        <div style={{ gridColumn: '1 / -1', padding: '3rem', textAlign: 'center', background: 'var(--bg-card, #ffffff)', borderRadius: '14px', border: '1px solid var(--border-color, #e2e8f0)', color: 'var(--text-muted, #64748b)' }}>
          No active recruitment drives posted by Placement Officer yet.
        </div>
      )}
    </div>
  );



  const renderApplications = () => {
    const filtered = applications.filter(a => 
      (a.student || '').toLowerCase().includes(search.toLowerCase()) || 
      (a.company || '').toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div style={{ background: 'var(--bg-card, #ffffff)', borderRadius: '14px', border: '1px solid var(--border-color, #e2e8f0)', overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color, #e2e8f0)' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
            Student Drive Applications ({filtered.length})
          </h3>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ background: 'var(--bg-secondary, #f8fafc)', borderBottom: '1px solid var(--border-color, #e2e8f0)', color: 'var(--text-muted, #64748b)', textTransform: 'uppercase', fontSize: '0.72rem', fontWeight: 700 }}>
                <th style={{ padding: '12px 18px', textAlign: 'left' }}>Student Name</th>
                <th style={{ padding: '12px 18px', textAlign: 'left' }}>Register No</th>
                <th style={{ padding: '12px 18px', textAlign: 'left' }}>Company</th>
                <th style={{ padding: '12px 18px', textAlign: 'left' }}>Job Role</th>
                <th style={{ padding: '12px 18px', textAlign: 'right' }}>Application Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(a => (
                <tr key={a._id || a.applicationId} style={{ borderBottom: '1px solid var(--border-color, #f1f5f9)' }}>
                  <td style={{ padding: '12px 18px', fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>{a.student}</td>
                  <td style={{ padding: '12px 18px', fontFamily: 'monospace', color: 'var(--text-muted, #64748b)' }}>{a.regNo}</td>
                  <td style={{ padding: '12px 18px', fontWeight: 700, color: '#0B2348' }}>{a.company}</td>
                  <td style={{ padding: '12px 18px', color: 'var(--text-main, #0f172a)' }}>{a.role}</td>
                  <td style={{ padding: '12px 18px', textAlign: 'right' }}>
                    <span style={{ 
                      background: a.status === 'Shortlisted' ? 'rgba(245,158,11,0.12)' : 
                                  a.status === 'Selected' ? 'rgba(16,185,129,0.12)' : 
                                  a.status === 'Rejected' ? 'rgba(239,68,68,0.12)' : 'rgba(16, 47, 94,0.12)', 
                      color: a.status === 'Shortlisted' ? '#d97706' : 
                             a.status === 'Selected' ? '#059669' : 
                             a.status === 'Rejected' ? '#dc2626' : '#0B2348', 
                      padding: '5px 12px', 
                      borderRadius: 6, 
                      fontSize: '0.78rem', 
                      fontWeight: 800, 
                      display: 'inline-block' 
                    }}>
                      {a.status || 'Applied'}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted, #64748b)' }}>
                    No student applications found for {myDept} department.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderInterviews = () => {
    return (
      <div style={{ background: 'var(--bg-card, #ffffff)', borderRadius: '14px', border: '1px solid var(--border-color, #e2e8f0)', overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color, #e2e8f0)' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
            Scheduled Department Candidate Interviews ({interviews.length})
          </h3>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ background: 'var(--bg-secondary, #f8fafc)', borderBottom: '1px solid var(--border-color, #e2e8f0)', color: 'var(--text-muted, #64748b)', textTransform: 'uppercase', fontSize: '0.72rem', fontWeight: 700 }}>
                <th style={{ padding: '12px 18px', textAlign: 'left' }}>Candidate</th>
                <th style={{ padding: '12px 18px', textAlign: 'left' }}>Company & Role</th>
                <th style={{ padding: '12px 18px', textAlign: 'center' }}>Round / Stage</th>
                <th style={{ padding: '12px 18px', textAlign: 'center' }}>Date & Time</th>
                <th style={{ padding: '12px 18px', textAlign: 'right' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {interviews.map((it, idx) => (
                <tr key={it._id || it.intId || idx} style={{ borderBottom: '1px solid var(--border-color, #f1f5f9)' }}>
                  <td style={{ padding: '12px 18px', fontWeight: 700, color: 'var(--text-main)' }}>{it.candidateName || it.student || 'Candidate'}</td>
                  <td style={{ padding: '12px 18px' }}>
                    <div style={{ fontWeight: 700, color: '#0B2348' }}>{it.company}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{it.role || 'Recruitment'}</div>
                  </td>
                  <td style={{ padding: '12px 18px', textAlign: 'center', fontWeight: 600 }}>{it.round || 'Round 1'}</td>
                  <td style={{ padding: '12px 18px', textAlign: 'center', color: 'var(--text-muted)' }}>{it.date ? new Date(it.date).toLocaleDateString() : 'Scheduled Soon'} {it.time ? `• ${it.time}` : ''}</td>
                  <td style={{ padding: '12px 18px', textAlign: 'right' }}>
                    <span style={{ padding: '4px 10px', borderRadius: '6px', background: '#eff6ff', color: '#0B2348', fontWeight: 700, fontSize: '0.75rem' }}>
                      {it.status || 'Scheduled'}
                    </span>
                  </td>
                </tr>
              ))}
              {interviews.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                    No upcoming interview schedules recorded for {myDept} department candidates.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const getRoundProcessDetails = (round, roundIndex, totalRounds) => {
    const name = round?.name || `Round ${roundIndex + 1}`;
    const type = round?.type || (roundIndex === 0 ? 'Aptitude' : (roundIndex === totalRounds - 1 ? 'HR' : 'Technical'));
    const isFinal = roundIndex === totalRounds - 1;

    let description = '';
    let processSteps = [];
    let evaluationCriteria = [];

    const lowerName = name.toLowerCase();
    if (lowerName.includes('aptitude') || type.toLowerCase().includes('aptitude') || lowerName.includes('online')) {
      description = 'Preliminary screening assessment evaluating quantitative logic, reasoning capability, verbal comprehension, and problem-solving speed.';
      processSteps = ['Online Aptitude & Logic Assessment', 'Automated Score Verification', 'Shortlisting for Technical Round'];
      evaluationCriteria = ['Speed & Accuracy', 'Quantitative Logic', 'Analytical Benchmark Clearance'];
    } else if (lowerName.includes('coding') || lowerName.includes('technical') || type.toLowerCase().includes('technical')) {
      description = 'Hands-on technical assessment evaluating data structures, algorithmic coding, system architecture, core engineering concepts, and live problem-solving.';
      processSteps = ['Live Algorithmic Coding Challenge', 'System Design & Code Optimization', 'Technical Architecture Interview'];
      evaluationCriteria = ['Code Efficiency & Complexity', 'Core Domain Competency', 'Debugging & Architecture Knowledge'];
    } else if (lowerName.includes('hr') || lowerName.includes('fitment') || lowerName.includes('management') || type.toLowerCase().includes('hr')) {
      description = 'Comprehensive behavioral evaluation assessing professional communication, team dynamics, leadership fitment, and package negotiation.';
      processSteps = ['Behavioral Competency Evaluation', 'Corporate Culture & Values Alignment', 'Final Offer Confirmation & Rollout'];
      evaluationCriteria = ['Professional Communication', 'Organizational Fitment', 'Career Aspirations & Leadership Potential'];
    } else if (lowerName.includes('group') || lowerName.includes('gd')) {
      description = 'Group interaction round evaluating clarity of thought, articulation, topical knowledge, and collaborative leadership.';
      processSteps = ['Topical Case Presentation', 'Group Discussion & Debate', 'Panel Review & Candidate Scoring'];
      evaluationCriteria = ['Clarity of Expression', 'Team Collaboration', 'Persuasiveness'];
    } else {
      description = `Specialized evaluation round (${name}) conducted by corporate recruiters to assess candidate domain readiness.`;
      processSteps = ['Candidate Evaluation', 'Recruiter Review & Scoring', 'Progression Recommendation'];
      evaluationCriteria = ['Domain Expertise', 'Problem Solving', 'Suitability'];
    }

    return { name, type, isFinal, description, processSteps, evaluationCriteria };
  };

  const renderEvaluator = () => {
    const currentRound = currentJobRounds[selectedRoundIndex] || currentJobRounds[0] || { name: 'Round 1', roundNumber: 1 };
    const roundDetails = getRoundProcessDetails(currentRound, selectedRoundIndex, currentJobRounds.length);
    const rNum = selectedRoundIndex + 1;

    const jobApps = applications.filter(a => 
      (a.company || '').toLowerCase() === (currentJob?.company || '').toLowerCase() &&
      (a.role || '').toLowerCase() === (currentJob?.role || '').toLowerCase()
    );

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        
        {/* Read-Only Notice */}
        <div style={{ background: '#f8fafc', padding: '12px 18px', borderRadius: '10px', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.82rem', color: '#475569' }}>
          <ShieldCheck size={18} color="#0B2348" />
          <span><strong>Read-Only Oversight:</strong> Round evaluation and student progression are centrally managed and verified by the Placement Cell.</span>
        </div>

        {/* Drive Selector */}
        <div style={{ background: 'var(--bg-card, #ffffff)', padding: '18px 20px', borderRadius: '14px', border: '1px solid var(--border-color, #e2e8f0)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-main)' }}>Select Campus Drive:</label>
            <select
              value={selectedJobId || currentJob?._id || currentJob?.jobId || ''}
              onChange={e => { setSelectedJobId(e.target.value); setSelectedRoundIndex(0); }}
              style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid var(--border-color, #cbd5e1)', background: 'var(--bg-primary, #ffffff)', color: 'var(--text-main, #0f172a)', fontWeight: 700, fontSize: '0.85rem', outline: 'none' }}
            >
              {jobs.map(j => (
                <option key={j._id || j.jobId || j.id} value={j._id || j.jobId || j.id}>
                  {j.company} — {j.role} ({j.totalRounds || (j.rounds ? j.rounds.length : 3)} Rounds)
                </option>
              ))}
              {jobs.length === 0 && <option value="">No published recruitment drives</option>}
            </select>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, padding: '6px 12px', borderRadius: '8px', background: '#eff6ff', color: '#0B2348' }}>
              {jobApps.length} Total Applicants
            </span>
          </div>
        </div>

        {/* Dynamic Round Stepper */}
        {currentJob && (
          <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', background: 'var(--bg-card, #ffffff)', padding: '12px', borderRadius: '12px', border: '1px solid var(--border-color, #e2e8f0)' }}>
            {currentJobRounds.map((r, idx) => {
              const isSelected = selectedRoundIndex === idx;
              const isLastRound = idx === currentJobRounds.length - 1;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedRoundIndex(idx)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 18px',
                    borderRadius: '10px',
                    border: isSelected ? '2px solid #0B2348' : '1px solid var(--border-color, #e2e8f0)',
                    background: isSelected ? 'rgba(11, 35, 72,0.08)' : 'var(--bg-secondary, #f8fafc)',
                    color: isSelected ? '#0B2348' : 'var(--text-main, #0f172a)',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    boxShadow: isSelected ? '0 2px 8px rgba(11, 35, 72,0.15)' : 'none'
                  }}
                >
                  <span style={{ width: '22px', height: '22px', borderRadius: '50%', background: isSelected ? '#0B2348' : '#cbd5e1', color: '#fff', fontSize: '0.72rem', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
                    {idx + 1}
                  </span>
                  <span>{r.name || `Round ${idx + 1}`}</span>
                  {isLastRound && <span style={{ fontSize: '0.68rem', padding: '2px 6px', borderRadius: '4px', background: '#fef3c7', color: '#b45309', fontWeight: 800 }}>FINAL</span>}
                </button>
              );
            })}
          </div>
        )}

        {/* Round-Specific Process & Workflow Card */}
        <div style={{ background: 'linear-gradient(135deg, rgba(11, 35, 72,0.05), rgba(11, 35, 72,0.01))', borderRadius: '14px', border: '1px solid #bfdbfe', padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '3px 10px', borderRadius: '6px', background: '#0B2348', color: '#ffffff' }}>
                STAGE {rNum} OF {currentJobRounds.length}
              </span>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
                {roundDetails.name}
              </h3>
              {roundDetails.isFinal && (
                <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '2px 8px', borderRadius: '6px', background: '#fef3c7', color: '#b45309' }}>
                  🏆 FINAL SELECTION STAGE
                </span>
              )}
            </div>

            <span style={{ fontSize: '0.78rem', fontWeight: 700, padding: '3px 10px', borderRadius: '6px', background: '#eff6ff', color: '#0B2348', border: '1px solid #bfdbfe' }}>
              Assessment Type: {roundDetails.type}
            </span>
          </div>

          <p style={{ margin: 0, fontSize: '0.84rem', color: '#334155', lineHeight: '1.5' }}>
            {roundDetails.description}
          </p>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '2px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: '#475569' }}>
              <strong style={{ color: '#0B2348' }}>Process Steps:</strong>
              {roundDetails.processSteps.map((s, i) => (
                <span key={i} style={{ background: '#ffffff', border: '1px solid #cbd5e1', padding: '2px 8px', borderRadius: '6px', fontSize: '0.74rem' }}>
                  {i + 1}. {s}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Candidate Evaluation Roster for Selected Round (Read-Only) */}
        <div style={{ background: 'var(--bg-card, #ffffff)', borderRadius: '14px', border: '1px solid var(--border-color, #e2e8f0)', overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color, #e2e8f0)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
                {roundDetails.name} — Candidate Progression Status ({jobApps.length})
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Evaluation and qualification status specifically for {roundDetails.name}.
              </p>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ background: 'var(--bg-secondary, #f8fafc)', borderBottom: '1px solid var(--border-color, #e2e8f0)', color: 'var(--text-muted, #64748b)', textTransform: 'uppercase', fontSize: '0.72rem', fontWeight: 700 }}>
                  <th style={{ padding: '12px 18px', textAlign: 'left' }}>Register No</th>
                  <th style={{ padding: '12px 18px', textAlign: 'left' }}>Student Name</th>
                  <th style={{ padding: '12px 18px', textAlign: 'center' }}>CGPA</th>
                  <th style={{ padding: '12px 18px', textAlign: 'center' }}>Current Overall Stage</th>
                  <th style={{ padding: '12px 18px', textAlign: 'center' }}>{roundDetails.name} Status</th>
                  <th style={{ padding: '12px 18px', textAlign: 'right' }}>Audit Details</th>
                </tr>
              </thead>
              <tbody>
                {jobApps.map((app, idx) => {
                  const roundEval = app.roundEvaluations?.[currentRound.name] || {};
                  const currAppRound = app.currentRound || 1;
                  const isOverallSelected = app.status === 'Selected';
                  const isOverallRejected = app.status === 'Rejected';

                  // Determine candidate's exact status in THIS selected round (rNum)
                  let thisRoundStatusText = '';
                  let thisRoundBg = '#eff6ff';
                  let thisRoundColor = '#0B2348';

                  if (isOverallRejected && currAppRound < rNum) {
                    thisRoundStatusText = `✕ Ineligible (Eliminated in Round ${currAppRound})`;
                    thisRoundBg = '#fee2e2';
                    thisRoundColor = '#dc2626';
                  } else if (!isOverallRejected && currAppRound < rNum && !isOverallSelected) {
                    thisRoundStatusText = `⚪ Pending Round ${currAppRound} Clearance`;
                    thisRoundBg = '#f1f5f9';
                    thisRoundColor = '#64748b';
                  } else if (currAppRound === rNum && !isOverallSelected && !isOverallRejected) {
                    thisRoundStatusText = `⏳ Active in Round ${rNum} (In Progress)`;
                    thisRoundBg = '#eff6ff';
                    thisRoundColor = '#0B2348';
                  } else if (currAppRound === rNum && isOverallRejected) {
                    thisRoundStatusText = `✕ Not Qualified in Round ${rNum}`;
                    thisRoundBg = '#fee2e2';
                    thisRoundColor = '#dc2626';
                  } else if (currAppRound > rNum || roundEval.status === 'Qualified' || (isOverallSelected && rNum < currentJobRounds.length)) {
                    thisRoundStatusText = `✓ Cleared Round ${rNum} (Qualified)`;
                    thisRoundBg = '#dcfce7';
                    thisRoundColor = '#15803d';
                  } else if (isOverallSelected && (rNum === currentJobRounds.length || roundEval.status === 'Selected')) {
                    thisRoundStatusText = `🏆 Cleared Final Round (Offer Issued)`;
                    thisRoundBg = '#dcfce7';
                    thisRoundColor = '#15803d';
                  } else {
                    thisRoundStatusText = roundEval.status || 'Under Evaluation';
                  }

                  return (
                    <tr key={app._id || app.applicationId || idx} style={{ borderBottom: '1px solid var(--border-color, #f1f5f9)' }}>
                      <td style={{ padding: '12px 18px', fontFamily: 'monospace', fontWeight: 600, color: 'var(--text-muted)' }}>{app.regNo}</td>
                      <td style={{ padding: '12px 18px', fontWeight: 800, color: 'var(--text-main)' }}>{app.student}</td>
                      <td style={{ padding: '12px 18px', textAlign: 'center', fontWeight: 700, color: '#0B2348' }}>{app.cgpa ?? '0.0'}</td>
                      <td style={{ padding: '12px 18px', textAlign: 'center' }}>
                        <span style={{ 
                          fontSize: '0.75rem', 
                          fontWeight: 700, 
                          padding: '3px 8px', 
                          borderRadius: '6px', 
                          background: isOverallSelected ? '#dcfce7' : (isOverallRejected ? '#fee2e2' : '#eff6ff'), 
                          color: isOverallSelected ? '#15803d' : (isOverallRejected ? '#dc2626' : '#0B2348') 
                        }}>
                          {isOverallSelected ? '🏆 Selected' : (isOverallRejected ? `✕ Eliminated (R${currAppRound})` : `Round ${currAppRound}`)}
                        </span>
                      </td>
                      <td style={{ padding: '12px 18px', textAlign: 'center' }}>
                        <span style={{ 
                          fontSize: '0.75rem', 
                          fontWeight: 800, 
                          padding: '4px 10px', 
                          borderRadius: '6px', 
                          background: thisRoundBg, 
                          color: thisRoundColor 
                        }}>
                          {thisRoundStatusText}
                        </span>
                      </td>
                      <td style={{ padding: '12px 18px', textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => setHistoryModalApp(app)}
                          style={{ padding: '5px 12px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', color: '#0B2348' }}
                        >
                          View History
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {jobApps.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                      No students from {myDept} have applied to {currentJob?.company || 'this drive'} yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Complete Evaluation History Modal */}
        {historyModalApp && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '20px' }}>
            <div style={{ background: 'var(--bg-card, #ffffff)', borderRadius: '16px', maxWidth: '520px', width: '100%', padding: '24px', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color, #e2e8f0)', paddingBottom: '12px', marginBottom: '16px' }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main)' }}>
                  {historyModalApp.student} — Interview History
                </h3>
                <button type="button" onClick={() => setHistoryModalApp(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.2rem', color: 'var(--text-muted)' }}>✕</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Company: <strong style={{ color: 'var(--text-main)' }}>{historyModalApp.company}</strong> • Role: <strong style={{ color: 'var(--text-main)' }}>{historyModalApp.role}</strong>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
                  {currentJobRounds.map((r, idx) => {
                    const ev = historyModalApp.roundEvaluations?.[r.name] || {};
                    const rNum = idx + 1;
                    const currAppRound = historyModalApp.currentRound || 1;
                    const isOverallSelected = historyModalApp.status === 'Selected';
                    const isOverallRejected = historyModalApp.status === 'Rejected';

                    let roundText = 'Pending';
                    let badgeBg = '#f1f5f9';
                    let badgeColor = '#64748b';

                    if (currAppRound > rNum || ev.status === 'Qualified' || (isOverallSelected && rNum < currentJobRounds.length)) {
                      roundText = '✓ Qualified';
                      badgeBg = '#dcfce7';
                      badgeColor = '#15803d';
                    } else if (isOverallSelected && (rNum === currentJobRounds.length || ev.status === 'Selected')) {
                      roundText = '🏆 Selected (Offer Issued)';
                      badgeBg = '#dcfce7';
                      badgeColor = '#15803d';
                    } else if (currAppRound === rNum && isOverallRejected) {
                      roundText = '✕ Not Qualified';
                      badgeBg = '#fee2e2';
                      badgeColor = '#dc2626';
                    } else if (currAppRound === rNum && !isOverallSelected && !isOverallRejected) {
                      roundText = '⏳ In Progress';
                      badgeBg = '#eff6ff';
                      badgeColor = '#0B2348';
                    } else if (currAppRound < rNum && isOverallRejected) {
                      roundText = '✕ Eliminated Earlier';
                      badgeBg = '#fee2e2';
                      badgeColor = '#dc2626';
                    }

                    return (
                      <div key={idx} style={{ padding: '10px 14px', background: 'var(--bg-secondary, #f8fafc)', borderRadius: '8px', border: '1px solid var(--border-color, #e2e8f0)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>{r.name}</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{ev.updatedAt ? new Date(ev.updatedAt).toLocaleString() : (roundText === '✓ Qualified' ? 'Cleared & Advanced' : 'Stage status')}</div>
                        </div>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: badgeBg, color: badgeColor }}>
                          {roundText}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setHistoryModalApp(null)} style={{ padding: '8px 18px', background: '#0B2348', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}>Close</button>
              </div>
            </div>
          </div>
        )}

      </div>
    );
  };

  if (loading) return <div style={{ padding: '2rem' }}>Loading departmental placement data...</div>;

  return (
    <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', borderBottom: '1px solid var(--border-color, #e2e8f0)', paddingBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(11, 35, 72,0.1)', color: '#0B2348', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Briefcase size={24} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
              Placement Coordination Center — {myDept}
            </h1>
            <p style={{ margin: '3px 0 0 0', fontSize: '0.85rem', color: 'var(--text-muted, #64748b)' }}>
              Track {myDept} department student eligibility, recruitment drives, applications, and training programs.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button 
            type="button" 
            onClick={handleExportCSV}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', fontSize: '0.82rem', fontWeight: 700, background: 'var(--bg-card, #ffffff)', color: 'var(--text-main, #0f172a)', border: '1px solid var(--border-color, #e2e8f0)', borderRadius: '10px', cursor: 'pointer' }}
          >
            <Download size={14} /> Export Report (.CSV)
          </button>
        </div>
      </div>

      {/* 4-Card Executive Metrics */}
      {renderStats()}

      {/* Tab Navigation in Requested Order */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', borderBottom: '2px solid var(--border-color, #e2e8f0)', paddingBottom: '2px' }}>
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto' }}>
          {[
            { key: 'drives', label: '🏢 Active Recruitment Drives' },
            { key: 'students', label: '🎓 Students Placement Roster' },
            { key: 'applications', label: '📝 Applied Status & Tracking' },
            { key: 'interviews', label: '📅 Interview Schedule' },
            { key: 'evaluator', label: '🎯 Interview Round Progression Oversight' }
          ].map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              style={{
                padding: '10px 16px',
                fontSize: '0.88rem',
                fontWeight: 700,
                color: tab === t.key ? '#0B2348' : 'var(--text-muted, #64748b)',
                background: 'transparent',
                border: 'none',
                borderBottom: tab === t.key ? '3px solid #0B2348' : '3px solid transparent',
                cursor: 'pointer',
                marginBottom: '-2px',
                whiteSpace: 'nowrap',
                transition: 'all 0.2s ease'
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Live Search */}
        {['students', 'applications', 'drives'].includes(tab) && (
          <div style={{ position: 'relative', width: '280px' }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input 
              value={search} 
              onChange={e => setSearch(e.target.value)} 
              placeholder="Search student or register no..." 
              style={{ padding: '7px 12px 7px 34px', borderRadius: 8, border: '1px solid var(--border-color, #cbd5e1)', background: 'var(--bg-card, #ffffff)', color: 'var(--text-main, #0f172a)', fontSize: '0.82rem', width: '100%', outline: 'none' }} 
            />
          </div>
        )}
      </div>

      {/* Main Tab Content */}
      {tab === 'drives' && renderDrives()}
      {tab === 'students' && renderStudentsRoster()}
      {tab === 'applications' && renderApplications()}
      {tab === 'interviews' && renderInterviews()}
      {tab === 'evaluator' && renderEvaluator()}

      {/* Toast Notification */}
      {toastMsg && (
        <div style={{
          position: 'fixed', bottom: '24px', right: '24px', background: '#10b981', color: '#ffffff',
          padding: '12px 22px', borderRadius: '10px', boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
          fontWeight: 700, fontSize: '0.88rem', zIndex: 9999, display: 'flex', alignItems: 'center', gap: '8px'
        }}>
          <CheckCircle size={18} />
          <span>{toastMsg}</span>
        </div>
      )}
      {/* Student Arrears Dossier Modal */}
      {selectedStudentArrears && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '640px', padding: '24px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px', borderBottom: '1px solid #f1f5f9', paddingBottom: '12px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                  Student Arrear Dossier — {selectedStudentArrears.name}
                </h3>
                <p style={{ margin: '3px 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                  Roll No: <strong>{selectedStudentArrears.id || selectedStudentArrears.rollNo}</strong> • Semester: <strong>{selectedStudentArrears.sem || selectedStudentArrears.semester || 'N/A'}</strong> • Total Standing Arrears: <strong style={{ color: '#ef4444' }}>{selectedStudentArrears.arrears}</strong>
                </p>
              </div>
              <button 
                onClick={() => setSelectedStudentArrears(null)}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: '8px', padding: '6px', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={18} />
              </button>
            </div>

            {Array.isArray(selectedStudentArrears.arrearSubjects) && selectedStudentArrears.arrearSubjects.length > 0 ? (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: '0.72rem', textTransform: 'uppercase' }}>
                      <th style={{ padding: '10px 14px', textAlign: 'left' }}>Subject Code</th>
                      <th style={{ padding: '10px 14px', textAlign: 'left' }}>Course Title</th>
                      <th style={{ padding: '10px 14px', textAlign: 'center' }}>Semester</th>
                      <th style={{ padding: '10px 14px', textAlign: 'center' }}>Total Marks</th>
                      <th style={{ padding: '10px 14px', textAlign: 'center' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedStudentArrears.arrearSubjects.map((sub, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '10px 14px', fontFamily: 'monospace', fontWeight: 700, color: '#0f172a' }}>
                          {sub.subjectCode || sub.code || 'SUB401'}
                        </td>
                        <td style={{ padding: '10px 14px', fontWeight: 700, color: '#1e293b' }}>
                          {sub.subject || sub.subjectName || 'Course'}
                        </td>
                        <td style={{ padding: '10px 14px', textAlign: 'center', color: '#64748b' }}>
                          {sub.semester || 'Semester'}
                        </td>
                        <td style={{ padding: '10px 14px', textAlign: 'center', fontWeight: 800, color: '#dc2626' }}>
                          {sub.totalMarks ?? (Number(sub.internalMarks || 0) + Number(sub.semesterMarks || 0))} / 100
                        </td>
                        <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                          <span style={{ background: '#fee2e2', color: '#dc2626', padding: '3px 8px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 800 }}>
                            RA (Arrear)
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', fontSize: '0.85rem' }}>
                <p>This student has {selectedStudentArrears.arrears} standing arrear(s) recorded on their student master record.</p>
              </div>
            )}

            <div style={{ marginTop: '20px', paddingTop: '14px', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end' }}>
              <button 
                onClick={() => setSelectedStudentArrears(null)}
                style={{ padding: '8px 18px', background: '#0B2348', color: '#ffffff', border: 'none', borderRadius: '8px', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
