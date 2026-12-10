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

type TiModuleKey =
  | 'dashboard'
  | 'all-drivers'
  | 'add-driver'
  | 'active-drivers'
  | 'inactive-drivers'
  | 'expiring-licenses'
  | 'profiles'
  | 'vehicles'
  | 'routes'
  | 'trips'
  | 'attendance'
  | 'leaves'
  | 'tasks'
  | 'reports'
  | 'profile';

const MODULE_GROUPS: { group: string; items: { key: TiModuleKey; label: string; icon: string }[] }[] = [
  { group: 'Overview', items: [{ key: 'dashboard', label: 'Dashboard', icon: '📊' }] },
  {
    group: 'Driver Management',
    items: [
      { key: 'all-drivers', label: 'All Drivers', icon: '🧑‍✈️' },
      { key: 'add-driver', label: 'Add New Driver', icon: '➕' },
      { key: 'active-drivers', label: 'Active Drivers', icon: '✅' },
      { key: 'inactive-drivers', label: 'Inactive Drivers', icon: '⛔' },
      { key: 'expiring-licenses', label: 'Expiring Licenses', icon: '🪪' },
      { key: 'profiles', label: 'Driver Profiles', icon: '👤' },
    ],
  },
  {
    group: 'Fleet & Routes',
    items: [
      { key: 'vehicles', label: 'Vehicle Assignments', icon: '🚌' },
      { key: 'routes', label: 'Route Allocations', icon: '🗺️' },
      { key: 'trips', label: 'Trip Operations', icon: '🧭' },
    ],
  },
  {
    group: 'Attendance & Operations',
    items: [
      { key: 'attendance', label: 'Driver Attendance', icon: '📅' },
      { key: 'leaves', label: 'Leave Requests', icon: '📋' },
      { key: 'tasks', label: 'Driver Tasks', icon: '🛠️' },
    ],
  },
  {
    group: 'Reports & Profile',
    items: [
      { key: 'reports', label: 'Reports', icon: '📈' },
      { key: 'profile', label: 'Profile', icon: '⚙️' },
    ],
  },
];

export default function TransportInchargeDashboard({ user, onLogout }: Props) {
  const [activeModule, setActiveModule] = useState<TiModuleKey>('dashboard');
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const [drivers, setDrivers] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [routes, setRoutes] = useState<any[]>([]);
  const [trips, setTrips] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);

  // Add Driver Form
  const [drvForm, setDrvForm] = useState({
    name: '',
    email: '',
    phone: '',
    license: '',
    experience: '',
    password: '',
  });
  const [savingDriver, setSavingDriver] = useState(false);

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

      const [drv, veh, rt, buses, trp, att, lv, cmp] = await Promise.all([
        safeGet('/transport/drivers'),
        safeGet('/transport/vehicles'),
        safeGet('/transport/routes'),
        safeGet('/college-buses'),
        safeGet('/transport/trips'),
        safeGet('/transport/attendance'),
        safeGet('/leaves'),
        safeGet('/transport/complaints'),
      ]);

      setDrivers(drv);
      const mergedVeh = [...veh];
      buses.forEach((b: any) => {
        const num = b.busNumber || b.vehicleNumber || b.regNo;
        if (num && !mergedVeh.some((v) => v.vehicleNumber === num)) {
          mergedVeh.push({ _id: b._id, vehicleNumber: num, model: 'College Bus', capacity: b.capacity || 50, driver: b.driverName || 'Unassigned', status: b.status || 'Active' });
        }
      });
      setVehicles(mergedVeh);

      const mergedRt = [...rt];
      buses.forEach((b: any) => {
        if (b.routeName && !mergedRt.some((r) => r.name === b.routeName)) {
          mergedRt.push({ _id: b._id, routeId: b.busCode || 'BUS', name: b.routeName, vehicle: b.busNumber || '—', driver: b.driverName || 'Unassigned' });
        }
      });
      setRoutes(mergedRt);
      setTrips(trp);
      setAttendance(att);
      setLeaves(lv.filter((l: any) => ['driver', 'driverincharge', 'transport incharge'].includes(String(l.role || '').toLowerCase())));
      setTasks(cmp);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadAll(false);
  }, [loadAll]);

  const handleAddDriver = async () => {
    if (!drvForm.name.trim() || !drvForm.email.trim() || !drvForm.phone.trim() || !drvForm.license.trim()) {
      Alert.alert('Validation', 'Name, email, phone, and license number are required.');
      return;
    }
    try {
      setSavingDriver(true);
      await apiFetch('/transport/drivers', {
        method: 'POST',
        body: JSON.stringify({
          name: drvForm.name.trim(),
          email: drvForm.email.trim().toLowerCase(),
          phone: drvForm.phone.trim(),
          license: drvForm.license.trim(),
          experience: drvForm.experience.trim() || '1 Year',
          password: drvForm.password.trim() || '123456',
          status: 'Active',
        }),
      });
      Alert.alert('Success', 'Driver created and synced with Admin & Web portals.');
      setDrvForm({ name: '', email: '', phone: '', license: '', experience: '', password: '' });
      setActiveModule('all-drivers');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to create driver.');
    } finally {
      setSavingDriver(false);
    }
  };

  const handleMarkAttendance = async (driver: any, status: 'Present' | 'Absent' | 'Leave') => {
    try {
      const today = new Date().toISOString().split('T')[0];
      await apiFetch('/transport/attendance', {
        method: 'POST',
        body: JSON.stringify({
          driverId: driver.driverId || driver._id,
          driverName: driver.name,
          date: today,
          status,
        }),
      });
      Alert.alert('Saved', `${driver.name} marked ${status} for ${today}.`);
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to mark attendance.');
    }
  };

  const handleLeaveAction = async (id: string, action: 'approve' | 'reject') => {
    try {
      await apiFetch(`/leaves/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          action,
          status: action === 'approve' ? 'Transport Incharge Approved – Pending Admin Approval' : 'Rejected',
          remarks: `${action === 'approve' ? 'Approved' : 'Rejected'} by Transport Incharge ${user.name}`,
        }),
      });
      Alert.alert('Updated', `Leave request ${action === 'approve' ? 'forwarded to Admin' : 'rejected'}.`);
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to update leave.');
    }
  };

  const currentMeta = useMemo(() => {
    for (const g of MODULE_GROUPS) {
      const f = g.items.find((i) => i.key === activeModule);
      if (f) return f;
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
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.loaderText}>Syncing Transport Incharge records...</Text>
        </View>
      );
    }

    switch (activeModule) {
      case 'dashboard': {
        const activeCount = drivers.filter((d) => (d.status || 'Active') === 'Active').length;
        const inactiveCount = drivers.filter((d) => d.status === 'Inactive').length;
        return (
          <View style={styles.sectionGap}>
            <View style={styles.kpiGrid}>
              <View style={[styles.kpiCard, { borderLeftColor: '#2563EB' }]}>
                <Text style={styles.kpiLabel}>Total Drivers</Text>
                <Text style={styles.kpiValue}>{drivers.length}</Text>
              </View>
              <View style={[styles.kpiCard, { borderLeftColor: '#16A34A' }]}>
                <Text style={styles.kpiLabel}>Active Drivers</Text>
                <Text style={[styles.kpiValue, { color: '#16A34A' }]}>{activeCount}</Text>
              </View>
              <View style={[styles.kpiCard, { borderLeftColor: '#DC2626' }]}>
                <Text style={styles.kpiLabel}>Inactive Drivers</Text>
                <Text style={[styles.kpiValue, { color: '#DC2626' }]}>{inactiveCount}</Text>
              </View>
              <View style={[styles.kpiCard, { borderLeftColor: '#0284C7' }]}>
                <Text style={styles.kpiLabel}>Vehicles / Routes</Text>
                <Text style={[styles.kpiValue, { color: '#0284C7' }]}>{vehicles.length} / {routes.length}</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setActiveModule('add-driver')}>
              <Text style={styles.btnTextWhite}>+ Add New Driver</Text>
            </TouchableOpacity>
          </View>
        );
      }

      case 'add-driver':
        return (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Register New Driver</Text>
            <TextInput style={styles.input} placeholder="Full Name *" value={drvForm.name} onChangeText={(v) => setDrvForm((p) => ({ ...p, name: v }))} />
            <TextInput style={styles.input} placeholder="Email *" autoCapitalize="none" keyboardType="email-address" value={drvForm.email} onChangeText={(v) => setDrvForm((p) => ({ ...p, email: v }))} />
            <TextInput style={styles.input} placeholder="10-Digit Phone *" keyboardType="phone-pad" value={drvForm.phone} onChangeText={(v) => setDrvForm((p) => ({ ...p, phone: v }))} />
            <TextInput style={styles.input} placeholder="Driving License Number *" value={drvForm.license} onChangeText={(v) => setDrvForm((p) => ({ ...p, license: v }))} />
            <TextInput style={styles.input} placeholder="Experience (e.g. 3 Years)" value={drvForm.experience} onChangeText={(v) => setDrvForm((p) => ({ ...p, experience: v }))} />
            <TextInput style={styles.input} placeholder="Login Password (default: 123456)" secureTextEntry value={drvForm.password} onChangeText={(v) => setDrvForm((p) => ({ ...p, password: v }))} />
            <TouchableOpacity style={styles.primaryBtn} disabled={savingDriver} onPress={handleAddDriver}>
              <Text style={styles.btnTextWhite}>{savingDriver ? 'Saving...' : 'Save Driver'}</Text>
            </TouchableOpacity>
          </View>
        );

      case 'all-drivers':
      case 'active-drivers':
      case 'inactive-drivers':
      case 'expiring-licenses':
      case 'profiles': {
        let list = drivers;
        if (activeModule === 'active-drivers') list = drivers.filter((d) => (d.status || 'Active') === 'Active');
        if (activeModule === 'inactive-drivers') list = drivers.filter((d) => d.status === 'Inactive');
        if (activeModule === 'expiring-licenses') {
          const cutoff = Date.now() + 30 * 24 * 60 * 60 * 1000;
          list = drivers.filter((d) => d.licenseExpiryDate && new Date(d.licenseExpiryDate).getTime() <= cutoff);
        }
        list = list.filter((d) => !q || (d.name || '').toLowerCase().includes(q) || (d.driverId || '').toLowerCase().includes(q));
        return list.length === 0
          ? renderEmpty('No drivers found.')
          : list.map((d, idx) => (
              <View key={d._id || d.driverId || idx} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.rowTitle}>{d.name}</Text>
                  <Text style={[styles.badge, d.status === 'Inactive' ? styles.badgeRed : styles.badgeGreen]}>{d.status || 'Active'}</Text>
                </View>
                <Text style={styles.rowSub}>{d.driverId || 'DRV'} • {d.phone || '—'} • {d.email || '—'}</Text>
                <Text style={styles.rowSub}>License: {d.license || '—'} • Exp: {d.experience || '—'}</Text>
              </View>
            ));
      }

      case 'vehicles':
        return vehicles.length === 0
          ? renderEmpty('No vehicles found.')
          : vehicles.map((v, idx) => (
              <View key={v._id || idx} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.rowTitle}>{v.vehicleNumber || v.regNo}</Text>
                  <Text style={styles.badge}>{v.status || 'Active'}</Text>
                </View>
                <Text style={styles.rowSub}>{v.model || 'College Bus'} • Driver: {v.driver || 'Unassigned'}</Text>
              </View>
            ));

      case 'routes':
        return routes.length === 0
          ? renderEmpty('No transport routes found.')
          : routes.map((r, idx) => (
              <View key={r._id || idx} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.rowTitle}>{r.name}</Text>
                  <Text style={styles.badge}>{r.routeId || 'ROUTE'}</Text>
                </View>
                <Text style={styles.rowSub}>Vehicle: {r.vehicle || 'Unassigned'} • Driver: {r.driver || 'Unassigned'}</Text>
              </View>
            ));

      case 'trips':
        return trips.length === 0
          ? renderEmpty('No trip logs found.')
          : trips.map((t, idx) => (
              <View key={t._id || idx} style={styles.card}>
                <Text style={styles.rowTitle}>{t.routeId || 'Route'} — {t.tripType || 'Trip'}</Text>
                <Text style={styles.rowSub}>Vehicle: {t.vehicleNumber || '—'} • Status: {t.status || 'Scheduled'}</Text>
              </View>
            ));

      case 'attendance': {
        const today = new Date().toISOString().split('T')[0];
        return drivers.length === 0
          ? renderEmpty('No drivers found.')
          : drivers.map((d, idx) => {
              const rec = attendance.find((a) => (a.driverId === d.driverId || a.driverId === d._id) && String(a.date || '').startsWith(today));
              return (
                <View key={d._id || idx} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.rowTitle}>{d.name}</Text>
                    <Text style={styles.badge}>{rec?.status || 'Not Marked'}</Text>
                  </View>
                  <View style={styles.actionRow}>
                    <TouchableOpacity style={styles.approveBtn} onPress={() => handleMarkAttendance(d, 'Present')}>
                      <Text style={styles.btnTextWhite}>Present</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.rejectBtn} onPress={() => handleMarkAttendance(d, 'Absent')}>
                      <Text style={styles.rejectBtnText}>Absent</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            });
      }

      case 'leaves':
        return leaves.length === 0
          ? renderEmpty('No leave requests found.')
          : leaves.map((l, idx) => {
              const st = String(l.status || 'Pending');
              const canAct = ['Pending', 'Pending Transport Incharge Approval'].includes(st) && String(l.role || '').toLowerCase() === 'driver';
              return (
                <View key={l._id || l.id || idx} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.rowTitle}>{l.staffName || l.name}</Text>
                    <Text style={styles.badge}>{st}</Text>
                  </View>
                  <Text style={styles.rowSub}>{l.leaveType || l.type} • {l.startDate} → {l.endDate}</Text>
                  <Text style={styles.rowBody}>{l.reason}</Text>
                  {canAct && l._id && (
                    <View style={styles.actionRow}>
                      <TouchableOpacity style={styles.approveBtn} onPress={() => handleLeaveAction(l._id, 'approve')}>
                        <Text style={styles.btnTextWhite}>Approve</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.rejectBtn} onPress={() => handleLeaveAction(l._id, 'reject')}>
                        <Text style={styles.rejectBtnText}>Reject</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              );
            });

      case 'tasks':
        return tasks.length === 0
          ? renderEmpty('No driver tasks found.')
          : tasks.map((t, idx) => (
              <View key={t._id || idx} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.rowTitle}>{t.description || t.complaintType}</Text>
                  <Text style={styles.badge}>{t.status || 'Assigned'}</Text>
                </View>
                <Text style={styles.rowSub}>Driver: {t.assignedTo || 'Unassigned'} • Bus: {t.busNumber || '—'}</Text>
              </View>
            ));

      case 'reports':
        return (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Live Transport Summary</Text>
            <Text style={styles.rowSub}>Total Drivers: {drivers.length}</Text>
            <Text style={styles.rowSub}>Vehicles: {vehicles.length} • Routes: {routes.length}</Text>
            <Text style={styles.rowSub}>Trips: {trips.length} • Open Tasks: {tasks.length}</Text>
          </View>
        );

      case 'profile':
      default:
        return (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Transport Incharge Profile</Text>
            <Text style={styles.rowSub}>Name: {user.name}</Text>
            <Text style={styles.rowSub}>Email: {user.email}</Text>
            <Text style={styles.rowSub}>Role: Transport Incharge</Text>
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
      <View style={styles.header}>
        <TouchableOpacity style={styles.menuBtn} onPress={() => setMenuOpen(true)}>
          <Text style={styles.menuBtnText}>☰</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>{currentMeta.icon} {currentMeta.label}</Text>
          <Text style={styles.headerSub} numberOfLines={1}>Transport Incharge • {user.name}</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      {['all-drivers', 'active-drivers', 'inactive-drivers', 'expiring-licenses', 'profiles'].includes(activeModule) && (
        <View style={styles.searchWrap}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search driver by name or ID..."
            value={search}
            onChangeText={setSearch}
            placeholderTextColor="#94A3B8"
          />
        </View>
      )}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadAll(true)} />}
      >
        {renderContent()}
      </ScrollView>

      <Modal visible={menuOpen} transparent animationType="slide" onRequestClose={() => setMenuOpen(false)}>
        <View style={styles.drawerBackdrop}>
          <View style={styles.drawer}>
            <View style={styles.drawerHeader}>
              <Text style={styles.drawerTitle}>Transport Incharge</Text>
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
  kpiValue: { fontSize: 20, fontWeight: '800', color: '#0F172A', marginTop: 4 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#E2E8F0', gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  rowTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A', flex: 1 },
  rowSub: { fontSize: 12, color: '#64748B' },
  rowBody: { fontSize: 13, color: '#334155' },
  badge: { fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: '#DBEAFE', color: '#1E40AF', overflow: 'hidden' },
  badgeGreen: { backgroundColor: '#DCFCE7', color: '#15803D' },
  badgeRed: { backgroundColor: '#FEE2E2', color: '#B91C1C' },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  approveBtn: { flex: 1, backgroundColor: '#16A34A', paddingVertical: 9, borderRadius: 8, alignItems: 'center' },
  rejectBtn: { flex: 1, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', paddingVertical: 9, borderRadius: 8, alignItems: 'center' },
  rejectBtnText: { color: '#DC2626', fontWeight: '700', fontSize: 13 },
  primaryBtn: { backgroundColor: '#2563EB', paddingVertical: 11, borderRadius: 10, alignItems: 'center' },
  btnTextWhite: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  emptyBox: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 28, alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
  emptyText: { color: '#64748B', fontSize: 14, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 9, fontSize: 14, backgroundColor: '#F8FAFC', color: '#0F172A' },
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
});
