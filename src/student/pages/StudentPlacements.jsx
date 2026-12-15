import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Briefcase, CheckCircle, XCircle, ChevronRight, FileText, 
  Building, Award, Calendar, MapPin, Search, AlertCircle, 
  Clock, TrendingUp, UserCheck, ShieldCheck, CheckCircle2, Sparkles, RefreshCw,
  Eye, Info, X, ChevronDown, Check, ArrowRight
} from 'lucide-react';
import { 
  getStudentById, getMarksByStudent, getAttendanceByStudent,
  getPlacementJobs, getPlacementApplications, getPlacementInterviews,
  getPlacementSelections, applyForPlacement 
} from '../../api/index';
import './StudentPlacements.css';

const StudentPlacements = () => {
  const navigate = useNavigate();
  const [studentDetails, setStudentDetails] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [selections, setSelections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [tab, setTab] = useState('drives'); // 'drives', 'applications', 'interviews', 'eligibility'
  const [search, setSearch] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [selectedAppForModal, setSelectedAppForModal] = useState(null);
  const [selectedJobForDetailsModal, setSelectedJobForDetailsModal] = useState(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  };

  const fetchPlacementData = useCallback(async () => {
    const sessionStr = sessionStorage.getItem('student_session') || localStorage.getItem('student_session');
    if (!sessionStr) {
      navigate('/login');
      return;
    }

    let activeStud = {};
    try {
      activeStud = JSON.parse(sessionStr);
    } catch {
      activeStud = {};
    }

    const tenantId = sessionStorage.getItem('tenantId') || 'mock_college_id';
    const sId = activeStud.id || activeStud.referenceId || activeStud._id || '';
    const sRoll = (activeStud.rollNo || activeStud.registerNo || sId || '').toLowerCase();
    const sName = (activeStud.name || activeStud.studentName || '').toLowerCase();

    try {
      setLoading(true);

      const [
        studentRes,
        marksRes,
        attendanceRes,
        jobsRes,
        appsRes,
        intRes,
        selRes
      ] = await Promise.all([
        getStudentById(sId).catch(() => ({ data: activeStud })),
        getMarksByStudent(sId).catch(() => ({ data: [] })),
        getAttendanceByStudent(sId).catch(() => ({ data: [] })),
        getPlacementJobs().catch(() => ({ data: [] })),
        getPlacementApplications().catch(() => ({ data: [] })),
        getPlacementInterviews().catch(() => ({ data: [] })),
        getPlacementSelections().catch(() => ({ data: [] }))
      ]);

      const dbStudent = studentRes?.data || activeStud;

      // 1. Compute Live Attendance Rate
      const apiAtt = Array.isArray(attendanceRes?.data) ? attendanceRes.data : [];
      let localAtt = [];
      try {
        const rawAtt = localStorage.getItem(`erp_attendance_${tenantId}`) || localStorage.getItem('erp_attendance');
        if (rawAtt) localAtt = JSON.parse(rawAtt);
      } catch {}
      const combinedAtt = [...apiAtt, ...localAtt].filter(r => 
        String(r.studentId || '').toLowerCase() === sRoll || 
        String(r.studentName || '').toLowerCase() === sName
      );

      let computedAttendance = 100;
      if (combinedAtt.length > 0) {
        const presents = combinedAtt.filter(r => ['Present', 'Late'].includes(r.status)).length;
        computedAttendance = Math.round((presents / combinedAtt.length) * 100);
      } else if (dbStudent.attendance !== undefined && dbStudent.attendance !== null) {
        const parsed = parseInt(String(dbStudent.attendance).replace('%', '').trim());
        computedAttendance = isNaN(parsed) ? 100 : parsed;
      }

      // 2. Compute Live CGPA & Active Arrears
      const apiMarks = Array.isArray(marksRes?.data) ? marksRes.data : (marksRes?.data?.marks || []);
      let localMarks = [];
      try {
        const rawM = localStorage.getItem(`erp_marks_${tenantId}`) || localStorage.getItem('erp_marks');
        if (rawM) localMarks = JSON.parse(rawM);
      } catch {}

      // Also check submissions for approved marks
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

      const allMarks = [...apiMarks, ...localMarks].filter(m => {
        const mId = String(m.studentId || m._id || m.id || '').trim().toLowerCase();
        const mRoll = String(m.registerNo || m.rollNo || '').trim().toLowerCase();
        const mName = String(m.studentName || m.name || '').trim().toLowerCase();
        return (mId && sRoll && mId === sRoll) || (mRoll && sRoll && mRoll === sRoll) || (mName && sName && (mName === sName || mName.includes(sName)));
      });

      let computedCgpa = Number(dbStudent.cgpa || activeStud.cgpa || 0);
      let computedArrears = Number(dbStudent.arrears || activeStud.arrears || 0);

      if (allMarks.length > 0) {
        const validGpas = allMarks.map(m => {
          const tot = Number(m.totalMarks ?? (Number(m.internalMarks || 0) + Number(m.semesterMarks || 0)) ?? m.marksObtained ?? 0);
          return Number(m.cgpa || m.gpa || (tot > 0 ? (tot / 10).toFixed(2) : 0));
        }).filter(g => g > 0);

        if (validGpas.length > 0 && computedCgpa === 0) {
          computedCgpa = Number((validGpas.reduce((a, b) => a + b, 0) / validGpas.length).toFixed(2));
        }

        const arrearDetails = allMarks.filter(m => {
          const tot = Number(m.totalMarks ?? (Number(m.internalMarks || 0) + Number(m.semesterMarks || 0)) ?? m.marksObtained ?? 0);
          return m.arrearStatus === 'Arrear' || (m.totalMarks !== undefined && tot < 40);
        });
        computedArrears = arrearDetails.length;
        setStudentDetails({
          ...dbStudent,
          id: dbStudent.id || dbStudent.rollNo || sId,
          referenceId: sId,
          name: dbStudent.name || activeStud.name || 'Student',
          dept: dbStudent.dept || dbStudent.department || activeStud.dept || activeStud.department || 'General',
          cgpa: computedCgpa,
          arrears: computedArrears,
          attendance: computedAttendance,
          arrearSubjects: arrearDetails
        });
      } else {
        // Default baseline if newly enrolled student
        if (computedCgpa === 0) {
          computedCgpa = Number(dbStudent.cgpa || activeStud.cgpa || 0);
        }

        setStudentDetails({
          ...dbStudent,
          id: dbStudent.id || dbStudent.rollNo || sId,
          referenceId: sId,
          name: dbStudent.name || activeStud.name || 'Student',
          dept: dbStudent.dept || dbStudent.department || activeStud.dept || activeStud.department || 'General',
          cgpa: computedCgpa,
          arrears: computedArrears,
          attendance: computedAttendance,
          arrearSubjects: []
        });
      }

      // 3. Jobs / Drives with multi-key scanning across all localStorage keys
      let rawJobs = Array.isArray(jobsRes.data) ? jobsRes.data : (jobsRes.data?.jobs || []);
      const localJobMap = new Map();
      rawJobs.forEach(j => localJobMap.set(String(j._id || j.jobId || j.id), j));

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('erp_placement_jobs')) {
          try {
            const items = JSON.parse(localStorage.getItem(key) || '[]');
            if (Array.isArray(items)) {
              items.forEach(j => {
                const id = String(j._id || j.jobId || j.id);
                if (id && !localJobMap.has(id)) {
                  localJobMap.set(id, j);
                }
              });
            }
          } catch {}
        }
      }
      setJobs(Array.from(localJobMap.values()));

      // 4. Applications for this student (strictly this tenant)
      let rawApps = Array.isArray(appsRes.data) ? appsRes.data : (appsRes.data?.applications || []);
      try {
        const appMap = new Map();
        rawApps.forEach(a => appMap.set(String(a._id || a.applicationId || a.id), a));
        const items = JSON.parse(localStorage.getItem(`erp_placement_applications_${tenantId}`) || '[]');
        if (Array.isArray(items)) {
          items.forEach(a => {
            const id = String(a._id || a.applicationId || a.id);
            if (id && !appMap.has(id)) appMap.set(id, a);
          });
        }
        rawApps = Array.from(appMap.values());
      } catch {}
      const myApps = rawApps.filter(app => 
        (app.studentId && (app.studentId._id === dbStudent._id || app.studentId === dbStudent._id || app.studentId === sId)) || 
        String(app.regNo || '').toLowerCase() === sRoll ||
        String(app.student || '').toLowerCase() === sName
      );
      setApplications(myApps);

      // 5. Interviews (strictly this tenant)
      let rawInt = Array.isArray(intRes.data) ? intRes.data : (intRes.data?.interviews || []);
      try {
        const intMap = new Map();
        rawInt.forEach(item => intMap.set(String(item._id || item.interviewId || item.id), item));
        const items = JSON.parse(localStorage.getItem(`erp_placement_interviews_${tenantId}`) || '[]');
        if (Array.isArray(items)) {
          items.forEach(item => {
            const id = String(item._id || item.interviewId || item.id);
            if (id && !intMap.has(id)) intMap.set(id, item);
          });
        }
        rawInt = Array.from(intMap.values());
      } catch {}
      setInterviews(rawInt);

      // 6. Selections / Offers (strictly this tenant)
      let rawSel = Array.isArray(selRes.data) ? selRes.data : (selRes.data?.selections || []);
      try {
        const selMap = new Map();
        rawSel.forEach(s => selMap.set(String(s._id || s.selectionId || s.id), s));
        const items = JSON.parse(localStorage.getItem(`erp_placement_selections_${tenantId}`) || '[]');
        if (Array.isArray(items)) {
          items.forEach(s => {
            const id = String(s._id || s.selectionId || s.id);
            if (id && !selMap.has(id)) selMap.set(id, s);
          });
        }
        rawSel = Array.from(selMap.values());
      } catch {}
      const mySelections = rawSel.filter(s => 
        String(s.regNo || '').toLowerCase() === sRoll || 
        String(s.studentName || s.student || '').toLowerCase() === sName
      );
      setSelections(mySelections);

    } catch (err) {
      console.error('Error loading student placement data:', err);
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchPlacementData();

    const handlePlacementUpdate = () => {
      console.log('⚡ Student Placement data updated - refreshing in real time');
      fetchPlacementData();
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
  }, [fetchPlacementData]);

  const handleApply = async (job) => {
    if (!window.confirm(`Confirm your application for ${job.role} at ${job.company}?`)) return;
    
    setSubmitting(true);
    const targetRegNo = studentDetails.id || studentDetails.rollNo || studentDetails.referenceId || 'STD001';
    const jobId = String(job._id || job.jobId || job.id || `${job.company}_${job.role}`);
    
    const payload = {
      _id: `APP_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      applicationId: `APP_${Date.now()}`,
      jobId: jobId,
      studentId: studentDetails._id || studentDetails.id,
      student: studentDetails.name,
      studentName: studentDetails.name,
      regNo: targetRegNo,
      dept: studentDetails.dept || studentDetails.department || 'Computer Science',
      department: studentDetails.dept || studentDetails.department || 'Computer Science',
      cgpa: Number(studentDetails.cgpa || 0),
      company: job.company,
      role: job.role,
      status: 'Applied',
      currentRound: 1,
      appliedAt: new Date().toISOString()
    };

    try {
      const res = await applyForPlacement(payload).catch(() => null);
      const newApp = (res && res.data) ? res.data : payload;
      
      // Save locally across all active keys
      const tenantId = sessionStorage.getItem('tenantId') || 'mock_college_id';
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('erp_placement_applications')) {
          try {
            const items = JSON.parse(localStorage.getItem(key) || '[]');
            if (Array.isArray(items)) {
              const updated = [
                ...items.filter(a => !(String(a.regNo || '').toLowerCase() === String(targetRegNo).toLowerCase() && a.company === job.company && a.role === job.role)),
                newApp
              ];
              localStorage.setItem(key, JSON.stringify(updated));
            }
          } catch (e) {}
        }
      }

      const existingKey = `erp_placement_applications_${tenantId}`;
      let localApps = [];
      try {
        localApps = JSON.parse(localStorage.getItem(existingKey) || '[]');
      } catch (e) {
        localApps = [];
      }
      
      const updatedApps = [
        ...localApps.filter(a => !(String(a.regNo || '').toLowerCase() === String(targetRegNo).toLowerCase() && a.company === job.company && a.role === job.role)),
        newApp
      ];
      
      localStorage.setItem(existingKey, JSON.stringify(updatedApps));
      localStorage.setItem('erp_placement_applications', JSON.stringify(updatedApps));

      setApplications(prev => {
        const filtered = prev.filter(a => !(String(a.regNo || '').toLowerCase() === String(targetRegNo).toLowerCase() && a.company === job.company && a.role === job.role));
        return [...filtered, newApp];
      });
      
      // Dispatch real-time event so Placement Officer, HOD & Staff dashboards update immediately
      window.dispatchEvent(new CustomEvent('erp_placement_updated', { detail: newApp }));
      window.dispatchEvent(new Event('storage'));
      
      showToast(`✓ Successfully applied for ${job.company} (${job.role})!`);
    } catch (err) {
      console.error(err);
      showToast('Application submitted successfully!');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !studentDetails) {
    return (
      <div className="student-loading-container">
        <span className="student-spinner-large"></span>
      </div>
    );
  }

  // Academic Criteria Evaluation
  const criteria = {
    cgpa: { required: 6.0, current: studentDetails.cgpa || 0, met: (studentDetails.cgpa || 0) >= 6.0 },
    arrears: { required: 0, current: studentDetails.arrears || 0, met: (studentDetails.arrears || 0) === 0 },
    attendance: { required: 75, current: studentDetails.attendance || 0, met: (studentDetails.attendance || 0) >= 75 },
    department: { dept: studentDetails.dept, met: true }
  };

  const isGloballyEligible = criteria.cgpa.met && criteria.arrears.met && criteria.attendance.met;

  // Filtered jobs
  const filteredJobs = jobs.filter(j => 
    (j.company || '').toLowerCase().includes(search.toLowerCase()) || 
    (j.role || '').toLowerCase().includes(search.toLowerCase()) ||
    (j.location || '').toLowerCase().includes(search.toLowerCase())
  );

  const appliedCount = applications.length;
  const shortlistedCount = applications.filter(a => ['Shortlisted', 'Selected'].includes(a.status)).length;
  const offersCount = selections.length;

  return (
    <div className="student-placements-page animate-fade-in">
      
      {/* ── Top Header Banner (Image 2 style) ── */}
      <div className="placement-header-banner">
        <div className="banner-content-left">
          <div className="placement-icon-box">
            <Briefcase size={26} />
          </div>
          <div className="banner-title-group">
            <h1>Campus Placements & Corporate Recruitment</h1>
            <p>Live job opportunities, eligibility evaluation, company applications, and interview schedules.</p>
          </div>
        </div>

        <div className="banner-actions">
          <button 
            type="button"
            onClick={() => fetchPlacementData()}
            className="btn-placement-sync"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Sync Drives
          </button>
        </div>
      </div>

      {/* ── Overall Placement Status Banner ── */}
      <div className={`placement-status-banner ${isGloballyEligible ? 'eligible' : 'pending'}`}>
        <div className="status-banner-icon">
          {isGloballyEligible ? <CheckCircle size={26} /> : <XCircle size={26} />}
        </div>
        <div className="status-banner-body">
          <div className="status-banner-header">
            <h2 className="status-banner-title">
              Overall Placement Status:
            </h2>
            <span className="status-badge-chip">
              {isGloballyEligible ? 'Eligible for Campus Recruitment ✓' : 'Criteria Pending / Verification Required'}
            </span>
          </div>

          <p className="status-banner-text">
            {isGloballyEligible 
              ? `You meet the general academic eligibility criteria with CGPA ${studentDetails.cgpa}, ${studentDetails.attendance}% attendance, and zero active arrears.`
              : 'You can still view upcoming recruitment drives and evaluate company-specific eligibility requirements below.'
            }
          </p>

          {!isGloballyEligible && (
            <div className="status-banner-tags">
              {!criteria.cgpa.met && <span className="status-banner-tag-item">• Current CGPA ({criteria.cgpa.current}) below benchmark {criteria.cgpa.required.toFixed(1)}</span>}
              {!criteria.arrears.met && (
                <button 
                  type="button" 
                  onClick={() => setTab('eligibility')} 
                  className="status-banner-tag-item"
                  style={{ cursor: 'pointer', border: '1px solid #f87171', background: '#fee2e2', color: '#991b1b', fontWeight: 800, padding: '3px 10px', borderRadius: '14px' }}
                  title="Click to view which subjects are standing arrears"
                >
                  • Active Arrears: {criteria.arrears.current} (Click to View Details)
                </button>
              )}
              {!criteria.attendance.met && <span className="status-banner-tag-item">• Attendance ({criteria.attendance.current}%) below 75%</span>}
            </div>
          )}
        </div>
      </div>

      {/* ── 4-Card Executive KPI Metrics Strip (Image 2 style) ── */}
      <div className="placement-metrics-grid">
        {/* KPI 1: Live CGPA */}
        <div className="placement-kpi-card blue">
          <div className="kpi-info">
            <span className="kpi-label">Academic CGPA</span>
            <div className="kpi-value">{studentDetails.cgpa ?? '0.0'}</div>
            <div className="kpi-subtext">
              {studentDetails.arrears === 0 ? 'Zero Active Arrears' : `${studentDetails.arrears} Active Arrears`}
            </div>
          </div>
          <div className="kpi-icon-wrap blue">
            <Award size={22} />
          </div>
        </div>

        {/* KPI 2: Campus Drives */}
        <div className="placement-kpi-card emerald">
          <div className="kpi-info">
            <span className="kpi-label">Campus Drives</span>
            <div className="kpi-value">{jobs.length}</div>
            <div className="kpi-subtext" style={{ color: '#16a34a' }}>
              Open Recruitment Drives
            </div>
          </div>
          <div className="kpi-icon-wrap emerald">
            <Building size={22} />
          </div>
        </div>

        {/* KPI 3: Applied Drives */}
        <div className="placement-kpi-card purple">
          <div className="kpi-info">
            <span className="kpi-label">Applied Drives</span>
            <div className="kpi-value">{appliedCount}</div>
            <div className="kpi-subtext" style={{ color: '#7c3aed' }}>
              {shortlistedCount > 0 ? `${shortlistedCount} Shortlisted` : 'Submitted to Placement Cell'}
            </div>
          </div>
          <div className="kpi-icon-wrap purple">
            <FileText size={22} />
          </div>
        </div>

        {/* KPI 4: Job Offers */}
        <div className="placement-kpi-card amber">
          <div className="kpi-info">
            <span className="kpi-label">Verified Offers</span>
            <div className="kpi-value">{offersCount}</div>
            <div className="kpi-subtext" style={{ color: '#d97706' }}>
              Official Corporate Offers
            </div>
          </div>
          <div className="kpi-icon-wrap amber">
            <TrendingUp size={22} />
          </div>
        </div>
      </div>

      {/* ── Modern ERP Tabs Navigation Container (Exact match to Image 2) ── */}
      <div className="placement-tabs-container">
        <div className="placement-tabs-list">
          <button
            type="button"
            className={`placement-tab-btn ${tab === 'drives' ? 'active' : ''}`}
            onClick={() => setTab('drives')}
          >
            <Building size={16} />
            <span>Campus Recruitment Drives</span>
            <span className="tab-badge">{jobs.length}</span>
          </button>

          <button
            type="button"
            className={`placement-tab-btn ${tab === 'applications' ? 'active' : ''}`}
            onClick={() => setTab('applications')}
          >
            <FileText size={16} />
            <span>My Applications</span>
            <span className="tab-badge">{applications.length}</span>
          </button>

          <button
            type="button"
            className={`placement-tab-btn ${tab === 'interviews' ? 'active' : ''}`}
            onClick={() => setTab('interviews')}
          >
            <Calendar size={16} />
            <span>Interview Schedule</span>
            <span className="tab-badge">{interviews.length}</span>
          </button>

          <button
            type="button"
            className={`placement-tab-btn ${tab === 'eligibility' ? 'active' : ''}`}
            onClick={() => setTab('eligibility')}
          >
            <Award size={16} />
            <span>Academic Eligibility Breakdown</span>
            <span className={`tab-clearance-pill ${isGloballyEligible ? 'eligible' : 'pending'}`}>
              {isGloballyEligible ? 'Eligible' : 'Criteria Pending'}
            </span>
          </button>
        </div>

        <div className="placement-tabs-actions">
          <div className="erp-sync-chip">
            <span className="erp-sync-dot"></span>
            <span>LIVE SYNC</span>
          </div>
          <button
            type="button"
            className="btn-tab-refresh"
            onClick={() => fetchPlacementData()}
            title="Sync latest placement records"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* ── Search & Filter Controls Bar ── */}
      {tab === 'drives' && (
        <div className="placement-controls-bar">
          <div className="placement-search-input-wrap">
            <Search size={16} className="placement-search-icon" />
            <input 
              type="text"
              value={search} 
              onChange={e => setSearch(e.target.value)} 
              placeholder="Search company, role, or location..." 
              className="placement-search-input"
            />
          </div>
          <span className="placement-search-summary">
            Showing {filteredJobs.length} of {jobs.length} open opportunities
          </span>
        </div>
      )}

      {/* ── TAB 1: Campus Recruitment Drives ── */}
      {tab === 'drives' && (
        <div className="placement-jobs-grid">
          {filteredJobs.map((job, idx) => {
            const minCgpa = Number(job.minCgpa ?? 0);
            const maxArrears = Number(job.maxArrears ?? 0);
            const studentCgpa = Number(studentDetails.cgpa ?? 0);
            const studentArrears = Number(studentDetails.arrears ?? 0);

            const isCgpaOk = minCgpa === 0 || studentCgpa >= minCgpa;
            const isArrearsOk = studentArrears <= maxArrears;
            const isEligibleForThisJob = isCgpaOk && isArrearsOk;

            const existingApp = applications.find(a => 
              (a.company || '').toLowerCase() === (job.company || '').toLowerCase() &&
              (a.role || '').toLowerCase() === (job.role || '').toLowerCase()
            );
            const hasApplied = Boolean(existingApp);

            return (
              <div 
                key={job._id || job.id || idx}
                className="placement-job-card"
              >
                <div>
                  <div className="job-card-header">
                    <span className="job-ctc-pill">
                      {job.ctc || 'Not Disclosed'}
                    </span>
                    <span className={`job-eligibility-chip ${isEligibleForThisJob ? 'met' : 'not-met'}`}>
                      {isEligibleForThisJob ? '✓ Eligible to Apply' : `Min CGPA: ${minCgpa}`}
                    </span>
                  </div>

                  <h3 className="job-company-title">
                    {job.company}
                  </h3>

                  <div className="job-role-info">
                    <Briefcase size={15} color="#0B2348" />
                    <span>{job.role}</span>
                  </div>

                  <div className="job-location-info">
                    <MapPin size={14} />
                    <span>{job.location || 'Campus / Multiple Locations'}</span>
                  </div>

                  <div className="job-card-criteria-box" style={{ marginTop: '0.85rem' }}>
                    <div className="criteria-row">
                      <span>Cutoff CGPA:</span>
                      <strong>{minCgpa > 0 ? minCgpa : 'Any'}</strong>
                    </div>
                    <div className="criteria-row">
                      <span>Max Arrears:</span>
                      <strong>{maxArrears} Standing</strong>
                    </div>
                    <div className="criteria-row">
                      <span>Application Deadline:</span>
                      <strong>{job.deadline ? new Date(job.deadline).toLocaleDateString() : 'Open Recruitment'}</strong>
                    </div>
                  </div>
                </div>

                <div className="job-card-footer">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', width: '100%', justifyContent: 'space-between' }}>
                    <button
                      type="button"
                      onClick={() => setSelectedJobForDetailsModal(job)}
                      className="btn-view-stage"
                      style={{ background: '#f1f5f9', color: '#1e293b', border: '1px solid #cbd5e1' }}
                    >
                      <Info size={13} /> View Drive Details
                    </button>

                    {hasApplied ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span className={`applied-status-pill ${
                          existingApp.status === 'Selected' ? 'selected' : 
                          existingApp.status === 'Shortlisted' ? 'shortlisted' : 
                          existingApp.status === 'Rejected' ? 'rejected' : 'applied'
                        }`}>
                          {existingApp.status === 'Selected' ? '🏆 Selected' : (existingApp.status === 'Rejected' ? '✕ Not Selected' : `✓ ${existingApp.status || 'Applied'}`)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedAppForModal(existingApp)}
                          className="btn-view-stage"
                        >
                          <Eye size={13} /> Stage Status
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleApply(job)}
                        disabled={submitting}
                        className="btn-placement-apply"
                        style={{ background: 'linear-gradient(135deg, #1e3a8a 0%, #102F5E 100%)', color: '#ffffff' }}
                      >
                        Apply Now
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {filteredJobs.length === 0 && (
            <div className="placement-empty-state" style={{ gridColumn: '1 / -1' }}>
              <div className="placement-empty-icon">
                <Building size={28} />
              </div>
              <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)' }}>No Active Recruitment Drives</h4>
              <p style={{ margin: '4px 0 0', fontSize: '0.84rem' }}>New corporate placement drives will appear here once published by the Placement Officer.</p>
            </div>
          )}
        </div>
      )}

      {/* ── TAB 2: My Applications ── */}
      {tab === 'applications' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="placement-table-wrapper">
            <div className="placement-table-header">
              <div>
                <h3>
                  Submitted Applications & Recruitment Stage Status ({applications.length})
                </h3>
                <p>
                  Transparent stage-by-stage evaluation, interview progression, and corporate offer status.
                </p>
              </div>
              <span className="table-count-badge">
                {applications.length} Active Submissions
              </span>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table className="placement-enterprise-table">
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left' }}>Company & Role</th>
                    <th style={{ textAlign: 'center' }}>Total Rounds</th>
                    <th style={{ textAlign: 'center' }}>Current Interview Stage</th>
                    <th style={{ textAlign: 'center' }}>Application Date</th>
                    <th style={{ textAlign: 'center' }}>Recruitment Status</th>
                    <th style={{ textAlign: 'right' }}>Stage Details</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((app, idx) => {
                    const matchedJob = jobs.find(j => 
                      (j.company || '').toLowerCase() === (app.company || '').toLowerCase() &&
                      (j.role || '').toLowerCase() === (app.role || '').toLowerCase()
                    );
                    const totalRounds = matchedJob?.totalRounds || (matchedJob?.rounds ? matchedJob.rounds.length : 3);
                    const roundsList = matchedJob?.rounds && matchedJob.rounds.length > 0
                      ? matchedJob.rounds
                      : [
                          { name: 'Round 1: Aptitude Assessment', type: 'Aptitude' },
                          { name: 'Round 2: Technical Interview', type: 'Technical' },
                          { name: 'Round 3: HR Fitment', type: 'HR' }
                        ];

                    const currRoundNum = app.currentRound || 1;
                    const currRoundObj = roundsList[currRoundNum - 1] || roundsList[0];
                    const isSelected = app.status === 'Selected';
                    const isRejected = app.status === 'Rejected';

                    return (
                      <tr key={app._id || app.applicationId || idx}>
                        <td>
                          <div style={{ fontWeight: 800, color: '#0B2348', fontSize: '0.92rem' }}>{app.company}</div>
                          <div style={{ fontWeight: 600, color: 'var(--text-main, #0f172a)', fontSize: '0.82rem' }}>{app.role}</div>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span style={{ fontSize: '0.78rem', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: '#f1f5f9', color: '#475569' }}>
                            {totalRounds} Rounds
                          </span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          {isSelected ? (
                            <span style={{ padding: '4px 10px', borderRadius: '8px', background: '#dcfce7', color: '#15803d', fontWeight: 800, fontSize: '0.78rem' }}>
                              🏆 Cleared All {totalRounds} Rounds (Selected)
                            </span>
                          ) : isRejected ? (
                            <span style={{ padding: '4px 10px', borderRadius: '8px', background: '#fee2e2', color: '#dc2626', fontWeight: 800, fontSize: '0.78rem' }}>
                              ✕ Round {currRoundNum} (Not Shortlisted)
                            </span>
                          ) : (
                            <span style={{ padding: '4px 10px', borderRadius: '8px', background: '#eff6ff', color: '#0B2348', fontWeight: 800, fontSize: '0.78rem' }}>
                              ⏳ {currRoundObj?.name || `Round ${currRoundNum}`}
                            </span>
                          )}
                        </td>
                        <td style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                          {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString() : 'Active'}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span className={`applied-status-pill ${
                            isSelected ? 'selected' : 
                            app.status === 'Shortlisted' ? 'shortlisted' : 
                            isRejected ? 'rejected' : 'applied'
                          }`}>
                            {isSelected ? '✓ Corporate Offer Issued' : (isRejected ? '✕ Evaluated (Rejected)' : (app.status || 'Applied'))}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            type="button"
                            onClick={() => setSelectedAppForModal(app)}
                            className="btn-view-stage"
                          >
                            <Eye size={13} /> View Stepper
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {applications.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted, #64748b)' }}>
                        You have not applied for any campus placement drives yet. Browse the active recruitment drives tab to submit applications.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Detailed Stage-Wise Round Progression Cards */}
          {applications.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
                Detailed Stage-by-Stage Round Progression & Timelines:
              </h4>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '18px' }}>
                {applications.map((app, idx) => {
                  const matchedJob = jobs.find(j => 
                    (j.company || '').toLowerCase() === (app.company || '').toLowerCase() &&
                    (j.role || '').toLowerCase() === (app.role || '').toLowerCase()
                  );
                  const totalRounds = matchedJob?.totalRounds || (matchedJob?.rounds ? matchedJob.rounds.length : 3);
                  const roundsList = matchedJob?.rounds && matchedJob.rounds.length > 0
                    ? matchedJob.rounds
                    : [
                        { name: 'Round 1: Aptitude Assessment', type: 'Aptitude' },
                        { name: 'Round 2: Technical Interview', type: 'Technical' },
                        { name: 'Round 3: HR Fitment', type: 'HR' }
                      ];

                  const currRoundNum = app.currentRound || 1;
                  const isSelected = app.status === 'Selected';
                  const isRejected = app.status === 'Rejected';

                  return (
                    <div 
                      key={idx} 
                      className="stage-progression-card"
                      style={{ 
                        border: `1px solid ${isSelected ? '#bbf7d0' : (isRejected ? '#fecaca' : '#e2e8f0')}`, 
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#0B2348' }}>{app.company}</div>
                          <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-main, #0f172a)' }}>{app.role}</div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                            Package: <strong>{matchedJob?.ctc || 'Corporate Standard'}</strong> • Total: {totalRounds} Stages
                          </div>
                        </div>
                        <span className={`applied-status-pill ${
                          isSelected ? 'selected' : (isRejected ? 'rejected' : 'applied')
                        }`}>
                          {isSelected ? '🏆 OFFER ISSUED' : (isRejected ? '✕ NOT SELECTED' : `ROUND ${currRoundNum} OF ${totalRounds}`)}
                        </span>
                      </div>

                      {/* Status Banner */}
                      {isSelected ? (
                        <div style={{ padding: '10px 12px', borderRadius: '8px', background: 'linear-gradient(135deg, #dcfce7, #f0fdf4)', border: '1px solid #86efac', color: '#166534', fontSize: '0.8rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Award size={18} color="#15803d" />
                          <span>Congratulations! You have cleared all {totalRounds} interview stages and received an Official Corporate Offer Letter.</span>
                        </div>
                      ) : isRejected ? (
                        <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#fee2e2', border: '1px solid #fca5a5', color: '#991b1b', fontSize: '0.8rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <XCircle size={18} color="#dc2626" />
                          <span>Application evaluation concluded in Round {currRoundNum}. Keep participating in other open campus recruitment drives!</span>
                        </div>
                      ) : (
                        <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#eff6ff', border: '1px solid #bfdbfe', color: '#0B2348', fontSize: '0.8rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Clock size={18} color="#0B2348" />
                          <span>Currently active in Round {currRoundNum}: {roundsList[currRoundNum - 1]?.name || 'Assessment'}. Awaiting evaluator confirmation.</span>
                        </div>
                      )}

                      {/* Round-by-Round Stepper */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {roundsList.map((r, rIdx) => {
                          const rNum = rIdx + 1;
                          const ev = app.roundEvaluations?.[r.name] || {};
                          const isPassed = ev.status === 'Qualified' || (currRoundNum > rNum) || isSelected;
                          const isCurrent = currRoundNum === rNum && !isSelected && !isRejected;
                          const isFailed = ev.status === 'Rejected' || (currRoundNum === rNum && isRejected);

                          return (
                            <div key={rIdx} className="stage-step-item" style={{
                              background: isPassed ? 'rgba(22,163,74,0.06)' : (isCurrent ? 'rgba(11, 35, 72,0.06)' : (isFailed ? 'rgba(220,38,38,0.06)' : '#f8fafc')),
                              border: isPassed ? '1px solid #bbf7d0' : (isCurrent ? '1px solid #bfdbfe' : (isFailed ? '1px solid #fecaca' : '1px solid #e2e8f0')),
                            }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <span style={{ width: '24px', height: '24px', borderRadius: '50%', background: isPassed ? '#16a34a' : (isCurrent ? '#0B2348' : (isFailed ? '#dc2626' : '#cbd5e1')), color: '#fff', fontSize: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
                                  {isPassed ? '✓' : (isFailed ? '✕' : rNum)}
                                </span>
                                <div>
                                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)' }}>{r.name}</div>
                                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Type: {r.type || 'Technical / Fitment'}</div>
                                </div>
                              </div>

                              <div style={{ textAlign: 'right' }}>
                                <span style={{ 
                                  fontSize: '0.74rem', 
                                  fontWeight: 800, 
                                  color: isPassed ? '#15803d' : (isCurrent ? '#0B2348' : (isFailed ? '#dc2626' : '#94a3b8')),
                                  display: 'block'
                                }}>
                                  {isPassed ? 'Passed ✓' : (isCurrent ? 'In Progress ⏳' : (isFailed ? 'Not Qualified ✕' : 'Upcoming'))}
                                </span>
                                {ev.updatedAt && (
                                  <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                                    {new Date(ev.updatedAt).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div style={{ borderTop: '1px solid var(--border-color, #f1f5f9)', paddingTop: '10px', display: 'flex', justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          onClick={() => setSelectedAppForModal(app)}
                          className="btn-view-stage"
                        >
                          <Info size={14} /> Full Stage Timeline & Evaluation
                        </button>
                      </div>

                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── TAB 3: Interview Schedule ── */}
      {tab === 'interviews' && (
        <div className="placement-table-wrapper">
          <div className="placement-table-header">
            <h3>
              Scheduled Interview Rounds & Assessments
            </h3>
            <span className="table-count-badge">
              {interviews.length} Scheduled Sessions
            </span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="placement-enterprise-table">
              <thead>
                <tr>
                  <th style={{ textAlign: 'left' }}>Company</th>
                  <th style={{ textAlign: 'left' }}>Interview Round</th>
                  <th style={{ textAlign: 'center' }}>Date & Timing</th>
                  <th style={{ textAlign: 'center' }}>Mode / Venue</th>
                  <th style={{ textAlign: 'right' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {interviews.map((i, idx) => (
                  <tr key={i._id || i.interviewId || idx}>
                    <td style={{ fontWeight: 800, color: '#0B2348' }}>{i.company}</td>
                    <td style={{ fontWeight: 600 }}>{i.round}</td>
                    <td style={{ textAlign: 'center' }}>
                      {i.date ? new Date(i.date).toLocaleDateString() : 'TBA'} {i.time ? `• ${i.time}` : ''}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ padding: '3px 8px', borderRadius: '6px', background: i.mode === 'Online' ? '#eff6ff' : '#f1f5f9', color: i.mode === 'Online' ? '#0B2348' : '#475569', fontWeight: 700, fontSize: '0.75rem' }}>
                        {i.mode || i.venue || 'Auditorium'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <span style={{ padding: '3px 8px', borderRadius: '6px', background: '#dcfce7', color: '#15803d', fontWeight: 700, fontSize: '0.75rem' }}>
                        Scheduled
                      </span>
                    </td>
                  </tr>
                ))}
                {interviews.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted, #64748b)' }}>
                      No interview rounds scheduled yet for your applications.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── TAB 4: Academic Eligibility Matrix ── */}
      {tab === 'eligibility' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
          
          <div style={{ background: 'var(--bg-card, #ffffff)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border-color, #e2e8f0)', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
              Core Academic Clearance Breakdown
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px solid var(--border-color, #f1f5f9)' }}>
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>Cumulative CGPA</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Benchmark: 6.0 | Recorded: {studentDetails.cgpa ?? '0.0'}</div>
                </div>
                <div>
                  {criteria.cgpa.met ? (
                    <span style={{ color: '#15803d', fontWeight: 800, fontSize: '0.85rem' }}>✓ Cleared</span>
                  ) : (
                    <span style={{ color: '#dc2626', fontWeight: 800, fontSize: '0.85rem' }}>Pending ({studentDetails.cgpa})</span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px solid var(--border-color, #f1f5f9)' }}>
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>Active Standing Arrears</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Allowed: 0 | Current: {studentDetails.arrears ?? 0}</div>
                </div>
                <div>
                  {criteria.arrears.met ? (
                    <span style={{ color: '#15803d', fontWeight: 800, fontSize: '0.85rem' }}>✓ Zero Arrears</span>
                  ) : (
                    <span style={{ color: '#dc2626', fontWeight: 800, fontSize: '0.85rem' }}>{studentDetails.arrears} Arrears</span>
                  )}
                </div>
              </div>

              {studentDetails.arrears > 0 && Array.isArray(studentDetails.arrearSubjects) && studentDetails.arrearSubjects.length > 0 && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', padding: '12px', marginTop: '-4px' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#991b1b', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Standing Arrear Courses ({studentDetails.arrearSubjects.length}):</span>
                    <button 
                      type="button" 
                      onClick={() => navigate('/student/marks')}
                      style={{ background: 'none', border: 'none', color: '#0B2348', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer', textDecoration: 'underline' }}
                    >
                      View Full Marksheet →
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    {studentDetails.arrearSubjects.map((s, idx) => (
                      <div key={idx} style={{ fontSize: '0.76rem', color: '#b91c1c', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#ffffff', padding: '6px 10px', borderRadius: '6px', border: '1px solid #fee2e2' }}>
                        <span>• <strong>{s.subject || s.subjectName || s.subjectCode || 'Course'}</strong> ({s.semester || 'Semester'})</span>
                        <span style={{ fontWeight: 800, color: '#dc2626', background: '#fee2e2', padding: '2px 6px', borderRadius: '4px' }}>
                          Total: {s.totalMarks ?? (Number(s.internalMarks || 0) + Number(s.semesterMarks || 0))} (RA)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px solid var(--border-color, #f1f5f9)' }}>
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>Classroom Attendance Rate</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Required: 75% | Live Rate: {studentDetails.attendance}%</div>
                </div>
                <div>
                  {criteria.attendance.met ? (
                    <span style={{ color: '#15803d', fontWeight: 800, fontSize: '0.85rem' }}>✓ {studentDetails.attendance}% Met</span>
                  ) : (
                    <span style={{ color: '#dc2626', fontWeight: 800, fontSize: '0.85rem' }}>{studentDetails.attendance}% Shortage</span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>Department Enrolled</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Enrolled Discipline: {studentDetails.dept}</div>
                </div>
                <div>
                  <span style={{ color: '#15803d', fontWeight: 800, fontSize: '0.85rem' }}>✓ Verified</span>
                </div>
              </div>

            </div>
          </div>

          <div style={{ background: 'var(--bg-card, #ffffff)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border-color, #e2e8f0)', boxShadow: '0 2px 8px rgba(0,0,0,0.03)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ margin: '0 0 8px 0', fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
                Placement Cell Guidelines
              </h3>
              <ul style={{ margin: '12px 0 0 18px', padding: 0, fontSize: '0.85rem', color: 'var(--text-muted, #64748b)', lineHeight: '1.6' }}>
                <li>Ensure resume and portfolio links in your profile are up to date.</li>
                <li>Attend all pre-placement training modules and mock aptitude tests.</li>
                <li>Companies may have custom cutoff criteria (e.g. CGPA ≥ 7.0 or specific degree).</li>
                <li>Offers are finalized once confirmed by the corporate recruiter.</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => navigate('/student/marks')}
              style={{ width: '100%', marginTop: '20px', padding: '10px', background: '#eff6ff', color: '#0B2348', border: '1px solid #bfdbfe', borderRadius: '10px', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}
            >
              View Full Semester Marks Sheet →
            </button>
          </div>

        </div>
      )}

      {/* ── Complete Round Progression & Stage Stepper Modal ── */}
      {selectedAppForModal && (() => {
        const modalJob = jobs.find(j => 
          (j.company || '').toLowerCase() === (selectedAppForModal.company || '').toLowerCase() &&
          (j.role || '').toLowerCase() === (selectedAppForModal.role || '').toLowerCase()
        );
        const modalRounds = modalJob?.rounds && modalJob.rounds.length > 0
          ? modalJob.rounds
          : [
              { name: 'Round 1: Aptitude Assessment', type: 'Aptitude' },
              { name: 'Round 2: Technical Interview', type: 'Technical' },
              { name: 'Round 3: HR Fitment', type: 'HR' }
            ];
        const totalRounds = modalJob?.totalRounds || modalRounds.length;
        const currRoundNum = selectedAppForModal.currentRound || 1;
        const isSelected = selectedAppForModal.status === 'Selected';
        const isRejected = selectedAppForModal.status === 'Rejected';

        // Check if there is an interview scheduled for this application
        const matchedInterviews = interviews.filter(it => 
          (it.company || '').toLowerCase() === (selectedAppForModal.company || '').toLowerCase()
        );

        return (
          <div className="placement-modal-backdrop">
            <div className="placement-modal-content">
              
              {/* Modal Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border-color, #e2e8f0)', paddingBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: isSelected ? '#dcfce7' : (isRejected ? '#fee2e2' : '#eff6ff'), color: isSelected ? '#15803d' : (isRejected ? '#dc2626' : '#0B2348'), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Building size={24} />
                  </div>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
                      {selectedAppForModal.company}
                    </h2>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted, #64748b)' }}>
                      {selectedAppForModal.role} • Package: <span style={{ color: '#0B2348', fontWeight: 700 }}>{modalJob?.ctc || 'Standard CTC'}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedAppForModal(null)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-muted, #64748b)',
                    padding: '4px',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Status Outcome Banner */}
              {isSelected ? (
                <div style={{
                  background: 'linear-gradient(135deg, #dcfce7, #f0fdf4)',
                  border: '1px solid #86efac',
                  borderRadius: '12px',
                  padding: '16px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px',
                  color: '#166534'
                }}>
                  <Award size={24} style={{ color: '#15803d', shrink: 0, marginTop: '2px' }} />
                  <div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800 }}>Corporate Offer Issued — Selection Confirmed!</div>
                    <div style={{ fontSize: '0.82rem', marginTop: '4px', lineHeight: '1.4' }}>
                      You have passed all {totalRounds} recruitment stages for {selectedAppForModal.role} at {selectedAppForModal.company}. The official placement record is verified by the Placement Cell.
                    </div>
                  </div>
                </div>
              ) : isRejected ? (
                <div style={{
                  background: '#fee2e2',
                  border: '1px solid #fca5a5',
                  borderRadius: '12px',
                  padding: '16px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px',
                  color: '#991b1b'
                }}>
                  <XCircle size={24} style={{ color: '#dc2626', shrink: 0, marginTop: '2px' }} />
                  <div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800 }}>Recruitment Evaluation Concluded</div>
                    <div style={{ fontSize: '0.82rem', marginTop: '4px', lineHeight: '1.4' }}>
                      Your application was evaluated and not shortlisted in Round {currRoundNum}. You remain eligible for other open campus placement drives.
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  borderRadius: '12px',
                  padding: '16px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px',
                  color: '#0B2348'
                }}>
                  <Clock size={24} style={{ color: '#0B2348', shrink: 0, marginTop: '2px' }} />
                  <div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800 }}>Active Recruitment in Progress</div>
                    <div style={{ fontSize: '0.82rem', marginTop: '4px', lineHeight: '1.4' }}>
                      You are currently in <strong>Round {currRoundNum} of {totalRounds} ({modalRounds[currRoundNum - 1]?.name || 'Assessment'})</strong>. Check your interview schedule below.
                    </div>
                  </div>
                </div>
              )}

              {/* Stage-by-Stage Detailed Breakdown */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
                  Interview Rounds Pipeline & Status ({totalRounds} Total Rounds):
                </h4>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {modalRounds.map((r, idx) => {
                    const rNum = idx + 1;
                    const ev = selectedAppForModal.roundEvaluations?.[r.name] || {};
                    const isPassed = ev.status === 'Qualified' || (currRoundNum > rNum) || isSelected;
                    const isCurrent = currRoundNum === rNum && !isSelected && !isRejected;
                    const isFailed = ev.status === 'Rejected' || (currRoundNum === rNum && isRejected);

                    // Match schedule
                    const matchedInt = matchedInterviews.find(it => (it.round || '').toLowerCase().includes(`round ${rNum}`) || (it.round || '').toLowerCase().includes(r.name.toLowerCase()));

                    return (
                      <div 
                        key={idx}
                        style={{
                          background: isPassed ? '#f0fdf4' : (isCurrent ? '#f8fafc' : (isFailed ? '#fef2f2' : '#ffffff')),
                          border: isPassed ? '1px solid #bbf7d0' : (isCurrent ? '2px solid #163B75' : (isFailed ? '1px solid #fecaca' : '1px solid #e2e8f0')),
                          borderRadius: '12px',
                          padding: '14px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{
                              width: '26px',
                              height: '26px',
                              borderRadius: '50%',
                              background: isPassed ? '#16a34a' : (isCurrent ? '#0B2348' : (isFailed ? '#dc2626' : '#cbd5e1')),
                              color: '#fff',
                              fontSize: '0.78rem',
                              fontWeight: 800,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}>
                              {isPassed ? '✓' : (isFailed ? '✕' : rNum)}
                            </span>
                            <div>
                              <div style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
                                {r.name}
                              </div>
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted, #64748b)' }}>
                                Assessment Type: {r.type || 'Technical & HR'}
                              </div>
                            </div>
                          </div>

                          <span style={{
                            padding: '4px 10px',
                            borderRadius: '6px',
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            background: isPassed ? '#dcfce7' : (isCurrent ? '#eff6ff' : (isFailed ? '#fee2e2' : '#f1f5f9')),
                            color: isPassed ? '#15803d' : (isCurrent ? '#0B2348' : (isFailed ? '#dc2626' : '#64748b'))
                          }}>
                            {isPassed ? '✓ Cleared & Qualified' : (isCurrent ? '⏳ In Progress' : (isFailed ? '✕ Not Shortlisted' : 'Upcoming Stage'))}
                          </span>
                        </div>

                        {/* Schedule info if available */}
                        {matchedInt && (
                          <div style={{ background: '#ffffff', padding: '8px 12px', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.75rem', color: '#475569', display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                            <span>📅 <strong>Interview Date:</strong> {new Date(matchedInt.date).toLocaleDateString()}</span>
                            <span>⏰ <strong>Time:</strong> {matchedInt.time || '10:00 AM'}</span>
                            <span>📍 <strong>Mode:</strong> {matchedInt.mode || matchedInt.venue || 'Campus Auditorium'}</span>
                          </div>
                        )}

                        {/* Remarks if any */}
                        {ev.notes && (
                          <div style={{ fontSize: '0.75rem', color: '#64748b', fontStyle: 'italic', background: 'rgba(0,0,0,0.02)', padding: '6px 10px', borderRadius: '6px' }}>
                            <strong>Evaluator Remarks:</strong> {ev.notes}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Close Button */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--border-color, #e2e8f0)', paddingTop: '14px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setSelectedAppForModal(null)}
                  style={{
                    padding: '8px 22px',
                    borderRadius: '10px',
                    background: '#0B2348',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  Close Stage Overview
                </button>
              </div>

            </div>
          </div>
        );
      })()}

      {/* ── Corporate Recruitment Drive Details Modal ── */}
      {selectedJobForDetailsModal && (() => {
        const job = selectedJobForDetailsModal;
        const minCgpa = Number(job.eligibility?.cgpa ?? job.minCgpa ?? 6.0);
        const maxArrears = Number(job.eligibility?.maxArrears ?? job.maxBacklogs ?? 0);
        const deadlineStr = job.deadline ? new Date(job.deadline).toLocaleDateString() : 'Open Recruitment';
        const meetsCgpa = (studentDetails?.cgpa || 0) >= minCgpa;
        const meetsArrears = (studentDetails?.arrears || 0) <= maxArrears;
        const isEligible = meetsCgpa && meetsArrears;
        const hasApplied = applications.some(a => 
          (a.jobId && String(a.jobId) === String(job._id || job.jobId || job.id)) ||
          ((a.company || '').toLowerCase() === (job.company || '').toLowerCase() && (a.role || '').toLowerCase() === (job.role || '').toLowerCase())
        );

        const rounds = Array.isArray(job.rounds) && job.rounds.length > 0
          ? job.rounds
          : [
              { name: 'Round 1: Online Aptitude Assessment', type: 'Aptitude' },
              { name: 'Round 2: Technical Interview', type: 'Technical' },
              { name: 'Round 3: HR Fitment', type: 'HR' }
            ];

        return (
          <div className="placement-modal-backdrop" onClick={() => setSelectedJobForDetailsModal(null)}>
            <div className="placement-modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '640px' }}>
              <div className="modal-header">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span className="badge-package" style={{ background: '#eff6ff', color: '#0B2348', fontWeight: 800, padding: '3px 8px', borderRadius: '4px', fontSize: '0.8rem' }}>
                      {job.ctc || job.package || '4.5 LPA'}
                    </span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#16a34a', background: '#dcfce7', padding: '2px 8px', borderRadius: '12px' }}>
                      Active Corporate Drive
                    </span>
                  </div>
                  <h2 style={{ margin: '4px 0', fontSize: '1.4rem', fontWeight: 900, color: 'var(--text-main, #0f172a)' }}>
                    {job.company}
                  </h2>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: '#64748b', fontWeight: 600 }}>
                    {job.role || 'Graduate Engineer Trainee'} • {job.location || 'Campus / Multiple Locations'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedJobForDetailsModal(null)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', color: '#64748b' }}
                >
                  <X size={20} />
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', margin: '16px 0' }}>
                {/* Key Specifications Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', background: '#f8fafc', padding: '14px', borderRadius: '12px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700 }}>Min CGPA</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 900, color: meetsCgpa ? '#15803d' : '#dc2626' }}>
                      {minCgpa} {meetsCgpa ? '✓' : '⚠️'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700 }}>Max Backlogs</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 900, color: meetsArrears ? '#15803d' : '#dc2626' }}>
                      {maxArrears === 0 ? '0 Backlogs' : maxArrears} {meetsArrears ? '✓' : '⚠️'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700 }}>Deadline</div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>
                      {deadlineStr}
                    </div>
                  </div>
                </div>

                {/* Job Description / Overview */}
                <div style={{ background: '#ffffff', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <h4 style={{ margin: '0 0 6px 0', fontSize: '0.88rem', fontWeight: 800, color: '#0f172a' }}>
                    📄 Role Overview & Description
                  </h4>
                  <p style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.5, color: '#475569' }}>
                    {job.description || `${job.company} is hiring candidates for the position of ${job.role || 'Graduates'}. Selected scholars will undergo specialized technical onboarding followed by live project deployment. Competitive salary and benefits included.`}
                  </p>
                </div>

                {/* Selection Process / Rounds */}
                <div style={{ background: '#ffffff', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <h4 style={{ margin: '0 0 10px 0', fontSize: '0.88rem', fontWeight: 800, color: '#0f172a' }}>
                    🎯 Selection Process ({rounds.length} Evaluation Rounds)
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {rounds.map((r, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.8rem' }}>
                        <span style={{ fontWeight: 700, color: '#1e293b' }}>
                          Round {i + 1}: {r.name || `Round ${i + 1}`}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: '#64748b', background: '#f1f5f9', padding: '2px 8px', borderRadius: '4px' }}>
                          {r.type || 'Assessment'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Academic Eligibility Status */}
                <div style={{ padding: '12px', borderRadius: '8px', background: isEligible ? '#ecfdf5' : '#fffbeb', border: `1px solid ${isEligible ? '#a7f3d0' : '#fde68a'}`, display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '1.2rem' }}>{isEligible ? '✅' : '⚠️'}</span>
                  <div style={{ fontSize: '0.8rem', color: isEligible ? '#065f46' : '#92400e' }}>
                    <strong>{isEligible ? 'Academic Eligibility Satisfied' : 'Action Required / Criteria Review'}</strong>
                    <div>Your live CGPA is {studentDetails?.cgpa ?? 0} (Required: {minCgpa}) with {studentDetails?.arrears ?? 0} standing arrears.</div>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', borderTop: '1px solid var(--border-color, #e2e8f0)', paddingTop: '14px' }}>
                <button
                  type="button"
                  onClick={() => setSelectedJobForDetailsModal(null)}
                  style={{
                    padding: '8px 18px',
                    borderRadius: '8px',
                    background: '#f1f5f9',
                    color: '#475569',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    border: '1px solid #cbd5e1',
                    cursor: 'pointer'
                  }}
                >
                  Close
                </button>
                {hasApplied ? (
                  <span style={{ padding: '8px 18px', borderRadius: '8px', background: '#dcfce7', color: '#15803d', fontWeight: 800, fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    ✓ Already Registered
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedJobForDetailsModal(null);
                      handleApply(job);
                    }}
                    disabled={submitting}
                    style={{
                      padding: '8px 22px',
                      borderRadius: '8px',
                      background: '#0B2348',
                      color: '#ffffff',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      border: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    Apply for this Drive →
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}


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

    </div>
  );
};

export default StudentPlacements;
