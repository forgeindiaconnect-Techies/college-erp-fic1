import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { fetchWithFailover, type MobileUser } from '../../services/api';
import { useMobileAutoSync } from '../../hooks/useMobileAutoSync';
import ReferralHub from '../referrals/ReferralHub';
import DailyDutyAttendanceCard from '../common/DailyDutyAttendanceCard';

type Props = {
  user: MobileUser;
  onLogout: () => void;
};

type HodTab = 'home' | 'modules' | 'leaves' | 'reports' | 'profile';
type HodModuleKey =
  | 'dashboard'
  | 'referrals'
  | 'students'
  | 'staff'
  | 'subjects'
  | 'faculty-allocation'
  | 'assignments'
  | 'attendance'
  | 'timetable'
  | 'substitution'
  | 'exams'
  | 'promotion'
  | 'results'
  | 'placement'
  | 'library'
  | 'leaves'
  | 'announcements'
  | 'parcels'
  | 'support'
  | 'reports'
  | 'payroll'
  | 'settings';

const QUICK_MODULES: { key: HodModuleKey; label: string; icon: string; bg: string; tag: string }[] = [
  { key: 'students', label: 'Students', icon: '🎓', bg: '#EFF6FF', tag: 'Directory' },
  { key: 'staff', label: 'Staff', icon: '👨‍🏫', bg: '#ECFDF5', tag: 'Faculty' },
  { key: 'leaves', label: 'Leaves', icon: '📋', bg: '#FFFBEB', tag: 'Workflow' },
  { key: 'subjects', label: 'Subjects', icon: '📚', bg: '#F5F3FF', tag: 'Syllabus' },
  { key: 'timetable', label: 'Timetable', icon: '🗓️', bg: '#ECFEFF', tag: 'Schedule' },
  { key: 'results', label: 'Results', icon: '🏆', bg: '#FEF2F2', tag: 'Marks' },
];

const ALL_MODULES: { key: HodModuleKey; label: string; icon: string; bg: string; group: string }[] = [
  { key: 'referrals', label: 'Business Referral', icon: '🤝', bg: '#EFF6FF', group: 'Growth' },
  { key: 'students', label: 'Students', icon: '🎓', bg: '#EFF6FF', group: 'Department' },
  { key: 'staff', label: 'Staff', icon: '👨‍🏫', bg: '#ECFDF5', group: 'Department' },
  { key: 'subjects', label: 'Subjects', icon: '📚', bg: '#F5F3FF', group: 'Academic' },
  { key: 'faculty-allocation', label: 'Faculty Allocation', icon: '🔗', bg: '#EFF6FF', group: 'Academic' },
  { key: 'assignments', label: 'Assignments', icon: '📝', bg: '#FEF3C7', group: 'Academic' },
  { key: 'attendance', label: 'Student Attendance', icon: '✅', bg: '#DCFCE7', group: 'Academic' },
  { key: 'timetable', label: 'Class Timetable', icon: '🗓️', bg: '#ECFEFF', group: 'Academic' },
  { key: 'substitution', label: 'Faculty Substitution', icon: '🔄', bg: '#F3E8FF', group: 'Academic' },
  { key: 'exams', label: 'Exam Duty Center', icon: '🧾', bg: '#FEE2E2', group: 'Academic' },
  { key: 'promotion', label: 'Student Promotion', icon: '⬆️', bg: '#E0F2FE', group: 'Academic' },
  { key: 'results', label: 'Results', icon: '🏆', bg: '#FEF2F2', group: 'Academic' },
  { key: 'placement', label: 'Placement', icon: '💼', bg: '#EFF6FF', group: 'Resources' },
  { key: 'library', label: 'Library', icon: '🏛️', bg: '#F5F3FF', group: 'Resources' },
  { key: 'leaves', label: 'Leave Approvals', icon: '📋', bg: '#FFFBEB', group: 'Communication' },
  { key: 'announcements', label: 'Announcements', icon: '📢', bg: '#ECFDF5', group: 'Communication' },
  { key: 'parcels', label: 'Gate Deliveries', icon: '📦', bg: '#FFF7ED', group: 'Communication' },
  { key: 'support', label: 'Support Center', icon: '🛟', bg: '#F1F5F9', group: 'Communication' },
  { key: 'reports', label: 'Reports', icon: '📈', bg: '#EFF6FF', group: 'Admin' },
  { key: 'payroll', label: 'Payroll', icon: '💰', bg: '#ECFDF5', group: 'Admin' },
  { key: 'settings', label: 'Settings', icon: '⚙️', bg: '#F1F5F9', group: 'Admin' },
];

export default function HodDashboard({ user, onLogout }: Props) {
  const [activeTab, setActiveTab] = useState<HodTab>('home');
  const [activeModule, setActiveModule] = useState<HodModuleKey>('dashboard');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [apiError, setApiError] = useState<string | null>(null);

  const [students, setStudents] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [timetable, setTimetable] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [marks, setMarks] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [placementApps, setPlacementApps] = useState<any[]>([]);
  const [placementInterviews, setPlacementInterviews] = useState<any[]>([]);
  const [placementSelections, setPlacementSelections] = useState<any[]>([]);
  const [books, setBooks] = useState<any[]>([]);
  const [libTransactions, setLibTransactions] = useState<any[]>([]);
  const [myLibTransactions, setMyLibTransactions] = useState<any[]>([]);
  const [libReturnRequests, setLibReturnRequests] = useState<any[]>([]);
  const [parcels, setParcels] = useState<any[]>([]);
  const [substitutions, setSubstitutions] = useState<any[]>([]);
  const [salaries, setSalaries] = useState<any[]>([]);
  const [referrals, setReferrals] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);

  const [announceModal, setAnnounceModal] = useState(false);
  const [announceTitle, setAnnounceTitle] = useState('');
  const [announceMsg, setAnnounceMsg] = useState('');
  const [announceTarget, setAnnounceTarget] = useState<'All Roles' | 'Students Only' | 'Faculty Staff Only'>('All Roles');
  const [announceAuthor, setAnnounceAuthor] = useState(`${user.department || 'Department'} HOD Office`);

  const [leaveModal, setLeaveModal] = useState(false);
  const [leaveForm, setLeaveForm] = useState({ type: 'Casual Leave (CL)', startDate: '', endDate: '', reason: '' });
  const [datePickerTarget, setDatePickerTarget] = useState<'startDate' | 'endDate' | null>(null);
  const [calMonth, setCalMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [subjectModal, setSubjectModal] = useState(false);
  const [subjectForm, setSubjectForm] = useState({ name: '', code: '', semester: '1', credits: '3' });

  const [assignModal, setAssignModal] = useState(false);
  const [assignForm, setAssignForm] = useState({ title: '', subject: '', dueDate: '', description: '' });

  const [subModal, setSubModal] = useState(false);
  const [subForm, setSubForm] = useState({ originalFaculty: '', substituteFaculty: '', subject: '', date: '' });

  const [supportModal, setSupportModal] = useState(false);
  const [supportForm, setSupportForm] = useState({ subject: '', category: 'Faculty Support', priority: 'Medium', description: '' });

  const [referralModal, setReferralModal] = useState(false);
  const [referralForm, setReferralForm] = useState({ name: '', phone: '', email: '', notes: '' });

  const [timetableModal, setTimetableModal] = useState(false);
  const [ttDayFilter, setTtDayFilter] = useState<string>('All');
  const [ttForm, setTtForm] = useState({ day: 'Monday', time: '09:00 AM - 10:00 AM', subject: '', subjectId: '', faculty: '', staffId: '', semester: 'Sem 1', section: 'A' });
  const [examModal, setExamModal] = useState(false);
  const [examForm, setExamForm] = useState({ title: 'Internal Assessment 1 (IA-1)', subject: '', date: '', time: '10:00 AM - 12:00 PM', room: '', maxMarks: '100', invigilatorName: '' });
  const [marksModal, setMarksModal] = useState(false);
  const [marksForm, setMarksForm] = useState({ studentName: '', subject: '', totalMarks: '', examType: 'Internal' });
  const [placementModal, setPlacementModal] = useState(false);
  const [placeForm, setPlaceForm] = useState({ company: '', role: '', package: '' });

  const [allocations, setAllocations] = useState<any[]>([]);
  const [studentModal, setStudentModal] = useState(false);
  const [studentForm, setStudentForm] = useState({ name: '', rollNo: '', email: '', phone: '', sem: 'Sem 1', section: 'A', academicYear: '2026-27', password: '' });
  const [staffModal, setStaffModal] = useState(false);
  const [staffForm, setStaffForm] = useState({ name: '', id: '', email: '', phone: '', designation: 'Assistant Prof.', qualification: '', password: '' });
  const [allocModal, setAllocModal] = useState(false);
  const [allocForm, setAllocForm] = useState({ staffId: '', staffName: '', subjectId: '', subjectName: '', semester: 'Sem 1', section: 'A', academicYear: '2026-27' });

  const [placeTab, setPlaceTab] = useState<'drives' | 'roster' | 'applied' | 'interviews' | 'progression'>('drives');
  const [libTab, setLibTab] = useState<'dept_catalog' | 'all_catalog' | 'my_borrowed' | 'student_circ' | 'staff_circ' | 'requests' | 'return_requests' | 'student_roster'>('dept_catalog');
  const [resultsSemFilter, setResultsSemFilter] = useState<string>('All');
  const [supportStatusFilter, setSupportStatusFilter] = useState<string>('All');
  const [assignStatusFilter, setAssignStatusFilter] = useState<string>('All');
  const [leaveTabFilter, setLeaveTabFilter] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('All');
  const [parcelTypeFilter, setParcelTypeFilter] = useState<'All' | 'Delivery' | 'Parcel'>('All');
  const [parcelStatusFilter, setParcelStatusFilter] = useState<'All' | 'Pending Collection' | 'Collected'>('All');
  const [collectingParcelId, setCollectingParcelId] = useState<string | null>(null);
  const [viewingAssignment, setViewingAssignment] = useState<any>(null);
  const [assignSubs, setAssignSubs] = useState<any[]>([]);
  const [assignSubsLoading, setAssignSubsLoading] = useState(false);

  const openAssignmentSubmissions = async (assignment: any) => {
    setViewingAssignment(assignment);
    setAssignSubs([]);
    setAssignSubsLoading(true);
    try {
      const id = assignment._id || assignment.id;
      const d = await apiFetch(`/assignments/${id}/submissions`);
      const arr = Array.isArray(d) ? d : (Array.isArray(d?.data) ? d.data : (Array.isArray(d?.submissions) ? d.submissions : []));
      setAssignSubs(arr);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to load submissions.');
    } finally {
      setAssignSubsLoading(false);
    }
  };

  const initials = useMemo(() => {
    const parts = (user.name || 'HD').trim().split(/\s+/);
    return parts.map((p) => p[0]).join('').slice(0, 2).toUpperCase();
  }, [user.name]);

  const apiFetch = useCallback(async (path: string, options: RequestInit = {}) => {
    const cleanPath = path.replace(/^\/+/, '');
    const res = await fetchWithFailover(cleanPath, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user.token}`,
        ...(user.collegeId || user.tenantId ? { 'x-tenant-id': String(user.collegeId || user.tenantId), 'x-college-id': String(user.collegeId || user.tenantId) } : {}),
        ...(options.headers || {}),
      },
    });
    const text = await res.text();
    let data: any = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = null; }
    if (!res.ok) throw new Error(data?.message || `Request failed (${res.status})`);
    return data;
  }, [user.token]);

  const loadAll = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const extractArray = (d: any): any[] => {
        if (Array.isArray(d)) return d;
        if (!d || typeof d !== 'object') return [];
        for (const k of ['data', 'notifications', 'students', 'staff', 'subjects', 'leaves', 'announcements', 'assignments', 'timetable', 'exams', 'marks', 'jobs', 'books', 'parcels', 'substitutions', 'salaries', 'records']) {
          if (Array.isArray(d[k])) return d[k];
        }
        return [];
      };
      const safeGet = async (p: string) => {
        try {
          const d = await apiFetch(p);
          return extractArray(d);
        } catch (err: any) {
          console.warn(`[HodDashboard] ${p} failed:`, err?.message);
          if (!String(err?.message || '').includes('(404)')) {
            setApiError((prev) => prev || `${p}: ${err?.message || 'Failed'}`);
          }
          return [];
        }
      };
      setApiError(null);

      const [st, attLogs, sf, sub, lv, ann, asg, tt, ex, mk, jb, pApps, pInts, pSels, bk, libTx, myLibTx, libRetReqs, pr, subs, sal, alloc, sup] = await Promise.all([
        safeGet('/students'), safeGet('/attendance'), safeGet('/staff'), safeGet('/subjects'), safeGet('/leaves'),
        safeGet('/notifications?category=announcement'), safeGet('/assignments'), safeGet('/timetable'), safeGet('/exams'),
        safeGet('/marks'), safeGet('/placement/jobs'), safeGet('/placement/applications'),
        safeGet('/placement/interviews'), safeGet('/placement/selections'),
        safeGet('/library/books'), safeGet('/library/transactions'), safeGet('/library/my-transactions'),
        safeGet('/library/return-requests'),
        safeGet('/parcels?my=true'), safeGet('/substitutions'), safeGet('/salaries/my'), safeGet('/faculty-allocation'),
        safeGet('/hod-support'),
      ]);

      const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
      const dept = norm(user.department || '');
      const matchDept = (item: any) => {
        if (!dept) return true;
        const d = norm(String(item.department || item.dept || ''));
        return !d || d.includes(dept) || dept.includes(d);
      };

      const filterByDeptOrAll = (arr: any[]) => {
        const matched = arr.filter(matchDept);
        return matched.length > 0 ? matched : arr;
      };

      // Compute real-time attendance percentage matching web AttendanceManagement.jsx (grouped by date per student)
      const dailyLogByStudentKey: Record<string, Record<string, string>> = {};
      attLogs.forEach((r: any) => {
        const rawDate = r.attendanceDate || r.date || r.createdAt;
        if (!rawDate) return;
        const dObj = new Date(rawDate);
        if (isNaN(dObj.getTime())) return;
        const dateKey = dObj.toISOString().slice(0, 10);
        const stVal = String(r.status || '').toLowerCase();
        if (!stVal) return;
        const keys = [r.studentId, r.registerNo, r.rollNo, r.studentName]
          .filter(Boolean)
          .map((k: any) => String(k).trim().toLowerCase());
        keys.forEach((k: string) => {
          if (!dailyLogByStudentKey[k]) dailyLogByStudentKey[k] = {};
          dailyLogByStudentKey[k][dateKey] = stVal;
        });
      });

      const enrichedStudents = filterByDeptOrAll(st).map((s: any) => {
        const candidateKeys = [s.id, s._id, s.rollNo, s.registerNo, s.referenceId, s.name]
          .filter(Boolean)
          .map((k: any) => String(k).trim().toLowerCase());
        const mergedDates: Record<string, string> = {};
        candidateKeys.forEach((k: string) => {
          const logs = dailyLogByStudentKey[k];
          if (logs) {
            Object.entries(logs).forEach(([dk, val]) => {
              mergedDates[dk] = val;
            });
          }
        });
        let present = 0;
        let absent = 0;
        Object.values(mergedDates).forEach((val) => {
          if (val === 'present') present++;
          else if (val === 'absent') absent++;
        });
        const total = present + absent;
        const computedPct = total > 0 ? Math.round((present / total) * 100) : Number(s.attendance ?? 0);
        return {
          ...s,
          attendance: computedPct,
          presentDays: present,
          absentDays: absent,
        };
      });

      setStudents(enrichedStudents);
      setStaff(filterByDeptOrAll(sf));
      setSubjects(filterByDeptOrAll(sub));
      setLeaves(lv);
      setAnnouncements(ann);
      setAssignments(asg.filter(matchDept));
      setTimetable(tt.filter(matchDept));
      setExams(ex);
      setMarks(mk);
      setJobs(jb);
      setPlacementApps(pApps);
      setPlacementInterviews(pInts);
      setPlacementSelections(pSels);
      setBooks(bk);
      setLibTransactions(libTx);
      setMyLibTransactions(myLibTx);
      setLibReturnRequests(libRetReqs);
      setParcels(pr);
      setSubstitutions(subs);
      setSalaries(sal);
      setAllocations(alloc);
      setTickets(sup);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiFetch, user.department]);

  useEffect(() => { loadAll(false); }, [loadAll]);
  useMobileAutoSync(() => loadAll(true), 15000);

  const handleLeaveAction = async (id: string, action: 'approve' | 'reject') => {
    try {
      await apiFetch(`/leaves/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          action,
          status: action === 'approve' ? 'HOD Approved – Pending Admin Approval' : 'Rejected',
          remarks: `${action === 'approve' ? 'Approved' : 'Rejected'} by HOD ${user.name}`,
        }),
      });
      Alert.alert('Success', `Leave request ${action === 'approve' ? 'approved' : 'rejected'}.`);
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to update leave request.');
    }
  };

  const handleCreateAnnouncement = async () => {
    if (!announceTitle.trim() || !announceMsg.trim()) {
      Alert.alert('Validation', 'Notice title and message are required.');
      return;
    }
    const targetRole = announceTarget === 'Students Only' ? 'Student' : announceTarget === 'Faculty Staff Only' ? 'Staff' : 'All';
    const targetRoles = targetRole === 'All' ? ['All', 'Student', 'Staff', 'HOD'] : [targetRole, 'HOD'];
    try {
      await apiFetch('/notifications', {
        method: 'POST',
        body: JSON.stringify({
          title: announceTitle.trim(),
          message: announceMsg.trim(),
          department: user.department || 'All',
          targetRole,
          targetRoles,
          receiverRole: targetRole,
          category: 'announcement',
          author: announceAuthor.trim() || `${user.department || 'Department'} HOD Office`,
        }),
      });
      setAnnounceModal(false);
      setAnnounceTitle('');
      setAnnounceMsg('');
      setAnnounceTarget('All Roles');
      Alert.alert('Success', 'Department notice published.');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to publish notice.');
    }
  };

  const handleApplyLeave = async () => {
    if (!leaveForm.startDate.trim() || !leaveForm.endDate.trim() || !leaveForm.reason.trim()) {
      Alert.alert('Validation', 'Start date, end date, and reason are required.');
      return;
    }
    try {
      await apiFetch('/leaves', {
        method: 'POST',
        body: JSON.stringify({
          staffName: user.name,
          role: 'HOD',
          department: user.department || 'General',
          leaveType: leaveForm.type,
          startDate: leaveForm.startDate.trim(),
          endDate: leaveForm.endDate.trim(),
          reason: leaveForm.reason.trim(),
          status: 'Pending',
        }),
      });
      setLeaveModal(false);
      setLeaveForm({ type: 'Casual Leave (CL)', startDate: '', endDate: '', reason: '' });
      Alert.alert('Success', 'Leave application submitted.');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to apply for leave.');
    }
  };

  const handleAddSubject = async () => {
    if (!subjectForm.name.trim() || !subjectForm.code.trim()) {
      Alert.alert('Validation', 'Subject name and code are required.');
      return;
    }
    try {
      await apiFetch('/subjects', {
        method: 'POST',
        body: JSON.stringify({
          subjectName: subjectForm.name.trim(),
          subjectCode: subjectForm.code.trim().toUpperCase(),
          name: subjectForm.name.trim(),
          code: subjectForm.code.trim().toUpperCase(),
          semester: subjectForm.semester.trim() || '1',
          credits: Number(subjectForm.credits) || 3,
          department: user.department || 'General',
        }),
      });
      setSubjectModal(false);
      setSubjectForm({ name: '', code: '', semester: '1', credits: '3' });
      Alert.alert('Success', 'Subject added.');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to add subject.');
    }
  };

  const handleAddAssignment = async () => {
    if (!assignForm.title.trim() || !assignForm.subject.trim()) {
      Alert.alert('Validation', 'Title and subject are required.');
      return;
    }
    try {
      await apiFetch('/assignments', {
        method: 'POST',
        body: JSON.stringify({
          title: assignForm.title.trim(),
          subject: assignForm.subject.trim(),
          dueDate: assignForm.dueDate.trim(),
          description: assignForm.description.trim(),
          department: user.department || 'General',
        }),
      });
      setAssignModal(false);
      setAssignForm({ title: '', subject: '', dueDate: '', description: '' });
      Alert.alert('Success', 'Assignment created.');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to create assignment.');
    }
  };

  const handleAddSubstitution = async () => {
    if (!subForm.originalFaculty.trim() || !subForm.substituteFaculty.trim() || !subForm.subject.trim()) {
      Alert.alert('Validation', 'Original faculty, substitute faculty, and subject are required.');
      return;
    }
    try {
      await apiFetch('/substitutions', {
        method: 'POST',
        body: JSON.stringify({
          originalFaculty: subForm.originalFaculty.trim(),
          substituteFaculty: subForm.substituteFaculty.trim(),
          subject: subForm.subject.trim(),
          date: subForm.date.trim() || new Date().toISOString().split('T')[0],
          department: user.department || 'General',
        }),
      });
      setSubModal(false);
      setSubForm({ originalFaculty: '', substituteFaculty: '', subject: '', date: '' });
      Alert.alert('Success', 'Faculty substitution assigned.');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to assign substitution.');
    }
  };

  const handleAddSupport = async () => {
    if (!supportForm.subject.trim() || !supportForm.description.trim()) {
      Alert.alert('Validation', 'Subject and description are required.');
      return;
    }
    try {
      await apiFetch('/hod-support', {
        method: 'POST',
        body: JSON.stringify({
          hodName: user.name || 'HOD',
          department: user.department || 'General',
          requestType: supportForm.category.trim() || 'Faculty Support',
          subType: supportForm.subject.trim(),
          description: supportForm.description.trim(),
          priority: supportForm.priority || 'Medium',
          status: 'Submitted',
          collegeId: user.collegeId || user.tenantId || undefined,
        }),
      });
      setSupportModal(false);
      setSupportForm({ subject: '', category: 'Faculty Support', priority: 'Medium', description: '' });
      Alert.alert('Success', 'Support ticket submitted.');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to submit ticket.');
    }
  };

  const handleAddReferral = async () => {
    if (!referralForm.name.trim() || !referralForm.phone.trim()) {
      Alert.alert('Validation', 'Name and phone are required.');
      return;
    }
    try {
      await apiFetch('/referrals', {
        method: 'POST',
        body: JSON.stringify({
          name: referralForm.name.trim(),
          phone: referralForm.phone.trim(),
          email: referralForm.email.trim(),
          notes: referralForm.notes.trim(),
          referredBy: user.name,
        }),
      });
      setReferralModal(false);
      setReferralForm({ name: '', phone: '', email: '', notes: '' });
      Alert.alert('Success', 'Referral submitted.');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to submit referral.');
    }
  };

  const handleMarkAttendance = async (student: any, status: 'Present' | 'Absent') => {
    try {
      const today = new Date().toISOString().split('T')[0];
      await apiFetch('/attendance', {
        method: 'POST',
        body: JSON.stringify({
          studentId: student._id || student.id || student.rollNo,
          studentName: student.name,
          department: user.department || 'General',
          date: today,
          status,
        }),
      });
      Alert.alert('Saved', `${student.name} marked ${status} for ${today}.`);
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to mark attendance.');
    }
  };

  const handlePromoteStudent = async (student: any) => {
    const currentSem = String(student.sem || student.semester || 'Sem 1');
    const num = parseInt(currentSem.replace(/[^0-9]/g, ''), 10) || 1;
    const nextSem = `Sem ${Math.min(num + 1, 8)}`;
    try {
      await apiFetch(`/students/${student._id}`, {
        method: 'PUT',
        body: JSON.stringify({ sem: nextSem, semester: nextSem }),
      });
      Alert.alert('Promoted', `${student.name} promoted to ${nextSem}.`);
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to promote student.');
    }
  };

  const handleAddTimetable = async () => {
    if (!ttForm.subject.trim() || !ttForm.day.trim()) {
      Alert.alert('Validation', 'Day and subject are required.');
      return;
    }
    try {
      await apiFetch('/timetable', {
        method: 'POST',
        body: JSON.stringify({
          day: ttForm.day.trim(),
          time: ttForm.time.trim(),
          subject: ttForm.subject.trim(),
          subjectName: ttForm.subject.trim(),
          subjectId: ttForm.subjectId || undefined,
          faculty: ttForm.faculty.trim(),
          staffName: ttForm.faculty.trim(),
          staffId: ttForm.staffId || undefined,
          semester: ttForm.semester.trim() || 'Sem 1',
          section: ttForm.section.trim() || 'A',
          department: user.department || 'General',
        }),
      });
      setTimetableModal(false);
      setTtForm({ day: 'Monday', time: '09:00 AM - 10:00 AM', subject: '', subjectId: '', faculty: '', staffId: '', semester: 'Sem 1', section: 'A' });
      Alert.alert('Success', 'Timetable slot added.');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to add timetable slot.');
    }
  };

  const handleAddExam = async () => {
    if (!examForm.title.trim() || !examForm.date.trim()) {
      Alert.alert('Validation', 'Exam title and date are required.');
      return;
    }
    try {
      await apiFetch('/exams', {
        method: 'POST',
        body: JSON.stringify({
          title: examForm.title.trim(),
          name: examForm.title.trim(),
          examName: examForm.title.trim(),
          subject: examForm.subject.trim(),
          date: examForm.date.trim(),
          time: examForm.time.trim() || '10:00 AM - 12:00 PM',
          room: examForm.room.trim(),
          maxMarks: Number(examForm.maxMarks) || 100,
          invigilatorName: examForm.invigilatorName.trim(),
          invigilator: examForm.invigilatorName.trim(),
          dept: user.department || 'General',
          department: user.department || 'General',
        }),
      });
      setExamModal(false);
      setExamForm({ title: 'Internal Assessment 1 (IA-1)', subject: '', date: '', time: '10:00 AM - 12:00 PM', room: '', maxMarks: '100', invigilatorName: '' });
      Alert.alert('Success', 'Exam schedule added.');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to add exam.');
    }
  };

  const handleAddMarks = async () => {
    if (!marksForm.studentName.trim() || !marksForm.subject.trim() || !marksForm.totalMarks.trim()) {
      Alert.alert('Validation', 'Student name, subject, and marks are required.');
      return;
    }
    try {
      await apiFetch('/marks', {
        method: 'POST',
        body: JSON.stringify({
          studentName: marksForm.studentName.trim(),
          subject: marksForm.subject.trim(),
          totalMarks: Number(marksForm.totalMarks) || 0,
          examType: marksForm.examType.trim() || 'Internal',
          department: user.department || 'General',
        }),
      });
      setMarksModal(false);
      setMarksForm({ studentName: '', subject: '', totalMarks: '', examType: 'Internal' });
      Alert.alert('Success', 'Marks saved.');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to save marks.');
    }
  };

  const handleAddPlacement = async () => {
    if (!placeForm.company.trim() || !placeForm.role.trim()) {
      Alert.alert('Validation', 'Company and role are required.');
      return;
    }
    try {
      await apiFetch('/placement/jobs', {
        method: 'POST',
        body: JSON.stringify({
          company: placeForm.company.trim(),
          role: placeForm.role.trim(),
          package: placeForm.package.trim(),
          department: user.department || 'General',
        }),
      });
      setPlacementModal(false);
      setPlaceForm({ company: '', role: '', package: '' });
      Alert.alert('Success', 'Placement drive added.');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to add placement drive.');
    }
  };

  const handleCollectParcel = async (id: string) => {
    try {
      await apiFetch(`/parcels/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'Collected' }),
      });
      Alert.alert('Updated', 'Parcel marked as Collected.');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to update parcel.');
    }
  };

  const handleRequestBook = async (book: any) => {
    try {
      await apiFetch('/library/request', {
        method: 'POST',
        body: JSON.stringify({
          bookId: book._id || book.id,
          title: book.title,
          department: user.department || 'General',
        }),
      });
      Alert.alert('Requested', `Book request submitted for "${book.title}".`);
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to request book.');
    }
  };

  const handleAddStudent = async () => {
    if (!studentForm.name.trim() || !studentForm.rollNo.trim() || !studentForm.email.trim()) {
      Alert.alert('Validation', 'Student Name, Roll/Admission No, and Email are required.');
      return;
    }
    if (studentForm.phone.trim() && !/^[6-9]\d{9}$/.test(studentForm.phone.trim())) {
      Alert.alert('Validation', 'Phone number must be 10 digits starting with 6-9.');
      return;
    }
    try {
      await apiFetch('/students', {
        method: 'POST',
        body: JSON.stringify({
          name: studentForm.name.trim(),
          rollNo: studentForm.rollNo.trim().toUpperCase(),
          id: studentForm.rollNo.trim().toUpperCase(),
          email: studentForm.email.trim().toLowerCase(),
          phone: studentForm.phone.trim(),
          dept: user.department || 'General',
          department: user.department || 'General',
          sem: studentForm.sem.trim() || 'Sem 1',
          semester: studentForm.sem.trim() || 'Sem 1',
          section: studentForm.section.trim() || 'A',
          academicYear: studentForm.academicYear.trim() || '2026-27',
          password: studentForm.password.trim() || '123456',
          status: 'Active',
        }),
      });
      setStudentModal(false);
      setStudentForm({ name: '', rollNo: '', email: '', phone: '', sem: 'Sem 1', section: 'A', academicYear: '2026-27', password: '' });
      Alert.alert('Success', 'Student added and synced.');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to add student.');
    }
  };

  const handleAddStaff = async () => {
    if (!staffForm.name.trim() || !staffForm.email.trim()) {
      Alert.alert('Validation', 'Staff Name and Email are required.');
      return;
    }
    if (staffForm.phone.trim() && !/^[6-9]\d{9}$/.test(staffForm.phone.trim())) {
      Alert.alert('Validation', 'Phone number must be 10 digits starting with 6-9.');
      return;
    }
    try {
      await apiFetch('/staff', {
        method: 'POST',
        body: JSON.stringify({
          name: staffForm.name.trim(),
          id: staffForm.id.trim() || `STF${Date.now().toString().slice(-5)}`,
          email: staffForm.email.trim().toLowerCase(),
          phone: staffForm.phone.trim(),
          dept: user.department || 'General',
          department: user.department || 'General',
          designation: staffForm.designation.trim() || 'Assistant Prof.',
          qualification: staffForm.qualification.trim(),
          password: staffForm.password.trim() || '123456',
          status: 'Active',
        }),
      });
      setStaffModal(false);
      setStaffForm({ name: '', id: '', email: '', phone: '', designation: 'Assistant Prof.', qualification: '', password: '' });
      Alert.alert('Success', 'Staff member added and synced.');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to add staff.');
    }
  };

  const handleAddAllocation = async () => {
    if (!allocForm.staffId || !allocForm.subjectId) {
      Alert.alert('Validation', 'Please select both a Faculty member and a Subject.');
      return;
    }
    try {
      await apiFetch('/faculty-allocation', {
        method: 'POST',
        body: JSON.stringify({
          staffId: allocForm.staffId,
          staffName: allocForm.staffName,
          subjectId: allocForm.subjectId,
          subjectName: allocForm.subjectName,
          department: user.department || 'General',
          semester: allocForm.semester.trim() || 'Sem 1',
          section: allocForm.section.trim() || 'A',
          academicYear: allocForm.academicYear.trim() || '2026-27',
        }),
      });
      setAllocModal(false);
      setAllocForm({ staffId: '', staffName: '', subjectId: '', subjectName: '', semester: 'Sem 1', section: 'A', academicYear: '2026-27' });
      Alert.alert('Success', 'Faculty allocation saved.');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to save faculty allocation.');
    }
  };

  const pendingLeavesCount = leaves.filter((l) => String(l.status || '').toLowerCase().includes('pending')).length;
  const q = search.trim().toLowerCase();

  const openModule = (key: HodModuleKey) => {
    setActiveModule(key);
    setSearch('');
    setActiveTab('modules');
  };

  const renderEmpty = (msg: string) => (
    <View style={styles.whiteCard}>
      <Text style={styles.emptyText}>{msg}</Text>
    </View>
  );

  const renderModuleBody = () => {
    if (loading) {
      return (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.mutedText}>Loading {user.department || 'Department'} records...</Text>
        </View>
      );
    }

    switch (activeModule) {
      case 'students': {
        const list = students.filter((s) => !q || (s.name || '').toLowerCase().includes(q) || (s.id || s.rollNo || '').toLowerCase().includes(q));
        return (
          <View style={{ gap: 10 }}>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setStudentModal(true)}>
              <Text style={styles.whiteBtnText}>+ Add Student</Text>
            </TouchableOpacity>
            {list.length === 0 ? renderEmpty('No students found.') : list.map((s, idx) => (
              <View key={s._id || idx} style={styles.whiteCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.itemTitle}>{s.name}</Text>
                  <Text style={styles.pillBlue}>{s.id || s.rollNo || 'ID'}</Text>
                </View>
                <Text style={styles.mutedText}>{s.dept || s.department || user.department} • {s.sem || s.semester || 'Sem 1'} • Attendance: {s.attendance ?? 0}%</Text>
              </View>
            ))}
          </View>
        );
      }
      case 'promotion': {
        const list = students.filter((s) => !q || (s.name || '').toLowerCase().includes(q) || (s.id || s.rollNo || '').toLowerCase().includes(q));
        return list.length === 0 ? renderEmpty('No students eligible for promotion.') : list.map((s, idx) => (
          <View key={s._id || idx} style={styles.whiteCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.itemTitle}>{s.name}</Text>
              <Text style={styles.pillBlue}>{s.sem || s.semester || 'Sem 1'}</Text>
            </View>
            <Text style={styles.mutedText}>{s.id || s.rollNo || 'ID'} • {s.dept || s.department || user.department}</Text>
            {s._id && (
              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.approveBtn} onPress={() => handlePromoteStudent(s)}>
                  <Text style={styles.whiteBtnText}>Promote to Next Sem</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ));
      }
      case 'staff': {
        const list = staff.filter((s) => !q || (s.name || '').toLowerCase().includes(q));
        return (
          <View style={{ gap: 10 }}>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setStaffModal(true)}>
              <Text style={styles.whiteBtnText}>+ Add Staff</Text>
            </TouchableOpacity>
            {list.length === 0 ? renderEmpty('No staff found.') : list.map((s, idx) => (
              <View key={s._id || idx} style={styles.whiteCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.itemTitle}>{s.name}</Text>
                  <Text style={styles.pillGreen}>{s.designation || s.role || 'Faculty'}</Text>
                </View>
                <Text style={styles.mutedText}>{s.email || '—'} • {s.phone || '—'}</Text>
              </View>
            ))}
          </View>
        );
      }
      case 'faculty-allocation': {
        const list = allocations.filter((a) => !q || (a.staffName || '').toLowerCase().includes(q) || (a.subjectName || '').toLowerCase().includes(q));
        return (
          <View style={{ gap: 10 }}>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setAllocModal(true)}>
              <Text style={styles.whiteBtnText}>+ Add Faculty Allocation</Text>
            </TouchableOpacity>
            {list.length === 0 ? renderEmpty('No faculty allocations found.') : list.map((a, idx) => (
              <View key={a._id || idx} style={styles.whiteCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.itemTitle}>{a.staffName || a.staff?.name || 'Faculty'}</Text>
                  <Text style={styles.pillBlue}>{a.semester || 'Sem 1'} • Sec {a.section || 'A'}</Text>
                </View>
                <Text style={styles.mutedText}>Subject: {a.subjectName || a.subject?.name || '—'} • {a.academicYear || '2026-27'}</Text>
              </View>
            ))}
          </View>
        );
      }
      case 'subjects': {
        const list = subjects.filter((s) => !q || (s.name || s.subjectName || '').toLowerCase().includes(q));
        return (
          <View style={{ gap: 10 }}>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setSubjectModal(true)}>
              <Text style={styles.whiteBtnText}>+ Add Subject</Text>
            </TouchableOpacity>
            {list.length === 0 ? renderEmpty('No subjects found.') : list.map((s, idx) => (
              <View key={s._id || idx} style={styles.whiteCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.itemTitle}>{s.name || s.subjectName}</Text>
                  <Text style={styles.pillBlue}>{s.code || s.subjectCode || 'SUB'}</Text>
                </View>
                <Text style={styles.mutedText}>Semester: {s.semester || s.sem || '—'} • Credits: {s.credits || 3}</Text>
              </View>
            ))}
          </View>
        );
      }
      case 'leaves': {
        const list = leaves.filter((l) => !q || (l.staffName || l.name || '').toLowerCase().includes(q));
        return (
          <View style={{ gap: 10 }}>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setLeaveModal(true)}>
              <Text style={styles.whiteBtnText}>+ Apply for HOD Leave</Text>
            </TouchableOpacity>
            {list.length === 0 ? renderEmpty('No leave requests found.') : list.map((l, idx) => {
              const st = String(l.status || 'Pending');
              const isPending = !['Approved', 'Rejected', 'Cancelled', 'HOD Approved – Pending Admin Approval'].includes(st);
              return (
                <View key={l._id || idx} style={styles.whiteCard}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.itemTitle}>{l.staffName || l.name}</Text>
                    <Text style={st === 'Approved' ? styles.pillGreen : st === 'Rejected' ? styles.pillRed : styles.pillAmber}>{st}</Text>
                  </View>
                  <Text style={styles.mutedText}>{l.role || 'Staff'} • {l.leaveType || l.type} • {l.startDate} → {l.endDate}</Text>
                  <Text style={styles.bodyText}>{l.reason || l.description}</Text>
                  {isPending && l._id && (
                    <View style={styles.actionRow}>
                      <TouchableOpacity style={styles.approveBtn} onPress={() => handleLeaveAction(l._id, 'approve')}>
                        <Text style={styles.whiteBtnText}>Approve</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.rejectBtn} onPress={() => handleLeaveAction(l._id, 'reject')}>
                        <Text style={styles.rejectBtnText}>Reject</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        );
      }
      case 'announcements':
        return (
          <View style={{ gap: 10 }}>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setAnnounceModal(true)}>
              <Text style={styles.whiteBtnText}>+ Post Announcement</Text>
            </TouchableOpacity>
            {announcements.length === 0 ? renderEmpty('No announcements found.') : announcements.map((a, idx) => (
              <View key={a._id || idx} style={styles.whiteCard}>
                <Text style={styles.itemTitle}>{a.title}</Text>
                <Text style={styles.bodyText}>{a.message || a.description}</Text>
              </View>
            ))}
          </View>
        );
      case 'assignments': {
        const now = new Date();
        const isOverdue = (a: any) => a.dueDate && new Date(a.dueDate) < now;
        const getSubCount = (a: any) => Number(a.submissionsCount ?? a.submissionCount ?? (Array.isArray(a.submissions) ? a.submissions.length : 0));
        const totalSubmissions = assignments.reduce((sum, a) => sum + getSubCount(a), 0);
        const overdueCount = assignments.filter(isOverdue).length;
        const facultySet = new Set(assignments.map((a) => a.faculty || a.facultyName || a.staffName || a.createdByName || a.teacherName).filter(Boolean));

        const filteredAssignments = assignments.filter((a) => {
          const over = isOverdue(a);
          const matchStatus = assignStatusFilter === 'All' || (assignStatusFilter === 'Overdue' ? over : !over);
          const matchQ = !q || `${a.title || ''} ${a.subject || ''} ${a.description || ''} ${a.facultyName || a.staffName || ''}`.toLowerCase().includes(q);
          return matchStatus && matchQ;
        });

        return (
          <View style={{ gap: 10 }}>
            <View style={styles.whiteCard}>
              <View style={styles.statBar}>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#2563EB' }]}>{assignments.length}</Text>
                  <Text style={styles.statLbl}>ACTIVE TASKS</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#059669' }]}>{totalSubmissions}</Text>
                  <Text style={styles.statLbl}>SUBMISSIONS</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#DC2626' }]}>{overdueCount}</Text>
                  <Text style={styles.statLbl}>OVERDUE</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#7C3AED' }]}>{facultySet.size || (assignments.length > 0 ? 1 : 0)}</Text>
                  <Text style={styles.statLbl}>FACULTY</Text>
                </View>
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 6 }}>
              {['All', 'Active', 'Overdue'].map((st) => {
                const active = assignStatusFilter === st;
                return (
                  <TouchableOpacity
                    key={st}
                    style={[styles.pillBlue, { flex: 1, alignItems: 'center', paddingVertical: 7, backgroundColor: active ? '#2563EB' : '#FFFFFF', borderWidth: 1, borderColor: active ? '#2563EB' : '#E2E8F0' }]}
                    onPress={() => setAssignStatusFilter(st)}
                  >
                    <Text style={{ color: active ? '#FFFFFF' : '#334155', fontSize: 12, fontWeight: '700' }}>{st}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {filteredAssignments.length === 0 ? renderEmpty('No assignments found.') : filteredAssignments.map((a, idx) => {
              const over = isOverdue(a);
              const subCount = getSubCount(a);
              const dueLabel = a.dueDate ? new Date(a.dueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
              return (
                <View key={a._id || idx} style={styles.whiteCard}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.pillBlue}>{a.class || a.semester || a.sem || 'Semester 1'}</Text>
                    <Text style={over ? styles.pillRed : styles.pillGreen}>{over ? 'Overdue' : 'Active'}</Text>
                  </View>
                  <Text style={styles.itemTitle}>{a.title}</Text>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#2563EB' }}>📖 {a.subject || 'Subject'}</Text>
                  {!!a.description && <Text style={styles.bodyText}>{a.description}</Text>}
                  <View style={[styles.rowBetween, { marginTop: 4, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#F1F5F9' }]}>
                    <Text style={styles.mutedText}>📅 Due: {dueLabel}</Text>
                    <TouchableOpacity
                      style={[styles.pillBlue, { paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: '#BFDBFE' }]}
                      onPress={() => openAssignmentSubmissions(a)}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#1D4ED8' }}>👁️ {subCount} Submissions</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        );
      }
      case 'timetable': {
        const DAYS = ['All', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const now = new Date();
        const todayName = dayNames[now.getDay()];
        const tomorrowName = dayNames[(now.getDay() + 1) % 7];
        const filteredTt = timetable.filter((t) => {
          const matchDay = ttDayFilter === 'All' || String(t.day || '').toLowerCase() === ttDayFilter.toLowerCase();
          const matchSearch = !q || String(t.subject || t.subjectName || '').toLowerCase().includes(q) || String(t.faculty || t.staffName || '').toLowerCase().includes(q);
          return matchDay && matchSearch;
        });
        return (
          <View style={{ gap: 10 }}>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setTimetableModal(true)}>
              <Text style={styles.whiteBtnText}>+ Schedule Class Slot</Text>
            </TouchableOpacity>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 40 }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {DAYS.map((d) => {
                  const active = ttDayFilter === d;
                  const tag = d === todayName ? ' (Today)' : d === tomorrowName ? ' (Tmrw)' : '';
                  return (
                    <TouchableOpacity
                      key={d}
                      style={[styles.pillBlue, { paddingVertical: 6, paddingHorizontal: 10, backgroundColor: active ? '#2563EB' : '#FFFFFF', borderWidth: 1, borderColor: active ? '#2563EB' : '#E2E8F0' }]}
                      onPress={() => setTtDayFilter(d)}
                    >
                      <Text style={{ color: active ? '#FFFFFF' : '#334155', fontSize: 12, fontWeight: '700' }}>
                        {d === 'All' ? 'All Days' : `${d.slice(0, 3)}${tag}`}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
            {filteredTt.length === 0 ? renderEmpty(`No class slots found${ttDayFilter !== 'All' ? ` for ${ttDayFilter}` : ''}.`) : filteredTt.map((t, idx) => (
              <View key={t._id || idx} style={styles.whiteCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.itemTitle}>{t.subject || t.subjectName || 'Subject'}</Text>
                  <Text style={styles.pillBlue}>{t.day || 'Schedule'}</Text>
                </View>
                <Text style={styles.mutedText}>⏰ {t.time || t.period || '—'} • 👨‍🏫 {t.faculty || t.staffName || 'Unassigned'}</Text>
                <Text style={styles.mutedText}>{t.semester || 'Sem 1'} • Sec {t.section || 'A'}</Text>
              </View>
            ))}
          </View>
        );
      }
      case 'substitution':
        return (
          <View style={{ gap: 10 }}>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setSubModal(true)}>
              <Text style={styles.whiteBtnText}>+ Assign Substitution</Text>
            </TouchableOpacity>
            {substitutions.length === 0 ? renderEmpty('No faculty substitutions found.') : substitutions.map((s, idx) => (
              <View key={s._id || idx} style={styles.whiteCard}>
                <Text style={styles.itemTitle}>{s.originalFaculty || 'Faculty'} → {s.substituteFaculty || 'Substitute'}</Text>
                <Text style={styles.mutedText}>{s.date || '—'} • {s.subject || '—'}</Text>
              </View>
            ))}
          </View>
        );
      case 'exams':
        return (
          <View style={{ gap: 10 }}>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setExamModal(true)}>
              <Text style={styles.whiteBtnText}>+ Schedule Exam</Text>
            </TouchableOpacity>
            {exams.length === 0 ? renderEmpty('No exam schedules found.') : exams.map((e, idx) => (
              <View key={e._id || idx} style={styles.whiteCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.itemTitle}>{e.subject || e.title || e.examName}</Text>
                  <Text style={styles.pillBlue}>{e.title || e.examName || 'Exam'}</Text>
                </View>
                <Text style={styles.mutedText}>📅 {e.date || '—'} • ⏰ {e.time || '—'} • 📍 {e.room || 'Hall TBD'}</Text>
                <Text style={styles.mutedText}>👤 Invigilator: {e.invigilatorName || e.invigilator || 'Unassigned'} • Max: {e.maxMarks || 100}</Text>
              </View>
            ))}
          </View>
        );
      case 'results': {
        const normalizeSem = (semStr: any) => {
          if (!semStr) return 'Sem 1';
          const num = String(semStr).replace(/[^0-9]/g, '');
          return num ? `Sem ${num}` : String(semStr);
        };
        const getGradeLetter = (c: number) => c >= 9.0 ? 'O' : c >= 8.0 ? 'A+' : c >= 7.0 ? 'A' : c >= 6.0 ? 'B+' : c >= 5.0 ? 'B' : 'RA';

        const roster = students.map((student, idx) => {
          const sId = student.id || student._id || `s_${idx}`;
          const sRoll = student.rollNo || student.registerNo || sId;
          const sName = student.name || student.studentName || 'Student Scholar';
          const sSem = normalizeSem(student.sem || student.semester || 'Sem 1');
          const sSection = student.section || 'A';

          const studentMarks = marks.filter((m) =>
            (m.studentId && (m.studentId === sId || m.studentId === student.id || m.studentId === student._id)) ||
            (m.registerNo && (m.registerNo === sRoll || m.registerNo === student.rollNo || m.registerNo === student.registerNo)) ||
            (m.studentName && m.studentName.toLowerCase() === sName.toLowerCase())
          );

          let arrearsCount = 0;
          let internalAvg = 0;
          let externalAvg = 0;
          let calculatedCgpa = 0;

          if (studentMarks.length > 0) {
            let totalPct = 0;
            studentMarks.forEach((m) => {
              const intScore = Number(m.internalMarks !== undefined ? m.internalMarks : (m.cia1 !== undefined ? Math.round((Number(m.cia1 || 0) + Number(m.cia2 || 0) + Number(m.cia3 || 0)) / 3) : 0));
              const extScore = Number(m.semesterMarks !== undefined ? m.semesterMarks : 0);
              const obt = Number(m.totalMarks ?? m.marksObtained ?? (intScore + extScore));
              const max = Number(m.maxMarks || 100);
              const pct = (obt / max) * 100;
              totalPct += pct;
              if (m.arrearStatus === 'Arrear' || pct < 40) arrearsCount++;
              internalAvg += intScore;
              externalAvg += extScore;
            });
            internalAvg = Math.round(internalAvg / studentMarks.length);
            externalAvg = Math.round(externalAvg / studentMarks.length);
            calculatedCgpa = Number(((totalPct / studentMarks.length) / 10).toFixed(2));
          }

          const hasMarks = studentMarks.length > 0;
          const grade = hasMarks ? getGradeLetter(calculatedCgpa) : '—';
          const isPass = hasMarks && arrearsCount === 0 && calculatedCgpa >= 5.0;

          return {
            id: sId,
            rollNo: sRoll,
            name: sName,
            sem: sSem,
            section: sSection,
            email: student.email || '',
            internalAvg: hasMarks ? internalAvg : 0,
            externalAvg: hasMarks ? externalAvg : 0,
            cgpa: hasMarks ? calculatedCgpa : 0,
            grade,
            status: !hasMarks ? 'Pending' : isPass ? 'Pass' : 'Arrear',
            marksCount: studentMarks.length,
          };
        });

        const filteredRoster = roster.filter((r) => {
          const matchesSem = resultsSemFilter === 'All' || r.sem === resultsSemFilter;
          const matchesSearch = !q || `${r.name} ${r.rollNo} ${r.sem} ${r.email}`.toLowerCase().includes(q);
          return matchesSem && matchesSearch;
        });

        const gradedCount = roster.filter((r) => r.marksCount > 0).length;
        const passCount = roster.filter((r) => r.status === 'Pass').length;
        const arrearCount = roster.filter((r) => r.status === 'Arrear').length;
        const avgCgpa = gradedCount > 0
          ? (roster.filter((r) => r.marksCount > 0).reduce((s, r) => s + r.cgpa, 0) / gradedCount).toFixed(2)
          : '0';

        return (
          <View style={{ gap: 10 }}>
            <View style={styles.whiteCard}>
              <View style={styles.statBar}>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#2563EB' }]}>{roster.length}</Text>
                  <Text style={styles.statLbl}>SCHOLARS</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#059669' }]}>{passCount}</Text>
                  <Text style={styles.statLbl}>PASSED</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#7C3AED' }]}>{avgCgpa}</Text>
                  <Text style={styles.statLbl}>AVG CGPA</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#DC2626' }]}>{arrearCount}</Text>
                  <Text style={styles.statLbl}>ARREARS</Text>
                </View>
              </View>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 2 }}>
              {['All', 'Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Sem 5', 'Sem 6', 'Sem 7', 'Sem 8'].map((sem) => {
                const active = resultsSemFilter === sem;
                return (
                  <TouchableOpacity
                    key={sem}
                    style={[styles.pillBlue, { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: active ? '#3730A3' : '#FFFFFF', borderWidth: 1, borderColor: active ? '#3730A3' : '#E2E8F0' }]}
                    onPress={() => setResultsSemFilter(sem)}
                  >
                    <Text style={{ color: active ? '#FFFFFF' : '#334155', fontSize: 12, fontWeight: '700' }}>
                      {sem === 'All' ? 'All Semesters' : sem}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={{ fontSize: 12, fontWeight: '800', color: '#475569', textTransform: 'uppercase', letterSpacing: 0.4 }}>
              Department Academic Roster ({filteredRoster.length})
            </Text>

            {filteredRoster.length === 0 ? renderEmpty('No students found in this semester.') : filteredRoster.slice(0, 40).map((r, idx) => (
              <View key={r.id || idx} style={styles.whiteCard}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>{r.name}</Text>
                    <Text style={styles.mutedText}>{r.rollNo} • {r.sem} • Sec {r.section}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                    <Text style={styles.pillBlue}>Grade: {r.grade}</Text>
                    <Text style={r.status === 'Pass' ? styles.pillGreen : r.status === 'Arrear' ? styles.pillRed : styles.pillAmber}>
                      {r.status}
                    </Text>
                  </View>
                </View>
                <View style={[styles.statBar, { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#F1F5F9' }]}>
                  <View style={styles.statCell}>
                    <Text style={styles.statVal}>{r.internalAvg} / 25</Text>
                    <Text style={styles.statLbl}>INTERNAL CIA</Text>
                  </View>
                  <View style={styles.statCell}>
                    <Text style={styles.statVal}>{r.externalAvg} / 75</Text>
                    <Text style={styles.statLbl}>SEM EXAM</Text>
                  </View>
                  <View style={styles.statCell}>
                    <Text style={[styles.statVal, { color: r.cgpa > 0 ? '#059669' : '#DC2626' }]}>{r.cgpa}</Text>
                    <Text style={styles.statLbl}>CGPA</Text>
                  </View>
                </View>
              </View>
            ))}

            {marks.length > 0 && (
              <>
                <Text style={{ fontSize: 12, fontWeight: '800', color: '#475569', textTransform: 'uppercase', letterSpacing: 0.4, marginTop: 6 }}>
                  Entered Mark Records ({marks.length})
                </Text>
                {marks.slice(0, 20).map((m, idx) => (
                  <View key={m._id || idx} style={styles.whiteCard}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.itemTitle}>{m.studentName || m.studentId}</Text>
                      <Text style={styles.pillBlue}>{m.totalMarks ?? m.marksObtained ?? 0}</Text>
                    </View>
                    <Text style={styles.mutedText}>{m.subject || 'Subject'} • {m.examType || 'Exam'}</Text>
                  </View>
                ))}
              </>
            )}
          </View>
        );
      }
      case 'placement': {
        const eligibleCount = students.filter((s) => Number(s.cgpa || 0) >= 6 && Number(s.arrears || 0) === 0).length;
        const placedCount = placementSelections.length;
        const placedPct = students.length > 0 ? Math.round((placedCount / students.length) * 100) : 0;
        const highestCtcVal = placementSelections.reduce((mx, sel) => {
          const val = parseFloat(String(sel.package || sel.ctc || '0').replace(/[^0-9.]/g, '')) || 0;
          return val > mx ? val : mx;
        }, 0);

        const filteredJobs = jobs.filter((j) => !q || `${j.company || j.companyName || ''} ${j.role || j.title || ''} ${j.location || ''}`.toLowerCase().includes(q));
        const filteredRoster = students.filter((s) => !q || `${s.name || ''} ${s.rollNo || s.id || ''} ${s.sem || s.semester || ''}`.toLowerCase().includes(q));
        const filteredApps = placementApps.filter((a) => !q || `${a.studentName || ''} ${a.company || a.companyName || ''} ${a.role || ''} ${a.status || ''}`.toLowerCase().includes(q));
        const filteredInts = placementInterviews.filter((iv) => !q || `${iv.studentName || ''} ${iv.company || iv.companyName || ''} ${iv.round || ''}`.toLowerCase().includes(q));

        const placeTabs: Array<{ key: 'drives' | 'roster' | 'applied' | 'interviews' | 'progression'; label: string }> = [
          { key: 'drives', label: `Active Drives (${filteredJobs.length})` },
          { key: 'roster', label: `Placement Roster (${filteredRoster.length})` },
          { key: 'applied', label: `Applied Status (${filteredApps.length})` },
          { key: 'interviews', label: `Interviews (${filteredInts.length})` },
          { key: 'progression', label: `Round Oversight (${placementSelections.length})` },
        ];

        return (
          <View style={{ gap: 10 }}>
            <View style={styles.whiteCard}>
              <View style={styles.statBar}>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#2563EB' }]}>{students.length}</Text>
                  <Text style={styles.statLbl}>SCHOLARS</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#059669' }]}>{eligibleCount}</Text>
                  <Text style={styles.statLbl}>ELIGIBLE</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#7C3AED' }]}>{placedCount} ({placedPct}%)</Text>
                  <Text style={styles.statLbl}>PLACED</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#D97706' }]}>{highestCtcVal} LPA</Text>
                  <Text style={styles.statLbl}>HIGHEST CTC</Text>
                </View>
              </View>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 2 }}>
              {placeTabs.map((t) => {
                const active = placeTab === t.key;
                return (
                  <TouchableOpacity
                    key={t.key}
                    style={[styles.pillBlue, { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: active ? '#2563EB' : '#FFFFFF', borderWidth: 1, borderColor: active ? '#2563EB' : '#E2E8F0' }]}
                    onPress={() => setPlaceTab(t.key)}
                  >
                    <Text style={{ color: active ? '#FFFFFF' : '#334155', fontSize: 12, fontWeight: '700' }}>{t.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {placeTab === 'drives' && (
              filteredJobs.length === 0 ? renderEmpty(`No active recruitment drives scheduled yet for ${user.department || 'Department'}.`) : filteredJobs.map((j, idx) => (
                <View key={j._id || idx} style={styles.whiteCard}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.itemTitle}>{j.company || j.companyName} — {j.role || j.title}</Text>
                    <Text style={styles.pillGreen}>{j.package || j.ctc || 'CTC TBD'}</Text>
                  </View>
                  <Text style={styles.mutedText}>{j.location || 'Campus'} • Eligibility: {j.minCgpa ? `CGPA ${j.minCgpa}+` : 'All Eligible'}</Text>
                </View>
              ))
            )}

            {placeTab === 'roster' && (
              filteredRoster.length === 0 ? renderEmpty('No department scholars found.') : filteredRoster.map((s, idx) => {
                const isEligible = Number(s.cgpa || 0) >= 6 && Number(s.arrears || 0) === 0;
                return (
                  <View key={s._id || idx} style={styles.whiteCard}>
                    <View style={styles.rowBetween}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemTitle}>{s.name}</Text>
                        <Text style={styles.mutedText}>{s.rollNo || s.id || 'ID'} • {s.sem || s.semester || 'Sem 1'}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <Text style={isEligible ? styles.pillGreen : styles.pillAmber}>CGPA: {s.cgpa ?? '0'}</Text>
                        <Text style={isEligible ? styles.pillBlue : styles.pillRed}>{isEligible ? 'Eligible' : 'Not Eligible'}</Text>
                      </View>
                    </View>
                  </View>
                );
              })
            )}

            {placeTab === 'applied' && (
              filteredApps.length === 0 ? renderEmpty('No student placement applications recorded yet.') : filteredApps.map((a, idx) => (
                <View key={a._id || idx} style={styles.whiteCard}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.itemTitle}>{a.studentName || 'Scholar'} • {a.company || a.companyName || 'Company'}</Text>
                    <Text style={a.status === 'Selected' ? styles.pillGreen : a.status === 'Rejected' ? styles.pillRed : styles.pillBlue}>{a.status || 'Applied'}</Text>
                  </View>
                  <Text style={styles.mutedText}>{a.role || 'Role'} • {a.appliedDate ? new Date(a.appliedDate).toLocaleDateString() : 'Recent'}</Text>
                </View>
              ))
            )}

            {placeTab === 'interviews' && (
              filteredInts.length === 0 ? renderEmpty('No placement interviews scheduled yet.') : filteredInts.map((iv, idx) => (
                <View key={iv._id || idx} style={styles.whiteCard}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.itemTitle}>{iv.company || iv.companyName || 'Interview'} — {iv.round || 'Round 1'}</Text>
                    <Text style={styles.pillBlue}>{iv.status || 'Scheduled'}</Text>
                  </View>
                  <Text style={styles.mutedText}>👤 {iv.studentName || 'Candidate'} • 📅 {iv.date || 'TBD'} • ⏰ {iv.time || 'TBD'}</Text>
                </View>
              ))
            )}

            {placeTab === 'progression' && (
              placementSelections.length === 0 ? renderEmpty('No interview round progressions or offers recorded yet.') : placementSelections.map((sel, idx) => (
                <View key={sel._id || idx} style={styles.whiteCard}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.itemTitle}>{sel.studentName || 'Scholar'} — {sel.company || sel.companyName || 'Company'}</Text>
                    <Text style={styles.pillGreen}>{sel.package || sel.ctc || 'Selected'}</Text>
                  </View>
                  <Text style={styles.mutedText}>{sel.role || 'Offer'} • {sel.status || 'Verified Placed'}</Text>
                </View>
              ))
            )}
          </View>
        );
      }
      case 'library': {
        const normDept = (s: string) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        const hodDeptNorm = normDept(user.department || '');
        const deptBooks = books.filter((b) => {
          const bd = normDept(b.department || b.dept || '');
          return !hodDeptNorm || !bd || bd.includes(hodDeptNorm) || hodDeptNorm.includes(bd);
        });
        const matchBookSearch = (b: any) => !q || `${b.title || ''} ${b.author || ''} ${b.category || ''} ${b.department || ''}`.toLowerCase().includes(q);
        const filteredDeptBooks = deptBooks.filter(matchBookSearch);
        const filteredAllBooks = books.filter(matchBookSearch);

        const matchTxSearch = (t: any) => !q || `${t.bookTitle || t.book?.title || ''} ${t.userName || t.studentName || t.staffName || ''} ${t.status || ''}`.toLowerCase().includes(q);
        const studentCirc = libTransactions.filter((t) => String(t.userRole || t.borrowerType || '').toLowerCase() === 'student' && matchTxSearch(t));
        const staffCirc = libTransactions.filter((t) => ['staff', 'faculty', 'hod'].includes(String(t.userRole || t.borrowerType || '').toLowerCase()) && matchTxSearch(t));
        const issueRequests = libTransactions.filter((t) => String(t.status || '').toLowerCase() === 'requested' && matchTxSearch(t));
        const myBorrowedFiltered = myLibTransactions.filter(matchTxSearch);
        const filteredReturnRequests = libReturnRequests.filter((r) => !q || `${r.bookTitle || r.book?.title || ''} ${r.studentName || r.userName || r.borrowerName || ''} ${r.status || ''}`.toLowerCase().includes(q));
        const filteredStudentRoster = students.filter((s) => !q || `${s.name || ''} ${s.rollNo || s.registerNo || s.id || ''} ${s.sem || s.semester || ''}`.toLowerCase().includes(q));

        const libTabs: Array<{ key: 'dept_catalog' | 'all_catalog' | 'my_borrowed' | 'student_circ' | 'staff_circ' | 'requests' | 'return_requests' | 'student_roster'; label: string }> = [
          { key: 'dept_catalog', label: `Dept Catalog (${deptBooks.length})` },
          { key: 'all_catalog', label: `All Catalog (${books.length})` },
          { key: 'my_borrowed', label: `My Borrowed (${myLibTransactions.length})` },
          { key: 'student_circ', label: `Student Circ. (${studentCirc.length})` },
          { key: 'staff_circ', label: `Faculty Circ. (${staffCirc.length})` },
          { key: 'requests', label: `Issue Requests (${issueRequests.length})` },
          { key: 'return_requests', label: `Return Requests (${libReturnRequests.length})` },
          { key: 'student_roster', label: `Department Students Roster (${students.length})` },
        ];

        const renderBookCard = (b: any, idx: number) => {
          const avail = Number(b.availableCopies ?? b.copies ?? 0);
          return (
            <View key={b._id || idx} style={styles.whiteCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.itemTitle}>{b.title}</Text>
                <Text style={avail > 0 ? styles.pillGreen : styles.pillRed}>{avail > 0 ? `${avail} Avail` : 'Out'}</Text>
              </View>
              <Text style={styles.mutedText}>{b.author || 'Author'} • {b.category || 'General'} • {b.department || 'College Catalog'}</Text>
              {avail > 0 && b._id && (
                <View style={styles.actionRow}>
                  <TouchableOpacity style={styles.approveBtn} onPress={() => handleRequestBook(b)}>
                    <Text style={styles.whiteBtnText}>Request Book</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          );
        };

        const renderTxCard = (t: any, idx: number) => (
          <View key={t._id || idx} style={styles.whiteCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.itemTitle}>{t.bookTitle || t.book?.title || 'Book'}</Text>
              <Text style={t.status === 'Issued' || t.status === 'Approved' ? styles.pillGreen : t.status === 'Rejected' ? styles.pillRed : styles.pillAmber}>
                {t.status || 'Active'}
              </Text>
            </View>
            <Text style={styles.mutedText}>
              👤 {t.userName || t.studentName || t.staffName || 'Member'} • 📅 {t.issueDate || t.createdAt ? new Date(t.issueDate || t.createdAt).toLocaleDateString() : '—'}
            </Text>
          </View>
        );

        return (
          <View style={{ gap: 10 }}>
            <View style={styles.whiteCard}>
              <View style={styles.statBar}>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#2563EB' }]}>{deptBooks.length}</Text>
                  <Text style={styles.statLbl}>DEPT BOOKS</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#7C3AED' }]}>{books.length}</Text>
                  <Text style={styles.statLbl}>ALL CATALOG</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#059669' }]}>{myLibTransactions.length}</Text>
                  <Text style={styles.statLbl}>MY BORROWED</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#D97706' }]}>{issueRequests.length}</Text>
                  <Text style={styles.statLbl}>REQUESTS</Text>
                </View>
              </View>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 2 }}>
              {libTabs.map((t) => {
                const active = libTab === t.key;
                return (
                  <TouchableOpacity
                    key={t.key}
                    style={[styles.pillBlue, { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: active ? '#2563EB' : '#FFFFFF', borderWidth: 1, borderColor: active ? '#2563EB' : '#E2E8F0' }]}
                    onPress={() => setLibTab(t.key)}
                  >
                    <Text style={{ color: active ? '#FFFFFF' : '#334155', fontSize: 12, fontWeight: '700' }}>{t.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {libTab === 'dept_catalog' && (
              filteredDeptBooks.length === 0 ? renderEmpty('No department library books found.') : filteredDeptBooks.slice(0, 30).map(renderBookCard)
            )}
            {libTab === 'all_catalog' && (
              filteredAllBooks.length === 0 ? renderEmpty('No books found in college catalog.') : filteredAllBooks.slice(0, 30).map(renderBookCard)
            )}
            {libTab === 'my_borrowed' && (
              myBorrowedFiltered.length === 0 ? renderEmpty('You have no borrowed books or requests.') : myBorrowedFiltered.map(renderTxCard)
            )}
            {libTab === 'student_circ' && (
              studentCirc.length === 0 ? renderEmpty('No student book circulation records found.') : studentCirc.map(renderTxCard)
            )}
            {libTab === 'staff_circ' && (
              staffCirc.length === 0 ? renderEmpty('No faculty / staff book circulation records found.') : staffCirc.map(renderTxCard)
            )}
            {libTab === 'requests' && (
              issueRequests.length === 0 ? renderEmpty('No pending library issue requests.') : issueRequests.map(renderTxCard)
            )}
            {libTab === 'return_requests' && (
              filteredReturnRequests.length === 0 ? renderEmpty('No library return requests found.') : filteredReturnRequests.map((r, idx) => {
                const st = r.status || 'Pending';
                const isPending = String(st).toLowerCase() === 'pending';
                return (
                  <View key={r._id || idx} style={styles.whiteCard}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.itemTitle}>{r.bookTitle || r.book?.title || r.transaction?.bookTitle || 'Book Return'}</Text>
                      <Text style={st === 'Approved' ? styles.pillGreen : st === 'Rejected' ? styles.pillRed : styles.pillAmber}>{st}</Text>
                    </View>
                    <Text style={styles.mutedText}>
                      👤 {r.userName || r.studentName || r.borrowerName || 'Borrower'} • 📅 {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '—'}
                    </Text>
                    {isPending && r._id && (
                      <View style={styles.actionRow}>
                        <TouchableOpacity
                          style={styles.approveBtn}
                          onPress={async () => {
                            try {
                              await apiFetch(`/library/return-requests/${r._id}/approve`, { method: 'PUT' });
                              Alert.alert('Approved', 'Return request approved.');
                              loadAll(true);
                            } catch (e: any) { Alert.alert('Error', e?.message || 'Failed'); }
                          }}
                        >
                          <Text style={styles.whiteBtnText}>Approve</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.rejectBtn}
                          onPress={async () => {
                            try {
                              await apiFetch(`/library/return-requests/${r._id}/reject`, { method: 'PUT', body: JSON.stringify({ remarks: 'Rejected by HOD' }) });
                              Alert.alert('Rejected', 'Return request rejected.');
                              loadAll(true);
                            } catch (e: any) { Alert.alert('Error', e?.message || 'Failed'); }
                          }}
                        >
                          <Text style={styles.whiteBtnText}>Reject</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                );
              })
            )}
            {libTab === 'student_roster' && (
              filteredStudentRoster.length === 0 ? renderEmpty('No department students found.') : filteredStudentRoster.map((s, idx) => {
                const sId = s._id || s.id;
                const sRoll = s.rollNo || s.registerNo || sId;
                const sName = s.name || s.studentName || 'Student';
                const studentTxs = libTransactions.filter((t) =>
                  (t.userId && (t.userId === sId || t.userId === s.userId)) ||
                  (t.studentId && t.studentId === sId) ||
                  (t.registerNo && t.registerNo === sRoll) ||
                  (t.userName && t.userName.toLowerCase() === sName.toLowerCase())
                );
                const activeCount = studentTxs.filter((t) => ['issued', 'overdue'].includes(String(t.status || '').toLowerCase())).length;
                const overdueCount = studentTxs.filter((t) => String(t.status || '').toLowerCase() === 'overdue').length;
                const totalFine = studentTxs.reduce((sum, t) => sum + Number(t.fineAmount || t.fine || 0), 0);
                return (
                  <View key={sId || idx} style={styles.whiteCard}>
                    <View style={styles.rowBetween}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemTitle}>{sName}</Text>
                        <Text style={styles.mutedText}>{sRoll} • {s.sem || s.semester || 'Sem 1'} • Sec {s.section || 'A'}</Text>
                      </View>
                      <Text style={overdueCount > 0 ? styles.pillRed : activeCount > 0 ? styles.pillBlue : styles.pillGreen}>
                        {overdueCount > 0 ? `${overdueCount} Overdue` : `${activeCount} Borrowed`}
                      </Text>
                    </View>
                    <View style={[styles.statBar, { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#F1F5F9' }]}>
                      <View style={styles.statCell}>
                        <Text style={styles.statVal}>{activeCount}</Text>
                        <Text style={styles.statLbl}>ACTIVE BOOKS</Text>
                      </View>
                      <View style={styles.statCell}>
                        <Text style={[styles.statVal, { color: overdueCount > 0 ? '#DC2626' : '#059669' }]}>{overdueCount}</Text>
                        <Text style={styles.statLbl}>OVERDUE</Text>
                      </View>
                      <View style={styles.statCell}>
                        <Text style={[styles.statVal, { color: totalFine > 0 ? '#D97706' : '#334155' }]}>₹{totalFine}</Text>
                        <Text style={styles.statLbl}>FINE DUE</Text>
                      </View>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        );
      }
      case 'payroll':
        return salaries.length === 0 ? renderEmpty('No payroll records found.') : salaries.slice(0, 20).map((s, idx) => {
          const basic = Number(s.basicPay || 0);
          const hra = Number(s.hra || 0);
          const med = Number(s.medicalAllowance || 0);
          const spec = Number(s.specialAllowance || 0);
          const gross = basic + hra + med + spec;
          const workDays = Number(s.workingDays || 30);
          const presDays = Number(s.presentDays ?? workDays);
          const baseDed = Number(s.deductions || 0);
          const net = Number(s.netSalary ?? Math.max(0, gross - baseDed));
          const totalDed = baseDed > 0 ? baseDed : Math.max(0, gross - net);
          const paidDate = s.paymentDate ? new Date(s.paymentDate).toLocaleDateString('en-GB') : null;
          return (
            <View key={s._id || idx} style={styles.whiteCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.itemTitle}>📅 {s.billingMonth || s.month || 'Salary Slip'}</Text>
                <Text style={s.status === 'Disbursed' || s.status === 'Paid' ? styles.pillGreen : styles.pillAmber}>{s.status || 'Disbursed'}</Text>
              </View>
              <Text style={styles.mutedText}>
                {s.staffName || user.name} • {s.designation || 'HOD'} • {presDays}/{workDays} Days Present
              </Text>
              <View style={[styles.statBar, { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#F1F5F9' }]}>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#2563EB', fontSize: 15 }]}>₹{gross.toLocaleString('en-IN')}</Text>
                  <Text style={styles.statLbl}>GROSS</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#DC2626', fontSize: 15 }]}>₹{totalDed.toLocaleString('en-IN')}</Text>
                  <Text style={styles.statLbl}>DEDUCTIONS</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#059669', fontSize: 15 }]}>₹{net.toLocaleString('en-IN')}</Text>
                  <Text style={styles.statLbl}>NET PAY</Text>
                </View>
              </View>
              <View style={{ backgroundColor: '#F8FAFC', borderRadius: 8, padding: 10, borderWidth: 1, borderColor: '#E2E8F0', gap: 4 }}>
                <View style={styles.rowBetween}>
                  <Text style={styles.mutedText}>Basic Pay</Text>
                  <Text style={[styles.bodyText, { fontWeight: '700' }]}>₹{basic.toLocaleString('en-IN')}</Text>
                </View>
                <View style={styles.rowBetween}>
                  <Text style={styles.mutedText}>HRA + Medical + Special</Text>
                  <Text style={[styles.bodyText, { fontWeight: '700' }]}>₹{(hra + med + spec).toLocaleString('en-IN')}</Text>
                </View>
                <View style={styles.rowBetween}>
                  <Text style={styles.mutedText}>Payment Mode{paidDate ? ` • ${paidDate}` : ''}</Text>
                  <Text style={[styles.bodyText, { fontWeight: '700' }]}>{s.paymentMode || 'Bank Transfer (NEFT)'}</Text>
                </View>
              </View>
            </View>
          );
        });
      case 'referrals':
        return (
          <View style={{ gap: 10 }}>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setReferralModal(true)}>
              <Text style={styles.whiteBtnText}>+ Add Business Referral</Text>
            </TouchableOpacity>
            {referrals.length === 0 ? renderEmpty('No referrals found.') : referrals.map((r, idx) => (
              <View key={r._id || idx} style={styles.whiteCard}>
                <Text style={styles.itemTitle}>{r.name}</Text>
                <Text style={styles.mutedText}>{r.phone || '—'} • {r.email || '—'}</Text>
              </View>
            ))}
          </View>
        );
      case 'parcels': {
        const isPendingParcel = (p: any) => {
          const st = String(p.status || '').trim().toLowerCase();
          return st !== 'collected' && st !== 'handed over' && st !== 'delivered';
        };
        const pendingCnt = parcels.filter(isPendingParcel).length;
        const collectedCnt = parcels.length - pendingCnt;
        const filteredParcels = parcels.filter((p) => {
          const pType = p.type || 'Parcel';
          const matchType = parcelTypeFilter === 'All' || pType === parcelTypeFilter;
          const pending = isPendingParcel(p);
          const matchStatus = parcelStatusFilter === 'All' || (parcelStatusFilter === 'Pending Collection' ? pending : !pending);
          const matchQ = !q || `${p.parcelId || ''} ${p.trackingNumber || ''} ${p.deliveryCompany || ''} ${p.senderName || ''} ${p.parcelDetails || ''} ${p.gate || ''}`.toLowerCase().includes(q);
          return matchType && matchStatus && matchQ;
        });

        const handleConfirmParcelCollection = async (parcel: any) => {
          const id = parcel._id || parcel.id;
          if (!id) return;
          try {
            setCollectingParcelId(id);
            await apiFetch(`/parcels/${id}/collect`, {
              method: 'PATCH',
              body: JSON.stringify({ collectedBy: user.name || 'HOD' }),
            });
            Alert.alert('Confirmed', 'Collection confirmed! Security gate ledger has been updated.');
            loadAll(true);
          } catch (err: any) {
            Alert.alert('Error', err?.message || 'Failed to confirm collection.');
          } finally {
            setCollectingParcelId(null);
          }
        };

        return (
          <View style={{ gap: 10 }}>
            <View style={[styles.whiteCard, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE', gap: 6 }]}>
              <Text style={{ fontSize: 10, fontWeight: '800', color: '#1D4ED8', letterSpacing: 0.6 }}>INSTITUTION LOGISTICS &amp; GATE DESK</Text>
              <Text style={styles.sectionTitle}>📦 My Deliveries &amp; Parcels</Text>
              <Text style={styles.mutedText}>
                Track and acknowledge incoming courier deliveries, food drops, and packages received for {user.name} ({user.department || 'Department'}) at the campus security gate.
              </Text>
            </View>

            <View style={styles.whiteCard}>
              <View style={styles.statBar}>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#2563EB' }]}>{parcels.length}</Text>
                  <Text style={styles.statLbl}>ASSIGNED</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#D97706' }]}>{pendingCnt}</Text>
                  <Text style={styles.statLbl}>READY</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#059669' }]}>{collectedCnt}</Text>
                  <Text style={styles.statLbl}>COLLECTED</Text>
                </View>
              </View>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {(['All', 'Delivery', 'Parcel'] as const).map((t) => {
                const active = parcelTypeFilter === t;
                return (
                  <TouchableOpacity
                    key={t}
                    style={[styles.pillBlue, { paddingHorizontal: 11, paddingVertical: 7, backgroundColor: active ? '#0F172A' : '#FFFFFF', borderWidth: 1, borderColor: active ? '#0F172A' : '#CBD5E1' }]}
                    onPress={() => setParcelTypeFilter(t)}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: active ? '#FFFFFF' : '#334155' }}>
                      {t === 'All' ? 'All Types' : t === 'Delivery' ? '🚚 Deliveries' : '📦 Parcels'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              {(['All', 'Pending Collection', 'Collected'] as const).map((st) => {
                const active = parcelStatusFilter === st;
                return (
                  <TouchableOpacity
                    key={st}
                    style={[styles.pillBlue, { paddingHorizontal: 11, paddingVertical: 7, backgroundColor: active ? '#2563EB' : '#FFFFFF', borderWidth: 1, borderColor: active ? '#2563EB' : '#CBD5E1' }]}
                    onPress={() => setParcelStatusFilter(st)}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: active ? '#FFFFFF' : '#334155' }}>
                      {st === 'All' ? 'All Status' : st}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {filteredParcels.length === 0 ? renderEmpty('No deliveries or parcels found at security gate.') : filteredParcels.map((p, idx) => {
              const pending = isPendingParcel(p);
              const receivedAt = p.createdAt ? new Date(p.createdAt).toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
              const isBusy = collectingParcelId === (p._id || p.id);
              return (
                <View key={p._id || p.parcelId || idx} style={[styles.whiteCard, { gap: 10 }]}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>
                        {p.type === 'Delivery' ? '🚚' : '📦'} {p.deliveryCompany || p.senderName || 'Campus Delivery'}
                      </Text>
                      <Text style={{ fontSize: 11, color: '#64748B', fontFamily: 'monospace', marginTop: 2 }}>
                        {p.parcelId || p.trackingNumber || 'LOG'}
                      </Text>
                    </View>
                    <Text style={pending ? styles.pillAmber : styles.pillGreen}>
                      {pending ? 'Pending Collection' : (p.status || 'Collected')}
                    </Text>
                  </View>

                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
                    <View style={{ width: '48.5%', backgroundColor: '#F8FAFC', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#E2E8F0' }}>
                      <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Gate Location</Text>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#0F172A', marginTop: 2 }}>📍 {p.gate || 'Main Gate'}</Text>
                    </View>
                    <View style={{ width: '48.5%', backgroundColor: '#F8FAFC', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#E2E8F0' }}>
                      <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Received At</Text>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#0F172A', marginTop: 2 }}>{receivedAt}</Text>
                    </View>
                    <View style={{ width: '100%', backgroundColor: '#F8FAFC', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#E2E8F0' }}>
                      <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Package / Notes</Text>
                      <Text style={{ fontSize: 12, color: '#334155', marginTop: 2 }}>{p.parcelDetails || p.notes || p.senderName || '—'}</Text>
                    </View>
                  </View>

                  {pending && (
                    <TouchableOpacity
                      style={[styles.approveBtn, isBusy && { opacity: 0.6 }]}
                      disabled={isBusy}
                      onPress={() => handleConfirmParcelCollection(p)}
                    >
                      <Text style={styles.whiteBtnText}>{isBusy ? 'Confirming...' : '✓ Confirm Collection'}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </View>
        );
      }
      case 'support': {
        const filteredTickets = tickets.filter((t) => {
          const st = String(t.status || 'Submitted');
          const matchesStatus = supportStatusFilter === 'All' || st.toLowerCase() === supportStatusFilter.toLowerCase();
          const matchesQ = !q || `${t.subType || t.subject || ''} ${t.requestType || ''} ${t.description || ''} ${st}`.toLowerCase().includes(q);
          return matchesStatus && matchesQ;
        });

        return (
          <View style={{ gap: 10 }}>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setSupportModal(true)}>
              <Text style={styles.whiteBtnText}>+ New Support Ticket</Text>
            </TouchableOpacity>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 2 }}>
              {['All', 'Submitted', 'Pending', 'Under Review', 'Resolved', 'Approved', 'Rejected'].map((st) => {
                const active = supportStatusFilter === st;
                return (
                  <TouchableOpacity
                    key={st}
                    style={[styles.pillBlue, { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: active ? '#2563EB' : '#FFFFFF', borderWidth: 1, borderColor: active ? '#2563EB' : '#E2E8F0' }]}
                    onPress={() => setSupportStatusFilter(st)}
                  >
                    <Text style={{ color: active ? '#FFFFFF' : '#334155', fontSize: 12, fontWeight: '700' }}>{st}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {filteredTickets.length === 0 ? renderEmpty('No support tickets found.') : filteredTickets.map((t, idx) => {
              const st = String(t.status || 'Submitted');
              const stLow = st.toLowerCase();
              const statusStyle = ['resolved', 'approved', 'completed'].includes(stLow)
                ? styles.pillGreen
                : stLow === 'rejected'
                  ? styles.pillRed
                  : ['pending', 'under review'].includes(stLow)
                    ? styles.pillAmber
                    : styles.pillBlue;
              const prio = t.priority || 'Medium';
              const prioStyle = prio === 'Critical' || prio === 'High' ? styles.pillRed : prio === 'Medium' ? styles.pillAmber : styles.pillGray;
              const timeline = Array.isArray(t.timeline) ? t.timeline : [];
              const latestUpdate = timeline.length > 0 ? timeline[timeline.length - 1] : null;
              const dateLabel = t.createdAt ? new Date(t.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '';

              return (
                <View key={t._id || idx} style={styles.whiteCard}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.itemTitle}>{t.subType || t.subject || t.requestType || 'Support Request'}</Text>
                    <Text style={statusStyle}>{st}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <Text style={styles.pillBlue}>{t.requestType || t.category || 'General'}</Text>
                    <Text style={prioStyle}>{prio}</Text>
                    {!!dateLabel && <Text style={styles.mutedText}>🕒 {dateLabel}</Text>}
                  </View>
                  {!!t.description && <Text style={styles.bodyText}>{t.description}</Text>}
                  {latestUpdate && (
                    <View style={{
                      backgroundColor: ['resolved', 'approved', 'completed'].includes(stLow) ? '#ECFDF5' : '#EFF6FF',
                      borderWidth: 1,
                      borderColor: ['resolved', 'approved', 'completed'].includes(stLow) ? '#A7F3D0' : '#BFDBFE',
                      borderRadius: 8,
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                    }}>
                      <Text style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: ['resolved', 'approved', 'completed'].includes(stLow) ? '#047857' : '#1D4ED8',
                      }}>
                        Update: {latestUpdate.text}{latestUpdate.date ? ` (${latestUpdate.date})` : ''}
                      </Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        );
      }
      case 'attendance':
        return students.length === 0 ? renderEmpty('No students found.') : students.map((s, idx) => {
          const pct = Number(s.attendance ?? 0);
          const badgeStyle = pct >= 90 ? styles.pillGreen : pct >= 75 ? styles.pillAmber : styles.pillRed;
          return (
            <View key={s._id || idx} style={styles.whiteCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.itemTitle}>{s.name}</Text>
                <Text style={badgeStyle}>{pct}%</Text>
              </View>
              <Text style={styles.mutedText}>{s.id || s.rollNo || 'ID'} • {s.dept || s.department || user.department}</Text>
              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.approveBtn} onPress={() => handleMarkAttendance(s, 'Present')}>
                  <Text style={styles.whiteBtnText}>Present</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.rejectBtn} onPress={() => handleMarkAttendance(s, 'Absent')}>
                  <Text style={styles.rejectBtnText}>Absent</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        });
      case 'reports':
        return (
          <View style={styles.whiteCard}>
            <Text style={styles.sectionTitle}>Department Analytics</Text>
            <Text style={styles.bodyText}>Department: {user.department || 'General'}</Text>
            <Text style={styles.bodyText}>Total Students: {students.length}</Text>
            <Text style={styles.bodyText}>Total Faculty &amp; Staff: {staff.length}</Text>
            <Text style={styles.bodyText}>Total Subjects: {subjects.length}</Text>
            <Text style={styles.bodyText}>Pending Leaves: {pendingLeavesCount}</Text>
            <TouchableOpacity style={[styles.primaryBtn, { marginTop: 10 }]} onPress={() => loadAll(true)}>
              <Text style={styles.whiteBtnText}>Refresh Report</Text>
            </TouchableOpacity>
          </View>
        );
      case 'settings':
        return (
          <View style={styles.whiteCard}>
            <Text style={styles.sectionTitle}>Department Settings</Text>
            <Text style={styles.bodyText}>HOD Name: {user.name}</Text>
            <Text style={styles.bodyText}>Department: {user.department || 'General'}</Text>
            <Text style={styles.bodyText}>Email: {user.email}</Text>
            <TouchableOpacity style={[styles.primaryBtn, { marginTop: 10 }]} onPress={() => loadAll(true)}>
              <Text style={styles.whiteBtnText}>Sync Department Data</Text>
            </TouchableOpacity>
          </View>
        );
      default:
        return (
          <View style={styles.whiteCard}>
            <Text style={styles.sectionTitle}>Department Summary</Text>
            <Text style={styles.mutedText}>Department: {user.department || 'General'}</Text>
            <Text style={styles.mutedText}>Students: {students.length} • Staff: {staff.length} • Subjects: {subjects.length}</Text>
            <Text style={styles.mutedText}>Pending Leaves: {pendingLeavesCount}</Text>
          </View>
        );
    }
  };

  return (
    <View style={styles.container}>
      {/* Matching White Top Header */}
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <View style={styles.brandIconBox}>
            <Text style={{ fontSize: 18 }}>🏛️</Text>
          </View>
          <View>
            <Text style={styles.brandTitle}>College ERP</Text>
            <Text style={styles.brandSub}>HOD Department Portal</Text>
          </View>
        </View>
        <View style={styles.topBarRight}>
          <TouchableOpacity style={styles.iconCircle} onPress={() => { setActiveModule('announcements'); setActiveTab('modules'); }}>
            <Text style={{ fontSize: 16 }}>🔔</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.avatarCircle} onPress={() => setActiveTab('profile')}>
            <Text style={styles.avatarText}>{initials}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.logoutCircle} onPress={onLogout}>
            <Text style={{ fontSize: 15, color: '#DC2626' }}>🚪</Text>
          </TouchableOpacity>
        </View>
      </View>

      {activeTab === 'modules' && activeModule === 'referrals' ? (
        <View style={{ flex: 1 }}>
          <ReferralHub
            user={user}
            onBack={() => setActiveModule('dashboard')}
          />
        </View>
      ) : (
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadAll(true)} />}
      >
        {activeTab === 'home' && (
          <>
            {/* Clean Soft-Blue Hero Card + 4-Stat Strip */}
            <View style={{ backgroundColor: '#EFF6FF', borderRadius: 20, padding: 16, gap: 14, borderWidth: 1, borderColor: '#BFDBFE' }}>
              <View style={styles.profileRow}>
                <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: '#2563EB', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '800' }}>{initials}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: '#2563EB', textTransform: 'uppercase', letterSpacing: 0.6 }}>Head of Department</Text>
                  <Text style={{ fontSize: 19, fontWeight: '800', color: '#0F172A', marginTop: 1 }}>Hello, {user.name} 👋</Text>
                  <View style={[styles.badgeRow, { marginTop: 6 }]}>
                    <Text style={styles.pillGray}>ID: {user.referenceId || 'HOD'}</Text>
                    <Text style={styles.pillGreen}>{user.department || 'Department'}</Text>
                  </View>
                </View>
              </View>

              <View style={{ flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 14, paddingVertical: 10, borderWidth: 1, borderColor: '#DBEAFE' }}>
                <View style={styles.statCell}>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: '#2563EB' }}>{students.length}</Text>
                  <Text style={styles.statLbl}>STUDENTS</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: '#059669' }}>{staff.length}</Text>
                  <Text style={styles.statLbl}>STAFF</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: '#7C3AED' }}>{subjects.length}</Text>
                  <Text style={styles.statLbl}>SUBJECTS</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: '#D97706' }}>{pendingLeavesCount}</Text>
                  <Text style={styles.statLbl}>LEAVES</Text>
                </View>
              </View>
            </View>

            {/* 1-Tap Quick Actions */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              <TouchableOpacity style={{ backgroundColor: '#2563EB', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 6 }} onPress={() => setLeaveModal(true)}>
                <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>📅 Apply Leave</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{ backgroundColor: '#FFFFFF', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' }} onPress={() => { openModule('announcements'); setAnnounceModal(true); }}>
                <Text style={{ color: '#0F172A', fontSize: 12, fontWeight: '700' }}>📢 Post Notice</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{ backgroundColor: '#FFFFFF', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' }} onPress={() => openModule('support')}>
                <Text style={{ color: '#0F172A', fontSize: 12, fontWeight: '700' }}>🛟 Support</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{ backgroundColor: '#FFFFFF', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' }} onPress={() => openModule('payroll')}>
                <Text style={{ color: '#0F172A', fontSize: 12, fontWeight: '700' }}>💰 Payroll</Text>
              </TouchableOpacity>
            </ScrollView>

            <DailyDutyAttendanceCard user={user} />

            {/* Quick Access Modules (3-Column Tile Grid) */}
            <View style={styles.whiteCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle}>Quick Access Modules</Text>
                <TouchableOpacity onPress={() => { setActiveModule('dashboard'); setActiveTab('modules'); }}>
                  <Text style={styles.linkText}>All Modules →</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.tileGrid}>
                {QUICK_MODULES.map((m) => (
                  <TouchableOpacity key={m.key} style={styles.tileCard} onPress={() => openModule(m.key)}>
                    <View style={[styles.tileIcon, { backgroundColor: m.bg }]}>
                      <Text style={{ fontSize: 20 }}>{m.icon}</Text>
                    </View>
                    <Text style={styles.tileTitle} numberOfLines={1}>{m.label}</Text>
                    <Text style={styles.tileTag}>{m.tag}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Recent Announcements */}
            <View style={styles.whiteCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle}>Recent Announcements</Text>
                <TouchableOpacity onPress={() => openModule('announcements')}>
                  <Text style={styles.linkText}>View All →</Text>
                </TouchableOpacity>
              </View>
              {announcements.length === 0 ? (
                <Text style={styles.mutedText}>No announcements posted yet.</Text>
              ) : (
                announcements.slice(0, 3).map((a, i) => (
                  <View key={a._id || i} style={styles.listDivider}>
                    <Text style={styles.itemTitle}>{a.title}</Text>
                    <Text style={styles.mutedText} numberOfLines={2}>{a.message || a.description}</Text>
                  </View>
                ))
              )}
            </View>
          </>
        )}

        {activeTab === 'modules' && (
          <>
            {activeModule === 'dashboard' ? (
              <View style={styles.whiteCard}>
                <Text style={styles.sectionTitle}>All HOD Modules</Text>
                <View style={styles.tileGrid}>
                  {ALL_MODULES.map((m) => (
                    <TouchableOpacity key={m.key} style={styles.tileCard} onPress={() => openModule(m.key)}>
                      <View style={[styles.tileIcon, { backgroundColor: m.bg }]}>
                        <Text style={{ fontSize: 18 }}>{m.icon}</Text>
                      </View>
                      <Text style={styles.tileTitle} numberOfLines={1}>{m.label}</Text>
                      <Text style={styles.tileTag}>{m.group}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : (
              <>
                <View style={styles.rowBetween}>
                  <TouchableOpacity onPress={() => setActiveModule('dashboard')}>
                    <Text style={styles.linkText}>← All Modules</Text>
                  </TouchableOpacity>
                  <Text style={styles.sectionTitle}>{ALL_MODULES.find((m) => m.key === activeModule)?.label || 'Module'}</Text>
                </View>
                <TextInput
                  style={styles.searchInput}
                  placeholder={activeModule === 'parcels' ? 'Search tracking #, courier, item, gate...' : 'Search records...'}
                  value={search}
                  onChangeText={setSearch}
                  placeholderTextColor="#94A3B8"
                />
                {renderModuleBody()}
              </>
            )}
          </>
        )}

        {activeTab === 'leaves' && (() => {
          const pendingCount = leaves.filter((l) => !['Approved', 'Rejected', 'Cancelled', 'HOD Approved – Pending Admin Approval'].includes(String(l.status || 'Pending'))).length;
          const approvedCount = leaves.filter((l) => String(l.status || '').toLowerCase() === 'approved').length;
          const filteredLeaves = leaves.filter((l) => {
            const st = String(l.status || 'Pending').toLowerCase();
            if (leaveTabFilter === 'All') return true;
            if (leaveTabFilter === 'Pending') return !['approved', 'rejected', 'cancelled'].includes(st);
            return st === leaveTabFilter.toLowerCase();
          });

          return (
            <View style={{ gap: 12 }}>
              <View style={styles.whiteCard}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sectionTitle}>📋 Leave Approvals</Text>
                    <Text style={styles.mutedText}>{user.department || 'Department'} leave queue &amp; requests</Text>
                  </View>
                  <TouchableOpacity style={[styles.primaryBtn, { paddingHorizontal: 14, paddingVertical: 9 }]} onPress={() => setLeaveModal(true)}>
                    <Text style={styles.whiteBtnText}>+ Apply Leave</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.statBar}>
                  <View style={styles.statCell}>
                    <Text style={[styles.statVal, { color: '#2563EB' }]}>{leaves.length}</Text>
                    <Text style={styles.statLbl}>TOTAL</Text>
                  </View>
                  <View style={styles.statCell}>
                    <Text style={[styles.statVal, { color: '#D97706' }]}>{pendingCount}</Text>
                    <Text style={styles.statLbl}>PENDING</Text>
                  </View>
                  <View style={styles.statCell}>
                    <Text style={[styles.statVal, { color: '#059669' }]}>{approvedCount}</Text>
                    <Text style={styles.statLbl}>APPROVED</Text>
                  </View>
                </View>
              </View>

              <View style={{ flexDirection: 'row', gap: 6 }}>
                {(['All', 'Pending', 'Approved', 'Rejected'] as const).map((st) => {
                  const active = leaveTabFilter === st;
                  return (
                    <TouchableOpacity
                      key={st}
                      style={[styles.pillBlue, { flex: 1, alignItems: 'center', paddingVertical: 7, backgroundColor: active ? '#2563EB' : '#FFFFFF', borderWidth: 1, borderColor: active ? '#2563EB' : '#E2E8F0' }]}
                      onPress={() => setLeaveTabFilter(st)}
                    >
                      <Text style={{ color: active ? '#FFFFFF' : '#334155', fontSize: 12, fontWeight: '700' }}>{st}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {filteredLeaves.length === 0 ? renderEmpty('No leave requests found.') : filteredLeaves.map((l, idx) => {
                const st = String(l.status || 'Pending');
                const isPending = !['Approved', 'Rejected', 'Cancelled', 'HOD Approved – Pending Admin Approval'].includes(st);
                const applicant = l.staffName || l.name || 'Applicant';
                return (
                  <View key={l._id || idx} style={styles.whiteCard}>
                    <View style={styles.rowBetween}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                        <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' }}>
                          <Text style={{ fontWeight: '800', color: '#2563EB', fontSize: 14 }}>{applicant.charAt(0).toUpperCase()}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.itemTitle}>{applicant}</Text>
                          <Text style={styles.mutedText}>{l.role || 'Staff'} • {l.leaveType || l.type || 'Leave'}</Text>
                        </View>
                      </View>
                      <Text style={st === 'Approved' ? styles.pillGreen : st === 'Rejected' ? styles.pillRed : styles.pillAmber}>{st}</Text>
                    </View>
                    <Text style={styles.mutedText}>📅 {l.startDate} → {l.endDate}</Text>
                    {!!(l.reason || l.description) && (
                      <View style={{ backgroundColor: '#F8FAFC', borderRadius: 8, padding: 10, borderWidth: 1, borderColor: '#E2E8F0' }}>
                        <Text style={styles.bodyText}>{l.reason || l.description}</Text>
                      </View>
                    )}
                    {isPending && l._id && (
                      <View style={styles.actionRow}>
                        <TouchableOpacity style={styles.approveBtn} onPress={() => handleLeaveAction(l._id, 'approve')}>
                          <Text style={styles.whiteBtnText}>✓ Approve</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.rejectBtn} onPress={() => handleLeaveAction(l._id, 'reject')}>
                          <Text style={styles.rejectBtnText}>✕ Reject</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          );
        })()}

        {activeTab === 'reports' && (
          <View style={{ gap: 12 }}>
            <View style={styles.whiteCard}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sectionTitle}>📊 Department Analytics</Text>
                  <Text style={styles.mutedText}>{user.department || 'General'} • Live Overview</Text>
                </View>
                <TouchableOpacity style={[styles.pillBlue, { paddingHorizontal: 12, paddingVertical: 6 }]} onPress={() => loadAll(true)}>
                  <Text style={{ color: '#1D4ED8', fontSize: 12, fontWeight: '700' }}>🔄 Sync</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {[
                { label: 'Students', val: students.length, icon: '🎓', bg: '#EFF6FF', color: '#2563EB' },
                { label: 'Faculty & Staff', val: staff.length, icon: '👨‍🏫', bg: '#ECFDF5', color: '#059669' },
                { label: 'Subjects', val: subjects.length, icon: '📚', bg: '#F5F3FF', color: '#7C3AED' },
                { label: 'Pending Leaves', val: pendingLeavesCount, icon: '📋', bg: '#FFFBEB', color: '#D97706' },
              ].map((k) => (
                <View key={k.label} style={[styles.whiteCard, { width: '48%', gap: 6 }]}>
                  <View style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: k.bg, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: 18 }}>{k.icon}</Text>
                  </View>
                  <Text style={{ fontSize: 22, fontWeight: '800', color: k.color }}>{k.val}</Text>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#64748B' }}>{k.label}</Text>
                </View>
              ))}
            </View>

            <View style={styles.whiteCard}>
              <Text style={styles.sectionTitle}>Operations Breakdown</Text>
              {[
                { label: 'Active Assignments', val: assignments.length, pill: styles.pillBlue },
                { label: 'Scheduled Exams', val: exams.length, pill: styles.pillAmber },
                { label: 'Placement Drives', val: jobs.length, pill: styles.pillGreen },
                { label: 'Library Catalog Books', val: books.length, pill: styles.pillGray },
                { label: 'Support Tickets', val: tickets.length, pill: styles.pillBlue },
              ].map((row) => (
                <View key={row.label} style={[styles.rowBetween, styles.listDivider]}>
                  <Text style={styles.bodyText}>{row.label}</Text>
                  <Text style={row.pill}>{row.val}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {activeTab === 'profile' && (
          <View style={{ gap: 12 }}>
            <View style={styles.whiteCard}>
              <View style={styles.profileRow}>
                <View style={[styles.profileAvatar, { width: 58, height: 58, borderRadius: 29 }]}>
                  <Text style={[styles.profileAvatarText, { fontSize: 20 }]}>{initials}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.profileName}>{user.name}</Text>
                  <Text style={styles.mutedText}>Head of Department (HOD)</Text>
                  <View style={styles.badgeRow}>
                    <Text style={styles.pillGreen}>{user.department || 'General'}</Text>
                    <Text style={styles.pillGray}>{user.collegeId || 'COL'}</Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.whiteCard}>
              <Text style={styles.sectionTitle}>Account Information</Text>
              {[
                { icon: '📧', label: 'Email', val: user.email || '—' },
                { icon: '🏛️', label: 'Department', val: user.department || 'General' },
                { icon: '🪪', label: 'Reference ID', val: user.referenceId || 'HOD' },
                { icon: '🏫', label: 'College ID', val: user.collegeId || '—' },
              ].map((item) => (
                <View key={item.label} style={[styles.rowBetween, styles.listDivider]}>
                  <Text style={styles.mutedText}>{item.icon} {item.label}</Text>
                  <Text style={[styles.bodyText, { fontWeight: '700' }]}>{item.val}</Text>
                </View>
              ))}
            </View>

            <View style={styles.whiteCard}>
              <Text style={styles.sectionTitle}>Quick Shortcuts</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity style={[styles.pillBlue, { flex: 1, alignItems: 'center', paddingVertical: 10 }]} onPress={() => setActiveTab('leaves')}>
                  <Text style={{ color: '#1D4ED8', fontSize: 12, fontWeight: '700' }}>📋 Leaves</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.pillGreen, { flex: 1, alignItems: 'center', paddingVertical: 10 }]} onPress={() => setActiveTab('reports')}>
                  <Text style={{ color: '#15803D', fontSize: 12, fontWeight: '700' }}>📊 Reports</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.pillAmber, { flex: 1, alignItems: 'center', paddingVertical: 10 }]} onPress={() => openModule('announcements')}>
                  <Text style={{ color: '#B45309', fontSize: 12, fontWeight: '700' }}>📢 Notices</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity style={[styles.rejectBtn, { paddingVertical: 13 }]} onPress={onLogout}>
              <Text style={[styles.rejectBtnText, { fontSize: 14 }]}>🚪 Sign Out</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
      )}

      {/* Matching White Bottom Navigation Bar */}
      <View style={styles.bottomNav}>
        {[
          { key: 'home' as HodTab, label: 'Home', icon: '🏠' },
          { key: 'modules' as HodTab, label: 'Modules', icon: '⊞' },
          { key: 'leaves' as HodTab, label: 'Leaves', icon: '📋' },
          { key: 'reports' as HodTab, label: 'Reports', icon: '📊' },
          { key: 'profile' as HodTab, label: 'Profile', icon: '👤' },
        ].map((tab) => {
          const active = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={styles.bottomTab}
              onPress={() => {
                setActiveTab(tab.key);
                if (tab.key === 'modules') setActiveModule('dashboard');
              }}
            >
              <Text style={{ fontSize: 18 }}>{tab.icon}</Text>
              <Text style={[styles.bottomTabLabel, active && styles.bottomTabLabelActive]}>{tab.label}</Text>
              {active && <View style={styles.activeDot} />}
            </TouchableOpacity>
          );
        })}
      </View>

      <Modal visible={announceModal} transparent animationType="fade" onRequestClose={() => setAnnounceModal(false)}>
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
            <View style={styles.modalCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle}>📢 Publish Department Notice</Text>
                <TouchableOpacity onPress={() => setAnnounceModal(false)}>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#64748B' }}>✕</Text>
                </TouchableOpacity>
              </View>

              <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginTop: 4 }}>Notice Title *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Mid-term Examination Schedule & Hall Tickets"
                value={announceTitle}
                onChangeText={setAnnounceTitle}
              />

              <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155' }}>Target Audience</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {(['All Roles', 'Students Only', 'Faculty Staff Only'] as const).map((aud) => {
                  const active = announceTarget === aud;
                  return (
                    <TouchableOpacity
                      key={aud}
                      style={[styles.pillBlue, { paddingHorizontal: 10, paddingVertical: 6, backgroundColor: active ? '#2563EB' : '#F8FAFC', borderWidth: 1, borderColor: active ? '#2563EB' : '#CBD5E1' }]}
                      onPress={() => setAnnounceTarget(aud)}
                    >
                      <Text style={{ color: active ? '#FFFFFF' : '#334155', fontSize: 12, fontWeight: '700' }}>{aud}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155' }}>Author / Office</Text>
              <TextInput
                style={styles.input}
                placeholder="Department HOD Office"
                value={announceAuthor}
                onChangeText={setAnnounceAuthor}
              />

              <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155' }}>Message *</Text>
              <TextInput
                style={[styles.input, { height: 95, textAlignVertical: 'top' }]}
                multiline
                placeholder="Write announcement details, instructions, and deadlines..."
                value={announceMsg}
                onChangeText={setAnnounceMsg}
              />

              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.rejectBtn} onPress={() => setAnnounceModal(false)}>
                  <Text style={styles.rejectBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.approveBtn} onPress={handleCreateAnnouncement}>
                  <Text style={styles.whiteBtnText}>Publish Notice</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={leaveModal} transparent animationType="fade" onRequestClose={() => setLeaveModal(false)}>
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
            <View style={styles.modalCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle}>📅 Apply for HOD Leave</Text>
                <TouchableOpacity onPress={() => setLeaveModal(false)}>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#64748B' }}>✕</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.mutedText}>Submit your absence request for review by the Principal Office.</Text>

              <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginTop: 4 }}>Leave Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {['Casual Leave (CL)', 'Medical Leave (ML)', 'On Duty (OD)', 'Earned Leave (EL)'].map((cat) => {
                  const active = leaveForm.type === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[styles.pillBlue, { paddingHorizontal: 10, paddingVertical: 6, backgroundColor: active ? '#2563EB' : '#F8FAFC', borderWidth: 1, borderColor: active ? '#2563EB' : '#CBD5E1' }]}
                      onPress={() => setLeaveForm((p) => ({ ...p, type: cat }))}
                    >
                      <Text style={{ color: active ? '#FFFFFF' : '#334155', fontSize: 12, fontWeight: '700' }}>{cat}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 4 }}>Start Date *</Text>
                  <TouchableOpacity
                    style={[styles.input, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderColor: datePickerTarget === 'startDate' ? '#2563EB' : '#CBD5E1' }]}
                    onPress={() => setDatePickerTarget((prev) => (prev === 'startDate' ? null : 'startDate'))}
                  >
                    <Text style={{ fontSize: 13, color: leaveForm.startDate ? '#0F172A' : '#94A3B8', fontWeight: leaveForm.startDate ? '600' : '400' }}>
                      {leaveForm.startDate || 'Select Date'}
                    </Text>
                    <Text style={{ fontSize: 14 }}>📅</Text>
                  </TouchableOpacity>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 4 }}>End Date *</Text>
                  <TouchableOpacity
                    style={[styles.input, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderColor: datePickerTarget === 'endDate' ? '#2563EB' : '#CBD5E1' }]}
                    onPress={() => setDatePickerTarget((prev) => (prev === 'endDate' ? null : 'endDate'))}
                  >
                    <Text style={{ fontSize: 13, color: leaveForm.endDate ? '#0F172A' : '#94A3B8', fontWeight: leaveForm.endDate ? '600' : '400' }}>
                      {leaveForm.endDate || 'Select Date'}
                    </Text>
                    <Text style={{ fontSize: 14 }}>📅</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {datePickerTarget && (() => {
                const year = calMonth.getFullYear();
                const month = calMonth.getMonth();
                const firstDay = new Date(year, month, 1).getDay();
                const daysInMonth = new Date(year, month + 1, 0).getDate();
                const monthName = calMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' });
                const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
                const todayStr = `${new Date().getFullYear()}-${pad(new Date().getMonth() + 1)}-${pad(new Date().getDate())}`;
                const selectedVal = leaveForm[datePickerTarget];
                const cells: (number | null)[] = [];
                for (let i = 0; i < firstDay; i++) cells.push(null);
                for (let d = 1; d <= daysInMonth; d++) cells.push(d);
                while (cells.length % 7 !== 0) cells.push(null);

                return (
                  <View style={{ backgroundColor: '#F8FAFC', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: '#CBD5E1' }}>
                    <View style={[styles.rowBetween, { marginBottom: 8 }]}>
                      <TouchableOpacity
                        style={{ paddingHorizontal: 10, paddingVertical: 4, backgroundColor: '#FFFFFF', borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0' }}
                        onPress={() => setCalMonth(new Date(year, month - 1, 1))}
                      >
                        <Text style={{ fontWeight: '800', color: '#334155' }}>‹</Text>
                      </TouchableOpacity>
                      <Text style={{ fontSize: 13, fontWeight: '800', color: '#0F172A' }}>
                        {datePickerTarget === 'startDate' ? 'Start: ' : 'End: '}{monthName}
                      </Text>
                      <TouchableOpacity
                        style={{ paddingHorizontal: 10, paddingVertical: 4, backgroundColor: '#FFFFFF', borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0' }}
                        onPress={() => setCalMonth(new Date(year, month + 1, 1))}
                      >
                        <Text style={{ fontWeight: '800', color: '#334155' }}>›</Text>
                      </TouchableOpacity>
                    </View>
                    <View style={{ flexDirection: 'row', marginBottom: 4 }}>
                      {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((wd) => (
                        <Text key={wd} style={{ flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700', color: '#64748B' }}>{wd}</Text>
                      ))}
                    </View>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                      {cells.map((day, idx) => {
                        if (!day) return <View key={`e-${idx}`} style={{ width: '14.28%', height: 34 }} />;
                        const dateStr = `${year}-${pad(month + 1)}-${pad(day)}`;
                        const isSelected = selectedVal === dateStr;
                        const isToday = todayStr === dateStr;
                        return (
                          <TouchableOpacity
                            key={dateStr}
                            style={{
                              width: '14.28%',
                              height: 34,
                              alignItems: 'center',
                              justifyContent: 'center',
                              borderRadius: 8,
                              backgroundColor: isSelected ? '#2563EB' : isToday ? '#DBEAFE' : 'transparent',
                            }}
                            onPress={() => {
                              setLeaveForm((p) => ({ ...p, [datePickerTarget]: dateStr }));
                              setDatePickerTarget(null);
                            }}
                          >
                            <Text style={{ fontSize: 12, fontWeight: isSelected || isToday ? '800' : '500', color: isSelected ? '#FFFFFF' : isToday ? '#1D4ED8' : '#0F172A' }}>
                              {day}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                );
              })()}

              <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155' }}>Reason / Explanation *</Text>
              <TextInput
                style={[styles.input, { height: 90, textAlignVertical: 'top' }]}
                multiline
                placeholder="State your reason clearly for the Principal Office to review..."
                value={leaveForm.reason}
                onChangeText={(v) => setLeaveForm((p) => ({ ...p, reason: v }))}
              />

              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.rejectBtn} onPress={() => { setDatePickerTarget(null); setLeaveModal(false); }}>
                  <Text style={styles.rejectBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.approveBtn} onPress={handleApplyLeave}>
                  <Text style={styles.whiteBtnText}>Submit HOD Request</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={subjectModal} transparent animationType="fade" onRequestClose={() => setSubjectModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>Add Subject</Text>
            <TextInput style={styles.input} placeholder="Subject Name *" value={subjectForm.name} onChangeText={(v) => setSubjectForm((p) => ({ ...p, name: v }))} />
            <TextInput style={styles.input} placeholder="Subject Code (e.g. CS301) *" autoCapitalize="characters" value={subjectForm.code} onChangeText={(v) => setSubjectForm((p) => ({ ...p, code: v }))} />
            <TextInput style={styles.input} placeholder="Semester" keyboardType="numeric" value={subjectForm.semester} onChangeText={(v) => setSubjectForm((p) => ({ ...p, semester: v }))} />
            <TextInput style={styles.input} placeholder="Credits" keyboardType="numeric" value={subjectForm.credits} onChangeText={(v) => setSubjectForm((p) => ({ ...p, credits: v }))} />
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.rejectBtn} onPress={() => setSubjectModal(false)}><Text style={styles.rejectBtnText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={styles.approveBtn} onPress={handleAddSubject}><Text style={styles.whiteBtnText}>Save</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={assignModal} transparent animationType="fade" onRequestClose={() => setAssignModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>Create Assignment</Text>
            <TextInput style={styles.input} placeholder="Assignment Title *" value={assignForm.title} onChangeText={(v) => setAssignForm((p) => ({ ...p, title: v }))} />
            <TextInput style={styles.input} placeholder="Subject *" value={assignForm.subject} onChangeText={(v) => setAssignForm((p) => ({ ...p, subject: v }))} />
            <TextInput style={styles.input} placeholder="Due Date (YYYY-MM-DD)" value={assignForm.dueDate} onChangeText={(v) => setAssignForm((p) => ({ ...p, dueDate: v }))} />
            <TextInput style={[styles.input, { height: 70 }]} multiline placeholder="Description" value={assignForm.description} onChangeText={(v) => setAssignForm((p) => ({ ...p, description: v }))} />
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.rejectBtn} onPress={() => setAssignModal(false)}><Text style={styles.rejectBtnText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={styles.approveBtn} onPress={handleAddAssignment}><Text style={styles.whiteBtnText}>Create</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={subModal} transparent animationType="fade" onRequestClose={() => setSubModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>Assign Substitution</Text>
            <TextInput style={styles.input} placeholder="Original Faculty *" value={subForm.originalFaculty} onChangeText={(v) => setSubForm((p) => ({ ...p, originalFaculty: v }))} />
            <TextInput style={styles.input} placeholder="Substitute Faculty *" value={subForm.substituteFaculty} onChangeText={(v) => setSubForm((p) => ({ ...p, substituteFaculty: v }))} />
            <TextInput style={styles.input} placeholder="Subject *" value={subForm.subject} onChangeText={(v) => setSubForm((p) => ({ ...p, subject: v }))} />
            <TextInput style={styles.input} placeholder="Date (YYYY-MM-DD)" value={subForm.date} onChangeText={(v) => setSubForm((p) => ({ ...p, date: v }))} />
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.rejectBtn} onPress={() => setSubModal(false)}><Text style={styles.rejectBtnText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={styles.approveBtn} onPress={handleAddSubstitution}><Text style={styles.whiteBtnText}>Assign</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={supportModal} transparent animationType="fade" onRequestClose={() => setSupportModal(false)}>
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
            <View style={styles.modalCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle}>+ New Department Escalation Request</Text>
                <TouchableOpacity onPress={() => setSupportModal(false)}>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#64748B' }}>✕</Text>
                </TouchableOpacity>
              </View>

              <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginTop: 4 }}>Request Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {[
                  'Faculty Support',
                  'Student Escalations',
                  'Resource Requests',
                  'Exam Support',
                  'Budget & Finance',
                  'Placement Coordination',
                  'Academic Planning',
                ].map((cat) => {
                  const active = supportForm.category === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[styles.pillBlue, { paddingHorizontal: 10, paddingVertical: 6, backgroundColor: active ? '#2563EB' : '#F8FAFC', borderWidth: 1, borderColor: active ? '#2563EB' : '#CBD5E1' }]}
                      onPress={() => setSupportForm((p) => ({ ...p, category: cat }))}
                    >
                      <Text style={{ color: active ? '#FFFFFF' : '#334155', fontSize: 12, fontWeight: '700' }}>{cat}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155' }}>Subject / Sub-Topic *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Computer Lab Equipment, Student Disciplinary Appeal"
                value={supportForm.subject}
                onChangeText={(v) => setSupportForm((p) => ({ ...p, subject: v }))}
              />

              <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155' }}>Priority Level</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {[
                  { key: 'Low', label: 'Low Priority' },
                  { key: 'Medium', label: 'Medium Priority' },
                  { key: 'High', label: 'High Priority' },
                  { key: 'Critical', label: 'Critical' },
                ].map((pr) => {
                  const active = supportForm.priority === pr.key;
                  return (
                    <TouchableOpacity
                      key={pr.key}
                      style={[styles.pillBlue, { paddingHorizontal: 10, paddingVertical: 6, backgroundColor: active ? '#2563EB' : '#F8FAFC', borderWidth: 1, borderColor: active ? '#2563EB' : '#CBD5E1' }]}
                      onPress={() => setSupportForm((p) => ({ ...p, priority: pr.key }))}
                    >
                      <Text style={{ color: active ? '#FFFFFF' : '#334155', fontSize: 12, fontWeight: '700' }}>{pr.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155' }}>Detailed Description *</Text>
              <TextInput
                style={[styles.input, { height: 95, textAlignVertical: 'top' }]}
                multiline
                placeholder="Provide detailed description of the escalation, resource requirement, or action needed..."
                value={supportForm.description}
                onChangeText={(v) => setSupportForm((p) => ({ ...p, description: v }))}
              />

              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.rejectBtn} onPress={() => setSupportModal(false)}>
                  <Text style={styles.rejectBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.approveBtn} onPress={handleAddSupport}>
                  <Text style={styles.whiteBtnText}>Submit Request</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={referralModal} transparent animationType="fade" onRequestClose={() => setReferralModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>Add Business Referral</Text>
            <TextInput style={styles.input} placeholder="Contact Name *" value={referralForm.name} onChangeText={(v) => setReferralForm((p) => ({ ...p, name: v }))} />
            <TextInput style={styles.input} placeholder="Phone Number *" keyboardType="phone-pad" value={referralForm.phone} onChangeText={(v) => setReferralForm((p) => ({ ...p, phone: v }))} />
            <TextInput style={styles.input} placeholder="Email" keyboardType="email-address" autoCapitalize="none" value={referralForm.email} onChangeText={(v) => setReferralForm((p) => ({ ...p, email: v }))} />
            <TextInput style={[styles.input, { height: 60 }]} multiline placeholder="Notes" value={referralForm.notes} onChangeText={(v) => setReferralForm((p) => ({ ...p, notes: v }))} />
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.rejectBtn} onPress={() => setReferralModal(false)}><Text style={styles.rejectBtnText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={styles.approveBtn} onPress={handleAddReferral}><Text style={styles.whiteBtnText}>Submit</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={studentModal} transparent animationType="fade" onRequestClose={() => setStudentModal(false)}>
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
            <View style={styles.modalCard}>
              <Text style={styles.sectionTitle}>Add Student ({user.department || 'Dept'})</Text>
              <TextInput style={styles.input} placeholder="Full Name *" value={studentForm.name} onChangeText={(v) => setStudentForm((p) => ({ ...p, name: v }))} />
              <TextInput style={styles.input} placeholder="Roll / Admission No *" autoCapitalize="characters" value={studentForm.rollNo} onChangeText={(v) => setStudentForm((p) => ({ ...p, rollNo: v }))} />
              <TextInput style={styles.input} placeholder="Email *" autoCapitalize="none" keyboardType="email-address" value={studentForm.email} onChangeText={(v) => setStudentForm((p) => ({ ...p, email: v }))} />
              <TextInput style={styles.input} placeholder="10-Digit Phone" keyboardType="phone-pad" value={studentForm.phone} onChangeText={(v) => setStudentForm((p) => ({ ...p, phone: v }))} />
              <TextInput style={styles.input} placeholder="Semester (e.g. Sem 1)" value={studentForm.sem} onChangeText={(v) => setStudentForm((p) => ({ ...p, sem: v }))} />
              <TextInput style={styles.input} placeholder="Section (e.g. A)" value={studentForm.section} onChangeText={(v) => setStudentForm((p) => ({ ...p, section: v }))} />
              <TextInput style={styles.input} placeholder="Academic Year (e.g. 2026-27)" value={studentForm.academicYear} onChangeText={(v) => setStudentForm((p) => ({ ...p, academicYear: v }))} />
              <TextInput style={styles.input} placeholder="Login Password (default: 123456)" secureTextEntry value={studentForm.password} onChangeText={(v) => setStudentForm((p) => ({ ...p, password: v }))} />
              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.rejectBtn} onPress={() => setStudentModal(false)}><Text style={styles.rejectBtnText}>Cancel</Text></TouchableOpacity>
                <TouchableOpacity style={styles.approveBtn} onPress={handleAddStudent}><Text style={styles.whiteBtnText}>Save Student</Text></TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={staffModal} transparent animationType="fade" onRequestClose={() => setStaffModal(false)}>
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
            <View style={styles.modalCard}>
              <Text style={styles.sectionTitle}>Add Staff ({user.department || 'Dept'})</Text>
              <TextInput style={styles.input} placeholder="Full Name *" value={staffForm.name} onChangeText={(v) => setStaffForm((p) => ({ ...p, name: v }))} />
              <TextInput style={styles.input} placeholder="Employee ID (optional)" autoCapitalize="characters" value={staffForm.id} onChangeText={(v) => setStaffForm((p) => ({ ...p, id: v }))} />
              <TextInput style={styles.input} placeholder="Email *" autoCapitalize="none" keyboardType="email-address" value={staffForm.email} onChangeText={(v) => setStaffForm((p) => ({ ...p, email: v }))} />
              <TextInput style={styles.input} placeholder="10-Digit Phone" keyboardType="phone-pad" value={staffForm.phone} onChangeText={(v) => setStaffForm((p) => ({ ...p, phone: v }))} />
              <TextInput style={styles.input} placeholder="Designation (e.g. Assistant Prof.)" value={staffForm.designation} onChangeText={(v) => setStaffForm((p) => ({ ...p, designation: v }))} />
              <TextInput style={styles.input} placeholder="Qualification (e.g. M.E, Ph.D)" value={staffForm.qualification} onChangeText={(v) => setStaffForm((p) => ({ ...p, qualification: v }))} />
              <TextInput style={styles.input} placeholder="Login Password (default: 123456)" secureTextEntry value={staffForm.password} onChangeText={(v) => setStaffForm((p) => ({ ...p, password: v }))} />
              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.rejectBtn} onPress={() => setStaffModal(false)}><Text style={styles.rejectBtnText}>Cancel</Text></TouchableOpacity>
                <TouchableOpacity style={styles.approveBtn} onPress={handleAddStaff}><Text style={styles.whiteBtnText}>Save Staff</Text></TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={allocModal} transparent animationType="fade" onRequestClose={() => setAllocModal(false)}>
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
            <View style={styles.modalCard}>
              <Text style={styles.sectionTitle}>Add Faculty Allocation</Text>
              <Text style={styles.mutedText}>Select Faculty *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 44 }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {staff.map((s) => {
                    const sid = String(s._id || s.id);
                    const selected = allocForm.staffId === sid;
                    return (
                      <TouchableOpacity
                        key={sid}
                        style={[styles.pillBlue, { paddingVertical: 6, paddingHorizontal: 10, backgroundColor: selected ? '#2563EB' : '#EFF6FF' }]}
                        onPress={() => setAllocForm((p) => ({ ...p, staffId: sid, staffName: s.name }))}
                      >
                        <Text style={{ color: selected ? '#FFFFFF' : '#2563EB', fontSize: 12, fontWeight: '700' }}>{s.name}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
              <Text style={styles.mutedText}>Select Subject *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 44 }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {subjects.map((sub) => {
                    const subId = String(sub._id || sub.id);
                    const subName = sub.name || sub.subjectName || 'Subject';
                    const selected = allocForm.subjectId === subId;
                    return (
                      <TouchableOpacity
                        key={subId}
                        style={[styles.pillGreen, { paddingVertical: 6, paddingHorizontal: 10, backgroundColor: selected ? '#059669' : '#ECFDF5' }]}
                        onPress={() => setAllocForm((p) => ({ ...p, subjectId: subId, subjectName: subName }))}
                      >
                        <Text style={{ color: selected ? '#FFFFFF' : '#059669', fontSize: 12, fontWeight: '700' }}>{subName}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
              <TextInput style={styles.input} placeholder="Semester (e.g. Sem 1)" value={allocForm.semester} onChangeText={(v) => setAllocForm((p) => ({ ...p, semester: v }))} />
              <TextInput style={styles.input} placeholder="Section (e.g. A)" value={allocForm.section} onChangeText={(v) => setAllocForm((p) => ({ ...p, section: v }))} />
              <TextInput style={styles.input} placeholder="Academic Year (e.g. 2026-27)" value={allocForm.academicYear} onChangeText={(v) => setAllocForm((p) => ({ ...p, academicYear: v }))} />
              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.rejectBtn} onPress={() => setAllocModal(false)}><Text style={styles.rejectBtnText}>Cancel</Text></TouchableOpacity>
                <TouchableOpacity style={styles.approveBtn} onPress={handleAddAllocation}><Text style={styles.whiteBtnText}>Save Allocation</Text></TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={timetableModal} transparent animationType="fade" onRequestClose={() => setTimetableModal(false)}>
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
            <View style={styles.modalCard}>
              <Text style={styles.sectionTitle}>Schedule Class Slot</Text>
              <Text style={styles.mutedText}>Select Day *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 40 }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => {
                    const selected = ttForm.day === d;
                    return (
                      <TouchableOpacity
                        key={d}
                        style={[styles.pillBlue, { paddingVertical: 6, paddingHorizontal: 10, backgroundColor: selected ? '#2563EB' : '#EFF6FF' }]}
                        onPress={() => setTtForm((p) => ({ ...p, day: d }))}
                      >
                        <Text style={{ color: selected ? '#FFFFFF' : '#2563EB', fontSize: 12, fontWeight: '700' }}>{d.slice(0, 3)}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
              {subjects.length > 0 && (
                <>
                  <Text style={styles.mutedText}>Select Subject *</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 40 }}>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {subjects.map((sub) => {
                        const sId = String(sub._id || sub.id || '');
                        const sName = sub.subjectName || sub.name || 'Subject';
                        const selected = ttForm.subject === sName;
                        return (
                          <TouchableOpacity
                            key={sId || sName}
                            style={[styles.pillGreen, { paddingVertical: 6, paddingHorizontal: 10, backgroundColor: selected ? '#059669' : '#ECFDF5' }]}
                            onPress={() => {
                              const alloc = allocations.find((a) =>
                                (sId && String(a.subjectId || '') === sId) ||
                                String(a.subjectName || a.subject || '').toLowerCase() === sName.toLowerCase()
                              );
                              setTtForm((p) => ({
                                ...p,
                                subject: sName,
                                subjectId: sId,
                                faculty: alloc ? (alloc.staffName || alloc.staff?.name || p.faculty) : p.faculty,
                                staffId: alloc ? String(alloc.staffId || alloc.staff?._id || p.staffId) : p.staffId,
                                semester: alloc?.semester || p.semester,
                                section: alloc?.section || p.section,
                              }));
                            }}
                          >
                            <Text style={{ color: selected ? '#FFFFFF' : '#059669', fontSize: 12, fontWeight: '700' }}>{sName}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </ScrollView>
                </>
              )}
              {staff.length > 0 && (
                <>
                  <Text style={styles.mutedText}>Select Faculty (Auto-filled if allocated)</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 40 }}>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {staff.map((st) => {
                        const stId = String(st._id || st.id || '');
                        const selected = ttForm.faculty === st.name;
                        return (
                          <TouchableOpacity
                            key={stId || st.name}
                            style={[styles.pillBlue, { paddingVertical: 6, paddingHorizontal: 10, backgroundColor: selected ? '#2563EB' : '#EFF6FF' }]}
                            onPress={() => setTtForm((p) => ({ ...p, faculty: st.name, staffId: stId }))}
                          >
                            <Text style={{ color: selected ? '#FFFFFF' : '#2563EB', fontSize: 12, fontWeight: '700' }}>{st.name}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </ScrollView>
                </>
              )}
              <Text style={styles.mutedText}>Select Time Slot</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 40 }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {['09:00 AM - 10:00 AM', '10:00 AM - 11:00 AM', '11:15 AM - 12:15 PM', '01:30 PM - 02:30 PM', '02:30 PM - 03:30 PM'].map((slot) => {
                    const selected = ttForm.time === slot;
                    return (
                      <TouchableOpacity
                        key={slot}
                        style={[styles.pillBlue, { paddingVertical: 6, paddingHorizontal: 10, backgroundColor: selected ? '#2563EB' : '#EFF6FF' }]}
                        onPress={() => setTtForm((p) => ({ ...p, time: slot }))}
                      >
                        <Text style={{ color: selected ? '#FFFFFF' : '#2563EB', fontSize: 12, fontWeight: '700' }}>{slot}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
              <TextInput style={styles.input} placeholder="Time (e.g. 09:00 AM - 10:00 AM)" value={ttForm.time} onChangeText={(v) => setTtForm((p) => ({ ...p, time: v }))} />
              <TextInput style={styles.input} placeholder="Subject *" value={ttForm.subject} onChangeText={(v) => setTtForm((p) => ({ ...p, subject: v }))} />
              <TextInput style={styles.input} placeholder="Faculty Name" value={ttForm.faculty} onChangeText={(v) => setTtForm((p) => ({ ...p, faculty: v }))} />
              <TextInput style={styles.input} placeholder="Semester (e.g. Sem 1)" value={ttForm.semester} onChangeText={(v) => setTtForm((p) => ({ ...p, semester: v }))} />
              <TextInput style={styles.input} placeholder="Section (e.g. A)" value={ttForm.section} onChangeText={(v) => setTtForm((p) => ({ ...p, section: v }))} />
              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.rejectBtn} onPress={() => setTimetableModal(false)}><Text style={styles.rejectBtnText}>Cancel</Text></TouchableOpacity>
                <TouchableOpacity style={styles.approveBtn} onPress={handleAddTimetable}><Text style={styles.whiteBtnText}>Save Slot</Text></TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={examModal} transparent animationType="fade" onRequestClose={() => setExamModal(false)}>
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
            <View style={styles.modalCard}>
              <Text style={styles.sectionTitle}>Schedule Exam &amp; Duty</Text>
              <Text style={styles.mutedText}>Exam Type *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 40 }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {['Internal Assessment 1 (IA-1)', 'Internal Assessment 2 (IA-2)', 'Model Exam', 'End Semester'].map((et) => {
                    const selected = examForm.title === et;
                    return (
                      <TouchableOpacity
                        key={et}
                        style={[styles.pillBlue, { paddingVertical: 6, paddingHorizontal: 10, backgroundColor: selected ? '#2563EB' : '#EFF6FF' }]}
                        onPress={() => setExamForm((p) => ({ ...p, title: et }))}
                      >
                        <Text style={{ color: selected ? '#FFFFFF' : '#2563EB', fontSize: 12, fontWeight: '700' }}>{et}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
              {subjects.length > 0 && (
                <>
                  <Text style={styles.mutedText}>Select Subject *</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 40 }}>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {subjects.map((sub) => {
                        const sName = sub.subjectName || sub.name || 'Subject';
                        const selected = examForm.subject === sName;
                        return (
                          <TouchableOpacity
                            key={sub._id || sName}
                            style={[styles.pillGreen, { paddingVertical: 6, paddingHorizontal: 10, backgroundColor: selected ? '#059669' : '#ECFDF5' }]}
                            onPress={() => setExamForm((p) => ({ ...p, subject: sName }))}
                          >
                            <Text style={{ color: selected ? '#FFFFFF' : '#059669', fontSize: 12, fontWeight: '700' }}>{sName}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </ScrollView>
                </>
              )}
              {staff.length > 0 && (
                <>
                  <Text style={styles.mutedText}>Assign Invigilator</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 40 }}>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {staff.map((st) => {
                        const selected = examForm.invigilatorName === st.name;
                        return (
                          <TouchableOpacity
                            key={st._id || st.name}
                            style={[styles.pillBlue, { paddingVertical: 6, paddingHorizontal: 10, backgroundColor: selected ? '#2563EB' : '#EFF6FF' }]}
                            onPress={() => setExamForm((p) => ({ ...p, invigilatorName: st.name }))}
                          >
                            <Text style={{ color: selected ? '#FFFFFF' : '#2563EB', fontSize: 12, fontWeight: '700' }}>{st.name}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </ScrollView>
                </>
              )}
              <TextInput style={styles.input} placeholder="Subject *" value={examForm.subject} onChangeText={(v) => setExamForm((p) => ({ ...p, subject: v }))} />
              <TextInput style={styles.input} placeholder="Date (YYYY-MM-DD) *" value={examForm.date} onChangeText={(v) => setExamForm((p) => ({ ...p, date: v }))} />
              <TextInput style={styles.input} placeholder="Time Window (e.g. 10:00 AM - 12:00 PM)" value={examForm.time} onChangeText={(v) => setExamForm((p) => ({ ...p, time: v }))} />
              <TextInput style={styles.input} placeholder="Venue / Hall (e.g. Block A - 301)" value={examForm.room} onChangeText={(v) => setExamForm((p) => ({ ...p, room: v }))} />
              <TextInput style={styles.input} placeholder="Max Marks (default: 100)" keyboardType="numeric" value={examForm.maxMarks} onChangeText={(v) => setExamForm((p) => ({ ...p, maxMarks: v }))} />
              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.rejectBtn} onPress={() => setExamModal(false)}><Text style={styles.rejectBtnText}>Cancel</Text></TouchableOpacity>
                <TouchableOpacity style={styles.approveBtn} onPress={handleAddExam}><Text style={styles.whiteBtnText}>Schedule Exam</Text></TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={marksModal} transparent animationType="fade" onRequestClose={() => setMarksModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>Enter Student Marks</Text>
            <TextInput style={styles.input} placeholder="Student Name *" value={marksForm.studentName} onChangeText={(v) => setMarksForm((p) => ({ ...p, studentName: v }))} />
            <TextInput style={styles.input} placeholder="Subject *" value={marksForm.subject} onChangeText={(v) => setMarksForm((p) => ({ ...p, subject: v }))} />
            <TextInput style={styles.input} placeholder="Total Marks *" keyboardType="numeric" value={marksForm.totalMarks} onChangeText={(v) => setMarksForm((p) => ({ ...p, totalMarks: v }))} />
            <TextInput style={styles.input} placeholder="Exam Type (Internal / Semester)" value={marksForm.examType} onChangeText={(v) => setMarksForm((p) => ({ ...p, examType: v }))} />
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.rejectBtn} onPress={() => setMarksModal(false)}><Text style={styles.rejectBtnText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={styles.approveBtn} onPress={handleAddMarks}><Text style={styles.whiteBtnText}>Save</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={placementModal} transparent animationType="fade" onRequestClose={() => setPlacementModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>Add Placement Drive</Text>
            <TextInput style={styles.input} placeholder="Company Name *" value={placeForm.company} onChangeText={(v) => setPlaceForm((p) => ({ ...p, company: v }))} />
            <TextInput style={styles.input} placeholder="Job Role *" value={placeForm.role} onChangeText={(v) => setPlaceForm((p) => ({ ...p, role: v }))} />
            <TextInput style={styles.input} placeholder="Package / CTC (e.g. 6 LPA)" value={placeForm.package} onChangeText={(v) => setPlaceForm((p) => ({ ...p, package: v }))} />
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.rejectBtn} onPress={() => setPlacementModal(false)}><Text style={styles.rejectBtnText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={styles.approveBtn} onPress={handleAddPlacement}><Text style={styles.whiteBtnText}>Save</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={!!viewingAssignment} transparent animationType="fade" onRequestClose={() => setViewingAssignment(null)}>
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
            <View style={styles.modalCard}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sectionTitle}>{viewingAssignment?.title || 'Assignment'} — Submissions</Text>
                  <Text style={styles.mutedText}>
                    Subject: {viewingAssignment?.subject || '—'}{viewingAssignment?.faculty ? ` • Faculty: ${viewingAssignment.faculty}` : ''}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setViewingAssignment(null)}>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#64748B' }}>✕</Text>
                </TouchableOpacity>
              </View>

              {assignSubsLoading ? (
                <ActivityIndicator size="small" color="#2563EB" style={{ marginVertical: 20 }} />
              ) : assignSubs.length === 0 ? (
                <Text style={styles.emptyText}>No students have submitted this assignment yet.</Text>
              ) : (
                <View style={{ gap: 8, maxHeight: 360 }}>
                  <ScrollView nestedScrollEnabled contentContainerStyle={{ gap: 8 }}>
                    {assignSubs.map((s, idx) => (
                      <View key={s._id || idx} style={{ backgroundColor: '#F8FAFC', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#E2E8F0', gap: 4 }}>
                        <View style={styles.rowBetween}>
                          <Text style={styles.itemTitle}>{s.studentName || s.studentId || 'Student'}</Text>
                          <Text style={styles.pillGreen}>✓ Submitted</Text>
                        </View>
                        <View style={styles.rowBetween}>
                          <Text style={styles.mutedText}>
                            📅 {s.submittedAt || s.createdAt ? new Date(s.submittedAt || s.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                          </Text>
                          <Text style={styles.pillBlue}>
                            {s.marks !== undefined && s.marks !== null ? `${s.marks} / 100` : 'Pending Evaluation'}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </ScrollView>
                </View>
              )}

              <TouchableOpacity style={[styles.rejectBtn, { flex: 0 }]} onPress={() => setViewingAssignment(null)}>
                <Text style={styles.rejectBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  topBarLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIconBox: { width: 38, height: 38, borderRadius: 10, backgroundColor: '#1E293B', alignItems: 'center', justifyContent: 'center' },
  brandTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  brandSub: { fontSize: 11, color: '#64748B' },
  topBarRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconCircle: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center' },
  avatarCircle: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#0F172A', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  logoutCircle: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 14, paddingBottom: 28 },
  greetingTitle: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  greetingSub: { fontSize: 13, color: '#64748B', marginTop: 2 },
  whiteCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#E2E8F0', gap: 10, shadowColor: '#0F172A', shadowOpacity: 0.04, shadowRadius: 8, elevation: 1 },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  profileAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#0F172A', alignItems: 'center', justifyContent: 'center' },
  profileAvatarText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  profileLabel: { fontSize: 11, color: '#64748B', fontWeight: '600' },
  profileName: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  badgeRow: { flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap' },
  statBar: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 12, marginTop: 4 },
  statCell: { flex: 1, alignItems: 'center' },
  statVal: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  statLbl: { fontSize: 10, fontWeight: '700', color: '#64748B', marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  linkText: { fontSize: 13, fontWeight: '700', color: '#2563EB' },
  tileGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tileCard: { width: '31%', backgroundColor: '#FFFFFF', borderRadius: 12, padding: 10, alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0', gap: 6 },
  tileIcon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  tileTitle: { fontSize: 12, fontWeight: '700', color: '#0F172A', textAlign: 'center' },
  tileTag: { fontSize: 10, fontWeight: '600', color: '#64748B', backgroundColor: '#F1F5F9', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  listDivider: { borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  itemTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A', flex: 1 },
  mutedText: { fontSize: 12, color: '#64748B' },
  bodyText: { fontSize: 13, color: '#334155' },
  emptyText: { fontSize: 13, color: '#64748B', textAlign: 'center', paddingVertical: 12 },
  centerBox: { paddingVertical: 40, alignItems: 'center', gap: 8 },
  pillGray: { fontSize: 11, fontWeight: '700', color: '#475569', backgroundColor: '#F1F5F9', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  pillBlue: { fontSize: 11, fontWeight: '700', color: '#1D4ED8', backgroundColor: '#EFF6FF', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  pillGreen: { fontSize: 11, fontWeight: '700', color: '#15803D', backgroundColor: '#DCFCE7', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  pillRed: { fontSize: 11, fontWeight: '700', color: '#B91C1C', backgroundColor: '#FEE2E2', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  pillAmber: { fontSize: 11, fontWeight: '700', color: '#B45309', backgroundColor: '#FEF3C7', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  approveBtn: { flex: 1, backgroundColor: '#16A34A', paddingVertical: 9, borderRadius: 8, alignItems: 'center' },
  rejectBtn: { flex: 1, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', paddingVertical: 9, borderRadius: 8, alignItems: 'center' },
  rejectBtnText: { color: '#DC2626', fontWeight: '700', fontSize: 13 },
  primaryBtn: { backgroundColor: '#2563EB', paddingVertical: 11, borderRadius: 10, alignItems: 'center' },
  whiteBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  searchInput: { backgroundColor: '#FFFFFF', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, borderWidth: 1, borderColor: '#CBD5E1', fontSize: 14, color: '#0F172A' },
  bottomNav: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingVertical: 8, paddingHorizontal: 6 },
  bottomTab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  bottomTabLabel: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  bottomTabLabelActive: { color: '#0F172A', fontWeight: '800' },
  activeDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#0F172A', marginTop: 2 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'center', padding: 18 },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, gap: 10 },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 14, backgroundColor: '#F8FAFC', color: '#0F172A' },
});
