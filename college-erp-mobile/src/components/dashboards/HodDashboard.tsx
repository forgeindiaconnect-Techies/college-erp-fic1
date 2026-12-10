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

type Props = {
  user: MobileUser;
  onLogout: () => void;
};

type HodTab = 'home' | 'modules' | 'leaves' | 'reports' | 'profile';
type HodModuleKey =
  | 'dashboard'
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
  { key: 'leaves', label: 'Leave Approvals', icon: '📋', bg: '#FFFBEB', tag: 'Workflow' },
  { key: 'subjects', label: 'Subjects', icon: '📚', bg: '#F5F3FF', tag: 'Syllabus' },
  { key: 'timetable', label: 'Timetable', icon: '🗓️', bg: '#ECFEFF', tag: 'Schedule' },
  { key: 'results', label: 'Results', icon: '🏆', bg: '#FEF2F2', tag: 'Marks' },
];

const ALL_MODULES: { key: HodModuleKey; label: string; icon: string; bg: string; group: string }[] = [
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
  const [books, setBooks] = useState<any[]>([]);
  const [parcels, setParcels] = useState<any[]>([]);
  const [substitutions, setSubstitutions] = useState<any[]>([]);
  const [salaries, setSalaries] = useState<any[]>([]);

  const [announceModal, setAnnounceModal] = useState(false);
  const [announceTitle, setAnnounceTitle] = useState('');
  const [announceMsg, setAnnounceMsg] = useState('');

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
        for (const k of ['data', 'students', 'staff', 'subjects', 'leaves', 'announcements', 'assignments', 'timetable', 'exams', 'marks', 'jobs', 'books', 'parcels', 'substitutions', 'salaries', 'records']) {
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

      const [st, sf, sub, lv, ann, asg, tt, ex, mk, jb, bk, pr, subs, sal] = await Promise.all([
        safeGet('/students'), safeGet('/staff'), safeGet('/subjects'), safeGet('/leaves'),
        safeGet('/announcements'), safeGet('/assignments'), safeGet('/timetable'), safeGet('/exams'),
        safeGet('/marks'), safeGet('/placement/jobs'), safeGet('/library/books'), safeGet('/parcels'),
        safeGet('/substitutions'), safeGet('/salaries'),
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

      setStudents(filterByDeptOrAll(st));
      setStaff(filterByDeptOrAll(sf));
      setSubjects(filterByDeptOrAll(sub));
      setLeaves(lv);
      setAnnouncements(ann);
      setAssignments(asg.filter(matchDept));
      setTimetable(tt.filter(matchDept));
      setExams(ex);
      setMarks(mk);
      setJobs(jb);
      setBooks(bk);
      setParcels(pr);
      setSubstitutions(subs);
      setSalaries(sal);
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
      Alert.alert('Validation', 'Title and message are required.');
      return;
    }
    try {
      await apiFetch('/announcements', {
        method: 'POST',
        body: JSON.stringify({ title: announceTitle.trim(), message: announceMsg.trim(), department: user.department || 'All', targetRole: 'All' }),
      });
      setAnnounceModal(false);
      setAnnounceTitle('');
      setAnnounceMsg('');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to post announcement.');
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
      case 'students':
      case 'promotion': {
        const list = students.filter((s) => !q || (s.name || '').toLowerCase().includes(q) || (s.id || s.rollNo || '').toLowerCase().includes(q));
        return list.length === 0 ? renderEmpty('No students found.') : list.map((s, idx) => (
          <View key={s._id || idx} style={styles.whiteCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.itemTitle}>{s.name}</Text>
              <Text style={styles.pillBlue}>{s.id || s.rollNo || 'ID'}</Text>
            </View>
            <Text style={styles.mutedText}>{s.dept || s.department || user.department} • {s.sem || s.semester || 'Sem 1'} • Attendance: {s.attendance ?? 0}%</Text>
          </View>
        ));
      }
      case 'staff':
      case 'faculty-allocation': {
        const list = staff.filter((s) => !q || (s.name || '').toLowerCase().includes(q));
        return list.length === 0 ? renderEmpty('No staff found.') : list.map((s, idx) => (
          <View key={s._id || idx} style={styles.whiteCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.itemTitle}>{s.name}</Text>
              <Text style={styles.pillGreen}>{s.designation || s.role || 'Faculty'}</Text>
            </View>
            <Text style={styles.mutedText}>{s.email || '—'} • {s.phone || '—'}</Text>
          </View>
        ));
      }
      case 'subjects': {
        const list = subjects.filter((s) => !q || (s.name || s.subjectName || '').toLowerCase().includes(q));
        return list.length === 0 ? renderEmpty('No subjects found.') : list.map((s, idx) => (
          <View key={s._id || idx} style={styles.whiteCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.itemTitle}>{s.name || s.subjectName}</Text>
              <Text style={styles.pillBlue}>{s.code || s.subjectCode || 'SUB'}</Text>
            </View>
            <Text style={styles.mutedText}>Semester: {s.semester || s.sem || '—'} • Credits: {s.credits || 3}</Text>
          </View>
        ));
      }
      case 'leaves': {
        const list = leaves.filter((l) => !q || (l.staffName || l.name || '').toLowerCase().includes(q));
        return list.length === 0 ? renderEmpty('No leave requests found.') : list.map((l, idx) => {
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
        });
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
      case 'assignments':
        return assignments.length === 0 ? renderEmpty('No assignments found.') : assignments.map((a, idx) => (
          <View key={a._id || idx} style={styles.whiteCard}>
            <Text style={styles.itemTitle}>{a.title}</Text>
            <Text style={styles.mutedText}>{a.subject || 'Subject'} • Due: {a.dueDate || '—'}</Text>
          </View>
        ));
      case 'timetable':
        return timetable.length === 0 ? renderEmpty('No timetable entries found.') : timetable.map((t, idx) => (
          <View key={t._id || idx} style={styles.whiteCard}>
            <Text style={styles.itemTitle}>{t.day || 'Schedule'} — {t.subject || t.subjectName}</Text>
            <Text style={styles.mutedText}>{t.time || t.period || '—'} • {t.faculty || t.staffName || ''}</Text>
          </View>
        ));
      case 'substitution':
        return substitutions.length === 0 ? renderEmpty('No faculty substitutions found.') : substitutions.map((s, idx) => (
          <View key={s._id || idx} style={styles.whiteCard}>
            <Text style={styles.itemTitle}>{s.originalFaculty || 'Faculty'} → {s.substituteFaculty || 'Substitute'}</Text>
            <Text style={styles.mutedText}>{s.date || '—'} • {s.subject || '—'}</Text>
          </View>
        ));
      case 'exams':
        return exams.length === 0 ? renderEmpty('No exam schedules found.') : exams.map((e, idx) => (
          <View key={e._id || idx} style={styles.whiteCard}>
            <Text style={styles.itemTitle}>{e.title || e.examName || e.subject}</Text>
            <Text style={styles.mutedText}>{e.date || '—'} • {e.department || 'All'}</Text>
          </View>
        ));
      case 'results':
        return marks.length === 0 ? renderEmpty('No exam results found.') : marks.slice(0, 30).map((m, idx) => (
          <View key={m._id || idx} style={styles.whiteCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.itemTitle}>{m.studentName || m.studentId}</Text>
              <Text style={styles.pillBlue}>{m.totalMarks ?? m.marksObtained ?? 0}</Text>
            </View>
            <Text style={styles.mutedText}>{m.subject || 'Subject'} • {m.examType || 'Exam'}</Text>
          </View>
        ));
      case 'placement':
        return jobs.length === 0 ? renderEmpty('No placement drives found.') : jobs.map((j, idx) => (
          <View key={j._id || idx} style={styles.whiteCard}>
            <Text style={styles.itemTitle}>{j.company || j.companyName} — {j.role || j.title}</Text>
            <Text style={styles.mutedText}>CTC: {j.package || j.ctc || '—'}</Text>
          </View>
        ));
      case 'library':
        return books.length === 0 ? renderEmpty('No library books found.') : books.slice(0, 30).map((b, idx) => (
          <View key={b._id || idx} style={styles.whiteCard}>
            <Text style={styles.itemTitle}>{b.title}</Text>
            <Text style={styles.mutedText}>{b.author || 'Author'} • Available: {b.availableCopies ?? b.copies ?? 0}</Text>
          </View>
        ));
      case 'parcels':
        return parcels.length === 0 ? renderEmpty('No gate deliveries found.') : parcels.map((p, idx) => (
          <View key={p._id || idx} style={styles.whiteCard}>
            <Text style={styles.itemTitle}>{p.recipientName || p.title || 'Parcel'}</Text>
            <Text style={styles.mutedText}>Status: {p.status || 'At Gate'}</Text>
          </View>
        ));
      case 'payroll':
        return salaries.length === 0 ? renderEmpty('No payroll records found.') : salaries.slice(0, 20).map((s, idx) => (
          <View key={s._id || idx} style={styles.whiteCard}>
            <Text style={styles.itemTitle}>{s.staffName || s.employeeName || user.name}</Text>
            <Text style={styles.mutedText}>Net: ₹{s.netSalary || s.amount || 0} • {s.status || 'Paid'}</Text>
          </View>
        ));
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

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadAll(true)} />}
      >
        {apiError && (
          <View style={{ backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', borderRadius: 10, padding: 10 }}>
            <Text style={{ color: '#991B1B', fontSize: 12, fontWeight: '700' }}>API Notice: {apiError}</Text>
          </View>
        )}
        {activeTab === 'home' && (
          <>
            <View style={{ marginBottom: 4 }}>
              <Text style={styles.greetingTitle}>Hello, {user.name} 👋</Text>
              <Text style={styles.greetingSub}>Managing {user.department || 'Department'} operations</Text>
            </View>

            {/* Profile & 4-Stat Card */}
            <View style={styles.whiteCard}>
              <View style={styles.profileRow}>
                <View style={styles.profileAvatar}>
                  <Text style={styles.profileAvatarText}>{initials}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.profileLabel}>Head of Department</Text>
                  <Text style={styles.profileName}>{user.name}</Text>
                  <View style={styles.badgeRow}>
                    <Text style={styles.pillGray}>ID: {user.referenceId || 'HOD'}</Text>
                    <Text style={styles.pillGreen}>{user.department || 'Department'}</Text>
                  </View>
                </View>
              </View>
              <View style={styles.statBar}>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#2563EB' }]}>{students.length}</Text>
                  <Text style={styles.statLbl}>STUDENTS</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#059669' }]}>{staff.length}</Text>
                  <Text style={styles.statLbl}>STAFF</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#7C3AED' }]}>{subjects.length}</Text>
                  <Text style={styles.statLbl}>SUBJECTS</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#D97706' }]}>{pendingLeavesCount}</Text>
                  <Text style={styles.statLbl}>LEAVES</Text>
                </View>
              </View>
            </View>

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
                  placeholder="Search records..."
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
          return (
            <>
              <Text style={styles.sectionTitle}>Department Leave Approvals ({leaves.length})</Text>
              {leaves.length === 0 ? renderEmpty('No leave requests found.') : leaves.map((l, idx) => {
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
            </>
          );
        })()}

        {activeTab === 'reports' && (
          <View style={styles.whiteCard}>
            <Text style={styles.sectionTitle}>Department Analytics</Text>
            <Text style={styles.bodyText}>Department: {user.department || 'General'}</Text>
            <Text style={styles.bodyText}>Total Students: {students.length}</Text>
            <Text style={styles.bodyText}>Total Faculty &amp; Staff: {staff.length}</Text>
            <Text style={styles.bodyText}>Total Subjects: {subjects.length}</Text>
            <Text style={styles.bodyText}>Pending Leave Approvals: {pendingLeavesCount}</Text>
          </View>
        )}

        {activeTab === 'profile' && (
          <View style={styles.whiteCard}>
            <Text style={styles.sectionTitle}>HOD Profile</Text>
            <Text style={styles.bodyText}>Name: {user.name}</Text>
            <Text style={styles.bodyText}>Email: {user.email}</Text>
            <Text style={styles.bodyText}>Department: {user.department || 'General'}</Text>
            <Text style={styles.bodyText}>College ID: {user.collegeId || '—'}</Text>
            <TouchableOpacity style={[styles.rejectBtn, { marginTop: 12 }]} onPress={onLogout}>
              <Text style={styles.rejectBtnText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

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
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>Post Announcement</Text>
            <TextInput style={styles.input} placeholder="Title" value={announceTitle} onChangeText={setAnnounceTitle} />
            <TextInput style={[styles.input, { height: 80 }]} multiline placeholder="Message..." value={announceMsg} onChangeText={setAnnounceMsg} />
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.rejectBtn} onPress={() => setAnnounceModal(false)}>
                <Text style={styles.rejectBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.approveBtn} onPress={handleCreateAnnouncement}>
                <Text style={styles.whiteBtnText}>Publish</Text>
              </TouchableOpacity>
            </View>
          </View>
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
