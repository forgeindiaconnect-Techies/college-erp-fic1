import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis,
  Tooltip, CartesianGrid
} from 'recharts';
import {
  ClipboardList, BookOpen, AlertCircle, FileText,
  Percent, Calendar, ShieldAlert, Clock, MapPin, Play, CheckCircle2, Download, ExternalLink,
  GraduationCap, CreditCard, Sparkles, RefreshCw, ChevronRight, Award, UserCheck, Inbox,
  Briefcase, Building, Bus, QrCode, Printer, X
} from 'lucide-react';
import { 
  getStudentById, getAttendanceByStudent, 
  getMarksByStudent, getFeesByStudent, getExams,
  getTimetable, getNotifications, getMyLibraryTransactions, getSubjects,
  getClassAdvisorInfo, getStudentLiveClass, getAssignments, getPlacementJobs
} from '../../api/index';
import useRealtimeSync from '../../hooks/useRealtimeSync';
import MyDocumentChecklist from '../../components/common/MyDocumentChecklist';
import './StudentDashboard.css';

const StudentDashboard = () => {
  const navigate = useNavigate();
  const studentIdRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSynced, setLastSynced] = useState(new Date());
  const [showQrModal, setShowQrModal] = useState(false);

  // Student specific dynamic data
  const [studentSession, setStudentSession] = useState(null);
  const [studentDetails, setStudentDetails] = useState(null);
  const [studentMarks, setStudentMarks] = useState(null);
  const [gpaTrend, setGpaTrend] = useState([]);
  const [assignmentsCount, setAssignmentsCount] = useState(0);
  const [todaySchedule, setTodaySchedule] = useState([]);
  const [registeredSubjects, setRegisteredSubjects] = useState([]);
  const [scholarship, setScholarship] = useState(null);
  const [hasOverdueBooks, setHasOverdueBooks] = useState(false);
  const [overdueFines, setOverdueFines] = useState(0);
  const [borrowedBooksCount, setBorrowedBooksCount] = useState(0);
  const [classAdvisor, setClassAdvisor] = useState(null);

  // Live Class State
  const [liveClassSession, setLiveClassSession] = useState(null);
  const [todayMaterials, setTodayMaterials] = useState([]);
  const [activeDrives, setActiveDrives] = useState([]);
  const [activeArrearDetails, setActiveArrearDetails] = useState([]);

  const loadLiveSession = useCallback(async () => {
    try {
      const res = await getStudentLiveClass().catch(() => ({ data: { activeLive: null, materials: [] } }));
      const apiMaterials = (res.data && Array.isArray(res.data.materials)) ? res.data.materials : [];

      const tenantId = sessionStorage.getItem('tenantId') || 'mock_college_id';
      const localNotes1 = JSON.parse(localStorage.getItem(`erp_notes_${tenantId}`) || '[]');
      const localNotes2 = tenantId !== 'mock_college_id' ? JSON.parse(localStorage.getItem('erp_notes_mock_college_id') || '[]') : [];
      const localMaterials = [...localNotes1, ...localNotes2];

      const combined = [...apiMaterials, ...localMaterials];
      const seen = new Set();
      const uniqueMaterials = [];
      combined.forEach(m => {
        const key = `${m.title}_${m.fileUrl}`;
        if (!seen.has(key)) {
          seen.add(key);
          uniqueMaterials.push(m);
        }
      });

      if (res.data) {
        setLiveClassSession(res.data.activeLive || null);
      }
      setTodayMaterials(uniqueMaterials);
    } catch (err) {
      console.error('Error fetching live class session:', err);
    }
  }, []);

  const fetchOriginalStudentData = useCallback(async (isManual = false) => {
    const rawSession = sessionStorage.getItem('student_session');
    if (!rawSession) {
      navigate('/login');
      return;
    }

    let activeStud = {};
    try {
      activeStud = JSON.parse(rawSession);
    } catch (e) {
      activeStud = {};
    }
    setStudentSession(activeStud);

    const targetStudentId = activeStud.id || activeStud.rollNo || activeStud.referenceId || activeStud._id;
    studentIdRef.current = targetStudentId;

    const targetDept = activeStud.department || activeStud.dept || 'General';
    const targetSem = activeStud.semester || activeStud.sem || 'Semester 1';
    const targetSec = activeStud.section || 'A';

    try {
      if (isManual) setRefreshing(true);
      else setLoading(true);

      const [
        studRes, attendanceRes, marksRes, feesRes, 
        libraryRes, advisorRes, assignRes, subjectsRes, ttRes
      ] = await Promise.all([
        getStudentById(targetStudentId).catch(() => null),
        getAttendanceByStudent(targetStudentId).catch(() => null),
        getMarksByStudent(targetStudentId).catch(() => null),
        getFeesByStudent(targetStudentId).catch(() => null),
        getMyLibraryTransactions().catch(() => null),
        getClassAdvisorInfo().catch(() => null),
        getAssignments().catch(() => null),
        getSubjects({ department: targetDept }).catch(() => null),
        getTimetable(targetDept, targetSem, targetSec).catch(() => null)
      ]);

      loadLiveSession();
      setLastSynced(new Date());

      // 1. Resolve Student Profile Record
      const tenantId = sessionStorage.getItem('tenantId') || 'mock_college_id';
      const localStudents = JSON.parse(localStorage.getItem(`erp_students_${tenantId}`) || '[]');
      const localMatch = localStudents.find(s => s.id === targetStudentId || s.rollNo === targetStudentId || s._id === targetStudentId);

      const dbStudent = studRes?.data || localMatch || {};
      const resolvedStudent = {
        id: targetStudentId || dbStudent.id || dbStudent.rollNo || 'N/A',
        name: dbStudent.name || activeStud.name || 'Student',
        dept: dbStudent.department || dbStudent.dept || targetDept,
        sem: dbStudent.semester || dbStudent.sem || targetSem,
        section: dbStudent.section || targetSec,
        email: dbStudent.email || activeStud.email || '',
        phone: dbStudent.phone || dbStudent.mobile || '',
        attendance: 0,
        cgpa: dbStudent.cgpa || null,
        feeStatus: 'Paid'
      };

      if (dbStudent.scholarshipDetails?.status === 'Approved' || Number(dbStudent.scholarshipAmount) > 0 || dbStudent.scholarship) {
        setScholarship(dbStudent.scholarshipDetails || {
          scholarshipName: dbStudent.scholarship || 'Scholarship Scheme',
          discountAmount: Number(dbStudent.scholarshipAmount || 0),
          status: 'Approved'
        });
      } else {
        setScholarship(null);
      }

      // 2. Class Advisor
      if (advisorRes?.data?.advisor) {
        setClassAdvisor(advisorRes.data.advisor);
      } else if (dbStudent.advisor || dbStudent.classAdvisor) {
        setClassAdvisor({ name: dbStudent.advisor || dbStudent.classAdvisor });
      } else {
        setClassAdvisor(null);
      }

      // 3. Original Attendance Calculation
      const localAttendance = JSON.parse(localStorage.getItem(`erp_attendance_${tenantId}`) || '[]');
      const localStudentAtt = localAttendance.filter(r => r.studentId === targetStudentId || (r.studentName && r.studentName.toLowerCase() === resolvedStudent.name.toLowerCase()));
      const apiAtt = Array.isArray(attendanceRes?.data) ? attendanceRes.data : [];
      const combinedAttRecords = [...apiAtt, ...localStudentAtt];

      if (combinedAttRecords.length > 0) {
        const presentCount = combinedAttRecords.filter(r => (r.status || '').toLowerCase() === 'present').length;
        resolvedStudent.attendance = Math.round((presentCount / combinedAttRecords.length) * 100);
      } else if (dbStudent.attendance !== undefined && dbStudent.attendance !== null) {
        const parsed = parseInt(String(dbStudent.attendance).replace('%', '').trim());
        resolvedStudent.attendance = isNaN(parsed) ? 0 : parsed;
      } else {
        resolvedStudent.attendance = 0;
      }

      // 4. Uniform Fee Calculation
      const normal = Number(dbStudent.normalFee !== undefined && dbStudent.normalFee !== null && dbStudent.normalFee !== "" ? dbStudent.normalFee : (dbStudent.totalFee || 0));
      const quotaDisc = Number(dbStudent.discountAmount || dbStudent.concession || 0);
      const scholarDisc = Number(dbStudent.scholarshipAmount || dbStudent.scholarshipDiscount || (dbStudent.scholarshipDetails?.discountAmount || 0));
      const totalDisc = quotaDisc + scholarDisc;
      const netPayable = dbStudent.finalFee !== undefined && dbStudent.finalFee !== null && Number(dbStudent.finalFee) > 0
        ? Number(dbStudent.finalFee)
        : (normal > 0 ? Math.max(0, normal - totalDisc) : Number(dbStudent.totalFee || 0));
      const paid = Number(dbStudent.paidAmount !== undefined ? dbStudent.paidAmount : (dbStudent.amountPaid || 0));
      const bal = Math.max(0, netPayable - paid);

      resolvedStudent.totalFee = netPayable;
      resolvedStudent.paidAmount = paid;
      resolvedStudent.pendingFeeAmount = bal;
      resolvedStudent.feeStatus = (bal === 0 && netPayable > 0) ? 'Paid' : (paid > 0 ? 'Partial' : 'Pending');

      setStudentDetails(resolvedStudent);

      // 5. Assignments Count
      if (assignRes?.data && Array.isArray(assignRes.data)) {
        setAssignmentsCount(assignRes.data.length);
      } else {
        const localAssigns = JSON.parse(localStorage.getItem(`erp_assignments_${tenantId}`) || '[]');
        setAssignmentsCount(localAssigns.length);
      }

      // 6. Original Library Data
      if (libraryRes?.data && Array.isArray(libraryRes.data)) {
        const issued = libraryRes.data.filter(t => t.status === 'Issued');
        setBorrowedBooksCount(issued.length);
        const overdue = issued.filter(t => t.dueDate && new Date(t.dueDate) < new Date());
        if (overdue.length > 0) {
          setHasOverdueBooks(true);
          const totalFine = overdue.reduce((sum, item) => {
            const diffDays = Math.ceil((new Date() - new Date(item.dueDate)) / (1000 * 60 * 60 * 24));
            return sum + (diffDays * 5);
          }, 0);
          setOverdueFines(totalFine);
        } else {
          setHasOverdueBooks(false);
          setOverdueFines(0);
        }
      }

      // 7. Original Marks, CGPA & GPA Trend (Multi-source)
      let localMarksList = [];
      try {
        const raw = localStorage.getItem(`erp_marks_${tenantId}`) || localStorage.getItem('erp_marks');
        if (raw) localMarksList = JSON.parse(raw);
      } catch (e) {}

      try {
        const rawSubs = localStorage.getItem(`erp_marks_submissions_${tenantId}`) || localStorage.getItem('erp_marks_submissions');
        if (rawSubs) {
          const subs = JSON.parse(rawSubs);
          subs.forEach(b => {
            if (b.records && Array.isArray(b.records)) {
              b.records.forEach(r => localMarksList.push({ ...r, resultStatus: b.status || r.resultStatus }));
            }
          });
        }
      } catch (e) {}

      const apiMarks = Array.isArray(marksRes?.data) ? marksRes.data : [];
      const combinedMarks = [...apiMarks, ...localMarksList];

      const studentMarksList = combinedMarks.filter(m => {
        const mId = String(m.studentId || m._id || m.id || '').trim();
        const mRoll = String(m.registerNo || m.rollNo || '').trim().toLowerCase();
        const mName = String(m.studentName || m.name || '').trim().toLowerCase();
        const sRoll = String(targetStudentId || activeStud.rollNo || activeStud.registerNo || '').trim().toLowerCase();
        const sName = String(activeStud.name || resolvedStudent.name || '').trim().toLowerCase();

        return (mId && targetStudentId && mId === targetStudentId) ||
               (mRoll && sRoll && mRoll === sRoll) ||
               (mName && sName && (mName === sName || mName.includes(sName)));
      });

      if (studentMarksList.length > 0) {
        const semMap = {};
        studentMarksList.forEach(m => {
          const sem = m.semester || 'Semester 4';
          if (!semMap[sem]) semMap[sem] = [];
          const tot = Number(m.totalMarks ?? (Number(m.internalMarks || 0) + Number(m.semesterMarks || 0)) ?? m.marksObtained ?? 0);
          if (m.cgpa) semMap[sem].push(Number(m.cgpa));
          else if (m.gradePoint) semMap[sem].push(Number(m.gradePoint));
          else if (tot > 0) semMap[sem].push(Number((tot / 10).toFixed(2)));
        });

        const trendList = [];
        let runningTotal = 0;
        let runningCount = 0;
        Object.keys(semMap).sort().forEach(sem => {
          const semAvg = semMap[sem].reduce((a, b) => a + b, 0) / (semMap[sem].length || 1);
          runningTotal += semAvg;
          runningCount++;
          trendList.push({ semester: sem, gpa: Number((runningTotal / runningCount).toFixed(2)) });
        });

        setGpaTrend(trendList);
        setStudentMarks({
          internal: studentMarksList[0]?.internalMarks !== undefined ? studentMarksList[0].internalMarks : 20,
          external: studentMarksList[0]?.semesterMarks !== undefined ? studentMarksList[0].semesterMarks : 65,
          cgpa: trendList.length > 0 ? trendList[trendList.length - 1].gpa : (resolvedStudent.cgpa || 8.5)
        });

        const arrearsFound = studentMarksList.filter(m => {
          const tot = Number(m.totalMarks ?? (Number(m.internalMarks || 0) + Number(m.semesterMarks || 0)) ?? m.marksObtained ?? 0);
          return m.arrearStatus === 'Arrear' || (m.totalMarks !== undefined && tot < 40);
        });
        setActiveArrearDetails(arrearsFound);
      } else {
        setGpaTrend([]);
        setStudentMarks({
          internal: null,
          external: null,
          cgpa: resolvedStudent.cgpa || 8.5
        });
        setActiveArrearDetails([]);
      }

      // 8. Original Subjects for Student's Department
      const backendSubjects = Array.isArray(subjectsRes?.data) ? subjectsRes.data : (subjectsRes?.data?.subjects || []);
      const localSubjects = JSON.parse(localStorage.getItem(`erp_subjects_${tenantId}`) || '[]');
      const allSubsMerged = [...backendSubjects, ...localSubjects];
      const deptSubjects = allSubsMerged.filter(s => 
        (s.department || s.dept || '').toLowerCase() === resolvedStudent.dept.toLowerCase() ||
        (s.deptId?.name || '').toLowerCase() === resolvedStudent.dept.toLowerCase()
      );

      // Deduplicate subjects by code or name
      const uniqueSubs = [];
      const seenCodes = new Set();
      deptSubjects.forEach(s => {
        const code = s.code || s.subjectCode || s.name || s.subjectName;
        if (code && !seenCodes.has(code.toLowerCase())) {
          seenCodes.add(code.toLowerCase());
          uniqueSubs.push({
            code: s.code || s.subjectCode || 'SUB',
            name: s.name || s.subjectName || 'Subject',
            faculty: s.faculty || s.staffName || 'Allocated Faculty',
            credits: s.credits || 3,
            attendance: resolvedStudent.attendance > 0 ? resolvedStudent.attendance : 0
          });
        }
      });
      setRegisteredSubjects(uniqueSubs);

      // 9. Original Today's Timetable for Student's Department & Semester
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const todayDayName = dayNames[new Date().getDay()];

      const rawTimetable = Array.isArray(ttRes?.data) ? ttRes.data : [];
      const localTimetables = JSON.parse(localStorage.getItem(`erp_timetable_${tenantId}`) || '[]');
      const combinedTT = [...rawTimetable, ...localTimetables].filter(t => 
        (t.department || t.dept || '').toLowerCase() === resolvedStudent.dept.toLowerCase()
      );

      const todayClasses = combinedTT.filter(t => (t.day || '').toLowerCase() === todayDayName.toLowerCase());
      
      const mappedSchedule = todayClasses.map((slot, idx) => ({
        period: slot.periodName || slot.periodId?.periodName || `Period ${idx + 1}`,
        time: slot.timeRange || (slot.periodId ? `${slot.periodId.startTime} - ${slot.periodId.endTime}` : '09:00 AM - 10:00 AM'),
        subject: slot.subjectId?.subjectName || slot.subjectName || slot.subject || 'Lecture',
        code: slot.subjectId?.code || slot.subjectCode || '',
        faculty: slot.facultyAllocationId?.staffId?.name || slot.facultyName || slot.staffName || 'Faculty In-Charge',
        room: slot.roomNo || slot.room || 'Classroom',
        status: idx === 0 ? 'Completed' : idx === 1 ? 'In Progress' : 'Upcoming'
      }));

      setTodaySchedule(mappedSchedule);

      // 10. Active Placement Drives with multi-key scanning
      try {
        const jobsRes = await getPlacementJobs().catch(() => ({ data: [] }));
        let rawJobs = Array.isArray(jobsRes?.data) ? jobsRes.data : (jobsRes?.data?.jobs || []);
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
                  if (ljId && !jobMap.has(ljId)) {
                    jobMap.set(ljId, lj);
                  }
                });
              }
            } catch (err) {}
          }
        }
        setActiveDrives(Array.from(jobMap.values()));
      } catch (e) {}

      // Fetch live session and uploaded class notes
      await loadLiveSession();

    } catch (err) {
      console.error('Failed to load original student data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [loadLiveSession, navigate]);

  useEffect(() => {
    fetchOriginalStudentData();
  }, [fetchOriginalStudentData]);

  useRealtimeSync(fetchOriginalStudentData, ['timetable', 'substitutions', 'class_started', 'fees', 'scholarships', 'attendance', 'marks']);

  if (loading || !studentDetails) {
    return (
      <div className="student-loading-container">
        <span className="student-spinner-large"></span>
      </div>
    );
  }

  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const todayDayName = dayNames[new Date().getDay()];

  return (
    <div className="student-dashboard animate-fade-in">
      
      {/* ── Real-Time Original Student Header Card ── */}
      <div 
        className="student-hero-banner"
        style={{
          background: 'var(--bg-card, #ffffff)',
          border: '1px solid var(--border-color, #e2e8f0)',
          borderRadius: '16px',
          padding: '1.5rem 1.75rem',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: 'linear-gradient(90deg, #4f46e5, #06b6d4, #10b981)' }}></div>
        
        <div className="student-hero-inner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1.5rem', flexWrap: 'wrap' }}>
          <div>
            <div className="student-sync-tag" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', fontSize: '0.75rem', fontWeight: 700, padding: '0.25rem 0.65rem', borderRadius: '20px', border: '1px solid rgba(16, 185, 129, 0.2)', marginBottom: '0.5rem' }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }}></span>
              <span>Real-Time Academic Sync Active</span>
            </div>
            <h1 className="student-portal-title">
              <GraduationCap size={22} className="text-indigo-600 shrink-0" />
              <span>{studentDetails.name} — Student Portal</span>
            </h1>
            <p className="student-portal-sub" style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted, #64748b)' }}>
              <strong>{studentDetails.dept}</strong> • {studentDetails.sem} (Section {studentDetails.section || 'A'})
              {classAdvisor?.name && <span> • Class Advisor: <strong>{classAdvisor.name}</strong></span>}
            </p>
          </div>

          <div className="student-hero-actions" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <div className="student-reg-tag" style={{ background: '#e0e7ff', color: '#4338ca', border: '1px solid #c7d2fe', padding: '6px 14px', borderRadius: '10px', fontSize: '0.82rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>REG NO:</span>
              <strong style={{ letterSpacing: '0.04em' }}>{studentDetails.id}</strong>
            </div>

            <button
              type="button"
              className="student-qr-btn"
              onClick={() => setShowQrModal(true)}
              style={{
                background: '#2563eb',
                color: '#ffffff',
                border: 'none',
                padding: '7px 14px',
                fontSize: '0.82rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                borderRadius: '8px',
                cursor: 'pointer'
              }}
            >
              <QrCode size={15} />
              <span>Campus QR Pass</span>
            </button>

            <button 
              type="button" 
              onClick={() => fetchOriginalStudentData(true)} 
              className="btn-secondary student-sync-btn" 
              style={{ padding: '7px 14px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px', borderRadius: '8px' }}
            >
              <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} /> Sync
            </button>
          </div>
        </div>
      </div>


      {/* Library Fine Warning */}
      {hasOverdueBooks && (
        <div style={{ padding: '14px 18px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '12px', color: '#b91c1c', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <ShieldAlert size={22} className="shrink-0" />
          <div style={{ flex: 1 }}>
            <h4 style={{ margin: 0, fontSize: '0.88rem', fontWeight: 700 }}>Library Clearance Alert: Overdue Books</h4>
            <p style={{ margin: '2px 0 0', fontSize: '0.78rem' }}>You have overdue library books. Outstanding fine: <strong>₹{overdueFines}</strong>. Return books to avoid exam hall ticket blockage.</p>
          </div>
          <button className="btn-secondary" style={{ fontSize: '0.78rem', padding: '4px 10px' }} onClick={() => navigate('/student/library')}>
            View Library
          </button>
        </div>
      )}

      {/* Active Standing Arrears Alert Banner */}
      {activeArrearDetails.length > 0 && (
        <div style={{ padding: '14px 18px', background: '#fef2f2', border: '1.5px solid #fca5a5', borderRadius: '14px', color: '#991b1b', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', boxShadow: '0 2px 8px rgba(239, 68, 68, 0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: 36, height: 36, borderRadius: '10px', background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#dc2626', flexShrink: 0 }}>
              <AlertCircle size={22} />
            </div>
            <div>
              <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 800, color: '#991b1b' }}>
                Academic Clearance Notice: {activeArrearDetails.length} Standing Arrear{activeArrearDetails.length > 1 ? 's' : ''}
              </h4>
              <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: '#b91c1c' }}>
                Subjects requiring re-examination:{' '}
                <strong>
                  {activeArrearDetails.map(a => `${a.subject || a.subjectName || a.code || 'Course'} (${a.semester || 'Semester'})`).join(', ')}
                </strong>
              </p>
            </div>
          </div>
          <button 
            type="button" 
            style={{ fontSize: '0.78rem', padding: '7px 16px', background: '#dc2626', color: '#ffffff', border: 'none', fontWeight: 700, borderRadius: '8px', cursor: 'pointer', boxShadow: '0 2px 4px rgba(220, 38, 38, 0.2)' }} 
            onClick={() => navigate('/student/marks')}
          >
            View Arrear Details →
          </button>
        </div>
      )}

      {/* Live Class Stream Banner */}
      {liveClassSession && (
        <div style={{
          padding: '16px 20px',
          borderRadius: '14px',
          background: 'linear-gradient(90deg, #065f46, #047857)',
          color: '#ffffff',
          boxShadow: '0 4px 14px rgba(5, 150, 105, 0.25)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          border: '1px solid #34d399'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: 40, height: 40, borderRadius: '10px', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Play size={20} fill="#ffffff" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '0.65rem', fontWeight: 800, background: 'rgba(0,0,0,0.3)', color: '#a7f3d0', padding: '2px 8px', borderRadius: '12px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  🟢 LIVE NOW
                </span>
                <span style={{ fontSize: '0.76rem', color: '#d1fae5', fontWeight: 600 }}>{liveClassSession.roomNo || 'Lecture Hall'}</span>
              </div>
              <h3 style={{ margin: '2px 0 0', fontSize: '1rem', fontWeight: 800 }}>{liveClassSession.subjectId?.subjectName || 'Current Lecture'}</h3>
              <p style={{ margin: 0, fontSize: '0.75rem', opacity: 0.9 }}>Faculty: <strong>{liveClassSession.facultyId?.name || 'Faculty In-Charge'}</strong></p>
            </div>
          </div>

          <button style={{ background: '#ffffff', color: '#065f46', border: 'none', padding: '8px 16px', borderRadius: '8px', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', boxShadow: '0 2px 6px rgba(0,0,0,0.1)' }}>
            Join Classroom Stream <ExternalLink size={14} />
          </button>
        </div>
      )}

      {/* ── 6-KPI Original Academic Metric Strip ── */}
      <div className="student-metrics-strip" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
        
        {/* Metric 1: Attendance */}
        <div className="hostel-kpi-card" onClick={() => navigate('/student/attendance')} style={{ cursor: 'pointer' }}>
          <div className="hostel-kpi-top">
            <div className="hostel-kpi-icon" style={{ background: studentDetails.attendance >= 75 ? '#dcfce7' : studentDetails.attendance > 0 ? '#fef3c7' : '#f1f5f9', color: studentDetails.attendance >= 75 ? '#16a34a' : studentDetails.attendance > 0 ? '#d97706' : '#64748b' }}>
              <Percent size={18} />
            </div>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '2px 8px', borderRadius: '10px', background: studentDetails.attendance >= 75 ? '#dcfce7' : studentDetails.attendance > 0 ? '#fee2e2' : '#f1f5f9', color: studentDetails.attendance >= 75 ? '#15803d' : studentDetails.attendance > 0 ? '#dc2626' : '#64748b' }}>
              {studentDetails.attendance >= 75 ? 'Exam Eligible' : studentDetails.attendance > 0 ? 'Shortage (<75%)' : 'No Records'}
            </span>
          </div>
          <div>
            <span className="student-kpi-lbl">Attendance Rate</span>
            <p className="student-kpi-val" style={{ color: studentDetails.attendance >= 75 ? '#16a34a' : studentDetails.attendance > 0 ? '#dc2626' : 'var(--text-main)' }}>
              {studentDetails.attendance}%
            </p>
            <p className="student-kpi-sub">
              {studentDetails.attendance > 0 ? 'Live roll call verified' : 'Awaiting logs'}
            </p>
          </div>
        </div>

        {/* Metric 2: CGPA */}
        <div className="hostel-kpi-card" onClick={() => navigate('/student/marks')} style={{ cursor: 'pointer' }}>
          <div className="hostel-kpi-top">
            <div className="hostel-kpi-icon" style={{ background: '#e0e7ff', color: '#4f46e5' }}>
              <Award size={18} />
            </div>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '2px 8px', borderRadius: '10px', background: '#e0e7ff', color: '#4338ca' }}>
              {studentMarks?.cgpa ? 'Graded' : 'Awaiting Exams'}
            </span>
          </div>
          <div>
            <span className="student-kpi-lbl">Cumulative CGPA</span>
            <p className="student-kpi-val" style={{ color: 'var(--text-main)' }}>
              {studentMarks?.cgpa || studentDetails.cgpa || 'N/A'}
            </p>
            <p className="student-kpi-sub">
              {studentMarks?.cgpa ? 'Academic Grade' : 'Results pending'}
            </p>
          </div>
        </div>

        {/* Metric 3: Internal CIA */}
        <div className="hostel-kpi-card" onClick={() => navigate('/student/marks')} style={{ cursor: 'pointer' }}>
          <div className="hostel-kpi-top">
            <div className="hostel-kpi-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
              <FileText size={18} />
            </div>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '2px 8px', borderRadius: '10px', background: '#fef3c7', color: '#b45309' }}>
              {studentMarks?.internal !== null ? 'Recorded' : 'Pending CIA'}
            </span>
          </div>
          <div>
            <span className="student-kpi-lbl">Internal CIA Score</span>
            <p className="student-kpi-val" style={{ color: '#d97706' }}>
              {studentMarks?.internal !== null ? `${studentMarks.internal} / 50` : '-- / 50'}
            </p>
            <p className="student-kpi-sub">
              {studentMarks?.internal !== null ? 'Internal Assessment' : 'Internal marks pending'}
            </p>
          </div>
        </div>

        {/* Metric 4: Fee Status */}
        <div className="hostel-kpi-card" onClick={() => navigate('/student/fees')} style={{ cursor: 'pointer' }}>
          <div className="hostel-kpi-top">
            <div className="hostel-kpi-icon" style={{ background: studentDetails.feeStatus === 'Paid' ? '#dcfce7' : '#fee2e2', color: studentDetails.feeStatus === 'Paid' ? '#16a34a' : '#dc2626' }}>
              <CreditCard size={18} />
            </div>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '2px 8px', borderRadius: '10px', background: studentDetails.feeStatus === 'Paid' ? '#dcfce7' : '#fee2e2', color: studentDetails.feeStatus === 'Paid' ? '#15803d' : '#dc2626' }}>
              {studentDetails.feeStatus === 'Paid' ? 'Cleared' : (studentDetails.pendingFeeAmount > 0 ? `Due ₹${studentDetails.pendingFeeAmount.toLocaleString()}` : 'Payment Due')}
            </span>
          </div>
          <div>
            <span className="student-kpi-lbl">Fee Clearance</span>
            <p className="student-kpi-val" style={{ color: studentDetails.feeStatus === 'Paid' ? '#16a34a' : '#dc2626' }}>
              {studentDetails.feeStatus}
            </p>
            <p className="student-kpi-sub">
              {studentDetails.feeStatus === 'Paid' ? 'Zero dues' : 'Tuition / Hostel balance'}
            </p>
          </div>
        </div>

        {/* Metric 5: Assignments */}
        <div className="hostel-kpi-card" onClick={() => navigate('/student/assignments')} style={{ cursor: 'pointer' }}>
          <div className="hostel-kpi-top">
            <div className="hostel-kpi-icon" style={{ background: '#f3e8ff', color: '#9333ea' }}>
              <ClipboardList size={18} />
            </div>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '2px 8px', borderRadius: '10px', background: '#f3e8ff', color: '#7e22ce' }}>
              {assignmentsCount > 0 ? 'Active' : 'Completed'}
            </span>
          </div>
          <div>
            <span className="student-kpi-lbl">Course Assignments</span>
            <p className="student-kpi-val" style={{ color: '#9333ea' }}>
              {assignmentsCount} Active
            </p>
            <p className="student-kpi-sub">
              {assignmentsCount > 0 ? 'Submissions open' : 'No pending tasks'}
            </p>
          </div>
        </div>

        {/* Metric 6: Library */}
        <div className="hostel-kpi-card" onClick={() => navigate('/student/library')} style={{ cursor: 'pointer' }}>
          <div className="hostel-kpi-top">
            <div className="hostel-kpi-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>
              <BookOpen size={18} />
            </div>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '2px 8px', borderRadius: '10px', background: '#e0f2fe', color: '#0369a1' }}>
              {borrowedBooksCount > 0 ? 'Issued' : 'Clear'}
            </span>
          </div>
          <div>
            <span className="student-kpi-lbl">Library Resources</span>
            <p className="student-kpi-val" style={{ color: '#0284c7' }}>
              {borrowedBooksCount} Books
            </p>
            <p className="student-kpi-sub">
              {hasOverdueBooks ? `Fine: ₹${overdueFines}` : 'Zero overdue fines'}
            </p>
          </div>
        </div>
      </div>

      {/* ── Hostel Night Attendance Status Banner ── */}
      {(() => {
        const tenantId = sessionStorage.getItem('tenantId') || 'mock_college_id';
        const today = new Date().toISOString().split('T')[0];
        let todayHostelAtt = null;
        try {
          const log = JSON.parse(localStorage.getItem(`erp_hostel_attendance_${tenantId}`) || '[]');
          const sid = studentDetails?.id || studentDetails?.rollNo || studentSession?.referenceId;
          const sname = studentDetails?.name || studentSession?.name;
          todayHostelAtt = log.find(a =>
            a.date === today &&
            ((sid && a.studentId === sid) || (sname && String(a.studentName || '').toLowerCase() === String(sname).toLowerCase()))
          );
        } catch {}
        if (!todayHostelAtt && !studentDetails?.hostelRequired && !studentDetails?.hostelName && !studentDetails?.blockWing) {
          return null;
        }
        return (
          <div
            className="glass-card"
            style={{
              marginTop: '1.25rem',
              padding: '14px 18px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px',
              background: todayHostelAtt?.status === 'Present' ? '#f0fdf4' : todayHostelAtt?.status === 'Absent' ? '#fef2f2' : '#f8fafc',
              border: `1px solid ${todayHostelAtt?.status === 'Present' ? '#bbf7d0' : todayHostelAtt?.status === 'Absent' ? '#fecaca' : '#e2e8f0'}`
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Building size={20} color={todayHostelAtt?.status === 'Present' ? '#15803d' : todayHostelAtt?.status === 'Absent' ? '#b91c1c' : '#2563eb'} />
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#0f172a' }}>
                  Hostel Night Attendance ({today})
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                  {todayHostelAtt
                    ? `${todayHostelAtt.block || 'Hostel'} • Room ${todayHostelAtt.room || '—'}${todayHostelAtt.time ? ` • Marked at ${todayHostelAtt.time}` : ''}`
                    : 'Roll call not marked yet for today.'}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{
                padding: '4px 12px', borderRadius: '999px', fontSize: '0.78rem', fontWeight: 800,
                background: todayHostelAtt?.status === 'Present' ? '#dcfce7' : todayHostelAtt?.status === 'Absent' ? '#fee2e2' : '#e2e8f0',
                color: todayHostelAtt?.status === 'Present' ? '#15803d' : todayHostelAtt?.status === 'Absent' ? '#b91c1c' : '#475569'
              }}>
                {todayHostelAtt ? todayHostelAtt.status : 'Not Marked'}
              </span>
              <button
                type="button"
                onClick={() => navigate('/student/hostel')}
                style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', color: '#334155' }}
              >
                Hostel Details →
              </button>
            </div>
          </div>
        );
      })()}

      {/* ── Document Tracker & Compliance Widget for Student ── */}
      <div style={{ marginTop: '1.5rem' }}>
        <MyDocumentChecklist title="Student Certificate & Document Compliance" category="Student" />
      </div>

      {/* ── Campus Placement & Career Drives Highlight Banner ── */}
      <div className="glass-card" style={{ padding: '20px', background: 'linear-gradient(135deg, rgba(37,99,235,0.04) 0%, rgba(22,163,74,0.04) 100%)', border: '1px solid var(--border-color, #e2e8f0)', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: 42, height: 42, borderRadius: '12px', background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(37,99,235,0.2)' }}>
              <Briefcase size={22} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
                Campus Placement & Career Opportunities ({activeDrives.length})
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-muted, #64748b)' }}>
                Apply for active corporate recruitment drives, track eligibility cutoffs, and view interview calls.
              </p>
            </div>
          </div>

          <button 
            type="button" 
            onClick={() => navigate('/student/placement')}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', background: '#2563eb', color: '#ffffff', border: 'none', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer', boxShadow: '0 2px 6px rgba(37,99,235,0.2)' }}
          >
            Explore Placement Cell ({activeDrives.length} Drives) →
          </button>
        </div>

        {activeDrives.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px' }}>
            {activeDrives.slice(0, 3).map((job, idx) => (
              <div 
                key={job._id || job.jobId || idx}
                onClick={() => navigate('/student/placement')}
                style={{
                  background: '#ffffff',
                  border: '1px solid var(--border-color, #e2e8f0)',
                  borderRadius: '10px',
                  padding: '14px',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease'
                }}
              >
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#15803d', background: '#dcfce7', padding: '2px 6px', borderRadius: '4px', display: 'inline-block', marginBottom: '4px' }}>
                    {job.ctc || '4.5 LPA'}
                  </div>
                  <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 800, color: '#0f172a' }}>{job.role}</h4>
                  <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#2563eb', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Building size={12} /> {job.company}
                  </p>
                </div>
                <ChevronRight size={18} color="#94a3b8" />
              </div>
            ))}
          </div>
        ) : (
          <div style={{ padding: '12px', textAlign: 'center', background: 'rgba(255,255,255,0.6)', borderRadius: '8px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            No active campus drives scheduled right now. Check back soon for upcoming corporate drives!
          </div>
        )}
      </div>

      {/* ── Quick Operations Action Bar ── */}
      <div className="glass-card" style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: 34, height: 34, borderRadius: '8px', background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Sparkles size={18} />
          </div>
          <div>
            <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700 }}>Student ERP Quick Actions</h4>
            <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--text-muted)' }}>Direct access to timetable, assignments, fee clearance, and exam marks.</p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button className="btn-primary" style={{ fontSize: '0.82rem', padding: '6px 12px' }} onClick={() => navigate('/student/timetable')}>
            <Calendar size={14} /> Timetable
          </button>
          <button className="btn-secondary" style={{ fontSize: '0.82rem', padding: '6px 12px' }} onClick={() => navigate('/student/assignments')}>
            <ClipboardList size={14} /> Assignments
          </button>
          <button className="btn-secondary" style={{ fontSize: '0.82rem', padding: '6px 12px' }} onClick={() => navigate('/student/fees')}>
            <CreditCard size={14} /> Fee Portal
          </button>
          <button className="btn-secondary" style={{ fontSize: '0.82rem', padding: '6px 12px' }} onClick={() => navigate('/student/hostel')}>
            <MapPin size={14} /> Hostel & Passes
          </button>
          <button className="btn-secondary" style={{ fontSize: '0.82rem', padding: '6px 12px' }} onClick={() => navigate('/student/transport')}>
            <Bus size={14} /> Transport Tracking
          </button>
          <button className="btn-secondary" style={{ fontSize: '0.82rem', padding: '6px 12px' }} onClick={() => navigate('/student/marks')}>
            <Award size={14} /> Marks
          </button>
        </div>
      </div>

      {/* ── Today's Academic Schedule Timeline ── */}
      <div className="glass-card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0, color: 'var(--text-main, #0f172a)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock size={18} className="text-indigo-600" /> Today's Lecture & Lab Schedule
            </h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted, #64748b)', margin: '2px 0 0 0' }}>
              Daily structured period timetable for {studentDetails.dept} ({studentDetails.sem}).
            </p>
          </div>
          <span style={{ fontSize: '0.76rem', fontWeight: 700, padding: '4px 12px', borderRadius: '8px', background: '#e0e7ff', color: '#4338ca', border: '1px solid #c7d2fe' }}>
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
          </span>
        </div>

        {todaySchedule.length === 0 ? (
          <div style={{ padding: '32px 20px', textAlign: 'center', background: 'var(--bg-secondary, #f8fafc)', borderRadius: '12px', border: '1px dashed var(--border-color, #e2e8f0)' }}>
            <Calendar size={32} className="text-gray-400 mx-auto mb-2" />
            <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)' }}>
              No classes scheduled for {todayDayName}
            </h4>
            <p style={{ margin: '4px 0 12px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              There are no lecture periods or lab sessions configured for {studentDetails.dept} today.
            </p>
            <button className="btn-secondary" style={{ fontSize: '0.8rem', padding: '6px 14px' }} onClick={() => navigate('/student/timetable')}>
              View Full Weekly Timetable →
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {todaySchedule.map((slot, idx) => (
              <div 
                key={idx} 
                style={{ 
                  padding: '14px 16px', 
                  background: slot.status === 'In Progress' ? 'rgba(79, 70, 229, 0.05)' : 'var(--bg-secondary, #f8fafc)', 
                  border: slot.status === 'In Progress' ? '1.5px solid #6366f1' : '1px solid var(--border-color, #e2e8f0)', 
                  borderRadius: '12px', 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center', 
                  flexWrap: 'wrap',
                  gap: '12px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ 
                    width: '44px', 
                    height: '44px', 
                    borderRadius: '10px', 
                    background: slot.status === 'In Progress' ? '#6366f1' : 'var(--bg-card, #ffffff)', 
                    color: slot.status === 'In Progress' ? '#ffffff' : 'var(--text-main)', 
                    border: '1px solid var(--border-color, #e2e8f0)',
                    display: 'flex', 
                    flexDirection: 'column', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: '0.78rem'
                  }}>
                    <span>{slot.period.replace(/period\s*/i, 'P')}</span>
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>{slot.subject}</h4>
                      {slot.code && <span style={{ fontSize: '0.68rem', fontWeight: 700, background: 'var(--border-color, #e2e8f0)', padding: '1px 6px', borderRadius: '4px' }}>{slot.code}</span>}
                    </div>
                    <p style={{ margin: '2px 0 0', fontSize: '0.76rem', color: 'var(--text-muted, #64748b)' }}>
                      Faculty: <strong>{slot.faculty}</strong> • Hall: <strong>{slot.room}</strong>
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', background: 'var(--bg-card, #ffffff)', border: '1px solid var(--border-color, #e2e8f0)', padding: '4px 10px', borderRadius: '6px' }}>
                    {slot.time}
                  </div>
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '3px 10px',
                    borderRadius: '20px',
                    background: slot.status === 'In Progress' ? '#dbeafe' : slot.status === 'Completed' ? '#dcfce7' : '#f1f5f9',
                    color: slot.status === 'In Progress' ? '#1d4ed8' : slot.status === 'Completed' ? '#15803d' : '#64748b'
                  }}>
                    {slot.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Class Notes & Study Materials ── */}
      <div className="glass-card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0, color: 'var(--text-main, #0f172a)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <BookOpen size={18} className="text-indigo-600" /> Class Notes & Study Materials
            </h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted, #64748b)', margin: '2px 0 0 0' }}>
              Lecture notes, unit materials, and reference documents uploaded by your professors.
            </p>
          </div>
          <span style={{ fontSize: '0.76rem', fontWeight: 700, padding: '4px 12px', borderRadius: '8px', background: '#e0e7ff', color: '#4338ca', border: '1px solid #c7d2fe' }}>
            {todayMaterials.length} File{todayMaterials.length !== 1 ? 's' : ''} Available
          </span>
        </div>

        {todayMaterials.length === 0 ? (
          <div style={{ padding: '32px 20px', textAlign: 'center', background: 'var(--bg-secondary, #f8fafc)', borderRadius: '12px', border: '1px dashed var(--border-color, #e2e8f0)' }}>
            <FileText size={32} className="text-gray-400 mx-auto mb-2" />
            <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)' }}>
              No Class Notes Uploaded Yet
            </h4>
            <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Materials and reference notes shared by your faculty during lectures will appear here in real time.
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '14px' }}>
            {todayMaterials.map((mat, idx) => (
              <div 
                key={mat.id || idx}
                style={{
                  padding: '16px',
                  background: 'var(--bg-secondary, #f8fafc)',
                  border: '1px solid var(--border-color, #e2e8f0)',
                  borderRadius: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, background: '#e0e7ff', color: '#4338ca', padding: '2px 8px', borderRadius: '4px' }}>
                      {mat.subjectName}
                    </span>
                    <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                      {mat.uploadedAt ? new Date(mat.uploadedAt).toLocaleDateString('en-GB') : 'Recent'}
                    </span>
                  </div>
                  <h4 style={{ margin: '10px 0 3px', fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
                    📄 {mat.title}
                  </h4>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Uploaded by: <strong>{mat.facultyName}</strong>
                  </p>
                </div>

                <a 
                  href={mat.fileUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="btn-primary"
                  style={{
                    textDecoration: 'none',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    padding: '8px 12px',
                    borderRadius: '8px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    textAlign: 'center',
                    background: '#4f46e5',
                    color: '#ffffff'
                  }}
                >
                  <Download size={14} /> View / Download Material
                </a>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── 2-Column Performance & Subject Readiness Grid ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '20px' }}>
        
        {/* GPA Progression Trend Chart */}
        <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0, color: 'var(--text-main, #0f172a)' }}>Academic CGPA & Semester Trend</h2>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '2px 8px', borderRadius: '10px', background: '#e0e7ff', color: '#4338ca' }}>Official Records</span>
            </div>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted, #64748b)', margin: '0 0 16px 0' }}>Cumulative grade progression across academic semesters.</p>
          </div>

          {gpaTrend.length > 0 ? (
            <div style={{ height: '220px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={gpaTrend} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorGpa" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.06)" />
                  <XAxis dataKey="semester" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis domain={[0, 10]} stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip contentStyle={{ background: 'var(--bg-card, #ffffff)', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '12px' }} />
                  <Area type="monotone" dataKey="gpa" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorGpa)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ padding: '36px 20px', textAlign: 'center', background: 'var(--bg-secondary, #f8fafc)', borderRadius: '12px', border: '1px dashed var(--border-color, #e2e8f0)', margin: '10px 0' }}>
              <Award size={32} className="text-gray-400 mx-auto mb-2" />
              <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-main)' }}>Awaiting Semester Examination Results</h4>
              <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Your GPA trend curve will populate automatically as examination results are published for {studentDetails.dept}.
              </p>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color, #e2e8f0)', paddingTop: '12px', marginTop: '8px', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            <span>Registered Department: <strong>{studentDetails.dept}</strong></span>
            <button style={{ background: 'none', border: 'none', color: '#4f46e5', fontWeight: 700, cursor: 'pointer', fontSize: '0.76rem' }} onClick={() => navigate('/student/marks')}>
              Marksheet & Exams →
            </button>
          </div>
        </div>

        {/* Subject-Wise Registered Curriculum */}
        <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0, color: 'var(--text-main, #0f172a)' }}>Registered Subjects ({registeredSubjects.length})</h2>
              <button style={{ fontSize: '0.76rem', color: '#4f46e5', fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => navigate('/student/attendance')}>
                Attendance Roster →
              </button>
            </div>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted, #64748b)', margin: '0 0 14px 0' }}>
              Curriculum courses for {studentDetails.dept} ({studentDetails.sem}).
            </p>
          </div>

          {registeredSubjects.length === 0 ? (
            <div style={{ padding: '36px 20px', textAlign: 'center', background: 'var(--bg-secondary, #f8fafc)', borderRadius: '12px', border: '1px dashed var(--border-color, #e2e8f0)', margin: '10px 0' }}>
              <BookOpen size={32} className="text-gray-400 mx-auto mb-2" />
              <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-main)' }}>No Registered Subjects Found</h4>
              <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                No subjects are currently assigned to {studentDetails.dept} in the academic structure.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {registeredSubjects.map((sub, idx) => (
                <div key={idx}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <div>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-main)' }}>{sub.name}</span>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginLeft: '6px' }}>({sub.code})</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '0.76rem', fontWeight: 800, color: sub.attendance >= 75 ? '#16a34a' : sub.attendance > 0 ? '#dc2626' : 'var(--text-muted)' }}>
                        {sub.attendance > 0 ? `${sub.attendance}%` : '--'}
                      </span>
                      <span style={{ fontSize: '0.65rem', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', background: sub.attendance >= 75 ? '#dcfce7' : '#f1f5f9', color: sub.attendance >= 75 ? '#15803d' : '#64748b' }}>
                        {sub.credits} Credits
                      </span>
                    </div>
                  </div>
                  <div style={{ width: '100%', height: '6px', background: 'var(--border-color, #e2e8f0)', borderRadius: '10px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${Math.max(4, sub.attendance)}%`, background: sub.attendance >= 75 ? 'linear-gradient(90deg, #10b981, #059669)' : sub.attendance > 0 ? '#ef4444' : '#cbd5e1', borderRadius: '10px' }}></div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color, #e2e8f0)', paddingTop: '10px', marginTop: '12px', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
            <span>Branch: <strong>{studentDetails.dept}</strong></span>
            <span style={{ color: studentDetails.attendance >= 75 ? '#16a34a' : 'var(--text-muted)', fontWeight: 700 }}>
              {studentDetails.attendance >= 75 ? '● Eligible for End-Sem' : '● Threshold: Min 75%'}
            </span>
          </div>
        </div>

      </div>

      {/* ── DIGITAL CAMPUS QR PASS MODAL ── */}
      {showQrModal && (
        <div 
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem'
          }}
          onClick={() => setShowQrModal(false)}
        >
          <div 
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '440px',
              overflow: 'hidden',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <QrCode size={20} style={{ color: '#2563eb' }} />
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>My Campus QR Pass</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setShowQrModal(false)} 
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '1.5rem', textAlign: 'center' }}>
              <div style={{ border: '2px dashed #cbd5e1', borderRadius: '14px', padding: '1.5rem', background: '#ffffff', marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#2563eb', letterSpacing: '0.08em', marginBottom: '8px' }}>
                  Student Institutional Gate Pass
                </div>

                <div style={{ margin: '0 auto 10px auto', width: '60px', height: '60px', borderRadius: '50%', overflow: 'hidden', border: '3px solid #2563eb', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {studentDetails.photoUrl ? (
                    <img src={studentDetails.photoUrl} alt={studentDetails.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <span style={{ fontSize: '1.4rem', fontWeight: 800, color: '#2563eb' }}>
                      {studentDetails.name?.charAt(0)?.toUpperCase()}
                    </span>
                  )}
                </div>

                <h3 style={{ margin: '0 0 2px 0', fontSize: '1.2rem', color: '#0f172a' }}>{studentDetails.name}</h3>
                <div style={{ fontFamily: 'monospace', fontWeight: 700, color: '#475569', fontSize: '0.85rem', marginBottom: '6px' }}>
                  {studentDetails.id}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '14px' }}>
                  {studentDetails.dept} • {studentDetails.sem}
                </div>

                <div style={{ width: '180px', height: '180px', margin: '0 auto 12px auto', padding: '6px', border: '1px solid #e2e8f0', borderRadius: '12px', background: '#ffffff', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(studentDetails.qrCode || `STU-QR-${studentDetails.id}`)}`}
                    alt="My Student QR Pass"
                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                  />
                </div>

                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                  Present this QR code to the Watchman at the college gate for automatic entry & exit check-in.
                </div>

                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px 12px', fontFamily: 'monospace', fontSize: '0.82rem', color: '#334155', marginTop: '10px' }}>
                  {studentDetails.qrCode || `STU-QR-${studentDetails.id}`}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{
                    background: '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    padding: '8px 16px',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Printer size={16} /> Print Pass
                </button>
                <button
                  type="button"
                  onClick={() => setShowQrModal(false)}
                  style={{
                    background: '#f1f5f9',
                    color: '#334155',
                    border: '1px solid #cbd5e1',
                    padding: '8px 16px',
                    borderRadius: '8px',
                    fontWeight: 600,
                    fontSize: '0.85rem',
                    cursor: 'pointer'
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default StudentDashboard;
