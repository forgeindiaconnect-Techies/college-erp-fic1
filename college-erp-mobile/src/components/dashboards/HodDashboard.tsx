import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { getApiBaseUrl, type MobileUser } from '../../services/api';

type Props = {
  user: MobileUser;
  onLogout: () => void;
};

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

const MODULE_GROUPS: { group: string; items: { key: HodModuleKey; label: string; icon: string }[] }[] = [
  {
    group: 'Overview',
    items: [{ key: 'dashboard', label: 'Dashboard', icon: '📊' }],
  },
  {
    group: 'Department Management',
    items: [
      { key: 'students', label: 'Students', icon: '🎓' },
      { key: 'staff', label: 'Staff', icon: '👨‍🏫' },
    ],
  },
  {
    group: 'Academic Operations',
    items: [
      { key: 'subjects', label: 'Subjects', icon: '📚' },
      { key: 'faculty-allocation', label: 'Faculty Allocation', icon: '🔗' },
      { key: 'assignments', label: 'Assignments', icon: '📝' },
      { key: 'attendance', label: 'Student Attendance', icon: '✅' },
      { key: 'timetable', label: 'Class Timetable', icon: '🗓️' },
      { key: 'substitution', label: 'Faculty Substitution', icon: '🔄' },
      { key: 'exams', label: 'Exam Duty Center', icon: '🧾' },
      { key: 'promotion', label: 'Student Promotion', icon: '⬆️' },
      { key: 'results', label: 'Results', icon: '🏆' },
    ],
  },
  {
    group: 'Resources & Career',
    items: [
      { key: 'placement', label: 'Placement', icon: '💼' },
      { key: 'library', label: 'Library', icon: '🏛️' },
    ],
  },
  {
    group: 'Communication & Workflow',
    items: [
      { key: 'leaves', label: 'Leave Approvals', icon: '📋' },
      { key: 'announcements', label: 'Announcements', icon: '📢' },
      { key: 'parcels', label: 'Gate Deliveries & Parcels', icon: '📦' },
      { key: 'support', label: 'Support Center', icon: '🛟' },
    ],
  },
  {
    group: 'Analytics & Admin',
    items: [
      { key: 'reports', label: 'Reports', icon: '📈' },
      { key: 'payroll', label: 'Payroll', icon: '💰' },
      { key: 'settings', label: 'Settings', icon: '⚙️' },
    ],
  },
];

export default function HodDashboard({ user, onLogout }: Props) {
  const [activeModule, setActiveModule] = useState<HodModuleKey>('dashboard');
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  // Live backend state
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

  // Announcement Modal
  const [announceModal, setAnnounceModal] = useState(false);
  const [announceTitle, setAnnounceTitle] = useState('');
  const [announceMsg, setAnnounceMsg] = useState('');

  const apiFetch = useCallback(async (path: string, options: RequestInit = {}) => {
    const baseUrl = getApiBaseUrl();
    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user.token}`,
        ...(options.headers || {}),
      },
    });
    const text = await res.text();
    let data: any = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    if (!res.ok) {
      throw new Error(data?.message || `Request failed (${res.status})`);
    }
    return data;
  }, [user.token]);

  const loadAll = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const safeGet = async (p: string) => {
        try {
          const d = await apiFetch(p);
          return Array.isArray(d) ? d : Array.isArray(d?.data) ? d.data : [];
        } catch {
          return [];
        }
      };

      const [st, sf, sub, lv, ann, asg, tt, ex, mk, jb, bk, pr, subs, sal] = await Promise.all([
        safeGet('/students'),
        safeGet('/staff'),
        safeGet('/subjects'),
        safeGet('/leaves'),
        safeGet('/announcements'),
        safeGet('/assignments'),
        safeGet('/timetable'),
        safeGet('/exams'),
        safeGet('/marks'),
        safeGet('/placement/jobs'),
        safeGet('/library/books'),
        safeGet('/parcels'),
        safeGet('/substitutions'),
        safeGet('/salaries'),
      ]);

      const dept = (user.department || '').trim().toLowerCase();
      const matchDept = (item: any) => {
        if (!dept) return true;
        const d = String(item.department || item.dept || '').trim().toLowerCase();
        return !d || d.includes(dept) || dept.includes(d);
      };

      setStudents(st.filter(matchDept));
      setStaff(sf.filter(matchDept));
      setSubjects(sub.filter(matchDept));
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

  useEffect(() => {
    loadAll(false);
  }, [loadAll]);

  const handleLeaveAction = async (id: string, action: 'approve' | 'reject') => {
    try {
      await apiFetch(`/leaves/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          action,
          status: action === 'approve' ? 'HOD Approved – Pending Admin Approval' : 'Rejected',
          remarks: action === 'approve' ? `Approved by HOD ${user.name}` : `Rejected by HOD ${user.name}`,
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
        body: JSON.stringify({
          title: announceTitle.trim(),
          message: announceMsg.trim(),
          department: user.department || 'All',
          targetRole: 'All',
        }),
      });
      setAnnounceModal(false);
      setAnnounceTitle('');
      setAnnounceMsg('');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to post announcement.');
    }
  };

  const currentModuleMeta = useMemo(() => {
    for (const g of MODULE_GROUPS) {
      const found = g.items.find((i) => i.key === activeModule);
      if (found) return found;
    }
    return { key: 'dashboard', label: 'Dashboard', icon: '📊' };
  }, [activeModule]);

  const q = search.trim().toLowerCase();

  const renderEmpty = (msg: string) => (
    <View style={styles.emptyBox}>
      <Text style={styles.emptyText}>{msg}</Text>
    </View>
  );

  const renderContent = () => {
    if (loading) {
      return (
        <View style={styles.centerLoader}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.loaderText}>Syncing {user.department || 'Department'} records...</Text>
        </View>
      );
    }

    switch (activeModule) {
      case 'dashboard': {
        const pendingLeaves = leaves.filter((l) => String(l.status || '').toLowerCase().includes('pending')).length;
        return (
          <View style={styles.sectionGap}>
            <View style={styles.kpiGrid}>
              <View style={[styles.kpiCard, { borderLeftColor: '#4F46E5' }]}>
                <Text style={styles.kpiLabel}>Students</Text>
                <Text style={styles.kpiValue}>{students.length}</Text>
              </View>
              <View style={[styles.kpiCard, { borderLeftColor: '#059669' }]}>
                <Text style={styles.kpiLabel}>Faculty & Staff</Text>
                <Text style={[styles.kpiValue, { color: '#059669' }]}>{staff.length}</Text>
              </View>
              <View style={[styles.kpiCard, { borderLeftColor: '#0284C7' }]}>
                <Text style={styles.kpiLabel}>Subjects</Text>
                <Text style={[styles.kpiValue, { color: '#0284C7' }]}>{subjects.length}</Text>
              </View>
              <View style={[styles.kpiCard, { borderLeftColor: '#D97706' }]}>
                <Text style={styles.kpiLabel}>Pending Leaves</Text>
                <Text style={[styles.kpiValue, { color: '#D97706' }]}>{pendingLeaves}</Text>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Quick Actions</Text>
              <View style={styles.quickGrid}>
                {[
                  { key: 'leaves' as HodModuleKey, label: 'Leave Approvals' },
                  { key: 'students' as HodModuleKey, label: 'Students' },
                  { key: 'staff' as HodModuleKey, label: 'Staff' },
                  { key: 'timetable' as HodModuleKey, label: 'Timetable' },
                ].map((btn) => (
                  <TouchableOpacity key={btn.key} style={styles.quickBtn} onPress={() => setActiveModule(btn.key)}>
                    <Text style={styles.quickBtnText}>{btn.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Recent Announcements ({announcements.length})</Text>
              {announcements.length === 0
                ? renderEmpty('No announcements found.')
                : announcements.slice(0, 3).map((a, idx) => (
                    <View key={a._id || idx} style={styles.listRow}>
                      <Text style={styles.rowTitle}>{a.title}</Text>
                      <Text style={styles.rowSub}>{a.message || a.description}</Text>
                    </View>
                  ))}
            </View>
          </View>
        );
      }

      case 'students':
      case 'promotion': {
        const list = students.filter((s) => !q || (s.name || '').toLowerCase().includes(q) || (s.id || s.rollNo || '').toLowerCase().includes(q));
        return list.length === 0
          ? renderEmpty('No students found in this department.')
          : list.map((s, idx) => (
              <View key={s._id || s.id || idx} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.rowTitle}>{s.name}</Text>
                  <Text style={styles.badge}>{s.id || s.rollNo || 'ID'}</Text>
                </View>
                <Text style={styles.rowSub}>
                  {s.dept || s.department || user.department} • {s.sem || s.semester || 'Sem 1'} • Attendance: {s.attendance ?? 0}%
                </Text>
              </View>
            ));
      }

      case 'staff':
      case 'faculty-allocation': {
        const list = staff.filter((s) => !q || (s.name || '').toLowerCase().includes(q) || (s.email || '').toLowerCase().includes(q));
        return list.length === 0
          ? renderEmpty('No faculty/staff found in this department.')
          : list.map((s, idx) => (
              <View key={s._id || idx} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.rowTitle}>{s.name}</Text>
                  <Text style={styles.badge}>{s.designation || s.role || 'Faculty'}</Text>
                </View>
                <Text style={styles.rowSub}>{s.email || '—'} • {s.phone || '—'}</Text>
              </View>
            ));
      }

      case 'subjects': {
        const list = subjects.filter((s) => !q || (s.name || s.subjectName || '').toLowerCase().includes(q));
        return list.length === 0
          ? renderEmpty('No subjects found.')
          : list.map((s, idx) => (
              <View key={s._id || idx} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.rowTitle}>{s.name || s.subjectName}</Text>
                  <Text style={styles.badge}>{s.code || s.subjectCode || 'SUB'}</Text>
                </View>
                <Text style={styles.rowSub}>Semester: {s.semester || s.sem || '—'} • Credits: {s.credits || 3}</Text>
              </View>
            ));
      }

      case 'leaves': {
        const list = leaves.filter((l) => !q || (l.staffName || l.name || '').toLowerCase().includes(q));
        return list.length === 0
          ? renderEmpty('No leave requests found.')
          : list.map((l, idx) => {
              const st = String(l.status || 'Pending');
              const isPending = !['Approved', 'Rejected', 'Cancelled', 'HOD Approved – Pending Admin Approval'].includes(st);
              return (
                <View key={l._id || l.id || idx} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.rowTitle}>{l.staffName || l.name}</Text>
                    <Text style={[styles.badge, st === 'Approved' ? styles.badgeGreen : st === 'Rejected' ? styles.badgeRed : styles.badgeAmber]}>{st}</Text>
                  </View>
                  <Text style={styles.rowSub}>
                    {l.role || 'Staff'} • {l.leaveType || l.type} • {l.startDate} → {l.endDate}
                  </Text>
                  <Text style={styles.rowBody}>{l.reason || l.description}</Text>
                  {isPending && l._id && (
                    <View style={styles.actionRow}>
                      <TouchableOpacity style={styles.approveBtn} onPress={() => handleLeaveAction(l._id || l.id, 'approve')}>
                        <Text style={styles.btnTextWhite}>Approve</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.rejectBtn} onPress={() => handleLeaveAction(l._id || l.id, 'reject')}>
                        <Text style={styles.rejectBtnText}>Reject</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              );
            });
      }

      case 'announcements': {
        return (
          <View style={styles.sectionGap}>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setAnnounceModal(true)}>
              <Text style={styles.btnTextWhite}>+ New Announcement</Text>
            </TouchableOpacity>
            {announcements.length === 0
              ? renderEmpty('No announcements found.')
              : announcements.map((a, idx) => (
                  <View key={a._id || idx} style={styles.card}>
                    <Text style={styles.rowTitle}>{a.title}</Text>
                    <Text style={styles.rowBody}>{a.message || a.description}</Text>
                  </View>
                ))}
          </View>
        );
      }

      case 'assignments':
        return assignments.length === 0
          ? renderEmpty('No assignments found.')
          : assignments.map((a, idx) => (
              <View key={a._id || idx} style={styles.card}>
                <Text style={styles.rowTitle}>{a.title}</Text>
                <Text style={styles.rowSub}>{a.subject || 'Subject'} • Due: {a.dueDate || '—'}</Text>
              </View>
            ));

      case 'timetable':
        return timetable.length === 0
          ? renderEmpty('No timetable entries found.')
          : timetable.map((t, idx) => (
              <View key={t._id || idx} style={styles.card}>
                <Text style={styles.rowTitle}>{t.day || 'Schedule'} — {t.subject || t.subjectName}</Text>
                <Text style={styles.rowSub}>{t.time || t.period || '—'} • {t.faculty || t.staffName || ''}</Text>
              </View>
            ));

      case 'substitution':
        return substitutions.length === 0
          ? renderEmpty('No faculty substitutions found.')
          : substitutions.map((s, idx) => (
              <View key={s._id || idx} style={styles.card}>
                <Text style={styles.rowTitle}>{s.originalFaculty || 'Faculty'} → {s.substituteFaculty || 'Substitute'}</Text>
                <Text style={styles.rowSub}>{s.date || '—'} • {s.subject || '—'}</Text>
              </View>
            ));

      case 'exams':
        return exams.length === 0
          ? renderEmpty('No exam schedules found.')
          : exams.map((e, idx) => (
              <View key={e._id || idx} style={styles.card}>
                <Text style={styles.rowTitle}>{e.title || e.examName || e.subject}</Text>
                <Text style={styles.rowSub}>{e.date || '—'} • {e.department || 'All'}</Text>
              </View>
            ));

      case 'results':
        return marks.length === 0
          ? renderEmpty('No exam results found.')
          : marks.slice(0, 30).map((m, idx) => (
              <View key={m._id || idx} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.rowTitle}>{m.studentName || m.studentId}</Text>
                  <Text style={styles.badge}>{m.totalMarks ?? m.marksObtained ?? 0}</Text>
                </View>
                <Text style={styles.rowSub}>{m.subject || 'Subject'} • {m.examType || 'Exam'}</Text>
              </View>
            ));

      case 'placement':
        return jobs.length === 0
          ? renderEmpty('No placement drives found.')
          : jobs.map((j, idx) => (
              <View key={j._id || idx} style={styles.card}>
                <Text style={styles.rowTitle}>{j.company || j.companyName} — {j.role || j.title}</Text>
                <Text style={styles.rowSub}>CTC: {j.package || j.ctc || '—'}</Text>
              </View>
            ));

      case 'library':
        return books.length === 0
          ? renderEmpty('No library books found.')
          : books.slice(0, 30).map((b, idx) => (
              <View key={b._id || idx} style={styles.card}>
                <Text style={styles.rowTitle}>{b.title}</Text>
                <Text style={styles.rowSub}>{b.author || 'Author'} • Available: {b.availableCopies ?? b.copies ?? 0}</Text>
              </View>
            ));

      case 'parcels':
        return parcels.length === 0
          ? renderEmpty('No gate deliveries or parcels found.')
          : parcels.map((p, idx) => (
              <View key={p._id || idx} style={styles.card}>
                <Text style={styles.rowTitle}>{p.recipientName || p.title || 'Parcel'}</Text>
                <Text style={styles.rowSub}>Status: {p.status || 'At Gate'}</Text>
              </View>
            ));

      case 'payroll':
        return salaries.length === 0
          ? renderEmpty('No payroll records found.')
          : salaries.slice(0, 20).map((s, idx) => (
              <View key={s._id || idx} style={styles.card}>
                <Text style={styles.rowTitle}>{s.staffName || s.employeeName || user.name}</Text>
                <Text style={styles.rowSub}>Net: ₹{s.netSalary || s.amount || 0} • {s.status || 'Paid'}</Text>
              </View>
            ));

      case 'attendance':
      case 'support':
      case 'reports':
        return (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{currentModuleMeta.label}</Text>
            <Text style={styles.rowSub}>
              Department: {user.department || 'General'} • Total Students: {students.length} • Staff: {staff.length} • Pending Leaves: {leaves.filter((l) => String(l.status || '').includes('Pending')).length}
            </Text>
          </View>
        );

      case 'settings':
      default:
        return (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>HOD Profile &amp; Settings</Text>
            <Text style={styles.rowSub}>Name: {user.name}</Text>
            <Text style={styles.rowSub}>Email: {user.email}</Text>
            <Text style={styles.rowSub}>Department: {user.department || 'General'}</Text>
            <Text style={styles.rowSub}>College ID: {user.collegeId || '—'}</Text>
          </View>
        );
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Top Bar */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.menuBtn} onPress={() => setMenuOpen(true)}>
          <Text style={styles.menuBtnText}>☰</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {currentModuleMeta.icon} {currentModuleMeta.label}
          </Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            HOD • {user.name} ({user.department || 'Department'})
          </Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      {activeModule !== 'dashboard' && activeModule !== 'settings' && (
        <View style={styles.searchWrap}>
          <TextInput
            style={styles.searchInput}
            placeholder={`Search ${currentModuleMeta.label.toLowerCase()}...`}
            value={search}
            onChangeText={setSearch}
            placeholderTextColor="#94A3B8"
          />
        </View>
      )}

      {/* Main Content */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadAll(true)} />}
      >
        {renderContent()}
      </ScrollView>

      {/* Sidebar Navigation Drawer Modal */}
      <Modal visible={menuOpen} transparent animationType="slide" onRequestClose={() => setMenuOpen(false)}>
        <View style={styles.drawerBackdrop}>
          <View style={styles.drawer}>
            <View style={styles.drawerHeader}>
              <Text style={styles.drawerTitle}>HOD Portal Menu</Text>
              <TouchableOpacity onPress={() => setMenuOpen(false)}>
                <Text style={styles.closeX}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={{ flex: 1 }}>
              {MODULE_GROUPS.map((grp) => (
                <View key={grp.group} style={styles.drawerGroup}>
                  <Text style={styles.drawerGroupTitle}>{grp.group}</Text>
                  {grp.items.map((item) => {
                    const active = activeModule === item.key;
                    return (
                      <TouchableOpacity
                        key={item.key}
                        style={[styles.drawerItem, active && styles.drawerItemActive]}
                        onPress={() => {
                          setActiveModule(item.key);
                          setSearch('');
                          setMenuOpen(false);
                        }}
                      >
                        <Text style={[styles.drawerItemText, active && styles.drawerItemTextActive]}>
                          {item.icon}  {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Announcement Modal */}
      <Modal visible={announceModal} transparent animationType="fade" onRequestClose={() => setAnnounceModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.cardTitle}>Post Announcement</Text>
            <TextInput style={styles.input} placeholder="Title" value={announceTitle} onChangeText={setAnnounceTitle} />
            <TextInput style={[styles.input, { height: 80 }]} multiline placeholder="Message..." value={announceMsg} onChangeText={setAnnounceMsg} />
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.rejectBtn} onPress={() => setAnnounceModal(false)}>
                <Text style={styles.rejectBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.approveBtn} onPress={handleCreateAnnouncement}>
                <Text style={styles.btnTextWhite}>Publish</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: '#1E3A5F' },
  menuBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 8 },
  menuBtnText: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  headerTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  headerSub: { color: '#CBD5E1', fontSize: 12 },
  logoutBtn: { backgroundColor: '#EF4444', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  logoutText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  searchWrap: { paddingHorizontal: 14, paddingTop: 10 },
  searchInput: { backgroundColor: '#FFFFFF', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, borderWidth: 1, borderColor: '#CBD5E1', fontSize: 14, color: '#0F172A' },
  scroll: { flex: 1 },
  scrollContent: { padding: 14, gap: 12, paddingBottom: 32 },
  sectionGap: { gap: 12 },
  centerLoader: { paddingVertical: 50, alignItems: 'center', gap: 10 },
  loaderText: { color: '#64748B', fontSize: 13, fontWeight: '600' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { width: '48%', backgroundColor: '#FFFFFF', borderRadius: 12, padding: 12, borderLeftWidth: 4, borderWidth: 1, borderColor: '#E2E8F0' },
  kpiLabel: { fontSize: 11, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' },
  kpiValue: { fontSize: 22, fontWeight: '800', color: '#0F172A', marginTop: 4 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#E2E8F0', gap: 6 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  quickBtn: { width: '48%', backgroundColor: '#EEF2FF', paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  quickBtnText: { color: '#4338CA', fontWeight: '700', fontSize: 13 },
  listRow: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  rowTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A', flex: 1 },
  rowSub: { fontSize: 12, color: '#64748B' },
  rowBody: { fontSize: 13, color: '#334155', marginTop: 4 },
  badge: { fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: '#E0E7FF', color: '#3730A3', overflow: 'hidden' },
  badgeGreen: { backgroundColor: '#DCFCE7', color: '#15803D' },
  badgeRed: { backgroundColor: '#FEE2E2', color: '#B91C1C' },
  badgeAmber: { backgroundColor: '#FEF3C7', color: '#B45309' },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  approveBtn: { flex: 1, backgroundColor: '#16A34A', paddingVertical: 9, borderRadius: 8, alignItems: 'center' },
  rejectBtn: { flex: 1, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', paddingVertical: 9, borderRadius: 8, alignItems: 'center' },
  rejectBtnText: { color: '#DC2626', fontWeight: '700', fontSize: 13 },
  primaryBtn: { backgroundColor: '#4F46E5', paddingVertical: 11, borderRadius: 10, alignItems: 'center' },
  btnTextWhite: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  emptyBox: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 28, alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
  emptyText: { color: '#64748B', fontSize: 14, fontWeight: '600' },
  drawerBackdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', flexDirection: 'row' },
  drawer: { width: '82%', maxWidth: 320, backgroundColor: '#1E3A5F', paddingTop: 40, paddingHorizontal: 14, paddingBottom: 20 },
  drawerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.15)' },
  drawerTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  closeX: { color: '#FFFFFF', fontSize: 18, padding: 4 },
  drawerGroup: { marginTop: 14 },
  drawerGroupTitle: { color: '#94A3B8', fontSize: 11, fontWeight: '700', textTransform: 'uppercase', marginBottom: 6 },
  drawerItem: { paddingVertical: 9, paddingHorizontal: 10, borderRadius: 8 },
  drawerItemActive: { backgroundColor: '#2563EB' },
  drawerItemText: { color: '#E2E8F0', fontSize: 14, fontWeight: '600' },
  drawerItemTextActive: { color: '#FFFFFF', fontWeight: '800' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', padding: 18 },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16, gap: 10 },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 14, backgroundColor: '#F8FAFC', color: '#0F172A' },
});
