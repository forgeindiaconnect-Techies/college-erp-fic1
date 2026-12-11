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
import DailyDutyAttendanceCard from '../common/DailyDutyAttendanceCard';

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
  | 'college-buses'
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
  { key: 'college-buses', label: 'College Buses', icon: '🚍', bg: '#DBEAFE', group: 'Fleet' },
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
  const [collegeBuses, setCollegeBuses] = useState<any[]>([]);
  const [busLogs, setBusLogs] = useState<any[]>([]);
  const [busTab, setBusTab] = useState<'monitoring' | 'fleet' | 'history'>('monitoring');
  const [busStatusFilter, setBusStatusFilter] = useState<'All' | 'Inside Campus' | 'Departed' | 'Not Arrived'>('All');
  const [busModal, setBusModal] = useState(false);
  const [busForm, setBusForm] = useState({ busNumber: '', capacity: '50', driverName: '', driverPhone: '', routeName: '' });

  const [drvForm, setDrvForm] = useState({ name: '', email: '', phone: '', license: '', licenseExpiryDate: '', experience: '', password: '' });
  const [savingDriver, setSavingDriver] = useState(false);

  const [vehicleModal, setVehicleModal] = useState(false);
  const [vehicleForm, setVehicleForm] = useState({ vehicleNumber: '', model: 'College Bus', capacity: '50', driver: '' });

  const [routeModal, setRouteModal] = useState(false);
  const [routeForm, setRouteForm] = useState({ name: '', routeId: '', vehicle: '', driver: '', points: '' });

  const [tripModal, setTripModal] = useState(false);
  const [tripForm, setTripForm] = useState({ routeId: '', vehicleNumber: '', tripType: 'Morning' });

  const [taskModal, setTaskModal] = useState(false);
  const [taskForm, setTaskForm] = useState({ description: '', assignedTo: '', assignedDriverId: '', busNumber: '', complaintType: 'Route Duty', priority: 'Medium' });
  const [selectedTaskChat, setSelectedTaskChat] = useState<any | null>(null);
  const [taskReplyText, setTaskReplyText] = useState('');
  const [assignTaskTarget, setAssignTaskTarget] = useState<any | null>(null);

  const [leaveModal, setLeaveModal] = useState(false);
  const [leaveForm, setLeaveForm] = useState({ type: 'Casual Leave', startDate: '', endDate: '', reason: '' });
  const [attendanceDate, setAttendanceDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [leaveFilter, setLeaveFilter] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('All');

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

      const todayIso = new Date().toISOString().split('T')[0];
      const [drv, veh, rt, busesNew, busesOld, busLogsRes, trp, att, lv, cmp] = await Promise.all([
        safeGet('/transport/drivers'), safeGet('/transport/vehicles'), safeGet('/transport/routes'),
        safeGet('/buses'), safeGet('/college-buses'), safeGet(`/buses/logs?date=${todayIso}`),
        safeGet('/transport/trips'), safeGet('/transport/attendance'),
        safeGet('/leaves'), safeGet('/transport/complaints'),
      ]);
      const buses = busesNew.length > 0 ? busesNew : busesOld;
      setCollegeBuses(buses);
      setBusLogs(busLogsRes);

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
        const rName = b.route || b.routeName;
        if (rName && !mergedRt.some((r) => String(r.name || '').toLowerCase() === String(rName).toLowerCase())) {
          mergedRt.push({
            _id: b._id,
            routeId: b.busNumber || b.busCode || 'BUS',
            name: rName,
            vehicle: b.busNumber || '—',
            driver: b.driverName || 'Unassigned',
            capacity: b.capacity || 50,
            occupied: 0,
            points: [],
          });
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
    const cleanPhone = drvForm.phone.replace(/\D/g, '').slice(0, 10);
    const cleanLicense = drvForm.license.trim().toUpperCase();
    if (!drvForm.name.trim() || !drvForm.email.trim() || !cleanPhone || !cleanLicense) {
      Alert.alert('Validation', 'Name, email, 10-digit phone number, and driving license number are mandatory.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(drvForm.email.trim())) {
      Alert.alert('Validation', 'Please enter a valid email address.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      Alert.alert('Validation', 'Phone number must be exactly 10 digits and start with 6, 7, 8, or 9.');
      return;
    }
    if (cleanLicense.length < 10 || cleanLicense.length > 16 || !/^[A-Z0-9-]+$/.test(cleanLicense)) {
      Alert.alert('Validation', 'Driving License must be 10–16 characters (e.g. TN0120200012345).');
      return;
    }
    if (!drvForm.password.trim() || drvForm.password.trim().length < 4) {
      Alert.alert('Validation', 'Portal password (at least 4 characters) is required for driver login.');
      return;
    }
    try {
      setSavingDriver(true);
      await apiFetch('/transport/drivers', {
        method: 'POST',
        body: JSON.stringify({
          name: drvForm.name.trim(),
          email: drvForm.email.trim().toLowerCase(),
          phone: cleanPhone,
          license: cleanLicense,
          licenseExpiryDate: drvForm.licenseExpiryDate.trim() || undefined,
          experience: drvForm.experience.trim() || '1 Year',
          password: drvForm.password.trim(),
          status: 'Active',
        }),
      });
      Alert.alert('Success', 'Driver created and synced with Admin & Web portals.');
      setDrvForm({ name: '', email: '', phone: '', license: '', licenseExpiryDate: '', experience: '', password: '' });
      setActiveModule('all-drivers');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to create driver.');
    } finally {
      setSavingDriver(false);
    }
  };

  const handleMarkAttendance = async (driver: any, status: 'Present' | 'Absent' | 'Leave', isCheckOut = false) => {
    try {
      const targetDate = attendanceDate || new Date().toISOString().split('T')[0];
      const existing = attendance.find(
        (a) => (a.driverId === driver.driverId || a.driverId === driver._id || a.displayDriverId === driver.driverId) &&
               String(a.date || '').slice(0, 10) === targetDate
      );
      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      await apiFetch('/transport/attendance', {
        method: 'POST',
        body: JSON.stringify({
          driverId: driver.driverId || driver._id,
          driverName: driver.name,
          date: targetDate,
          status: isCheckOut ? (existing?.status || 'Present') : status,
          checkInTime: isCheckOut ? (existing?.checkInTime || nowTime) : (status === 'Present' ? (existing?.checkInTime || nowTime) : ''),
          checkOutTime: isCheckOut ? nowTime : (existing?.checkOutTime || ''),
        }),
      });
      Alert.alert('Saved', isCheckOut ? `${driver.name} checked out at ${nowTime}.` : `${driver.name} marked ${status} for ${targetDate}.`);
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

  const handleToggleDriverStatus = async (drv: any) => {
    const nextStatus = drv.status === 'Inactive' ? 'Active' : 'Inactive';
    try {
      await apiFetch(`/transport/drivers/${drv._id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      Alert.alert('Updated', `Driver marked as ${nextStatus}.`);
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to update driver status.');
    }
  };

  const handleAddVehicle = async () => {
    if (!vehicleForm.vehicleNumber.trim()) {
      Alert.alert('Validation', 'Vehicle number is required.');
      return;
    }
    try {
      await apiFetch('/transport/vehicles', {
        method: 'POST',
        body: JSON.stringify({
          vehicleNumber: vehicleForm.vehicleNumber.trim().toUpperCase(),
          model: vehicleForm.model.trim() || 'College Bus',
          capacity: Number(vehicleForm.capacity) || 50,
          driver: vehicleForm.driver.trim() || 'Unassigned',
          status: 'Active',
        }),
      });
      setVehicleModal(false);
      setVehicleForm({ vehicleNumber: '', model: 'College Bus', capacity: '50', driver: '' });
      Alert.alert('Success', 'Vehicle added & assigned.');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to add vehicle.');
    }
  };

  const handleAddRoute = async () => {
    if (!routeForm.name.trim()) {
      Alert.alert('Validation', 'Route name is required.');
      return;
    }
    try {
      await apiFetch('/transport/routes', {
        method: 'POST',
        body: JSON.stringify({
          name: routeForm.name.trim(),
          routeId: routeForm.routeId.trim() || undefined,
          vehicle: routeForm.vehicle.trim() || 'Unassigned',
          driver: routeForm.driver.trim() || 'Unassigned',
          points: routeForm.points ? routeForm.points.split(',').map((s) => s.trim()).filter(Boolean) : [],
        }),
      });
      setRouteModal(false);
      setRouteForm({ name: '', routeId: '', vehicle: '', driver: '', points: '' });
      Alert.alert('Success', 'Route allocated.');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to add route.');
    }
  };

  const handleAddTrip = async () => {
    if (!tripForm.routeId.trim() || !tripForm.vehicleNumber.trim()) {
      Alert.alert('Validation', 'Route and vehicle number are required.');
      return;
    }
    try {
      await apiFetch('/transport/trips', {
        method: 'POST',
        body: JSON.stringify({
          routeId: tripForm.routeId.trim(),
          vehicleNumber: tripForm.vehicleNumber.trim().toUpperCase(),
          tripType: tripForm.tripType.trim() || 'Morning',
          status: 'Scheduled',
        }),
      });
      setTripModal(false);
      setTripForm({ routeId: '', vehicleNumber: '', tripType: 'Morning' });
      Alert.alert('Success', 'Trip scheduled.');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to schedule trip.');
    }
  };

  const handleAddTask = async () => {
    if (!taskForm.description.trim()) {
      Alert.alert('Validation', 'Task instructions are required.');
      return;
    }
    try {
      await apiFetch('/transport/complaints', {
        method: 'POST',
        body: JSON.stringify({
          description: taskForm.description.trim(),
          assignedTo: taskForm.assignedTo.trim() || 'Unassigned',
          assignedDriverId: taskForm.assignedDriverId || '',
          busNumber: taskForm.busNumber.trim(),
          complaintType: taskForm.complaintType || 'Route Duty',
          priority: taskForm.priority || 'Medium',
          assignedBy: user.name || 'Transport Incharge',
          assignedByRole: 'Transport Incharge',
          name: user.name || 'Transport Incharge',
          reporterType: 'Transport Incharge',
          status: 'Assigned',
        }),
      });
      setTaskModal(false);
      setTaskForm({ description: '', assignedTo: '', assignedDriverId: '', busNumber: '', complaintType: 'Route Duty', priority: 'Medium' });
      Alert.alert('Success', 'Driver task assigned.');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to assign task.');
    }
  };

  const handleUpdateTaskStatus = async (id: string, nextStatus: 'In Progress' | 'Closed') => {
    try {
      await apiFetch(`/transport/complaints/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      Alert.alert('Updated', `Task marked as ${nextStatus === 'Closed' ? 'Resolved' : nextStatus}.`);
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to update task.');
    }
  };

  const handleAssignDriverToTask = async (task: any, drv: any) => {
    try {
      await apiFetch(`/transport/complaints/${task._id}`, {
        method: 'PUT',
        body: JSON.stringify({
          assignedTo: drv.name,
          assignedDriverId: drv.driverId || drv._id,
          status: task.status === 'Pending' || !task.status ? 'Assigned' : task.status,
        }),
      });
      setAssignTaskTarget(null);
      Alert.alert('Assigned', `Task assigned to ${drv.name}.`);
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to assign driver.');
    }
  };

  const handleSendTaskReply = async () => {
    if (!selectedTaskChat?._id || !taskReplyText.trim()) return;
    try {
      const updated = await apiFetch(`/transport/complaints/${selectedTaskChat._id}/reply`, {
        method: 'POST',
        body: JSON.stringify({
          sender: user.name || 'Transport Incharge',
          role: 'Transport Incharge',
          message: taskReplyText.trim(),
        }),
      });
      setTaskReplyText('');
      if (updated && updated._id) {
        setSelectedTaskChat(updated);
      } else {
        setSelectedTaskChat((prev: any) => prev ? {
          ...prev,
          replies: [...(prev.replies || []), { sender: user.name || 'Transport Incharge', role: 'Transport Incharge', message: taskReplyText.trim(), timestamp: new Date().toISOString() }],
        } : null);
      }
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to send reply.');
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
          role: 'DriverIncharge',
          leaveType: leaveForm.type,
          startDate: leaveForm.startDate.trim(),
          endDate: leaveForm.endDate.trim(),
          reason: leaveForm.reason.trim(),
          status: 'Pending',
        }),
      });
      setLeaveModal(false);
      setLeaveForm({ type: 'Casual Leave', startDate: '', endDate: '', reason: '' });
      Alert.alert('Success', 'Leave application submitted.');
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to apply for leave.');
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
            <TextInput
              style={styles.input}
              placeholder="10-Digit Phone (starts with 6-9) *"
              keyboardType="phone-pad"
              maxLength={10}
              value={drvForm.phone}
              onChangeText={(v) => setDrvForm((p) => ({ ...p, phone: v.replace(/\D/g, '').slice(0, 10) }))}
            />
            <TextInput
              style={styles.input}
              placeholder="Driving License No. (10-16 chars, e.g. TN0120200012345) *"
              autoCapitalize="characters"
              maxLength={16}
              value={drvForm.license}
              onChangeText={(v) => setDrvForm((p) => ({ ...p, license: v.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 16) }))}
            />
            <TextInput
              style={styles.input}
              placeholder="License Expiry Date (YYYY-MM-DD)"
              value={drvForm.licenseExpiryDate}
              onChangeText={(v) => setDrvForm((p) => ({ ...p, licenseExpiryDate: v }))}
            />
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
        if (activeModule === 'active-drivers') list = drivers.filter((d) => String(d.status || 'Active').trim().toLowerCase() === 'active');
        if (activeModule === 'inactive-drivers') list = drivers.filter((d) => String(d.status || 'Active').trim().toLowerCase() === 'inactive');
        if (activeModule === 'expiring-licenses') {
          const cutoff = Date.now() + 30 * 24 * 60 * 60 * 1000;
          list = drivers.filter((d) => {
            if (!d.licenseExpiryDate) return false;
            const expMs = new Date(d.licenseExpiryDate).getTime();
            return !Number.isNaN(expMs) && expMs <= cutoff;
          }).sort((a, b) => new Date(a.licenseExpiryDate).getTime() - new Date(b.licenseExpiryDate).getTime());
        }
        list = list.filter((d) => !q || (d.name || '').toLowerCase().includes(q) || (d.driverId || '').toLowerCase().includes(q));

        const getAssignedVehicle = (d: any) => {
          const r = routes.find((rt) => rt.driver === d.name || rt.driverId === d.driverId || rt.driverId === d._id);
          const v = vehicles.find((vh) => vh.driver === d.name || vh.driverId === d.driverId || vh.vehicleNumber === r?.vehicle);
          return v?.vehicleNumber || v?.regNo || r?.vehicle || 'Unassigned';
        };
        const getAssignedRoute = (d: any) => {
          const r = routes.find((rt) => rt.driver === d.name || rt.driverId === d.driverId || rt.driverId === d._id);
          return r?.name || r?.routeId || 'Unassigned';
        };

        return (
          <View style={{ gap: 10 }}>
            {activeModule === 'all-drivers' && (
              <View style={styles.whiteCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.sectionTitle}>👥 Driver Directory</Text>
                  <TouchableOpacity style={[styles.pillBlue, { paddingHorizontal: 10, paddingVertical: 5 }]} onPress={() => openModule('add-driver')}>
                    <Text style={{ color: '#1D4ED8', fontSize: 12, fontWeight: '700' }}>+ Add Driver</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.statBar}>
                  <View style={styles.statCell}>
                    <Text style={[styles.statVal, { color: '#2563EB' }]}>{drivers.length}</Text>
                    <Text style={styles.statLbl}>TOTAL</Text>
                  </View>
                  <View style={styles.statCell}>
                    <Text style={[styles.statVal, { color: '#059669' }]}>{activeDrivers}</Text>
                    <Text style={styles.statLbl}>ACTIVE</Text>
                  </View>
                  <View style={styles.statCell}>
                    <Text style={[styles.statVal, { color: '#DC2626' }]}>{drivers.length - activeDrivers}</Text>
                    <Text style={styles.statLbl}>INACTIVE</Text>
                  </View>
                </View>
              </View>
            )}

            {activeModule === 'active-drivers' && (
              <View style={[styles.whiteCard, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }]}>
                <Text style={[styles.sectionTitle, { color: '#065F46' }]}>🟢 Active Fleet Roster ({list.length})</Text>
                <Text style={{ fontSize: 12, color: '#047857' }}>Drivers currently active and available for campus bus routes.</Text>
              </View>
            )}

            {activeModule === 'inactive-drivers' && (
              <View style={[styles.whiteCard, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
                <Text style={[styles.sectionTitle, { color: '#991B1B' }]}>🔴 Inactive / Suspended ({list.length})</Text>
                <Text style={{ fontSize: 12, color: '#B91C1C' }}>Reactivate drivers here to restore route &amp; trip eligibility.</Text>
              </View>
            )}

            {activeModule === 'expiring-licenses' && (
              <View style={[styles.whiteCard, { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}>
                <Text style={[styles.sectionTitle, { color: '#92400E' }]}>🪪 License Validity Monitor ({list.length})</Text>
                <Text style={{ fontSize: 12, color: '#B45309' }}>Tracks driving license numbers and upcoming renewal dates.</Text>
              </View>
            )}

            {list.length === 0 ? renderEmpty(
              activeModule === 'inactive-drivers' ? 'No inactive drivers found.' :
              activeModule === 'active-drivers' ? 'No active drivers found.' :
              activeModule === 'expiring-licenses' ? 'No expiring licenses found.' :
              'No drivers found.'
            ) : list.map((d, idx) => {
              const expDate = d.licenseExpiryDate ? new Date(d.licenseExpiryDate) : null;
              const isExpired = expDate ? expDate.getTime() < Date.now() : false;
              const isSoon = expDate ? expDate.getTime() <= Date.now() + 30 * 24 * 60 * 60 * 1000 : false;
              const expText = expDate ? expDate.toISOString().split('T')[0] : 'Not Set';
              const dInit = String(d.name || 'DR').trim().split(/\s+/).map((p: string) => p[0]).join('').slice(0, 2).toUpperCase();
              const vehName = getAssignedVehicle(d);
              const rtName = getAssignedRoute(d);

              if (activeModule === 'profiles') {
                return (
                  <View key={d._id || idx} style={styles.whiteCard}>
                    <View style={styles.rowBetween}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                        <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#BFDBFE', alignItems: 'center', justifyContent: 'center' }}>
                          <Text style={{ fontWeight: '800', color: '#1D4ED8', fontSize: 15 }}>{dInit}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.itemTitle}>{d.name}</Text>
                          <Text style={styles.mutedText}>{d.driverId || 'DRV'} • Exp: {d.experience || '1 Year'}</Text>
                        </View>
                      </View>
                      <Text style={d.status === 'Inactive' ? styles.pillRed : styles.pillGreen}>{d.status || 'Active'}</Text>
                    </View>

                    <View style={{ backgroundColor: '#F8FAFC', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#E2E8F0', gap: 6 }}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.mutedText}>📞 {d.phone || '—'}</Text>
                        <Text style={styles.mutedText}>📧 {d.email || '—'}</Text>
                      </View>
                      <View style={styles.rowBetween}>
                        <Text style={styles.mutedText}>🪪 {d.license || '—'}</Text>
                        <Text style={styles.mutedText}>📅 {expText}</Text>
                      </View>
                      <View style={styles.rowBetween}>
                        <Text style={styles.pillBlue}>🚌 {vehName}</Text>
                        <Text style={styles.pillAmber}>🗺️ {rtName}</Text>
                      </View>
                    </View>
                  </View>
                );
              }

              if (activeModule === 'expiring-licenses') {
                return (
                  <View key={d._id || idx} style={styles.whiteCard}>
                    <View style={styles.rowBetween}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemTitle}>{d.name}</Text>
                        <Text style={styles.mutedText}>{d.driverId || 'DRV'} • 📞 {d.phone || '—'}</Text>
                      </View>
                      <Text style={isExpired ? styles.pillRed : isSoon ? styles.pillAmber : styles.pillGreen}>
                        {isExpired ? 'Expired' : isSoon ? 'Expiring Soon' : expDate ? 'Valid' : 'Expiry Not Set'}
                      </Text>
                    </View>
                    <View style={{ backgroundColor: '#F8FAFC', borderRadius: 8, padding: 10, borderWidth: 1, borderColor: '#E2E8F0', gap: 4 }}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.mutedText}>License Number</Text>
                        <Text style={[styles.bodyText, { fontWeight: '800' }]}>{d.license || '—'}</Text>
                      </View>
                      <View style={styles.rowBetween}>
                        <Text style={styles.mutedText}>Expiry Date</Text>
                        <Text style={[styles.bodyText, { fontWeight: '700', color: isExpired ? '#DC2626' : '#0F172A' }]}>{expText}</Text>
                      </View>
                    </View>
                  </View>
                );
              }

              return (
                <View key={d._id || idx} style={styles.whiteCard}>
                  <View style={styles.rowBetween}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                      <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: d.status === 'Inactive' ? '#FEF2F2' : '#EFF6FF', alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ fontWeight: '800', color: d.status === 'Inactive' ? '#DC2626' : '#2563EB', fontSize: 13 }}>{dInit}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemTitle}>{d.name}</Text>
                        <Text style={styles.mutedText}>{d.driverId || 'DRV'} • {d.phone || '—'}</Text>
                      </View>
                    </View>
                    <Text style={d.status === 'Inactive' ? styles.pillRed : styles.pillGreen}>{d.status || 'Active'}</Text>
                  </View>
                  {activeModule === 'active-drivers' ? (
                    <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                      <Text style={styles.pillBlue}>🚌 {vehName}</Text>
                      <Text style={styles.pillAmber}>🗺️ {rtName}</Text>
                    </View>
                  ) : (
                    <Text style={styles.mutedText}>📧 {d.email || '—'} • 🪪 {d.license || '—'}</Text>
                  )}
                  {d._id && (
                    <View style={styles.actionRow}>
                      <TouchableOpacity style={d.status === 'Inactive' ? styles.approveBtn : styles.rejectBtn} onPress={() => handleToggleDriverStatus(d)}>
                        <Text style={d.status === 'Inactive' ? styles.whiteBtnText : styles.rejectBtnText}>
                          {d.status === 'Inactive' ? '✓ Activate Driver' : 'Deactivate Driver'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        );
      }
      case 'college-buses': {
        const getBusStatus = (b: any) => {
          const st = String(b.currentStatus || b.gateStatus || '').trim().toLowerCase();
          if (!st || st === 'not arrived' || st === 'en route') return 'Not Arrived';
          if (st === 'arrived' || st.includes('inside')) return 'Inside Campus';
          if (st === 'departed' || st.includes('depart') || st.includes('exit')) return 'Departed';
          return 'Not Arrived';
        };
        const getBusRoute = (b: any) => b.route || b.routeName || '—';
        const getBusPhone = (b: any) => b.contactNumber || b.driverPhone || '';
        const formatGateTime = (val: any) => (val ? new Date(val).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—');
        const formatGateDate = (val: any) => (val ? new Date(val).toLocaleDateString() : '');

        const insideCount = collegeBuses.filter((b) => getBusStatus(b) === 'Inside Campus').length;
        const departedCount = collegeBuses.filter((b) => getBusStatus(b) === 'Departed').length;
        const notArrivedCount = collegeBuses.length - insideCount - departedCount;

        const filteredBuses = collegeBuses.filter((b) => {
          const st = getBusStatus(b);
          const matchStatus = busStatusFilter === 'All' || st === busStatusFilter;
          const matchQ = !q || `${b.busNumber || ''} ${b.ownerName || ''} ${b.driverName || ''} ${getBusPhone(b)} ${getBusRoute(b)}`.toLowerCase().includes(q);
          return matchStatus && matchQ;
        });

        const handleRegisterBus = async () => {
          if (!busForm.busNumber.trim() || !busForm.routeName.trim()) {
            Alert.alert('Validation', 'Bus Number and Route Name are required.');
            return;
          }
          try {
            await apiFetch('/buses', {
              method: 'POST',
              body: JSON.stringify({
                busNumber: busForm.busNumber.trim().toUpperCase(),
                ownerName: 'College',
                collegeName: 'Main Campus',
                capacity: Number(busForm.capacity) || 50,
                driverName: busForm.driverName.trim() || 'Unassigned',
                contactNumber: busForm.driverPhone.trim() || '9999999999',
                route: busForm.routeName.trim(),
              }),
            });
            setBusModal(false);
            setBusForm({ busNumber: '', capacity: '50', driverName: '', driverPhone: '', routeName: '' });
            Alert.alert('Success', 'College bus registered.');
            loadAll(true);
          } catch (e: any) {
            Alert.alert('Error', e?.message || 'Failed to register bus.');
          }
        };

        const handleGateAction = async (busId: string, action: 'entry' | 'exit') => {
          try {
            await apiFetch(`/buses/${busId}/${action}`, { method: 'POST', body: JSON.stringify({}) });
            Alert.alert('Updated', `Bus marked as ${action === 'entry' ? 'Inside Campus' : 'Departed'}.`);
            loadAll(true);
          } catch (e: any) {
            Alert.alert('Error', e?.message || `Failed to mark ${action}.`);
          }
        };

        const renderInfoTile = (label: string, value: string, sub?: string, accent?: string) => (
          <View style={{ width: '48.5%', backgroundColor: '#F8FAFC', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#E2E8F0' }}>
            <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', textTransform: 'uppercase', letterSpacing: 0.4 }}>{label}</Text>
            <Text style={{ fontSize: 13, fontWeight: '700', color: accent || '#0F172A', marginTop: 2 }} numberOfLines={1}>{value}</Text>
            {!!sub && <Text style={{ fontSize: 11, color: '#475569', marginTop: 1 }} numberOfLines={1}>{sub}</Text>}
          </View>
        );

        return (
          <View style={{ gap: 10 }}>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setBusModal(true)}>
              <Text style={styles.whiteBtnText}>+ Register College Bus</Text>
            </TouchableOpacity>

            <View style={styles.whiteCard}>
              <View style={styles.statBar}>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#2563EB' }]}>{collegeBuses.length}</Text>
                  <Text style={styles.statLbl}>TOTAL</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#059669' }]}>{insideCount}</Text>
                  <Text style={styles.statLbl}>INSIDE</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#7C3AED' }]}>{departedCount}</Text>
                  <Text style={styles.statLbl}>DEPARTED</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#D97706' }]}>{notArrivedCount}</Text>
                  <Text style={styles.statLbl}>NOT ARRIVED</Text>
                </View>
              </View>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 2 }}>
              {[
                { key: 'monitoring', label: `Gate Monitoring (${collegeBuses.length})` },
                { key: 'fleet', label: `Bus Fleet (${collegeBuses.length})` },
                { key: 'history', label: `Gate History (${busLogs.length})` },
              ].map((t) => {
                const active = busTab === t.key;
                return (
                  <TouchableOpacity
                    key={t.key}
                    style={[styles.pillBlue, { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: active ? '#2563EB' : '#FFFFFF', borderWidth: 1, borderColor: active ? '#2563EB' : '#E2E8F0' }]}
                    onPress={() => setBusTab(t.key as any)}
                  >
                    <Text style={{ color: active ? '#FFFFFF' : '#334155', fontSize: 12, fontWeight: '700' }}>{t.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {busTab === 'monitoring' && (
              <>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                  {(['All', 'Inside Campus', 'Departed', 'Not Arrived'] as const).map((st) => {
                    const active = busStatusFilter === st;
                    return (
                      <TouchableOpacity
                        key={st}
                        style={[styles.pillBlue, { paddingHorizontal: 10, paddingVertical: 6, backgroundColor: active ? '#0F172A' : '#FFFFFF', borderWidth: 1, borderColor: active ? '#0F172A' : '#CBD5E1' }]}
                        onPress={() => setBusStatusFilter(st)}
                      >
                        <Text style={{ color: active ? '#FFFFFF' : '#334155', fontSize: 11, fontWeight: '700' }}>{st}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {filteredBuses.length === 0 ? renderEmpty('No college buses found.') : filteredBuses.map((b, idx) => {
                  const st = getBusStatus(b);
                  const routeLabel = getBusRoute(b);
                  const phone = getBusPhone(b);
                  const arrival = b.todayArrival || b.lastEntryTime;
                  const departure = b.todayDeparture || b.lastExitTime;
                  const stay = b.todayDuration && b.todayDuration !== '-' ? b.todayDuration : '—';
                  const guard = b.entryWatchmanName || 'Gate Security';
                  return (
                    <View key={b._id || idx} style={[styles.whiteCard, { gap: 10 }]}>
                      <View style={styles.rowBetween}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.itemTitle}>🚍 {b.busNumber || b.vehicleNumber}</Text>
                          <Text style={styles.mutedText}>{b.capacity || 50} Seats • {b.ownerName || 'College'}</Text>
                        </View>
                        <Text style={st === 'Inside Campus' ? styles.pillGreen : st === 'Departed' ? styles.pillBlue : styles.pillAmber}>
                          {st === 'Inside Campus' ? 'Arrived (Inside)' : st}
                        </Text>
                      </View>

                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
                        {renderInfoTile('Owner & Campus', b.ownerName || 'College', b.collegeName || b.collegeId || 'Main Campus')}
                        {renderInfoTile('Assigned Route', `📍 ${routeLabel}`, `${b.capacity || 50} Passengers`, '#0F172A')}
                        {renderInfoTile('Driver & Contact', b.driverName || 'Unassigned', phone ? `📞 ${phone}` : 'No phone', '#1D4ED8')}
                        {renderInfoTile('Campus Stay', stay, `🛡️ ${guard}`, st === 'Inside Campus' ? '#047857' : '#0F172A')}
                        {renderInfoTile('Arrival Time', formatGateTime(arrival), formatGateDate(arrival) || 'Not arrived', arrival ? '#047857' : '#64748B')}
                        {renderInfoTile('Departure Time', formatGateTime(departure), formatGateDate(departure) || 'Still inside / pending', departure ? '#1D4ED8' : '#64748B')}
                        {(b.todayLog?.odometerReading || b.todayLog?.studentCount != null || b.todayLog?.notes) && (
                          <View style={{ width: '100%', backgroundColor: '#EFF6FF', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#BFDBFE' }}>
                            <Text style={{ fontSize: 10, fontWeight: '700', color: '#1E40AF', textTransform: 'uppercase' }}>Watchman Gate Log</Text>
                            <Text style={{ fontSize: 12, fontWeight: '700', color: '#0F172A', marginTop: 2 }}>
                              {[
                                b.todayLog?.odometerReading ? `🛣️ ${b.todayLog.odometerReading}` : '',
                                b.todayLog?.studentCount != null ? `👥 ${b.todayLog.studentCount} Students` : '',
                              ].filter(Boolean).join(' • ') || 'Recorded'}
                            </Text>
                            {!!b.todayLog?.notes && <Text style={{ fontSize: 11, color: '#334155', marginTop: 2 }}>📝 {b.todayLog.notes}</Text>}
                          </View>
                        )}
                      </View>

                      {b._id && (
                        <View style={styles.actionRow}>
                          <TouchableOpacity style={styles.approveBtn} onPress={() => handleGateAction(b._id, 'entry')}>
                            <Text style={styles.whiteBtnText}>Mark Entry</Text>
                          </TouchableOpacity>
                          <TouchableOpacity style={styles.rejectBtn} onPress={() => handleGateAction(b._id, 'exit')}>
                            <Text style={styles.rejectBtnText}>Mark Exit</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  );
                })}
              </>
            )}

            {busTab === 'fleet' && (
              filteredBuses.length === 0 ? renderEmpty('No college buses registered.') : filteredBuses.map((b, idx) => {
                const phone = getBusPhone(b);
                const fleetStatus = b.status || 'Active';
                return (
                  <View key={b._id || idx} style={[styles.whiteCard, { gap: 10 }]}>
                    <View style={styles.rowBetween}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemTitle}>🚍 {b.busNumber || b.vehicleNumber}</Text>
                        <Text style={styles.mutedText}>{b.capacity || 50} Passengers • {b.collegeName || b.collegeId || 'Main Campus'}</Text>
                      </View>
                      <Text style={fleetStatus === 'Active' ? styles.pillGreen : styles.pillAmber}>{fleetStatus}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
                      {renderInfoTile('Owner Name', b.ownerName || 'College', b.collegeName || 'Main Campus')}
                      {renderInfoTile('Assigned Route', `📍 ${getBusRoute(b)}`, `${b.capacity || 50} Seats`)}
                      {renderInfoTile('Driver Name', b.driverName || 'Unassigned', 'Assigned Driver')}
                      {renderInfoTile('Contact Number', phone || '—', 'Driver Mobile', '#2563EB')}
                    </View>
                  </View>
                );
              })
            )}

            {busTab === 'history' && (
              busLogs.length === 0 ? renderEmpty('No gate entry/exit logs recorded today.') : busLogs.slice(0, 30).map((lg, idx) => {
                const lgStatus = lg.status || lg.action || lg.type || 'Arrived';
                const isIn = String(lgStatus).toLowerCase().includes('arriv') || String(lgStatus).toLowerCase() === 'entry';
                return (
                  <View key={lg._id || lg.movementId || idx} style={[styles.whiteCard, { gap: 10 }]}>
                    <View style={styles.rowBetween}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemTitle}>🚍 {lg.busNumber || lg.bus?.busNumber || 'Bus'}</Text>
                        <Text style={{ fontSize: 11, color: '#64748B', fontFamily: 'monospace', marginTop: 2 }}>
                          {lg.movementId || `LOG-${idx + 1}`}
                        </Text>
                      </View>
                      <Text style={isIn ? styles.pillGreen : styles.pillBlue}>{lgStatus}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
                      {renderInfoTile('Driver & Owner', lg.driverName || 'Unassigned', lg.ownerName || 'College')}
                      {renderInfoTile('Route', `📍 ${lg.route || lg.routeName || '—'}`, lg.durationFormatted || '—')}
                      {renderInfoTile('Arrival Time', formatGateTime(lg.entryTime || lg.timestamp || lg.createdAt), formatGateDate(lg.entryTime || lg.createdAt), '#047857')}
                      {renderInfoTile('Departure Time', formatGateTime(lg.exitTime), `🛡️ ${lg.entryWatchmanName || 'Gate Security'}`, lg.exitTime ? '#1D4ED8' : '#64748B')}
                      {(lg.odometerReading || lg.exitOdometerReading || lg.studentCount != null || lg.notes) && (
                        <View style={{ width: '100%', backgroundColor: '#EFF6FF', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#BFDBFE' }}>
                          <Text style={{ fontSize: 10, fontWeight: '700', color: '#1E40AF', textTransform: 'uppercase' }}>Gate Metrics & Notes</Text>
                          <Text style={{ fontSize: 12, fontWeight: '700', color: '#0F172A', marginTop: 2 }}>
                            {[
                              lg.odometerReading ? `🛣️ IN: ${lg.odometerReading}` : '',
                              lg.exitOdometerReading ? `OUT: ${lg.exitOdometerReading}` : '',
                              lg.studentCount != null ? `👥 ${lg.studentCount} Students` : '',
                            ].filter(Boolean).join(' • ') || 'Recorded'}
                          </Text>
                          {!!lg.notes && <Text style={{ fontSize: 11, color: '#334155', marginTop: 2 }}>📝 {lg.notes}</Text>}
                        </View>
                      )}
                    </View>
                  </View>
                );
              })
            )}

            <Modal visible={busModal} transparent animationType="fade" onRequestClose={() => setBusModal(false)}>
              <View style={styles.modalBackdrop}>
                <View style={styles.modalCard}>
                  <Text style={styles.sectionTitle}>Register College Bus</Text>
                  <TextInput style={styles.input} placeholder="Bus Number (e.g. TN-01-AB-9999) *" autoCapitalize="characters" value={busForm.busNumber} onChangeText={(v) => setBusForm((p) => ({ ...p, busNumber: v }))} />
                  <TextInput style={styles.input} placeholder="Route Name (e.g. BARGUR) *" value={busForm.routeName} onChangeText={(v) => setBusForm((p) => ({ ...p, routeName: v }))} />
                  <TextInput style={styles.input} placeholder="Seat Capacity (default: 50)" keyboardType="numeric" value={busForm.capacity} onChangeText={(v) => setBusForm((p) => ({ ...p, capacity: v }))} />
                  <TextInput style={styles.input} placeholder="Driver Name" value={busForm.driverName} onChangeText={(v) => setBusForm((p) => ({ ...p, driverName: v }))} />
                  <TextInput style={styles.input} placeholder="Driver Phone" keyboardType="phone-pad" maxLength={10} value={busForm.driverPhone} onChangeText={(v) => setBusForm((p) => ({ ...p, driverPhone: v.replace(/\D/g, '').slice(0, 10) }))} />
                  <View style={styles.actionRow}>
                    <TouchableOpacity style={styles.rejectBtn} onPress={() => setBusModal(false)}><Text style={styles.rejectBtnText}>Cancel</Text></TouchableOpacity>
                    <TouchableOpacity style={styles.approveBtn} onPress={handleRegisterBus}><Text style={styles.whiteBtnText}>Register</Text></TouchableOpacity>
                  </View>
                </View>
              </View>
            </Modal>
          </View>
        );
      }
      case 'vehicles':
        return (
          <View style={{ gap: 10 }}>
            <View style={[styles.whiteCard, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionTitle}>Fleet Vehicles ({vehicles.length})</Text>
                <Text style={styles.mutedText}>Assign vehicles to college drivers or add a new bus.</Text>
              </View>
              <TouchableOpacity style={[styles.primaryBtn, { paddingHorizontal: 14, paddingVertical: 10 }]} onPress={() => setVehicleModal(true)}>
                <Text style={styles.whiteBtnText}>+ Add / Assign</Text>
              </TouchableOpacity>
            </View>
            {vehicles.length === 0 ? renderEmpty('No vehicles found.') : vehicles.map((v, idx) => (
              <View key={v._id || idx} style={[styles.whiteCard, { gap: 10 }]}>
                <View style={styles.rowBetween}>
                  <Text style={styles.itemTitle}>🚌 {v.vehicleNumber || v.regNo}</Text>
                  <Text style={styles.pillGreen}>{v.status || 'Active'}</Text>
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
                  <View style={{ width: '48.5%', backgroundColor: '#F8FAFC', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#E2E8F0' }}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Model / Type</Text>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A', marginTop: 2 }}>{v.model || v.type || 'College Bus'}</Text>
                  </View>
                  <View style={{ width: '48.5%', backgroundColor: '#F8FAFC', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#E2E8F0' }}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Capacity</Text>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A', marginTop: 2 }}>{v.capacity || 50} Seats</Text>
                  </View>
                  <View style={{ width: '100%', backgroundColor: '#EFF6FF', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#BFDBFE' }}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#1E40AF', textTransform: 'uppercase' }}>Assigned Driver</Text>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A', marginTop: 2 }}>👤 {v.driver || 'Unassigned'}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        );
      case 'routes':
        return (
          <View style={{ gap: 10 }}>
            <View style={[styles.whiteCard, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionTitle}>Route Allocations ({routes.length})</Text>
                <Text style={styles.mutedText}>Configured routes, assigned buses, and drivers.</Text>
              </View>
              <TouchableOpacity style={[styles.primaryBtn, { paddingHorizontal: 14, paddingVertical: 10 }]} onPress={() => setRouteModal(true)}>
                <Text style={styles.whiteBtnText}>+ Add Route</Text>
              </TouchableOpacity>
            </View>
            {routes.length === 0 ? renderEmpty('No transport routes found.') : routes.map((r, idx) => (
              <View key={r._id || idx} style={[styles.whiteCard, { gap: 10 }]}>
                <View style={styles.rowBetween}>
                  <Text style={styles.itemTitle}>🗺️ {r.name}</Text>
                  <Text style={styles.pillBlue}>{r.routeId || 'ROUTE'}</Text>
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
                  <View style={{ width: '48.5%', backgroundColor: '#F8FAFC', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#E2E8F0' }}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Vehicle</Text>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A', marginTop: 2 }}>🚌 {r.vehicle || 'Unassigned'}</Text>
                  </View>
                  <View style={{ width: '48.5%', backgroundColor: '#F8FAFC', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#E2E8F0' }}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Assigned Driver</Text>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A', marginTop: 2 }}>👤 {r.driver || 'Unassigned'}</Text>
                  </View>
                  <View style={{ width: '100%', backgroundColor: '#F8FAFC', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#E2E8F0' }}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Stops / Occupancy</Text>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginTop: 2 }}>
                      {Array.isArray(r.points) ? r.points.length : 0} stops • {r.occupied || 0}/{r.capacity || 50}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        );
      case 'trips': {
        const completedCnt = trips.filter((t) => (t.status || 'Scheduled') === 'Completed').length;
        const activeCnt = trips.filter((t) => (t.status || 'Scheduled') === 'Started').length;
        return (
          <View style={{ gap: 10 }}>
            <View style={[styles.whiteCard, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionTitle}>Trip Operations ({trips.length})</Text>
                <Text style={styles.mutedText}>Completed: {completedCnt} • Active: {activeCnt}</Text>
              </View>
              <TouchableOpacity style={[styles.primaryBtn, { paddingHorizontal: 14, paddingVertical: 10 }]} onPress={() => setTripModal(true)}>
                <Text style={styles.whiteBtnText}>+ Schedule</Text>
              </TouchableOpacity>
            </View>
            {trips.length === 0 ? renderEmpty('No trip logs found.') : trips.map((t, idx) => {
              const matchedDrv = drivers.find((d) => d.driverId === t.driverId || String(d._id) === String(t.driverId));
              const drvName = t.driverName || t.driver || matchedDrv?.name || t.driverId || 'Unassigned';
              const drvCode = matchedDrv?.driverId || (t.driverId && t.driverId !== drvName ? t.driverId : '');
              const vehNum = t.vehicleNumber || t.vehicle || t.vehicleId || '—';
              const routeLabel = t.routeName || t.routeId || 'Route';
              const st = t.status || 'Scheduled';
              const timeStr = t.startTime ? `${t.startTime}${t.endTime ? ` → ${t.endTime}` : ''}` : '—';
              return (
                <View key={t._id || idx} style={[styles.whiteCard, { gap: 10 }]}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>🧭 {routeLabel} • {t.tripType || 'Regular'}</Text>
                      <Text style={styles.mutedText}>📅 Duty Date: {t.date ? String(t.date).slice(0, 10) : '—'}</Text>
                    </View>
                    <Text style={st === 'Completed' ? styles.pillGreen : st === 'Started' ? styles.pillBlue : styles.pillAmber}>{st}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
                    <View style={{ width: '48.5%', backgroundColor: '#EFF6FF', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#BFDBFE' }}>
                      <Text style={{ fontSize: 10, fontWeight: '700', color: '#1E40AF', textTransform: 'uppercase' }}>Operating Vehicle</Text>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: '#1D4ED8', marginTop: 2 }}>🚌 {vehNum}</Text>
                    </View>
                    <View style={{ width: '48.5%', backgroundColor: '#F8FAFC', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#E2E8F0' }}>
                      <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Driver</Text>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A', marginTop: 2 }}>👤 {drvName}</Text>
                      {!!drvCode && <Text style={{ fontSize: 10, color: '#64748B', marginTop: 1 }}>{drvCode}</Text>}
                    </View>
                    <View style={{ width: '100%', backgroundColor: '#F8FAFC', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#E2E8F0' }}>
                      <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Departure / Arrival</Text>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A', marginTop: 2 }}>🕒 {timeStr}</Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        );
      }
      case 'tasks':
        return (
          <View style={{ gap: 10 }}>
            <View style={[styles.whiteCard, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionTitle}>Driver Tasks ({tasks.length})</Text>
                <Text style={styles.mutedText}>Assign tasks, reply to drivers, and update statuses.</Text>
              </View>
              <TouchableOpacity style={[styles.primaryBtn, { paddingHorizontal: 14, paddingVertical: 10 }]} onPress={() => setTaskModal(true)}>
                <Text style={styles.whiteBtnText}>+ Assign Task</Text>
              </TouchableOpacity>
            </View>
            {tasks.length === 0 ? renderEmpty('No driver tasks found.') : tasks.map((t, idx) => {
              const st = t.status || 'Pending';
              const isResolved = st === 'Resolved' || st === 'Closed';
              const replies = Array.isArray(t.replies) ? t.replies : [];
              const lastReply = replies.length > 0 ? replies[replies.length - 1] : null;
              const isUnassigned = !t.assignedTo || t.assignedTo === 'Unassigned';
              return (
                <View key={t._id || idx} style={[styles.whiteCard, { gap: 10 }]}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>🛠️ {t.description || t.complaintType || 'Task'}</Text>
                      <Text style={styles.mutedText}>By: {t.name || t.assignedBy || 'Staff'}</Text>
                    </View>
                    <Text style={isResolved ? styles.pillGreen : (st === 'Assigned' || st === 'In Progress') ? styles.pillBlue : styles.pillAmber}>
                      {st === 'Closed' ? 'Resolved' : st}
                    </Text>
                  </View>

                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
                    <TouchableOpacity
                      disabled={isResolved || !t._id}
                      onPress={() => setAssignTaskTarget(t)}
                      style={{ width: '48.5%', backgroundColor: isUnassigned ? '#FFFBEB' : '#F8FAFC', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: isUnassigned ? '#FDE68A' : '#E2E8F0' }}
                    >
                      <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>
                        Assigned Driver {!isResolved ? '✎' : ''}
                      </Text>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: isUnassigned ? '#D97706' : '#0F172A', marginTop: 2 }}>
                        👤 {t.assignedTo || 'Unassigned'}
                      </Text>
                      {!isResolved && (
                        <Text style={{ fontSize: 10, color: '#2563EB', fontWeight: '600', marginTop: 1 }}>
                          {isUnassigned ? 'Tap to assign' : 'Tap to change'}
                        </Text>
                      )}
                    </TouchableOpacity>
                    <View style={{ width: '48.5%', backgroundColor: '#F8FAFC', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#E2E8F0' }}>
                      <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Bus / Route</Text>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A', marginTop: 2 }}>
                        🚌 {t.busNumber || t.routeId || 'Unassigned'}
                      </Text>
                    </View>
                    <View style={{ width: '48.5%', backgroundColor: '#F8FAFC', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#E2E8F0' }}>
                      <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Category</Text>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginTop: 2 }}>{t.complaintType || t.category || 'General'}</Text>
                    </View>
                    <View style={{ width: '48.5%', backgroundColor: '#F8FAFC', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#E2E8F0' }}>
                      <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Priority</Text>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: t.priority === 'Urgent' || t.priority === 'High' ? '#DC2626' : '#334155', marginTop: 2 }}>
                        {t.priority || 'Medium'}
                      </Text>
                    </View>
                  </View>

                  {lastReply && (
                    <View style={{ backgroundColor: '#EFF6FF', borderRadius: 8, padding: 8, borderWidth: 1, borderColor: '#BFDBFE' }}>
                      <Text style={{ fontSize: 11, color: '#1E40AF', fontWeight: '600' }} numberOfLines={2}>
                        💬 {lastReply.sender || 'Driver'}: {lastReply.message}
                      </Text>
                    </View>
                  )}

                  {t._id && (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      <TouchableOpacity
                        style={{ flex: 1, minWidth: 95, backgroundColor: '#F1F5F9', borderRadius: 10, paddingVertical: 9, alignItems: 'center', borderWidth: 1, borderColor: '#CBD5E1' }}
                        onPress={() => { setTaskReplyText(''); setSelectedTaskChat(t); }}
                      >
                        <Text style={{ color: '#0F172A', fontWeight: '700', fontSize: 12 }}>💬 Messages ({replies.length})</Text>
                      </TouchableOpacity>
                      {!isResolved && (
                        <TouchableOpacity
                          style={{ flex: 1, minWidth: 95, backgroundColor: '#EFF6FF', borderRadius: 10, paddingVertical: 9, alignItems: 'center', borderWidth: 1, borderColor: '#BFDBFE' }}
                          onPress={() => setAssignTaskTarget(t)}
                        >
                          <Text style={{ color: '#1D4ED8', fontWeight: '700', fontSize: 12 }}>
                            {isUnassigned ? '+ Assign Driver' : 'Change Driver'}
                          </Text>
                        </TouchableOpacity>
                      )}
                      {!isResolved && st !== 'In Progress' && (
                        <TouchableOpacity
                          style={{ flex: 1, minWidth: 75, backgroundColor: '#FEF3C7', borderRadius: 10, paddingVertical: 9, alignItems: 'center', borderWidth: 1, borderColor: '#FDE68A' }}
                          onPress={() => handleUpdateTaskStatus(t._id, 'In Progress')}
                        >
                          <Text style={{ color: '#B45309', fontWeight: '700', fontSize: 12 }}>Start</Text>
                        </TouchableOpacity>
                      )}
                      {!isResolved && (
                        <TouchableOpacity
                          style={[styles.approveBtn, { flex: 1, minWidth: 85 }]}
                          onPress={() => handleUpdateTaskStatus(t._id, 'Closed')}
                        >
                          <Text style={styles.whiteBtnText}>Complete</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        );
      case 'reports': {
        const inactiveDrivers = Math.max(0, drivers.length - activeDrivers);
        const expiringCount = drivers.filter((d) => {
          if (!d.licenseExpiryDate) return false;
          const ms = new Date(d.licenseExpiryDate).getTime();
          return !Number.isNaN(ms) && ms <= Date.now() + 30 * 24 * 60 * 60 * 1000;
        }).length;
        const pendingLeavesCount = leaves.filter((l) => String(l.status || 'Pending').toLowerCase().includes('pending')).length;
        const metrics = [
          { label: 'Total Drivers', val: drivers.length, clr: '#4F46E5', bg: '#EEF2FF', icon: '🧑‍✈️' },
          { label: 'Active Drivers', val: activeDrivers, clr: '#059669', bg: '#ECFDF5', icon: '✅' },
          { label: 'Inactive Drivers', val: inactiveDrivers, clr: '#DC2626', bg: '#FEF2F2', icon: '⛔' },
          { label: 'Expiring Licenses', val: expiringCount, clr: '#D97706', bg: '#FFFBEB', icon: '🪪' },
          { label: 'College Buses', val: collegeBuses.length, clr: '#2563EB', bg: '#EFF6FF', icon: '🚍' },
          { label: 'Vehicles', val: vehicles.length, clr: '#0284C7', bg: '#F0F9FF', icon: '🚌' },
          { label: 'Routes', val: routes.length, clr: '#0F766E', bg: '#F0FDFA', icon: '🗺️' },
          { label: 'Trips Logged', val: trips.length, clr: '#7C3AED', bg: '#F5F3FF', icon: '🧭' },
          { label: 'Driver Tasks', val: tasks.length, clr: '#B45309', bg: '#FFFBEB', icon: '🛠️' },
          { label: 'Pending Leaves', val: pendingLeavesCount, clr: '#E11D48', bg: '#FFF1F2', icon: '📋' },
        ];
        return (
          <View style={{ gap: 10 }}>
            <View style={styles.whiteCard}>
              <Text style={styles.sectionTitle}>Transport Operations Summary</Text>
              <Text style={styles.mutedText}>Live database metrics across drivers, fleet, routes, and operations.</Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>
              {metrics.map((m) => (
                <View key={m.label} style={{ width: '48.5%', backgroundColor: '#FFFFFF', borderRadius: 14, padding: 13, borderWidth: 1, borderColor: '#E2E8F0', gap: 6 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#64748B', flex: 1 }}>{m.label}</Text>
                    <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: m.bg, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontSize: 14 }}>{m.icon}</Text>
                    </View>
                  </View>
                  <Text style={{ fontSize: 22, fontWeight: '800', color: m.clr }}>{m.val}</Text>
                </View>
              ))}
            </View>
          </View>
        );
      }
      case 'attendance':
        return renderDriverAttendanceSection();
      case 'leaves':
        return renderLeaveRequestsSection();
      case 'profile':
        return renderProfileSection();
      default:
        return null;
    }
  };

  const renderProfileSection = () => (
    <View style={{ gap: 12 }}>
      <View style={[styles.whiteCard, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}>
        <View style={styles.profileRow}>
          <View style={[styles.profileAvatar, { width: 58, height: 58, borderRadius: 29, backgroundColor: '#2563EB' }]}>
            <Text style={[styles.profileAvatarText, { fontSize: 20 }]}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.profileName}>{user.name}</Text>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#2563EB', marginTop: 1 }}>Transport Incharge</Text>
            <View style={[styles.badgeRow, { marginTop: 6 }]}>
              <Text style={styles.pillGreen}>● Active</Text>
              <Text style={styles.pillGray}>{user.collegeId || 'COL'}</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.whiteCard}>
        <Text style={styles.sectionTitle}>Account &amp; Contact Details</Text>
        {[
          { icon: '👤', label: 'Full Name', val: user.name || '—' },
          { icon: '📧', label: 'Email Address', val: user.email || '—' },
          { icon: '📱', label: 'Phone', val: (user as any).phone || 'Not Provided' },
          { icon: '🪪', label: 'Reference ID', val: user.referenceId || 'DIN' },
          { icon: '🏫', label: 'College / Tenant ID', val: user.collegeId || '—' },
        ].map((item) => (
          <View key={item.label} style={[styles.rowBetween, { borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 8 }]}>
            <Text style={styles.mutedText}>{item.icon} {item.label}</Text>
            <Text style={[styles.bodyText, { fontWeight: '700' }]}>{item.val}</Text>
          </View>
        ))}
      </View>

      <View style={styles.whiteCard}>
        <Text style={styles.sectionTitle}>Fleet &amp; Driver Oversight</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, marginTop: 4 }}>
          {[
            { label: 'Total Drivers', val: drivers.length, clr: '#4F46E5' },
            { label: 'Active Drivers', val: activeDrivers, clr: '#059669' },
            { label: 'Vehicles', val: vehicles.length, clr: '#2563EB' },
            { label: 'Routes', val: routes.length, clr: '#0F766E' },
          ].map((stat) => (
            <View key={stat.label} style={{ width: '48.5%', backgroundColor: '#F8FAFC', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#E2E8F0' }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>{stat.label}</Text>
              <Text style={{ fontSize: 18, fontWeight: '800', color: stat.clr, marginTop: 2 }}>{stat.val}</Text>
            </View>
          ))}
        </View>
      </View>

      <TouchableOpacity style={[styles.rejectBtn, { paddingVertical: 13 }]} onPress={onLogout}>
        <Text style={[styles.rejectBtnText, { fontSize: 14 }]}>🚪 Sign Out</Text>
      </TouchableOpacity>
    </View>
  );

  const renderDriverAttendanceSection = () => {
    const q = search.trim().toLowerCase();
    const targetDate = attendanceDate || new Date().toISOString().split('T')[0];
    const filteredAttDrivers = drivers.filter((d) =>
      !q || `${d.name || ''} ${d.driverId || ''}`.toLowerCase().includes(q)
    );
    const shiftAttDate = (delta: number) => {
      const [y, m, d] = targetDate.split('-').map(Number);
      const next = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + delta));
      setAttendanceDate(next.toISOString().split('T')[0]);
    };
    const presentCount = filteredAttDrivers.filter((d) => {
      const rec = attendance.find((a) => (a.driverId === d.driverId || a.driverId === d._id || a.displayDriverId === d.driverId) && String(a.date || '').slice(0, 10) === targetDate);
      return rec?.status === 'Present';
    }).length;

    return (
      <View style={{ gap: 10 }}>
        <View style={[styles.whiteCard, { gap: 10 }]}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.sectionTitle}>Driver Attendance</Text>
              <Text style={styles.mutedText}>Present: {presentCount} / {filteredAttDrivers.length} drivers</Text>
            </View>
            <TouchableOpacity style={[styles.pillBlue, { paddingHorizontal: 10, paddingVertical: 6 }]} onPress={() => setAttendanceDate(new Date().toISOString().split('T')[0])}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#1D4ED8' }}>Today</Text>
            </TouchableOpacity>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#F8FAFC', borderRadius: 10, padding: 8, borderWidth: 1, borderColor: '#E2E8F0' }}>
            <TouchableOpacity onPress={() => shiftAttDate(-1)} style={{ paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#FFFFFF', borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1' }}>
              <Text style={{ fontWeight: '700', color: '#334155', fontSize: 12 }}>◀ Prev</Text>
            </TouchableOpacity>
            <Text style={{ fontWeight: '800', color: '#0F172A', fontSize: 13 }}>📅 {targetDate}</Text>
            <TouchableOpacity onPress={() => shiftAttDate(1)} style={{ paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#FFFFFF', borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1' }}>
              <Text style={{ fontWeight: '700', color: '#334155', fontSize: 12 }}>Next ▶</Text>
            </TouchableOpacity>
          </View>
        </View>

        {filteredAttDrivers.length === 0 ? renderEmpty('No drivers found.') : filteredAttDrivers.map((d, idx) => {
          const rec = attendance.find((a) => (a.driverId === d.driverId || a.driverId === d._id || a.displayDriverId === d.driverId) && String(a.date || '').slice(0, 10) === targetDate);
          const st = rec?.status || 'Not Marked';
          return (
            <View key={d._id || idx} style={[styles.whiteCard, { gap: 10 }]}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>🧑‍✈️ {d.name}</Text>
                  <Text style={styles.mutedText}>{d.driverId || 'DRV'} • {targetDate}</Text>
                </View>
                <Text style={st === 'Present' ? styles.pillGreen : st === 'Absent' ? styles.pillRed : st === 'Leave' ? styles.pillAmber : styles.pillBlue}>
                  {st}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <View style={{ flex: 1, backgroundColor: '#F8FAFC', borderRadius: 10, padding: 8, borderWidth: 1, borderColor: '#E2E8F0' }}>
                  <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Check In</Text>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: rec?.checkInTime ? '#047857' : '#64748B', marginTop: 2 }}>{rec?.checkInTime || '—'}</Text>
                </View>
                <View style={{ flex: 1, backgroundColor: '#F8FAFC', borderRadius: 10, padding: 8, borderWidth: 1, borderColor: '#E2E8F0' }}>
                  <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Check Out</Text>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: rec?.checkOutTime ? '#1D4ED8' : '#64748B', marginTop: 2 }}>{rec?.checkOutTime || '—'}</Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                <TouchableOpacity style={[styles.approveBtn, { flex: 1, minWidth: 70 }]} onPress={() => handleMarkAttendance(d, 'Present')}>
                  <Text style={styles.whiteBtnText}>Present</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.rejectBtn, { flex: 1, minWidth: 70 }]} onPress={() => handleMarkAttendance(d, 'Absent')}>
                  <Text style={styles.rejectBtnText}>Absent</Text>
                </TouchableOpacity>
                <TouchableOpacity style={{ flex: 1, minWidth: 70, backgroundColor: '#FEF3C7', borderRadius: 10, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: '#FDE68A' }} onPress={() => handleMarkAttendance(d, 'Leave')}>
                  <Text style={{ color: '#B45309', fontWeight: '700', fontSize: 12 }}>Leave</Text>
                </TouchableOpacity>
                {st === 'Present' && !rec?.checkOutTime && (
                  <TouchableOpacity style={{ width: '100%', backgroundColor: '#EFF6FF', borderRadius: 10, paddingVertical: 9, alignItems: 'center', borderWidth: 1, borderColor: '#BFDBFE' }} onPress={() => handleMarkAttendance(d, 'Present', true)}>
                    <Text style={{ color: '#1D4ED8', fontWeight: '700', fontSize: 12 }}>🕒 Mark Check Out</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  const renderLeaveRequestsSection = () => {
    const filteredLeaves = leaves.filter((l) => {
      const st = String(l.status || 'Pending').toLowerCase();
      if (leaveFilter === 'All') return true;
      if (leaveFilter === 'Pending') return st.includes('pending');
      if (leaveFilter === 'Approved') return st.includes('approved') && !st.includes('pending');
      if (leaveFilter === 'Rejected') return st.includes('reject');
      return true;
    });

    return (
      <View style={{ gap: 10 }}>
        <View style={[styles.whiteCard, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>Leave Requests ({leaves.length})</Text>
            <Text style={styles.mutedText}>Driver & Transport Incharge leave applications.</Text>
          </View>
          <TouchableOpacity style={[styles.primaryBtn, { paddingHorizontal: 14, paddingVertical: 10 }]} onPress={() => setLeaveModal(true)}>
            <Text style={styles.whiteBtnText}>+ Request Leave</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {(['All', 'Pending', 'Approved', 'Rejected'] as const).map((f) => {
            const active = leaveFilter === f;
            return (
              <TouchableOpacity
                key={f}
                style={[styles.pillBlue, { paddingHorizontal: 12, paddingVertical: 7, backgroundColor: active ? '#0F172A' : '#FFFFFF', borderWidth: 1, borderColor: active ? '#0F172A' : '#CBD5E1' }]}
                onPress={() => setLeaveFilter(f)}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: active ? '#FFFFFF' : '#334155' }}>{f}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {filteredLeaves.length === 0 ? renderEmpty('No leave requests found.') : filteredLeaves.map((l, idx) => {
          const st = String(l.status || 'Pending');
          const stLow = st.toLowerCase();
          const isDriverLeave = String(l.role || '').toLowerCase() === 'driver';
          const canAct = ['Pending', 'Pending Transport Incharge Approval'].includes(st) && isDriverLeave;
          const badgeStyle = stLow.includes('reject') ? styles.pillRed : stLow.includes('pending') ? styles.pillAmber : styles.pillGreen;
          return (
            <View key={l._id || idx} style={[styles.whiteCard, { gap: 10 }]}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>👤 {l.staffName || l.name || 'Applicant'}</Text>
                  <Text style={styles.mutedText}>{l.role || 'Staff'}</Text>
                </View>
                <Text style={badgeStyle}>{st}</Text>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
                <View style={{ width: '48.5%', backgroundColor: '#F8FAFC', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#E2E8F0' }}>
                  <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Leave Type</Text>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A', marginTop: 2 }}>{l.leaveType || l.type || 'Casual Leave'}</Text>
                </View>
                <View style={{ width: '48.5%', backgroundColor: '#F8FAFC', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#E2E8F0' }}>
                  <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Dates</Text>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#0F172A', marginTop: 2 }}>{l.startDate} → {l.endDate}</Text>
                </View>
                <View style={{ width: '100%', backgroundColor: '#F8FAFC', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: '#E2E8F0' }}>
                  <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Reason</Text>
                  <Text style={{ fontSize: 12, color: '#334155', marginTop: 2 }}>{l.reason || '—'}</Text>
                </View>
              </View>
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
      </View>
    );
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
        {activeTab === 'home' && (
          <>
            {/* Clean Soft-Blue Hero Card + 4-Stat Strip */}
            <View style={{ backgroundColor: '#EFF6FF', borderRadius: 20, padding: 16, gap: 14, borderWidth: 1, borderColor: '#BFDBFE' }}>
              <View style={styles.profileRow}>
                <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: '#2563EB', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '800' }}>{initials}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: '#2563EB', textTransform: 'uppercase', letterSpacing: 0.6 }}>Transport Incharge</Text>
                  <Text style={{ fontSize: 19, fontWeight: '800', color: '#0F172A', marginTop: 1 }}>Hello, {user.name} 👋</Text>
                  <View style={[styles.badgeRow, { marginTop: 6 }]}>
                    <Text style={styles.pillGray}>ID: {user.referenceId || 'TI'}</Text>
                    <Text style={styles.pillGreen}>Fleet Portal</Text>
                  </View>
                </View>
              </View>

              <View style={{ flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 14, paddingVertical: 10, borderWidth: 1, borderColor: '#DBEAFE' }}>
                <View style={styles.statCell}>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: '#2563EB' }}>{drivers.length}</Text>
                  <Text style={styles.statLbl}>DRIVERS</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: '#059669' }}>{activeDrivers}</Text>
                  <Text style={styles.statLbl}>ACTIVE</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: '#7C3AED' }}>{vehicles.length}</Text>
                  <Text style={styles.statLbl}>VEHICLES</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: '#D97706' }}>{routes.length}</Text>
                  <Text style={styles.statLbl}>ROUTES</Text>
                </View>
              </View>
            </View>

            {/* 1-Tap Quick Actions */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              <TouchableOpacity style={{ backgroundColor: '#2563EB', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12 }} onPress={() => openModule('add-driver')}>
                <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>➕ Add Driver</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{ backgroundColor: '#FFFFFF', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' }} onPress={() => { openModule('vehicles'); setVehicleModal(true); }}>
                <Text style={{ color: '#0F172A', fontSize: 12, fontWeight: '700' }}>🚌 Add Vehicle</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{ backgroundColor: '#FFFFFF', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' }} onPress={() => { openModule('routes'); setRouteModal(true); }}>
                <Text style={{ color: '#0F172A', fontSize: 12, fontWeight: '700' }}>🗺️ Add Route</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{ backgroundColor: '#FFFFFF', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' }} onPress={() => setLeaveModal(true)}>
                <Text style={{ color: '#0F172A', fontSize: 12, fontWeight: '700' }}>📅 Apply Leave</Text>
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
                {['all-drivers', 'active-drivers', 'inactive-drivers', 'expiring-licenses', 'profiles', 'college-buses', 'attendance'].includes(activeModule) && (
                  <TextInput
                    style={styles.searchInput}
                    placeholder={activeModule === 'college-buses' ? 'Search bus number, driver, route...' : 'Search driver by name or ID...'}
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

        {activeTab === 'attendance' && renderDriverAttendanceSection()}

        {activeTab === 'leaves' && renderLeaveRequestsSection()}

        {activeTab === 'profile' && renderProfileSection()}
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

      <Modal visible={vehicleModal} transparent animationType="fade" onRequestClose={() => setVehicleModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>Add / Assign Vehicle</Text>
            <TextInput style={styles.input} placeholder="Vehicle Number (e.g. TN-01-AB-1234) *" autoCapitalize="characters" value={vehicleForm.vehicleNumber} onChangeText={(v) => setVehicleForm((p) => ({ ...p, vehicleNumber: v }))} />
            <TextInput style={styles.input} placeholder="Model / Type (e.g. College Bus)" value={vehicleForm.model} onChangeText={(v) => setVehicleForm((p) => ({ ...p, model: v }))} />
            <TextInput style={styles.input} placeholder="Seating Capacity (default: 50)" keyboardType="numeric" value={vehicleForm.capacity} onChangeText={(v) => setVehicleForm((p) => ({ ...p, capacity: v.replace(/\D/g, '') }))} />
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#475569', marginTop: 2 }}>Assign Driver</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 4 }}>
              <TouchableOpacity
                style={[styles.pillBlue, { paddingHorizontal: 10, paddingVertical: 6, backgroundColor: !vehicleForm.driver ? '#0F172A' : '#F1F5F9' }]}
                onPress={() => setVehicleForm((p) => ({ ...p, driver: '' }))}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: !vehicleForm.driver ? '#FFFFFF' : '#334155' }}>Unassigned</Text>
              </TouchableOpacity>
              {drivers.map((d, idx) => {
                const selected = vehicleForm.driver === d.name;
                return (
                  <TouchableOpacity
                    key={d._id || idx}
                    style={[styles.pillBlue, { paddingHorizontal: 10, paddingVertical: 6, backgroundColor: selected ? '#2563EB' : '#EFF6FF' }]}
                    onPress={() => setVehicleForm((p) => ({ ...p, driver: d.name }))}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: selected ? '#FFFFFF' : '#1D4ED8' }}>
                      {d.name} ({d.driverId || 'DRV'})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.rejectBtn} onPress={() => setVehicleModal(false)}><Text style={styles.rejectBtnText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={styles.approveBtn} onPress={handleAddVehicle}><Text style={styles.whiteBtnText}>Save Vehicle</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={routeModal} transparent animationType="fade" onRequestClose={() => setRouteModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>Add / Allocate Route</Text>
            <TextInput style={styles.input} placeholder="Route ID (Optional, e.g. R-01)" value={routeForm.routeId} onChangeText={(v) => setRouteForm((p) => ({ ...p, routeId: v }))} />
            <TextInput style={styles.input} placeholder="Route Name * (e.g. HOSUR)" value={routeForm.name} onChangeText={(v) => setRouteForm((p) => ({ ...p, name: v }))} />
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#475569', marginTop: 2 }}>Select Vehicle</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 4 }}>
              {vehicles.map((v, idx) => {
                const num = v.vehicleNumber || v.regNo;
                const selected = routeForm.vehicle === num;
                return (
                  <TouchableOpacity
                    key={v._id || idx}
                    style={[styles.pillBlue, { paddingHorizontal: 10, paddingVertical: 6, backgroundColor: selected ? '#2563EB' : '#EFF6FF' }]}
                    onPress={() => setRouteForm((p) => ({ ...p, vehicle: num }))}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: selected ? '#FFFFFF' : '#1D4ED8' }}>{num}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#475569', marginTop: 2 }}>Assign Driver</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 4 }}>
              {drivers.map((d, idx) => {
                const selected = routeForm.driver === d.name;
                return (
                  <TouchableOpacity
                    key={d._id || idx}
                    style={[styles.pillBlue, { paddingHorizontal: 10, paddingVertical: 6, backgroundColor: selected ? '#2563EB' : '#EFF6FF' }]}
                    onPress={() => setRouteForm((p) => ({ ...p, driver: d.name }))}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: selected ? '#FFFFFF' : '#1D4ED8' }}>
                      {d.name} ({d.driverId || 'DRV'})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <TextInput style={styles.input} placeholder="Stops (comma separated)" value={routeForm.points} onChangeText={(v) => setRouteForm((p) => ({ ...p, points: v }))} />
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.rejectBtn} onPress={() => setRouteModal(false)}><Text style={styles.rejectBtnText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={styles.approveBtn} onPress={handleAddRoute}><Text style={styles.whiteBtnText}>Save Route</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={tripModal} transparent animationType="fade" onRequestClose={() => setTripModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>Schedule Trip</Text>
            <TextInput style={styles.input} placeholder="Route ID / Name *" value={tripForm.routeId} onChangeText={(v) => setTripForm((p) => ({ ...p, routeId: v }))} />
            <TextInput style={styles.input} placeholder="Vehicle Number *" autoCapitalize="characters" value={tripForm.vehicleNumber} onChangeText={(v) => setTripForm((p) => ({ ...p, vehicleNumber: v }))} />
            <TextInput style={styles.input} placeholder="Trip Type (Morning / Evening)" value={tripForm.tripType} onChangeText={(v) => setTripForm((p) => ({ ...p, tripType: v }))} />
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.rejectBtn} onPress={() => setTripModal(false)}><Text style={styles.rejectBtnText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={styles.approveBtn} onPress={handleAddTrip}><Text style={styles.whiteBtnText}>Schedule</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={taskModal} transparent animationType="fade" onRequestClose={() => setTaskModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>Assign Driver Task</Text>
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#475569' }}>Assign to Driver</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 4 }}>
              {drivers.map((d, idx) => {
                const selected = taskForm.assignedTo === d.name;
                return (
                  <TouchableOpacity
                    key={d._id || idx}
                    style={[styles.pillBlue, { paddingHorizontal: 10, paddingVertical: 6, backgroundColor: selected ? '#2563EB' : '#EFF6FF' }]}
                    onPress={() => setTaskForm((p) => ({ ...p, assignedTo: d.name, assignedDriverId: d.driverId || d._id || '' }))}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: selected ? '#FFFFFF' : '#1D4ED8' }}>
                      {d.name} ({d.driverId || 'DRV'})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#475569' }}>Category & Priority</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 2 }}>
              {['Route Duty', 'Vehicle Check', 'Maintenance', 'Safety Inspection', 'General'].map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.pillBlue, { paddingHorizontal: 10, paddingVertical: 5, backgroundColor: taskForm.complaintType === cat ? '#0F172A' : '#F1F5F9' }]}
                  onPress={() => setTaskForm((p) => ({ ...p, complaintType: cat }))}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: taskForm.complaintType === cat ? '#FFFFFF' : '#334155' }}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 2 }}>
              {['Low', 'Medium', 'High', 'Urgent'].map((prio) => (
                <TouchableOpacity
                  key={prio}
                  style={[styles.pillBlue, { paddingHorizontal: 10, paddingVertical: 5, backgroundColor: taskForm.priority === prio ? '#2563EB' : '#F1F5F9' }]}
                  onPress={() => setTaskForm((p) => ({ ...p, priority: prio }))}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: taskForm.priority === prio ? '#FFFFFF' : '#334155' }}>{prio}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TextInput style={styles.input} placeholder="Bus / Vehicle Number (e.g. TN-01-AB-1234)" autoCapitalize="characters" value={taskForm.busNumber} onChangeText={(v) => setTaskForm((p) => ({ ...p, busNumber: v }))} />
            <TextInput style={[styles.input, { height: 75 }]} multiline placeholder="Task Instructions *" value={taskForm.description} onChangeText={(v) => setTaskForm((p) => ({ ...p, description: v }))} />
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.rejectBtn} onPress={() => setTaskModal(false)}><Text style={styles.rejectBtnText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={styles.approveBtn} onPress={handleAddTask}><Text style={styles.whiteBtnText}>Assign Task</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={!!assignTaskTarget} transparent animationType="fade" onRequestClose={() => setAssignTaskTarget(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>Assign Driver to Task</Text>
            <Text style={styles.mutedText}>{assignTaskTarget?.description || 'Select a driver below'}</Text>
            <View style={{ gap: 8, maxHeight: 260 }}>
              <ScrollView>
                {drivers.map((d, idx) => (
                  <TouchableOpacity
                    key={d._id || idx}
                    style={{ padding: 12, borderRadius: 10, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 6, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
                    onPress={() => assignTaskTarget && handleAssignDriverToTask(assignTaskTarget, d)}
                  >
                    <Text style={{ fontWeight: '700', color: '#0F172A' }}>👤 {d.name}</Text>
                    <Text style={styles.pillBlue}>{d.driverId || 'DRV'}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.rejectBtn} onPress={() => setAssignTaskTarget(null)}>
                <Text style={styles.rejectBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={!!selectedTaskChat} transparent animationType="fade" onRequestClose={() => setSelectedTaskChat(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>Task Discussion & Messages</Text>
            <Text style={styles.mutedText}>
              {selectedTaskChat?.complaintType || 'Task'} • Driver: {selectedTaskChat?.assignedTo || 'Unassigned'}
            </Text>
            <View style={{ backgroundColor: '#F8FAFC', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#E2E8F0' }}>
              <Text style={{ fontSize: 12, color: '#0F172A' }}>{selectedTaskChat?.description}</Text>
            </View>
            <ScrollView style={{ maxHeight: 190 }}>
              {(!selectedTaskChat?.replies || selectedTaskChat.replies.length === 0) ? (
                <Text style={[styles.mutedText, { textAlign: 'center', paddingVertical: 14 }]}>No messages yet.</Text>
              ) : (
                selectedTaskChat.replies.map((rep: any, i: number) => (
                  <View key={i} style={{ padding: 9, borderRadius: 10, backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 6 }}>
                    <View style={styles.rowBetween}>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: '#334155' }}>{rep.sender || 'User'} ({rep.role || 'Staff'})</Text>
                      <Text style={{ fontSize: 10, color: '#64748B' }}>{rep.timestamp ? new Date(rep.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</Text>
                    </View>
                    <Text style={{ fontSize: 12, color: '#0F172A', marginTop: 3 }}>{rep.message}</Text>
                  </View>
                ))
              )}
            </ScrollView>
            <TextInput style={styles.input} placeholder="Send reply to driver..." value={taskReplyText} onChangeText={setTaskReplyText} />
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.rejectBtn} onPress={() => setSelectedTaskChat(null)}><Text style={styles.rejectBtnText}>Close</Text></TouchableOpacity>
              <TouchableOpacity style={styles.approveBtn} onPress={handleSendTaskReply}><Text style={styles.whiteBtnText}>Send Reply</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={leaveModal} transparent animationType="fade" onRequestClose={() => setLeaveModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>Apply for Leave</Text>
            <TextInput style={styles.input} placeholder="Leave Type (Casual / Medical)" value={leaveForm.type} onChangeText={(v) => setLeaveForm((p) => ({ ...p, type: v }))} />
            <TextInput style={styles.input} placeholder="Start Date (YYYY-MM-DD) *" value={leaveForm.startDate} onChangeText={(v) => setLeaveForm((p) => ({ ...p, startDate: v }))} />
            <TextInput style={styles.input} placeholder="End Date (YYYY-MM-DD) *" value={leaveForm.endDate} onChangeText={(v) => setLeaveForm((p) => ({ ...p, endDate: v }))} />
            <TextInput style={[styles.input, { height: 70 }]} multiline placeholder="Reason *" value={leaveForm.reason} onChangeText={(v) => setLeaveForm((p) => ({ ...p, reason: v }))} />
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.rejectBtn} onPress={() => setLeaveModal(false)}><Text style={styles.rejectBtnText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={styles.approveBtn} onPress={handleApplyLeave}><Text style={styles.whiteBtnText}>Submit</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, gap: 10 },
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
