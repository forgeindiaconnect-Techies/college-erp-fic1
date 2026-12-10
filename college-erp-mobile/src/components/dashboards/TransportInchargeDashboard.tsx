import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  Alert,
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

type TiTab = 'home' | 'modules' | 'attendance' | 'leaves' | 'profile';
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

const QUICK_MODULES: { key: TiModuleKey; label: string; icon: string; bg: string; tag: string }[] = [
  { key: 'all-drivers', label: 'All Drivers', icon: '🧑‍✈️', bg: '#EFF6FF', tag: 'Directory' },
  { key: 'add-driver', label: 'Add Driver', icon: '➕', bg: '#ECFDF5', tag: 'Register' },
  { key: 'vehicles', label: 'Vehicles', icon: '🚌', bg: '#FFFBEB', tag: 'Fleet' },
  { key: 'routes', label: 'Routes', icon: '🗺️', bg: '#F5F3FF', tag: 'Stops' },
  { key: 'attendance', label: 'Attendance', icon: '📅', bg: '#ECFEFF', tag: 'Daily' },
  { key: 'tasks', label: 'Driver Tasks', icon: '🛠️', bg: '#FEF2F2', tag: 'Issues' },
];

const ALL_MODULES: { key: TiModuleKey; label: string; icon: string; bg: string; group: string }[] = [
  { key: 'all-drivers', label: 'All Drivers', icon: '🧑‍✈️', bg: '#EFF6FF', group: 'Drivers' },
  { key: 'add-driver', label: 'Add New Driver', icon: '➕', bg: '#ECFDF5', group: 'Drivers' },
  { key: 'active-drivers', label: 'Active Drivers', icon: '✅', bg: '#DCFCE7', group: 'Drivers' },
  { key: 'inactive-drivers', label: 'Inactive Drivers', icon: '⛔', bg: '#FEE2E2', group: 'Drivers' },
  { key: 'expiring-licenses', label: 'Expiring Licenses', icon: '🪪', bg: '#FEF3C7', group: 'Drivers' },
  { key: 'profiles', label: 'Driver Profiles', icon: '👤', bg: '#E0E7FF', group: 'Drivers' },
  { key: 'vehicles', label: 'Vehicle Assignments', icon: '🚌', bg: '#FFFBEB', group: 'Fleet' },
  { key: 'routes', label: 'Route Allocations', icon: '🗺️', bg: '#F5F3FF', group: 'Fleet' },
  { key: 'trips', label: 'Trip Operations', icon: '🧭', bg: '#ECFEFF', group: 'Fleet' },
  { key: 'attendance', label: 'Driver Attendance', icon: '📅', bg: '#ECFDF5', group: 'Operations' },
  { key: 'leaves', label: 'Leave Requests', icon: '📋', bg: '#FEF3C7', group: 'Operations' },
  { key: 'tasks', label: 'Driver Tasks', icon: '🛠️', bg: '#FEF2F2', group: 'Operations' },
  { key: 'reports', label: 'Reports', icon: '📈', bg: '#EFF6FF', group: 'Admin' },
  { key: 'profile', label: 'Profile', icon: '⚙️', bg: '#F1F5F9', group: 'Admin' },
];

export default function TransportInchargeDashboard({ user, onLogout }: Props) {
  const [activeTab, setActiveTab] = useState<TiTab>('home');
  const [activeModule, setActiveModule] = useState<TiModuleKey>('dashboard');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [apiError, setApiError] = useState<string | null>(null);

  const [drivers, setDrivers] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [routes, setRoutes] = useState<any[]>([]);
  const [trips, setTrips] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);

  const [drvForm, setDrvForm] = useState({ name: '', email: '', phone: '', license: '', experience: '', password: '' });
  const [savingDriver, setSavingDriver] = useState(false);

  const initials = useMemo(() => {
    const parts = (user.name || 'TI').trim().split(/\s+/);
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
        for (const k of ['data', 'drivers', 'vehicles', 'routes', 'trips', 'attendance', 'leaves', 'complaints', 'tasks', 'records']) {
          if (Array.isArray(d[k])) return d[k];
        }
        return [];
      };
      const safeGet = async (p: string) => {
        try {
          const d = await apiFetch(p);
          return extractArray(d);
        } catch (err: any) {
          console.warn(`[TransportInchargeDashboard] ${p} failed:`, err?.message);
          setApiError((prev) => prev || `${p}: ${err?.message || 'Failed'}`);
          return [];
        }
      };
      setApiError(null);

      const [drv, veh, rt, buses, trp, att, lv, cmp] = await Promise.all([
        safeGet('/transport/drivers'), safeGet('/transport/vehicles'), safeGet('/transport/routes'),
        safeGet('/college-buses'), safeGet('/transport/trips'), safeGet('/transport/attendance'),
        safeGet('/leaves'), safeGet('/transport/complaints'),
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

  useEffect(() => { loadAll(false); }, [loadAll]);
  useMobileAutoSync(() => loadAll(true), 15000);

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

  const handleMarkAttendance = async (driver: any, status: 'Present' | 'Absent') => {
    try {
      const today = new Date().toISOString().split('T')[0];
      await apiFetch('/transport/attendance', {
        method: 'POST',
        body: JSON.stringify({ driverId: driver.driverId || driver._id, driverName: driver.name, date: today, status }),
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

  const openModule = (key: TiModuleKey) => {
    setActiveModule(key);
    setSearch('');
    setActiveTab('modules');
  };

  const q = search.trim().toLowerCase();
  const activeDrivers = drivers.filter((d) => (d.status || 'Active') === 'Active').length;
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
          <Text style={styles.mutedText}>Loading Transport Incharge records...</Text>
        </View>
      );
    }

    switch (activeModule) {
      case 'add-driver':
        return (
          <View style={styles.whiteCard}>
            <Text style={styles.sectionTitle}>Register New Driver</Text>
            <TextInput style={styles.input} placeholder="Full Name *" value={drvForm.name} onChangeText={(v) => setDrvForm((p) => ({ ...p, name: v }))} />
            <TextInput style={styles.input} placeholder="Email *" autoCapitalize="none" keyboardType="email-address" value={drvForm.email} onChangeText={(v) => setDrvForm((p) => ({ ...p, email: v }))} />
            <TextInput style={styles.input} placeholder="10-Digit Phone *" keyboardType="phone-pad" value={drvForm.phone} onChangeText={(v) => setDrvForm((p) => ({ ...p, phone: v }))} />
            <TextInput style={styles.input} placeholder="Driving License Number *" value={drvForm.license} onChangeText={(v) => setDrvForm((p) => ({ ...p, license: v }))} />
            <TextInput style={styles.input} placeholder="Experience (e.g. 3 Years)" value={drvForm.experience} onChangeText={(v) => setDrvForm((p) => ({ ...p, experience: v }))} />
            <TextInput style={styles.input} placeholder="Login Password (default: 123456)" secureTextEntry value={drvForm.password} onChangeText={(v) => setDrvForm((p) => ({ ...p, password: v }))} />
            <TouchableOpacity style={styles.primaryBtn} disabled={savingDriver} onPress={handleAddDriver}>
              <Text style={styles.whiteBtnText}>{savingDriver ? 'Saving...' : 'Save Driver'}</Text>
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
        return list.length === 0 ? renderEmpty('No drivers found.') : list.map((d, idx) => (
          <View key={d._id || idx} style={styles.whiteCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.itemTitle}>{d.name}</Text>
              <Text style={d.status === 'Inactive' ? styles.pillRed : styles.pillGreen}>{d.status || 'Active'}</Text>
            </View>
            <Text style={styles.mutedText}>{d.driverId || 'DRV'} • {d.phone || '—'} • {d.email || '—'}</Text>
            <Text style={styles.mutedText}>License: {d.license || '—'} • Exp: {d.experience || '—'}</Text>
          </View>
        ));
      }
      case 'vehicles':
        return vehicles.length === 0 ? renderEmpty('No vehicles found.') : vehicles.map((v, idx) => (
          <View key={v._id || idx} style={styles.whiteCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.itemTitle}>{v.vehicleNumber || v.regNo}</Text>
              <Text style={styles.pillGreen}>{v.status || 'Active'}</Text>
            </View>
            <Text style={styles.mutedText}>{v.model || 'College Bus'} • Driver: {v.driver || 'Unassigned'}</Text>
          </View>
        ));
      case 'routes':
        return routes.length === 0 ? renderEmpty('No transport routes found.') : routes.map((r, idx) => (
          <View key={r._id || idx} style={styles.whiteCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.itemTitle}>{r.name}</Text>
              <Text style={styles.pillBlue}>{r.routeId || 'ROUTE'}</Text>
            </View>
            <Text style={styles.mutedText}>Vehicle: {r.vehicle || 'Unassigned'} • Driver: {r.driver || 'Unassigned'}</Text>
          </View>
        ));
      case 'trips':
        return trips.length === 0 ? renderEmpty('No trip logs found.') : trips.map((t, idx) => (
          <View key={t._id || idx} style={styles.whiteCard}>
            <Text style={styles.itemTitle}>{t.routeId || 'Route'} — {t.tripType || 'Trip'}</Text>
            <Text style={styles.mutedText}>Vehicle: {t.vehicleNumber || '—'} • Status: {t.status || 'Scheduled'}</Text>
          </View>
        ));
      case 'tasks':
        return tasks.length === 0 ? renderEmpty('No driver tasks found.') : tasks.map((t, idx) => (
          <View key={t._id || idx} style={styles.whiteCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.itemTitle}>{t.description || t.complaintType}</Text>
              <Text style={styles.pillBlue}>{t.status || 'Assigned'}</Text>
            </View>
            <Text style={styles.mutedText}>Driver: {t.assignedTo || 'Unassigned'} • Bus: {t.busNumber || '—'}</Text>
          </View>
        ));
      case 'reports':
        return (
          <View style={styles.whiteCard}>
            <Text style={styles.sectionTitle}>Transport Summary</Text>
            <Text style={styles.bodyText}>Total Drivers: {drivers.length} (Active: {activeDrivers})</Text>
            <Text style={styles.bodyText}>Vehicles: {vehicles.length} • Routes: {routes.length}</Text>
            <Text style={styles.bodyText}>Trips: {trips.length} • Tasks: {tasks.length}</Text>
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      {/* Matching White Top Header */}
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <View style={styles.brandIconBox}>
            <Text style={{ fontSize: 18 }}>🚌</Text>
          </View>
          <View>
            <Text style={styles.brandTitle}>College ERP</Text>
            <Text style={styles.brandSub}>Transport Incharge Portal</Text>
          </View>
        </View>
        <View style={styles.topBarRight}>
          <TouchableOpacity style={styles.iconCircle} onPress={() => openModule('tasks')}>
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
              <Text style={styles.greetingSub}>Fleet, drivers &amp; daily route operations</Text>
            </View>

            {/* Profile & 4-Stat Card */}
            <View style={styles.whiteCard}>
              <View style={styles.profileRow}>
                <View style={styles.profileAvatar}>
                  <Text style={styles.profileAvatarText}>{initials}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.profileLabel}>Transport Incharge</Text>
                  <Text style={styles.profileName}>{user.name}</Text>
                  <View style={styles.badgeRow}>
                    <Text style={styles.pillGray}>ID: {user.referenceId || 'TI'}</Text>
                    <Text style={styles.pillGreen}>Active Portal</Text>
                  </View>
                </View>
              </View>
              <View style={styles.statBar}>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#2563EB' }]}>{drivers.length}</Text>
                  <Text style={styles.statLbl}>DRIVERS</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#059669' }]}>{activeDrivers}</Text>
                  <Text style={styles.statLbl}>ACTIVE</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#7C3AED' }]}>{vehicles.length}</Text>
                  <Text style={styles.statLbl}>VEHICLES</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#D97706' }]}>{routes.length}</Text>
                  <Text style={styles.statLbl}>ROUTES</Text>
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
          </>
        )}

        {activeTab === 'modules' && (
          <>
            {activeModule === 'dashboard' ? (
              <View style={styles.whiteCard}>
                <Text style={styles.sectionTitle}>All Transport Modules</Text>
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
                {['all-drivers', 'active-drivers', 'inactive-drivers', 'expiring-licenses', 'profiles'].includes(activeModule) && (
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search driver by name or ID..."
                    value={search}
                    onChangeText={setSearch}
                    placeholderTextColor="#94A3B8"
                  />
                )}
                {renderModuleBody()}
              </>
            )}
          </>
        )}

        {activeTab === 'attendance' && (() => {
          const today = new Date().toISOString().split('T')[0];
          return (
            <>
              <Text style={styles.sectionTitle}>Driver Attendance ({today})</Text>
              {drivers.length === 0 ? renderEmpty('No drivers found.') : drivers.map((d, idx) => {
                const rec = attendance.find((a) => (a.driverId === d.driverId || a.driverId === d._id) && String(a.date || '').startsWith(today));
                return (
                  <View key={d._id || idx} style={styles.whiteCard}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.itemTitle}>{d.name}</Text>
                      <Text style={styles.pillBlue}>{rec?.status || 'Not Marked'}</Text>
                    </View>
                    <View style={styles.actionRow}>
                      <TouchableOpacity style={styles.approveBtn} onPress={() => handleMarkAttendance(d, 'Present')}>
                        <Text style={styles.whiteBtnText}>Present</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.rejectBtn} onPress={() => handleMarkAttendance(d, 'Absent')}>
                        <Text style={styles.rejectBtnText}>Absent</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </>
          );
        })()}

        {activeTab === 'leaves' && (
          <>
            <Text style={styles.sectionTitle}>Driver Leave Requests ({leaves.length})</Text>
            {leaves.length === 0 ? renderEmpty('No leave requests found.') : leaves.map((l, idx) => {
              const st = String(l.status || 'Pending');
              const canAct = ['Pending', 'Pending Transport Incharge Approval'].includes(st) && String(l.role || '').toLowerCase() === 'driver';
              return (
                <View key={l._id || idx} style={styles.whiteCard}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.itemTitle}>{l.staffName || l.name}</Text>
                    <Text style={styles.pillAmber}>{st}</Text>
                  </View>
                  <Text style={styles.mutedText}>{l.leaveType || l.type} • {l.startDate} → {l.endDate}</Text>
                  <Text style={styles.bodyText}>{l.reason}</Text>
                  {canAct && l._id && (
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
        )}

        {activeTab === 'profile' && (
          <View style={styles.whiteCard}>
            <Text style={styles.sectionTitle}>Transport Incharge Profile</Text>
            <Text style={styles.bodyText}>Name: {user.name}</Text>
            <Text style={styles.bodyText}>Email: {user.email}</Text>
            <Text style={styles.bodyText}>Role: Transport Incharge</Text>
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
          { key: 'home' as TiTab, label: 'Home', icon: '🏠' },
          { key: 'modules' as TiTab, label: 'Modules', icon: '⊞' },
          { key: 'attendance' as TiTab, label: 'Attendance', icon: '📅' },
          { key: 'leaves' as TiTab, label: 'Leaves', icon: '📋' },
          { key: 'profile' as TiTab, label: 'Profile', icon: '👤' },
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
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 9, fontSize: 14, backgroundColor: '#F8FAFC', color: '#0F172A' },
  bottomNav: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingVertical: 8, paddingHorizontal: 6 },
  bottomTab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  bottomTabLabel: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  bottomTabLabelActive: { color: '#0F172A', fontWeight: '800' },
  activeDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#0F172A', marginTop: 2 },
});
