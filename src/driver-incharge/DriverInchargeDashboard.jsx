import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Users, CheckCircle, XCircle, Clock, Bus, MapPin, Navigation,
  Search, RefreshCw, Eye, X, ShieldCheck, Calendar, User, Plus, Edit2,
  ClipboardList, BarChart3, CalendarCheck, Download, UserCheck, MessageSquare, Send
} from 'lucide-react';
import {
  getTransportDrivers,
  getTransportVehicles,
  createTransportVehicle,
  getTransportRoutes,
  createTransportRoute,
  getCollegeBuses,
  getTransportTrips,
  getDriverAttendance,
  markDriverAttendance,
  getTransportComplaints,
  createTransportComplaint,
  updateTransportComplaint,
  addTransportComplaintReply,
  getLeaves,
  createLeave,
  updateLeaveStatus
} from '../api/index';
import useRealtimeSync from '../hooks/useRealtimeSync';
import DriverFormModal from '../pages/admin/DriverFormModal';
import EmployeeAttendanceCard from '../components/common/EmployeeAttendanceCard';

const SECTION_META = {
  dashboard: { title: 'Transport Operations Dashboard', subtitle: 'Real-time driver, vehicle, route, and trip overview for your college.' },
  all: { title: 'All Drivers', subtitle: 'Complete college driver directory with search, filters, and credential management.' },
  active: { title: 'Active Drivers', subtitle: 'Drivers currently marked Active in the central transport database.' },
  inactive: { title: 'Inactive Drivers', subtitle: 'Drivers currently marked Inactive or suspended.' },
  expiring: { title: 'Expiring Licenses', subtitle: 'Drivers whose driving license expires within the next 30 days or has already expired.' },
  profiles: { title: 'Driver Profiles', subtitle: 'Detailed profile cards for every registered college driver.' },
  vehicles: { title: 'Vehicle Assignments', subtitle: 'Real-time fleet vehicles and assigned driver/route mappings.' },
  routes: { title: 'Route Allocations', subtitle: 'Configured bus routes, stops, capacity, and assigned personnel.' },
  trips: { title: 'Trip Operations', subtitle: 'Live and recorded transport trip logs across college routes.' },
  attendance: { title: 'Driver Attendance', subtitle: 'Daily driver duty attendance and check-in/check-out records.' },
  leaves: { title: 'Leave Requests', subtitle: 'Submitted driver leave applications and approval status.' },
  tasks: { title: 'Driver Tasks', subtitle: 'Assigned transport tasks, maintenance issues, and operational items.' },
  reports: { title: 'Transport Reports', subtitle: 'Summary analytics and CSV export generated from live database records.' },
  profile: { title: 'My Profile', subtitle: 'Logged-in Transport Incharge account details and college assignment.' }
};

const DriverInchargeDashboard = ({ defaultSection = 'dashboard' }) => {
  const navigate = useNavigate();
  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [trips, setTrips] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [routeFilter, setRouteFilter] = useState('All');
  const [vehicleFilter, setVehicleFilter] = useState('All');
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [driverModalOpen, setDriverModalOpen] = useState(false);
  const [editDriverTarget, setEditDriverTarget] = useState(null);
  const [attendanceDate, setAttendanceDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [markingDriverId, setMarkingDriverId] = useState(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskForm, setTaskForm] = useState({ assignedDriverId: '', busNumber: '', complaintType: 'Route Duty', description: '', priority: 'Medium' });
  const [savingTask, setSavingTask] = useState(false);
  const [selectedTaskChat, setSelectedTaskChat] = useState(null);
  const [taskReplyText, setTaskReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveForm, setLeaveForm] = useState({ applicantType: 'self', driverId: '', leaveType: 'Casual Leave', startDate: '', endDate: '', reason: '' });
  const [savingLeave, setSavingLeave] = useState(false);

  const [vehicleModalOpen, setVehicleModalOpen] = useState(false);
  const [vehicleForm, setVehicleForm] = useState({ vehicleNumber: '', model: 'College Bus', capacity: 50, driver: '', status: 'Active' });
  const [savingVehicle, setSavingVehicle] = useState(false);

  const [routeModalOpen, setRouteModalOpen] = useState(false);
  const [routeForm, setRouteForm] = useState({ routeId: '', name: '', vehicle: '', driver: '', capacity: 50, points: '' });
  const [savingRoute, setSavingRoute] = useState(false);

  let session = {};
  try {
    session = JSON.parse(sessionStorage.getItem('driverincharge_session') || '{}');
  } catch {}

  useEffect(() => {
    if (searchParams.get('action') === 'add') {
      setEditDriverTarget(null);
      setDriverModalOpen(true);
    }
  }, [searchParams]);

  useEffect(() => {
    setSearch('');
    setRouteFilter('All');
    setVehicleFilter('All');
    if (defaultSection === 'active') setStatusFilter('Active');
    else if (defaultSection === 'inactive') setStatusFilter('Inactive');
    else setStatusFilter('All');
  }, [defaultSection]);

  const closeDriverModal = () => {
    setDriverModalOpen(false);
    setEditDriverTarget(null);
    if (searchParams.get('action') === 'add') {
      searchParams.delete('action');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const loadData = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const [drvRes, vehRes, rtRes, busRes, trpRes, attRes, cmpRes, lvRes] = await Promise.all([
        getTransportDrivers().catch(() => ({ data: [] })),
        getTransportVehicles().catch(() => ({ data: [] })),
        getTransportRoutes().catch(() => ({ data: [] })),
        getCollegeBuses().catch(() => ({ data: { data: [] } })),
        getTransportTrips().catch(() => ({ data: [] })),
        getDriverAttendance().catch(() => ({ data: [] })),
        getTransportComplaints().catch(() => ({ data: [] })),
        getLeaves().catch(() => ({ data: [] }))
      ]);
      setDrivers(Array.isArray(drvRes?.data) ? drvRes.data : []);
      const rawVehicles = Array.isArray(vehRes?.data) ? vehRes.data : [];
      const collegeBuses = Array.isArray(busRes?.data?.data) ? busRes.data.data : [];
      const mergedVehicles = [...rawVehicles];
      collegeBuses.forEach(cb => {
        if (cb.busNumber && !mergedVehicles.some(v => (v.vehicleNumber || v.regNo || '').toUpperCase() === cb.busNumber.toUpperCase())) {
          mergedVehicles.push({
            _id: cb._id,
            vehicleNumber: cb.busNumber,
            model: 'College Bus',
            capacity: cb.capacity || 50,
            driver: cb.driverName || 'Unassigned',
            assignedRoute: cb.route || '',
            status: cb.status || 'Active'
          });
        }
      });
      setVehicles(mergedVehicles);

      const rawRoutes = Array.isArray(rtRes?.data) ? rtRes.data : [];
      const mergedRoutes = [...rawRoutes];
      collegeBuses.forEach(cb => {
        if (cb.route && !mergedRoutes.some(r => (r.vehicle || '').toUpperCase() === (cb.busNumber || '').toUpperCase())) {
          mergedRoutes.push({
            _id: `bus_rt_${cb._id}`,
            routeId: cb.busNumber,
            name: cb.route,
            vehicle: cb.busNumber,
            driver: cb.driverName || 'Unassigned',
            capacity: cb.capacity || 50,
            occupied: 0,
            points: []
          });
        }
      });
      setRoutes(mergedRoutes);

      setTrips(Array.isArray(trpRes?.data) ? trpRes.data : []);
      setAttendance(Array.isArray(attRes?.data) ? attRes.data : []);
      setTasks(Array.isArray(cmpRes?.data) ? cmpRes.data : []);
      const allLeaves = Array.isArray(lvRes?.data) ? lvRes.data : (lvRes?.data?.leaves || []);
      setLeaves(allLeaves.filter(l => ['driver', 'driverincharge', 'transport incharge'].includes(String(l.role || '').toLowerCase())));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useRealtimeSync(() => loadData(false), ['transport', 'drivers', 'transport-drivers', 'vehicles', 'routes', 'leaves']);

  const enrichedDrivers = useMemo(() => {
    return (drivers || []).map(d => {
      const assignedRoute = routes.find(r =>
        r.driver === d.name || r.driverId === d.driverId || r.driverId === d._id
      );
      const assignedVehicle = vehicles.find(v =>
        v.driver === d.name || v.driverId === d.driverId || v.vehicleNumber === assignedRoute?.vehicle
      );
      return {
        ...d,
        assignedRouteName: assignedRoute?.name || assignedRoute?.routeId || d.assignedRoute || 'Unassigned',
        assignedVehicleName: assignedVehicle?.vehicleNumber || assignedVehicle?.regNo || assignedRoute?.vehicle || d.assignedVehicle || 'Unassigned'
      };
    });
  }, [drivers, routes, vehicles]);

  const stats = useMemo(() => {
    const total = enrichedDrivers.length;
    const active = enrichedDrivers.filter(d => (d.status || 'Active') === 'Active').length;
    const inactive = total - active;
    const expiring = enrichedDrivers.filter(d => {
      if (!d.licenseExpiryDate) return false;
      return new Date(d.licenseExpiryDate) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    }).length;
    const pendingLeaves = leaves.filter(l => (l.status || 'Pending') === 'Pending').length;
    return {
      total,
      active,
      inactive,
      expiring,
      vehiclesCount: vehicles.length,
      routesCount: routes.length,
      tripsCount: trips.length,
      pendingLeaves
    };
  }, [enrichedDrivers, vehicles, routes, trips, leaves]);

  const filteredDrivers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedDrivers.filter(d => {
      const matchSearch = !q ||
        (d.name || '').toLowerCase().includes(q) ||
        (d.driverId || '').toLowerCase().includes(q) ||
        (d.email || '').toLowerCase().includes(q) ||
        (d.phone || '').toLowerCase().includes(q) ||
        (d.license || '').toLowerCase().includes(q);
      const isAct = String(d.status || 'Active').trim().toLowerCase() === 'active';
      const matchStatus =
        defaultSection === 'active' ? isAct :
        defaultSection === 'inactive' ? !isAct :
        statusFilter === 'All' || (statusFilter === 'Active' ? isAct : !isAct);
      const matchRoute = routeFilter === 'All' || d.assignedRouteName === routeFilter;
      const matchVeh = vehicleFilter === 'All' || d.assignedVehicleName === vehicleFilter;
      const expMs = d.licenseExpiryDate ? new Date(d.licenseExpiryDate).getTime() : NaN;
      const cutoffMs = Date.now() + 30 * 24 * 60 * 60 * 1000;
      const matchExp = defaultSection !== 'expiring' || (!Number.isNaN(expMs) && expMs <= cutoffMs);
      return matchSearch && matchStatus && matchRoute && matchVeh && matchExp;
    }).sort((a, b) => {
      if (defaultSection !== 'expiring') return 0;
      return new Date(a.licenseExpiryDate).getTime() - new Date(b.licenseExpiryDate).getTime();
    });
  }, [enrichedDrivers, search, statusFilter, routeFilter, vehicleFilter, defaultSection]);

  const handleLeaveAction = async (id, status) => {
    try {
      await updateLeaveStatus(id, { status });
      await loadData();
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to update leave status.');
    }
  };

  const handleExportCsv = () => {
    const headers = ['Driver ID', 'Name', 'Email', 'Phone', 'License', 'Expiry Date', 'Experience', 'Vehicle', 'Route', 'Status', 'Added By'];
    const rows = enrichedDrivers.map(d => [
      d.driverId || '',
      d.name || '',
      d.email || '',
      d.phone || '',
      d.license || '',
      d.licenseExpiryDate ? new Date(d.licenseExpiryDate).toLocaleDateString() : '',
      d.experience || '',
      d.assignedVehicleName || '',
      d.assignedRouteName || '',
      d.status || 'Active',
      d.createdByName || 'Admin'
    ]);
    const csv = [headers, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transport-drivers-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const meta = SECTION_META[defaultSection] || SECTION_META.dashboard;

  const renderDriverTable = (rows, emptyMsg) => (
    <div className="glass-card table-container" style={{ borderRadius: '12px', overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '980px' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', background: 'var(--bg-secondary, #f8fafc)' }}>
            <th style={{ padding: '12px 14px' }}>Driver Name</th>
            <th style={{ padding: '12px 14px' }}>Driver ID</th>
            <th style={{ padding: '12px 14px' }}>Contact / Email</th>
            <th style={{ padding: '12px 14px' }}>License Number</th>
            <th style={{ padding: '12px 14px' }}>License Expiry Date</th>
            <th style={{ padding: '12px 14px' }}>Vehicle</th>
            <th style={{ padding: '12px 14px' }}>Route</th>
            <th style={{ padding: '12px 14px' }}>Status</th>
            <th style={{ padding: '12px 14px', textAlign: 'right' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan="9" style={{ padding: '24px', textAlign: 'center' }}>Loading drivers...</td></tr>
          ) : rows.length === 0 ? (
            <tr><td colSpan="9" style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>{emptyMsg}</td></tr>
          ) : (
            rows.map(d => {
              const expMs = d.licenseExpiryDate ? new Date(d.licenseExpiryDate).getTime() : NaN;
              const daysRemaining = !Number.isNaN(expMs) ? Math.ceil((expMs - Date.now()) / (24 * 60 * 60 * 1000)) : null;
              const isAct = String(d.status || 'Active').trim().toLowerCase() === 'active';
              return (
              <tr key={d._id || d.driverId} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '12px 14px', fontWeight: 700 }}>{d.name || '—'}</td>
                <td style={{ padding: '12px 14px', fontFamily: 'monospace', fontWeight: 600 }}>{d.driverId || '—'}</td>
                <td style={{ padding: '12px 14px' }}>
                  <div style={{ fontWeight: 600 }}>{d.phone || '—'}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{d.email || '—'}</div>
                </td>
                <td style={{ padding: '12px 14px', fontFamily: 'monospace', fontWeight: 600 }}>{d.license || '—'}</td>
                <td style={{ padding: '12px 14px' }}>
                  {d.licenseExpiryDate && !Number.isNaN(expMs) ? (
                    <div>
                      <div style={{ fontWeight: 600 }}>{new Date(d.licenseExpiryDate).toLocaleDateString()}</div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: daysRemaining < 0 ? '#dc2626' : daysRemaining <= 30 ? '#d97706' : '#15803d' }}>
                        {daysRemaining < 0 ? `Expired ${Math.abs(daysRemaining)}d ago` : `${daysRemaining} days left`}
                      </div>
                    </div>
                  ) : (
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Not set</span>
                  )}
                </td>
                <td style={{ padding: '12px 14px', fontWeight: 600 }}>{d.assignedVehicleName || 'Unassigned'}</td>
                <td style={{ padding: '12px 14px', color: 'var(--text-muted)', fontWeight: 600 }}>{d.assignedRouteName || 'Unassigned'}</td>
                <td style={{ padding: '12px 14px' }}>
                  <span style={{
                    padding: '3px 10px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700,
                    background: isAct ? '#dcfce7' : '#fee2e2',
                    color: isAct ? '#15803d' : '#b91c1c'
                  }}>
                    {d.status || 'Active'}
                  </span>
                </td>
                <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                  <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => { setEditDriverTarget(d); setDriverModalOpen(true); }}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '6px 10px', fontSize: '0.78rem' }}
                    >
                      <Edit2 size={13} /> Edit
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setSelectedDriver(d)}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 12px', fontSize: '0.78rem' }}
                    >
                      <Eye size={14} /> View Profile
                    </button>
                  </div>
                </td>
              </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );

  const renderSectionBody = () => {
    if (defaultSection === 'profile') {
      const myAddedDrivers = enrichedDrivers.filter(
        d => (d.createdBy && (String(d.createdBy) === String(session._id || session.userId))) ||
             (d.createdByName && session.name && d.createdByName.toLowerCase() === session.name.toLowerCase())
      ).length;
      const initials = (session.name || 'TI').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%', boxSizing: 'border-box' }}>
          {/* Hero Profile Card */}
          <div className="glass-card" style={{ padding: '22px 24px', borderRadius: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', borderTop: '4px solid #0f766e' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
              <div style={{
                width: '60px', height: '60px', borderRadius: '14px',
                background: 'linear-gradient(135deg, #0f766e, #0284c7)',
                color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '1.35rem', fontWeight: 800, flexShrink: 0
              }}>
                {initials}
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800 }}>{session.name || 'Transport Incharge'}</h2>
                  <span style={{ padding: '3px 10px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700, background: 'rgba(15, 118, 110, 0.12)', color: '#0f766e' }}>
                    Transport Incharge
                  </span>
                  <span style={{ padding: '3px 10px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700, background: '#dcfce7', color: '#15803d' }}>
                    ● Active
                  </span>
                </div>
                <p className="text-muted" style={{ margin: '4px 0 0', fontSize: '0.86rem' }}>
                  {session.collegeName || 'Assigned Institution'} · ID: {session.referenceId || session.employeeId || 'DIN'}
                </p>
              </div>
            </div>
          </div>

          {/* Two-column Account & Oversight Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
            <div className="glass-card" style={{ padding: '20px', borderRadius: '14px' }}>
              <h3 style={{ margin: '0 0 14px', fontSize: '1rem', fontWeight: 700 }}>Account & Contact Details</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px' }}>
                <div style={{ padding: '12px', borderRadius: '10px', background: 'var(--bg-secondary, #f8fafc)', border: '1px solid var(--border-color, #e2e8f0)' }}>
                  <span className="text-muted" style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>Full Name</span>
                  <div style={{ fontWeight: 700, marginTop: '4px' }}>{session.name || '—'}</div>
                </div>
                <div style={{ padding: '12px', borderRadius: '10px', background: 'var(--bg-secondary, #f8fafc)', border: '1px solid var(--border-color, #e2e8f0)' }}>
                  <span className="text-muted" style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>Email Address</span>
                  <div style={{ fontWeight: 700, marginTop: '4px', wordBreak: 'break-all' }}>{session.email || '—'}</div>
                </div>
                <div style={{ padding: '12px', borderRadius: '10px', background: 'var(--bg-secondary, #f8fafc)', border: '1px solid var(--border-color, #e2e8f0)' }}>
                  <span className="text-muted" style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>Phone Number</span>
                  <div style={{ fontWeight: 700, marginTop: '4px' }}>{session.phone || 'Not Provided'}</div>
                </div>
                <div style={{ padding: '12px', borderRadius: '10px', background: 'var(--bg-secondary, #f8fafc)', border: '1px solid var(--border-color, #e2e8f0)' }}>
                  <span className="text-muted" style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>College / Tenant ID</span>
                  <div style={{ fontWeight: 700, marginTop: '4px', fontFamily: 'monospace' }}>{session.tenantId || session.collegeId || '—'}</div>
                </div>
              </div>
            </div>

            <div className="glass-card" style={{ padding: '20px', borderRadius: '14px' }}>
              <h3 style={{ margin: '0 0 14px', fontSize: '1rem', fontWeight: 700 }}>Fleet & Driver Oversight</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '12px' }}>
                {[
                  ['Total Drivers', stats.total, '#4f46e5'],
                  ['Active Drivers', stats.active, '#059669'],
                  ['Drivers Added by You', myAddedDrivers, '#0f766e'],
                  ['Vehicles / Routes', `${stats.vehiclesCount} / ${stats.routesCount}`, '#2563eb']
                ].map(([lbl, val, clr]) => (
                  <div key={lbl} style={{ padding: '12px', borderRadius: '10px', background: 'var(--bg-secondary, #f8fafc)', border: '1px solid var(--border-color, #e2e8f0)' }}>
                    <span className="text-muted" style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>{lbl}</span>
                    <div style={{ fontSize: '1.35rem', fontWeight: 800, color: clr, marginTop: '4px' }}>{val}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (defaultSection === 'dashboard') {
      return (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px' }}>
            {[
              { label: 'Total Drivers', value: stats.total, color: '#4f46e5', bg: '#eef2ff', icon: Users },
              { label: 'Active Drivers', value: stats.active, color: '#059669', bg: '#ecfdf5', icon: CheckCircle },
              { label: 'Inactive Drivers', value: stats.inactive, color: '#e11d48', bg: '#fff1f2', icon: XCircle },
              { label: 'Expiring Licenses', value: stats.expiring, color: '#d97706', bg: '#fffbeb', icon: Clock },
              { label: 'Vehicles', value: stats.vehiclesCount, color: '#2563eb', bg: '#eff6ff', icon: Bus },
              { label: 'Routes', value: stats.routesCount, color: '#0f766e', bg: '#f0fdfa', icon: MapPin },
              { label: 'Trips Logged', value: stats.tripsCount, color: '#7c3aed', bg: '#f5f3ff', icon: Navigation },
              { label: 'Pending Leaves', value: stats.pendingLeaves, color: '#dc2626', bg: '#fef2f2', icon: Calendar },
            ].map(({ label, value, color, bg, icon: Icon }) => (
              <div key={label} className="glass-card" style={{ padding: '16px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>{label}</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px' }}>{value}</div>
                </div>
                <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: bg, color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon size={20} />
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
            <div className="glass-card" style={{ padding: '18px', borderRadius: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h3 style={{ margin: 0 }}>Recent Registered Drivers</h3>
                <button type="button" className="btn-secondary" onClick={() => navigate('/driver-incharge/drivers')} style={{ padding: '4px 10px', fontSize: '0.78rem' }}>
                  View All
                </button>
              </div>
              {enrichedDrivers.length === 0 ? (
                <p className="text-muted">No drivers found. Add your first driver to get started.</p>
              ) : (
                enrichedDrivers.slice(0, 5).map(d => (
                  <div key={d._id || d.driverId} style={{ padding: '10px 0', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 700 }}>{d.name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{d.driverId} · {d.phone || '—'}</div>
                    </div>
                    <span style={{
                      padding: '2px 9px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700,
                      background: (d.status || 'Active') === 'Active' ? '#dcfce7' : '#fee2e2',
                      color: (d.status || 'Active') === 'Active' ? '#15803d' : '#b91c1c'
                    }}>
                      {d.status || 'Active'}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="glass-card" style={{ padding: '18px', borderRadius: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h3 style={{ margin: 0 }}>Recent Trip Operations</h3>
                <button type="button" className="btn-secondary" onClick={() => navigate('/driver-incharge/trips')} style={{ padding: '4px 10px', fontSize: '0.78rem' }}>
                  View Trips
                </button>
              </div>
              {trips.length === 0 ? (
                <p className="text-muted">No trip records found for this college.</p>
              ) : (
                trips.slice(0, 5).map((t, idx) => {
                  const matchedDrv = enrichedDrivers.find(d => d.driverId === t.driverId || String(d._id) === String(t.driverId));
                  const drvName = t.driverName || t.driver || matchedDrv?.name || t.driverId || 'Driver';
                  const vehNum = t.vehicleNumber || t.vehicle || t.vehicleId || 'Vehicle';
                  return (
                    <div key={t._id || idx} style={{ padding: '10px 0', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: 700 }}>{t.routeName || t.routeId || 'Trip'}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{drvName} · {vehNum}</div>
                      </div>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700 }}>{t.status || 'Scheduled'}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </>
      );
    }

    if (defaultSection === 'profiles') {
      return (
        <>
          <div className="glass-card" style={{ padding: '12px 16px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Search size={16} className="text-muted" />
            <input
              type="text"
              placeholder="Search driver profiles by name, ID, email, or license..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ border: 'none', background: 'transparent', width: '100%', outline: 'none' }}
            />
          </div>
          {filteredDrivers.length === 0 ? (
            <div className="glass-card" style={{ padding: '36px', textAlign: 'center', borderRadius: '12px', color: 'var(--text-muted)' }}>
              No driver profiles found. Add your first driver to get started.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px', width: '100%' }}>
              {filteredDrivers.map(d => {
                const isAct = String(d.status || 'Active').trim().toLowerCase() === 'active';
                const expText = d.licenseExpiryDate ? new Date(d.licenseExpiryDate).toLocaleDateString() : 'Not set';
                return (
                <div key={d._id || d.driverId} className="glass-card" style={{ padding: '18px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '12px', justifyContent: 'space-between', border: '1px solid var(--border-color, #e2e8f0)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                      <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'linear-gradient(135deg, #4f46e5, #2563eb)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1rem', flexShrink: 0 }}>
                        {(d.name || 'D').charAt(0).toUpperCase()}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: '1rem', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.name}</div>
                        <div style={{ fontSize: '0.76rem', color: '#64748b', fontFamily: 'monospace', fontWeight: 600 }}>{d.driverId || '—'}</div>
                      </div>
                    </div>
                    <span style={{
                      padding: '3px 10px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700, flexShrink: 0,
                      background: isAct ? '#dcfce7' : '#fee2e2',
                      color: isAct ? '#15803d' : '#b91c1c'
                    }}>{d.status || 'Active'}</span>
                  </div>

                  <div style={{ background: '#f8fafc', borderRadius: '10px', padding: '10px 12px', border: '1px solid #e2e8f0', display: 'grid', gap: '6px', fontSize: '0.82rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ color: '#64748b', fontWeight: 600 }}>Email</span>
                      <span style={{ color: '#0f172a', fontWeight: 600, wordBreak: 'break-all', textAlign: 'right' }}>{d.email || '—'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ color: '#64748b', fontWeight: 600 }}>Phone</span>
                      <span style={{ color: '#0f172a', fontWeight: 600 }}>{d.phone || '—'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ color: '#64748b', fontWeight: 600 }}>License</span>
                      <span style={{ color: '#0f172a', fontWeight: 600, fontFamily: 'monospace' }}>{d.license || '—'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ color: '#64748b', fontWeight: 600 }}>License Expiry</span>
                      <span style={{ color: '#0f172a', fontWeight: 600 }}>{expText}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ color: '#64748b', fontWeight: 600 }}>Experience</span>
                      <span style={{ color: '#0f172a', fontWeight: 600 }}>{d.experience || '—'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ color: '#64748b', fontWeight: 600 }}>Vehicle / Route</span>
                      <span style={{ color: '#0f172a', fontWeight: 600, textAlign: 'right' }}>{d.assignedVehicleName || 'Unassigned'} / {d.assignedRouteName || 'Unassigned'}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', paddingTop: '8px', borderTop: '1px solid var(--border-color, #e2e8f0)' }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px', height: '36px', fontSize: '0.8rem', fontWeight: 700 }}
                      onClick={() => { setEditDriverTarget(d); setDriverModalOpen(true); }}
                    >
                      <Edit2 size={14} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px', height: '36px', fontSize: '0.8rem', fontWeight: 700 }}
                      onClick={() => setSelectedDriver(d)}
                    >
                      <Eye size={14} />
                      <span>Details</span>
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </>
      );
    }

    if (defaultSection === 'vehicles') {
      const handleCreateVehicle = async (e) => {
        e.preventDefault();
        if (!vehicleForm.vehicleNumber.trim()) {
          alert('Vehicle number is required.');
          return;
        }
        try {
          setSavingVehicle(true);
          await createTransportVehicle({
            vehicleNumber: vehicleForm.vehicleNumber.trim().toUpperCase(),
            model: vehicleForm.model.trim() || 'College Bus',
            capacity: Number(vehicleForm.capacity) || 50,
            driver: vehicleForm.driver || 'Unassigned',
            status: vehicleForm.status || 'Active'
          });
          setVehicleModalOpen(false);
          setVehicleForm({ vehicleNumber: '', model: 'College Bus', capacity: 50, driver: '', status: 'Active' });
          await loadData();
        } catch (err) {
          alert(err?.response?.data?.message || 'Failed to add vehicle.');
        } finally {
          setSavingVehicle(false);
        }
      };

      return (
        <>
          <div className="glass-card" style={{ padding: '14px 16px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Fleet Vehicles ({vehicles.length})</h3>
              <p className="text-muted" style={{ margin: '2px 0 0', fontSize: '0.8rem' }}>Assign vehicles to college drivers or register a new fleet vehicle.</p>
            </div>
            <button type="button" className="btn-primary shadow-glow" onClick={() => setVehicleModalOpen(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Plus size={16} /> Add / Assign Vehicle
            </button>
          </div>

          <div className="glass-card table-container" style={{ borderRadius: '12px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '640px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', background: 'var(--bg-secondary, #f8fafc)' }}>
                  <th style={{ padding: '12px 14px' }}>Vehicle Number</th>
                  <th style={{ padding: '12px 14px' }}>Model / Type</th>
                  <th style={{ padding: '12px 14px' }}>Capacity</th>
                  <th style={{ padding: '12px 14px' }}>Assigned Driver</th>
                  <th style={{ padding: '12px 14px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.length === 0 ? (
                  <tr><td colSpan="5" style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>No vehicles found for this college.</td></tr>
                ) : (
                  vehicles.map((v, i) => (
                    <tr key={v._id || i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '12px 14px', fontWeight: 700 }}>{v.vehicleNumber || v.regNo || '—'}</td>
                      <td style={{ padding: '12px 14px' }}>{v.model || v.type || 'Bus'}</td>
                      <td style={{ padding: '12px 14px' }}>{v.capacity || '—'}</td>
                      <td style={{ padding: '12px 14px' }}>{v.driver || 'Unassigned'}</td>
                      <td style={{ padding: '12px 14px' }}>{v.status || 'Active'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {vehicleModalOpen && createPortal(
            <div className="modal-overlay erp-ref-modal-overlay" onClick={() => !savingVehicle && setVehicleModalOpen(false)}>
              <div className="modal-box glass-card erp-ref-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-hd">
                  <div>
                    <h2>Add / Assign Vehicle</h2>
                    <p>Register a transport vehicle and assign it to a driver.</p>
                  </div>
                  <button type="button" className="modal-close-btn" onClick={() => setVehicleModalOpen(false)}><X size={20} /></button>
                </div>
                <form onSubmit={handleCreateVehicle}>
                  <div className="modal-body">
                    <div className="form-grid">
                      <div className="fld">
                        <label>Vehicle Number *</label>
                        <input type="text" required placeholder="e.g. TN-01-AB-1234" value={vehicleForm.vehicleNumber} onChange={e => setVehicleForm(p => ({ ...p, vehicleNumber: e.target.value }))} />
                      </div>
                      <div className="fld">
                        <label>Model / Type</label>
                        <input type="text" placeholder="e.g. College Bus" value={vehicleForm.model} onChange={e => setVehicleForm(p => ({ ...p, model: e.target.value }))} />
                      </div>
                      <div className="fld">
                        <label>Seating Capacity</label>
                        <input type="number" min="1" value={vehicleForm.capacity} onChange={e => setVehicleForm(p => ({ ...p, capacity: e.target.value }))} />
                      </div>
                      <div className="fld">
                        <label>Assign Driver</label>
                        <select value={vehicleForm.driver} onChange={e => setVehicleForm(p => ({ ...p, driver: e.target.value }))}>
                          <option value="">— Unassigned —</option>
                          {enrichedDrivers.map(d => <option key={d._id || d.driverId} value={d.name}>{d.name} ({d.driverId})</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                  <div className="modal-ft">
                    <button type="button" className="btn-ghost" onClick={() => setVehicleModalOpen(false)}>Cancel</button>
                    <button type="submit" className="btn-primary shadow-glow" disabled={savingVehicle}>{savingVehicle ? 'Saving...' : 'Save Vehicle'}</button>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )}
        </>
      );
    }

    if (defaultSection === 'routes') {
      const handleCreateRoute = async (e) => {
        e.preventDefault();
        if (!routeForm.name.trim()) {
          alert('Route name is required.');
          return;
        }
        try {
          setSavingRoute(true);
          await createTransportRoute({
            routeId: routeForm.routeId.trim() || undefined,
            name: routeForm.name.trim(),
            vehicle: routeForm.vehicle.trim(),
            driver: routeForm.driver.trim(),
            capacity: Number(routeForm.capacity) || 50,
            points: routeForm.points ? routeForm.points.split(',').map(s => s.trim()).filter(Boolean) : []
          });
          setRouteModalOpen(false);
          setRouteForm({ routeId: '', name: '', vehicle: '', driver: '', capacity: 50, points: '' });
          await loadData();
        } catch (err) {
          alert(err?.response?.data?.message || 'Failed to save route.');
        } finally {
          setSavingRoute(false);
        }
      };

      return (
        <>
          <div className="glass-card" style={{ padding: '14px 16px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Route Allocations ({routes.length})</h3>
              <p className="text-muted" style={{ margin: '2px 0 0', fontSize: '0.8rem' }}>Create bus routes and allocate vehicles and drivers.</p>
            </div>
            <button type="button" className="btn-primary shadow-glow" onClick={() => setRouteModalOpen(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Plus size={16} /> Add / Allocate Route
            </button>
          </div>

          <div className="glass-card table-container" style={{ borderRadius: '12px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '640px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', background: 'var(--bg-secondary, #f8fafc)' }}>
                  <th style={{ padding: '12px 14px' }}>Route ID</th>
                  <th style={{ padding: '12px 14px' }}>Route Name</th>
                  <th style={{ padding: '12px 14px' }}>Vehicle</th>
                  <th style={{ padding: '12px 14px' }}>Assigned Driver</th>
                  <th style={{ padding: '12px 14px' }}>Stops / Occupancy</th>
                </tr>
              </thead>
              <tbody>
                {routes.length === 0 ? (
                  <tr><td colSpan="5" style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>No transport routes found for this college.</td></tr>
                ) : (
                  routes.map((r, i) => (
                    <tr key={r._id || i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '12px 14px', fontFamily: 'monospace', fontWeight: 700 }}>{r.routeId || '—'}</td>
                      <td style={{ padding: '12px 14px', fontWeight: 600 }}>{r.name || '—'}</td>
                      <td style={{ padding: '12px 14px' }}>{r.vehicle || 'Unassigned'}</td>
                      <td style={{ padding: '12px 14px' }}>{r.driver || 'Unassigned'}</td>
                      <td style={{ padding: '12px 14px' }}>{Array.isArray(r.points) ? r.points.length : 0} stops · {r.occupied || 0}/{r.capacity || 50}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {routeModalOpen && createPortal(
            <div className="modal-overlay erp-ref-modal-overlay" onClick={() => !savingRoute && setRouteModalOpen(false)}>
              <div className="modal-box glass-card erp-ref-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-hd">
                  <div>
                    <h2>Add / Allocate Route</h2>
                    <p>Configure a college route and assign its bus and driver.</p>
                  </div>
                  <button type="button" className="modal-close-btn" onClick={() => setRouteModalOpen(false)}><X size={20} /></button>
                </div>
                <form onSubmit={handleCreateRoute}>
                  <div className="modal-body">
                    <div className="form-grid">
                      <div className="fld">
                        <label>Route ID</label>
                        <input type="text" placeholder="e.g. R-01 (Optional)" value={routeForm.routeId} onChange={e => setRouteForm(p => ({ ...p, routeId: e.target.value }))} />
                      </div>
                      <div className="fld">
                        <label>Route Name *</label>
                        <input type="text" required placeholder="e.g. Bargur Express" value={routeForm.name} onChange={e => setRouteForm(p => ({ ...p, name: e.target.value }))} />
                      </div>
                      <div className="fld">
                        <label>Vehicle</label>
                        <select value={routeForm.vehicle} onChange={e => setRouteForm(p => ({ ...p, vehicle: e.target.value }))}>
                          <option value="">— Select Vehicle —</option>
                          {vehicles.map((v, idx) => <option key={v._id || idx} value={v.vehicleNumber || v.regNo}>{v.vehicleNumber || v.regNo}</option>)}
                        </select>
                      </div>
                      <div className="fld">
                        <label>Assign Driver</label>
                        <select value={routeForm.driver} onChange={e => setRouteForm(p => ({ ...p, driver: e.target.value }))}>
                          <option value="">— Select Driver —</option>
                          {enrichedDrivers.map(d => <option key={d._id || d.driverId} value={d.name}>{d.name} ({d.driverId})</option>)}
                        </select>
                      </div>
                      <div className="fld" style={{ gridColumn: '1 / -1' }}>
                        <label>Stops (comma separated)</label>
                        <input type="text" placeholder="e.g. Main Gate, Bus Stand, Campus" value={routeForm.points} onChange={e => setRouteForm(p => ({ ...p, points: e.target.value }))} />
                      </div>
                    </div>
                  </div>
                  <div className="modal-ft">
                    <button type="button" className="btn-ghost" onClick={() => setRouteModalOpen(false)}>Cancel</button>
                    <button type="submit" className="btn-primary shadow-glow" disabled={savingRoute}>{savingRoute ? 'Saving...' : 'Save Route'}</button>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )}
        </>
      );
    }

    if (defaultSection === 'trips') {
      return (
        <div className="glass-card table-container" style={{ borderRadius: '12px', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '720px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', background: 'var(--bg-secondary, #f8fafc)' }}>
                <th style={{ padding: '12px 14px' }}>Duty Date</th>
                <th style={{ padding: '12px 14px' }}>Route</th>
                <th style={{ padding: '12px 14px' }}>Operating Vehicle</th>
                <th style={{ padding: '12px 14px' }}>Driver</th>
                <th style={{ padding: '12px 14px' }}>Departure / Arrival</th>
                <th style={{ padding: '12px 14px' }}>Trip Type</th>
                <th style={{ padding: '12px 14px' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {trips.length === 0 ? (
                <tr><td colSpan="7" style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>No trip records found for this college.</td></tr>
              ) : (
                trips.map((t, i) => {
                  const matchedDrv = enrichedDrivers.find(d => d.driverId === t.driverId || String(d._id) === String(t.driverId));
                  const drvName = t.driverName || t.driver || matchedDrv?.name || t.driverId || '—';
                  const vehNum = t.vehicleNumber || t.vehicle || t.vehicleId || '—';
                  const st = t.status || 'Scheduled';
                  return (
                    <tr key={t._id || i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '12px 14px', fontWeight: 600 }}>{t.date || '—'}</td>
                      <td style={{ padding: '12px 14px', fontWeight: 700 }}>{t.routeName || t.routeId || '—'}</td>
                      <td style={{ padding: '12px 14px', fontWeight: 700, color: '#2563eb' }}>{vehNum}</td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 600 }}>{drvName}</div>
                        {t.driverId && drvName !== t.driverId && (
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{t.driverId}</div>
                        )}
                      </td>
                      <td style={{ padding: '12px 14px', fontSize: '0.84rem' }}>
                        {t.startTime || '—'} {t.endTime ? `→ ${t.endTime}` : ''}
                      </td>
                      <td style={{ padding: '12px 14px' }}>{t.tripType || 'Regular'}</td>
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{
                          padding: '3px 10px', borderRadius: '999px', fontSize: '0.74rem', fontWeight: 700,
                          background: st === 'Completed' ? '#dcfce7' : st === 'Started' ? '#dbeafe' : '#f1f5f9',
                          color: st === 'Completed' ? '#15803d' : st === 'Started' ? '#1d4ed8' : '#475569'
                        }}>
                          {st}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      );
    }

    if (defaultSection === 'attendance') {
      const attByDriver = new Map();
      attendance.forEach(a => {
        const aDate = a.date ? String(a.date).slice(0, 10) : '';
        if (aDate === attendanceDate) {
          if (a.driverId) attByDriver.set(String(a.driverId), a);
          if (a.displayDriverId) attByDriver.set(String(a.displayDriverId), a);
        }
      });

      const handleMarkDriver = async (driver, status, isCheckOut = false) => {
        const dId = driver.driverId || driver._id;
        if (!dId) return;
        const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const existing = attByDriver.get(dId);
        try {
          setMarkingDriverId(dId);
          await markDriverAttendance({
            driverId: dId,
            driverName: driver.name,
            date: attendanceDate,
            status: status || existing?.status || 'Present',
            checkInTime: isCheckOut ? (existing?.checkInTime || nowTime) : (status === 'Present' ? (existing?.checkInTime || nowTime) : ''),
            checkOutTime: isCheckOut ? nowTime : (existing?.checkOutTime || '')
          });
          await loadData();
        } catch (err) {
          alert(err?.response?.data?.message || 'Failed to mark driver attendance.');
        } finally {
          setMarkingDriverId(null);
        }
      };

      const filteredAttDrivers = enrichedDrivers.filter(d => {
        const q = search.trim().toLowerCase();
        return !q || (d.name || '').toLowerCase().includes(q) || (d.driverId || '').toLowerCase().includes(q);
      });

      return (
        <>
          <div className="glass-card" style={{ padding: '14px 16px', borderRadius: '12px', display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between' }}>
            <div className="search-box" style={{ flex: '1 1 240px', display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'var(--bg-primary)' }}>
              <Search size={16} className="text-muted" />
              <input
                type="text"
                placeholder="Search driver by name or ID..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ border: 'none', background: 'transparent', width: '100%', outline: 'none' }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-muted)' }}>Attendance Date:</label>
              <input
                type="date"
                value={attendanceDate}
                onChange={e => setAttendanceDate(e.target.value)}
                style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--border-color)' }}
              />
            </div>
          </div>

          <div className="glass-card table-container" style={{ borderRadius: '12px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '720px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', background: 'var(--bg-secondary, #f8fafc)' }}>
                  <th style={{ padding: '12px 14px' }}>Driver</th>
                  <th style={{ padding: '12px 14px' }}>Date</th>
                  <th style={{ padding: '12px 14px' }}>Check In</th>
                  <th style={{ padding: '12px 14px' }}>Check Out</th>
                  <th style={{ padding: '12px 14px' }}>Status</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right' }}>Mark Attendance</th>
                </tr>
              </thead>
              <tbody>
                {filteredAttDrivers.length === 0 ? (
                  <tr><td colSpan="6" style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>No drivers found for this college.</td></tr>
                ) : (
                  filteredAttDrivers.map(d => {
                    const dId = d.driverId || d._id;
                    const rec = attByDriver.get(dId);
                    const st = rec?.status || 'Not Marked';
                    const isBusy = markingDriverId === dId;
                    return (
                      <tr key={d._id || dId} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ fontWeight: 700 }}>{d.name}</div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{d.driverId || '—'}</div>
                        </td>
                        <td style={{ padding: '12px 14px' }}>{attendanceDate}</td>
                        <td style={{ padding: '12px 14px' }}>{rec?.checkInTime || '—'}</td>
                        <td style={{ padding: '12px 14px' }}>{rec?.checkOutTime || '—'}</td>
                        <td style={{ padding: '12px 14px' }}>
                          <span style={{
                            padding: '3px 10px', borderRadius: '999px', fontSize: '0.74rem', fontWeight: 700,
                            background: st === 'Present' ? '#dcfce7' : st === 'Absent' ? '#fee2e2' : st === 'On Leave' ? '#fef3c7' : '#f1f5f9',
                            color: st === 'Present' ? '#15803d' : st === 'Absent' ? '#b91c1c' : st === 'On Leave' ? '#b45309' : '#64748b'
                          }}>
                            {st}
                          </span>
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                            <button type="button" disabled={isBusy} className="btn-secondary" style={{ padding: '4px 9px', fontSize: '0.75rem', background: '#dcfce7', color: '#15803d', border: 'none' }} onClick={() => handleMarkDriver(d, 'Present')}>Present</button>
                            <button type="button" disabled={isBusy} className="btn-secondary" style={{ padding: '4px 9px', fontSize: '0.75rem', background: '#fee2e2', color: '#b91c1c', border: 'none' }} onClick={() => handleMarkDriver(d, 'Absent')}>Absent</button>
                            <button type="button" disabled={isBusy} className="btn-secondary" style={{ padding: '4px 9px', fontSize: '0.75rem', background: '#fef3c7', color: '#b45309', border: 'none' }} onClick={() => handleMarkDriver(d, 'On Leave')}>Leave</button>
                            {rec?.status === 'Present' && !rec?.checkOutTime && (
                              <button type="button" disabled={isBusy} className="btn-secondary" style={{ padding: '4px 9px', fontSize: '0.75rem' }} onClick={() => handleMarkDriver(d, 'Present', true)}>Check Out</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      );
    }

    if (defaultSection === 'leaves') {
      const handleRequestLeave = async (e) => {
        e.preventDefault();
        if (!leaveForm.startDate || !leaveForm.endDate || !leaveForm.reason.trim()) {
          alert('Start date, end date, and reason are required.');
          return;
        }
        const isDriver = leaveForm.applicantType === 'driver';
        const drv = isDriver ? enrichedDrivers.find(d => (d.driverId || d._id) === leaveForm.driverId) : null;
        if (isDriver && !drv) {
          alert('Please select a driver.');
          return;
        }
        try {
          setSavingLeave(true);
          await createLeave({
            staffName: isDriver ? drv.name : (session.name || 'Transport Incharge'),
            name: isDriver ? drv.name : (session.name || 'Transport Incharge'),
            employeeId: isDriver ? (drv.driverId || drv._id) : (session.referenceId || session._id),
            role: isDriver ? 'Driver' : 'DriverIncharge',
            leaveType: leaveForm.leaveType,
            startDate: leaveForm.startDate,
            endDate: leaveForm.endDate,
            reason: leaveForm.reason.trim()
          });
          setLeaveModalOpen(false);
          setLeaveForm({ applicantType: 'self', driverId: '', leaveType: 'Casual Leave', startDate: '', endDate: '', reason: '' });
          await loadData();
        } catch (err) {
          alert(err?.response?.data?.message || 'Failed to submit leave request.');
        } finally {
          setSavingLeave(false);
        }
      };

      return (
        <>
          <div className="glass-card" style={{ padding: '14px 16px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Leave Requests ({leaves.length})</h3>
              <p className="text-muted" style={{ margin: '2px 0 0', fontSize: '0.8rem' }}>Review driver leave requests or submit a new leave request.</p>
            </div>
            <button type="button" className="btn-primary shadow-glow" onClick={() => setLeaveModalOpen(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Plus size={16} /> Request Leave
            </button>
          </div>

          <div className="glass-card table-container" style={{ borderRadius: '12px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '680px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', background: 'var(--bg-secondary, #f8fafc)' }}>
                  <th style={{ padding: '12px 14px' }}>Applicant</th>
                  <th style={{ padding: '12px 14px' }}>Leave Type</th>
                  <th style={{ padding: '12px 14px' }}>Dates</th>
                  <th style={{ padding: '12px 14px' }}>Reason</th>
                  <th style={{ padding: '12px 14px' }}>Status</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {leaves.length === 0 ? (
                  <tr><td colSpan="6" style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>No leave requests found. Click "Request Leave" to submit one.</td></tr>
                ) : (
                  leaves.map((l, i) => (
                    <tr key={l._id || i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 700 }}>{l.staffName || l.name || 'Driver'}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{l.role === 'DriverIncharge' ? 'Transport Incharge' : (l.role || 'Driver')}</div>
                      </td>
                      <td style={{ padding: '12px 14px' }}>{l.leaveType || l.type || 'Leave'}</td>
                      <td style={{ padding: '12px 14px' }}>
                        {l.startDate ? new Date(l.startDate).toLocaleDateString() : '—'} {l.endDate ? `– ${new Date(l.endDate).toLocaleDateString()}` : ''}
                      </td>
                      <td style={{ padding: '12px 14px' }}>{l.reason || '—'}</td>
                      <td style={{ padding: '12px 14px' }}>{l.status || 'Pending'}</td>
                      <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                        {['Pending', 'Pending Transport Incharge Approval'].includes(l.status || 'Pending') && l._id && String(l.role || '').toLowerCase() === 'driver' && (
                          <div style={{ display: 'inline-flex', gap: '6px' }}>
                            <button type="button" className="btn-primary" style={{ padding: '4px 10px', fontSize: '0.76rem' }} onClick={() => handleLeaveAction(l._id, 'Transport Incharge Approved – Pending Admin Approval')}>Approve</button>
                            <button type="button" className="btn-ghost" style={{ padding: '4px 10px', fontSize: '0.76rem' }} onClick={() => handleLeaveAction(l._id, 'Rejected')}>Reject</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {leaveModalOpen && createPortal(
            <div className="modal-overlay erp-ref-modal-overlay" onClick={() => !savingLeave && setLeaveModalOpen(false)}>
              <div className="modal-box glass-card erp-ref-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-hd">
                  <div>
                    <h2>Request Leave</h2>
                    <p>Submit a leave application for yourself or on behalf of a driver.</p>
                  </div>
                  <button type="button" className="modal-close-btn" onClick={() => setLeaveModalOpen(false)}><X size={20} /></button>
                </div>
                <form onSubmit={handleRequestLeave}>
                  <div className="modal-body">
                    <div className="form-grid">
                      <div className="fld">
                        <label>Request For</label>
                        <select value={leaveForm.applicantType} onChange={e => setLeaveForm(p => ({ ...p, applicantType: e.target.value }))}>
                          <option value="self">Myself (Transport Incharge)</option>
                          <option value="driver">Driver</option>
                        </select>
                      </div>
                      {leaveForm.applicantType === 'driver' ? (
                        <div className="fld">
                          <label>Select Driver *</label>
                          <select required value={leaveForm.driverId} onChange={e => setLeaveForm(p => ({ ...p, driverId: e.target.value }))}>
                            <option value="">— Select Driver —</option>
                            {enrichedDrivers.map(d => <option key={d._id || d.driverId} value={d.driverId || d._id}>{d.name} ({d.driverId})</option>)}
                          </select>
                        </div>
                      ) : (
                        <div className="fld">
                          <label>Leave Type *</label>
                          <select value={leaveForm.leaveType} onChange={e => setLeaveForm(p => ({ ...p, leaveType: e.target.value }))}>
                            <option value="Casual Leave">Casual Leave</option>
                            <option value="Sick Leave">Sick Leave</option>
                            <option value="Emergency Leave">Emergency Leave</option>
                            <option value="Earned Leave">Earned Leave</option>
                          </select>
                        </div>
                      )}
                      {leaveForm.applicantType === 'driver' && (
                        <div className="fld" style={{ gridColumn: '1 / -1' }}>
                          <label>Leave Type *</label>
                          <select value={leaveForm.leaveType} onChange={e => setLeaveForm(p => ({ ...p, leaveType: e.target.value }))}>
                            <option value="Casual Leave">Casual Leave</option>
                            <option value="Sick Leave">Sick Leave</option>
                            <option value="Emergency Leave">Emergency Leave</option>
                            <option value="Earned Leave">Earned Leave</option>
                          </select>
                        </div>
                      )}
                      <div className="fld">
                        <label>Start Date *</label>
                        <input type="date" required value={leaveForm.startDate} onChange={e => setLeaveForm(p => ({ ...p, startDate: e.target.value }))} />
                      </div>
                      <div className="fld">
                        <label>End Date *</label>
                        <input type="date" required value={leaveForm.endDate} onChange={e => setLeaveForm(p => ({ ...p, endDate: e.target.value }))} />
                      </div>
                      <div className="fld" style={{ gridColumn: '1 / -1' }}>
                        <label>Reason *</label>
                        <textarea required rows={3} placeholder="Enter leave reason..." value={leaveForm.reason} onChange={e => setLeaveForm(p => ({ ...p, reason: e.target.value }))} />
                      </div>
                    </div>
                  </div>
                  <div className="modal-ft">
                    <button type="button" className="btn-ghost" onClick={() => setLeaveModalOpen(false)} disabled={savingLeave}>Cancel</button>
                    <button type="submit" className="btn-primary shadow-glow" disabled={savingLeave}>{savingLeave ? 'Submitting...' : 'Submit Leave Request'}</button>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )}
        </>
      );
    }

    if (defaultSection === 'tasks') {
      const handleCreateTask = async (e) => {
        e.preventDefault();
        if (!taskForm.assignedDriverId || !taskForm.description.trim()) {
          alert('Please select a driver and enter task details.');
          return;
        }
        const drv = enrichedDrivers.find(d => (d.driverId || d._id) === taskForm.assignedDriverId);
        try {
          setSavingTask(true);
          await createTransportComplaint({
            studentId: drv?.driverId || taskForm.assignedDriverId,
            name: session.name || 'Transport Incharge',
            assignedTo: drv?.name || taskForm.assignedDriverId,
            busNumber: taskForm.busNumber || drv?.assignedVehicleName || 'Unassigned',
            routeId: drv?.assignedRouteName || '',
            complaintType: taskForm.complaintType || 'Route Duty',
            description: taskForm.description.trim(),
            priority: taskForm.priority || 'Medium',
            status: 'Assigned',
            reporterType: 'Transport Incharge'
          });
          setTaskModalOpen(false);
          setTaskForm({ assignedDriverId: '', busNumber: '', complaintType: 'Route Duty', description: '', priority: 'Medium' });
          await loadData();
        } catch (err) {
          alert(err?.response?.data?.message || 'Failed to assign driver task.');
        } finally {
          setSavingTask(false);
        }
      };

      const handleUpdateTaskStatus = async (task, nextStatus, assignedDriverName) => {
        try {
          const payload = { status: nextStatus };
          if (assignedDriverName) payload.assignedTo = assignedDriverName;
          await updateTransportComplaint(task._id || task.complaintId, payload);
          await loadData();
        } catch (err) {
          alert(err?.response?.data?.message || 'Failed to update task.');
        }
      };

      const handleSendTaskReply = async (e) => {
        e.preventDefault();
        if (!selectedTaskChat || !taskReplyText.trim()) return;
        try {
          setSendingReply(true);
          const res = await addTransportComplaintReply(selectedTaskChat._id || selectedTaskChat.complaintId, {
            message: taskReplyText.trim(),
            sender: session.name || 'Transport Incharge',
            role: 'Transport Incharge'
          });
          setTaskReplyText('');
          if (res?.data) setSelectedTaskChat(res.data);
          await loadData(false);
        } catch (err) {
          alert(err?.response?.data?.message || 'Failed to send reply.');
        } finally {
          setSendingReply(false);
        }
      };

      return (
        <>
          <div className="glass-card" style={{ padding: '14px 16px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Assigned Tasks & Maintenance Items ({tasks.length})</h3>
              <p className="text-muted" style={{ margin: '2px 0 0', fontSize: '0.8rem' }}>Assign tasks directly to college drivers or update task statuses.</p>
            </div>
            <button
              type="button"
              className="btn-primary shadow-glow"
              onClick={() => setTaskModalOpen(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Plus size={16} /> Assign Driver Task
            </button>
          </div>

          <div className="glass-card table-container" style={{ borderRadius: '12px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '720px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', background: 'var(--bg-secondary, #f8fafc)' }}>
                  <th style={{ padding: '12px 14px' }}>Task / Issue</th>
                  <th style={{ padding: '12px 14px' }}>Assigned Driver</th>
                  <th style={{ padding: '12px 14px' }}>Bus / Route</th>
                  <th style={{ padding: '12px 14px' }}>Category & Priority</th>
                  <th style={{ padding: '12px 14px' }}>Status</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tasks.length === 0 ? (
                  <tr><td colSpan="6" style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>No driver tasks found for this college. Click "Assign Driver Task" to create one.</td></tr>
                ) : (
                  tasks.map((t, i) => {
                    const st = t.status || 'Pending';
                    const replies = Array.isArray(t.replies) ? t.replies : [];
                    const lastReply = replies.length > 0 ? replies[replies.length - 1] : null;
                    return (
                      <tr key={t._id || i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ fontWeight: 700 }}>{t.title || t.description || t.complaintType || 'Task'}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>By: {t.assignedBy || t.name || t.reporterType || 'System'}</div>
                          {lastReply && (
                            <div style={{ marginTop: '4px', fontSize: '0.74rem', color: '#1d4ed8', background: '#eff6ff', padding: '3px 8px', borderRadius: '6px', display: 'inline-block' }}>
                              💬 <strong>{lastReply.sender}:</strong> {lastReply.message}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '12px 14px', fontWeight: 600 }}>
                          {t.assignedTo && t.assignedTo !== 'Unassigned' ? (
                            t.assignedTo
                          ) : (
                            <select
                              defaultValue=""
                              onChange={(e) => {
                                if (e.target.value) handleUpdateTaskStatus(t, 'Assigned', e.target.value);
                              }}
                              style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid var(--border-color)', fontSize: '0.78rem' }}
                            >
                              <option value="">— Assign Driver —</option>
                              {enrichedDrivers.map(d => (
                                <option key={d._id || d.driverId} value={d.name}>{d.name}</option>
                              ))}
                            </select>
                          )}
                        </td>
                        <td style={{ padding: '12px 14px', fontSize: '0.82rem' }}>{t.busNumber || '—'}</td>
                        <td style={{ padding: '12px 14px', fontSize: '0.82rem' }}>
                          <div>{t.complaintType || t.category || 'General'}</div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Priority: {t.priority || 'Medium'}</div>
                        </td>
                        <td style={{ padding: '12px 14px' }}>
                          <span style={{
                            padding: '3px 10px', borderRadius: '999px', fontSize: '0.74rem', fontWeight: 700,
                            background: st === 'Resolved' || st === 'Closed' ? '#dcfce7' : st === 'Assigned' || st === 'In Progress' ? '#dbeafe' : '#fef3c7',
                            color: st === 'Resolved' || st === 'Closed' ? '#15803d' : st === 'Assigned' || st === 'In Progress' ? '#1d4ed8' : '#b45309'
                          }}>
                            {st}
                          </span>
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                            <button
                              type="button"
                              className="btn-ghost"
                              style={{ padding: '4px 9px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                              onClick={() => setSelectedTaskChat(t)}
                            >
                              <MessageSquare size={13} /> Messages ({replies.length})
                            </button>
                            {st !== 'Resolved' && st !== 'Closed' && (
                              <>
                                {st !== 'In Progress' && (
                                  <button type="button" className="btn-secondary" style={{ padding: '4px 9px', fontSize: '0.75rem' }} onClick={() => handleUpdateTaskStatus(t, 'In Progress')}>Start</button>
                                )}
                                <button type="button" className="btn-primary" style={{ padding: '4px 9px', fontSize: '0.75rem' }} onClick={() => handleUpdateTaskStatus(t, 'Closed')}>Complete</button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {taskModalOpen && createPortal(
            <div className="modal-overlay erp-ref-modal-overlay" onClick={() => !savingTask && setTaskModalOpen(false)}>
              <div className="modal-box glass-card erp-ref-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-hd">
                  <div>
                    <h2>Assign Driver Task</h2>
                    <p>Create and assign a transport or vehicle task to a college driver.</p>
                  </div>
                  <button type="button" className="modal-close-btn" onClick={() => setTaskModalOpen(false)}><X size={20} /></button>
                </div>
                <form onSubmit={handleCreateTask}>
                  <div className="modal-body">
                    <div className="form-grid">
                      <div className="fld" style={{ gridColumn: '1 / -1' }}>
                        <label>Assign to Driver *</label>
                        <select
                          required
                          value={taskForm.assignedDriverId}
                          onChange={e => {
                            const drv = enrichedDrivers.find(d => (d.driverId || d._id) === e.target.value);
                            setTaskForm(p => ({
                              ...p,
                              assignedDriverId: e.target.value,
                              busNumber: drv?.assignedVehicleName && drv.assignedVehicleName !== 'Unassigned' ? drv.assignedVehicleName : p.busNumber
                            }));
                          }}
                        >
                          <option value="">— Select Driver —</option>
                          {enrichedDrivers.map(d => (
                            <option key={d._id || d.driverId} value={d.driverId || d._id}>
                              {d.name} ({d.driverId})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="fld">
                        <label>Category</label>
                        <select value={taskForm.complaintType} onChange={e => setTaskForm(p => ({ ...p, complaintType: e.target.value }))}>
                          <option value="Route Duty">Route Duty</option>
                          <option value="Vehicle Check">Vehicle Check</option>
                          <option value="Maintenance">Maintenance</option>
                          <option value="Safety Inspection">Safety Inspection</option>
                          <option value="General">General</option>
                        </select>
                      </div>
                      <div className="fld">
                        <label>Priority</label>
                        <select value={taskForm.priority} onChange={e => setTaskForm(p => ({ ...p, priority: e.target.value }))}>
                          <option value="Low">Low</option>
                          <option value="Medium">Medium</option>
                          <option value="High">High</option>
                          <option value="Urgent">Urgent</option>
                        </select>
                      </div>
                      <div className="fld" style={{ gridColumn: '1 / -1' }}>
                        <label>Vehicle / Bus Number</label>
                        <input
                          type="text"
                          placeholder="e.g. TN-01-AB-1234"
                          value={taskForm.busNumber}
                          onChange={e => setTaskForm(p => ({ ...p, busNumber: e.target.value }))}
                        />
                      </div>
                      <div className="fld" style={{ gridColumn: '1 / -1' }}>
                        <label>Task Instructions *</label>
                        <textarea
                          required
                          rows={3}
                          placeholder="Enter clear task instructions for the driver..."
                          value={taskForm.description}
                          onChange={e => setTaskForm(p => ({ ...p, description: e.target.value }))}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="modal-ft">
                    <button type="button" className="btn-ghost" onClick={() => setTaskModalOpen(false)} disabled={savingTask}>Cancel</button>
                    <button type="submit" className="btn-primary shadow-glow" disabled={savingTask}>
                      {savingTask ? 'Assigning...' : 'Assign Task'}
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )}

          {selectedTaskChat && createPortal(
            <div className="modal-overlay erp-ref-modal-overlay" onClick={() => !sendingReply && setSelectedTaskChat(null)}>
              <div className="modal-box glass-card erp-ref-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-hd">
                  <div>
                    <h2>Task Discussion &amp; Driver Messages</h2>
                    <p>{selectedTaskChat.complaintType || 'Task'} • Driver: {selectedTaskChat.assignedTo || 'Unassigned'} ({selectedTaskChat.complaintId || ''})</p>
                  </div>
                  <button type="button" className="modal-close-btn" onClick={() => setSelectedTaskChat(null)}><X size={20} /></button>
                </div>
                <form onSubmit={handleSendTaskReply}>
                  <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ padding: '10px 12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.84rem' }}>
                      <strong>Task Instructions:</strong> {selectedTaskChat.description}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '220px', overflowY: 'auto' }}>
                      {(!selectedTaskChat.replies || selectedTaskChat.replies.length === 0) ? (
                        <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                          No messages yet from the driver or transport office.
                        </div>
                      ) : (
                        selectedTaskChat.replies.map((rep, idx) => (
                          <div key={idx} style={{ padding: '9px 12px', borderRadius: '8px', background: String(rep.role || '').toLowerCase().includes('driver') && !String(rep.role || '').toLowerCase().includes('incharge') ? '#eff6ff' : '#f1f5f9', border: '1px solid #e2e8f0' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', color: '#475569', marginBottom: '3px' }}>
                              <strong>{rep.sender || 'User'} ({rep.role || 'Staff'})</strong>
                              <span>{rep.timestamp ? new Date(rep.timestamp).toLocaleString() : ''}</span>
                            </div>
                            <div style={{ fontSize: '0.86rem', color: '#0f172a' }}>{rep.message}</div>
                          </div>
                        ))
                      )}
                    </div>
                    <div className="fld">
                      <label>Send Reply to Driver</label>
                      <textarea
                        rows={2}
                        placeholder="Type your reply to the driver..."
                        value={taskReplyText}
                        onChange={e => setTaskReplyText(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="modal-ft">
                    <button type="button" className="btn-ghost" onClick={() => setSelectedTaskChat(null)} disabled={sendingReply}>Close</button>
                    <button type="submit" className="btn-primary shadow-glow" disabled={sendingReply || !taskReplyText.trim()} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <Send size={14} /> {sendingReply ? 'Sending...' : 'Send Reply'}
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )}
        </>
      );
    }

    if (defaultSection === 'reports') {
      return (
        <div className="glass-card" style={{ padding: '20px', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <BarChart3 size={18} /> Live Database Transport Summary
            </h3>
            <button type="button" className="btn-primary" onClick={handleExportCsv} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Download size={15} /> Export Drivers CSV
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
            {[
              ['Total Drivers', stats.total],
              ['Active Drivers', stats.active],
              ['Inactive Drivers', stats.inactive],
              ['Expiring Licenses (<30d)', stats.expiring],
              ['Vehicles', stats.vehiclesCount],
              ['Routes', stats.routesCount],
              ['Trips Logged', stats.tripsCount],
              ['Leave Requests', leaves.length]
            ].map(([label, val]) => (
              <div key={label} style={{ padding: '14px', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary, #f8fafc)' }}>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 700 }}>{label}</div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, marginTop: '4px' }}>{val}</div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // Default for 'all', 'active', 'inactive', 'expiring'
    const emptyMessage =
      defaultSection === 'active' ? 'No active drivers found.' :
      defaultSection === 'inactive' ? 'No inactive drivers found.' :
      defaultSection === 'expiring' ? 'No expiring licenses found.' :
      'No drivers found. Add your first driver to get started.';

    return (
      <>
        <div className="glass-card" style={{ padding: '14px 16px', borderRadius: '12px', display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          <div className="search-box" style={{ flex: '1 1 240px', display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'var(--bg-primary)' }}>
            <Search size={16} className="text-muted" />
            <input
              type="text"
              placeholder="Search by driver name, ID, email, phone, or license..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ border: 'none', background: 'transparent', width: '100%', outline: 'none' }}
            />
          </div>
          {defaultSection === 'all' && (
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ padding: '8px 12px', borderRadius: '8px' }}>
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          )}
          <select value={routeFilter} onChange={e => setRouteFilter(e.target.value)} style={{ padding: '8px 12px', borderRadius: '8px' }}>
            <option value="All">All Routes</option>
            {Array.from(new Set(enrichedDrivers.map(d => d.assignedRouteName))).map(r => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <select value={vehicleFilter} onChange={e => setVehicleFilter(e.target.value)} style={{ padding: '8px 12px', borderRadius: '8px' }}>
            <option value="All">All Vehicles</option>
            {Array.from(new Set(enrichedDrivers.map(d => d.assignedVehicleName))).map(v => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569', background: '#f1f5f9', padding: '6px 12px', borderRadius: '999px' }}>
            {filteredDrivers.length} {defaultSection === 'active' ? 'Active' : defaultSection === 'inactive' ? 'Inactive' : defaultSection === 'expiring' ? 'Expiring' : 'Total'}
          </span>
        </div>

        {renderDriverTable(filteredDrivers, emptyMessage)}
      </>
    );
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', width: '100%', maxWidth: '100%', minWidth: 0, boxSizing: 'border-box' }}>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', width: '100%', boxSizing: 'border-box' }}>
        <div style={{ flex: '1 1 280px', minWidth: 0 }}>
          <h1 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShieldCheck size={24} style={{ color: '#0f766e', flexShrink: 0 }} />
            <span>{meta.title}</span>
          </h1>
          <p className="text-muted" style={{ margin: '4px 0 0', fontSize: '0.88rem' }}>
            {meta.subtitle}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', flexShrink: 0 }}>
          <button type="button" className="btn-secondary" onClick={loadData} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
          {defaultSection === 'all' && (
            <button
              type="button"
              className="btn-primary shadow-glow"
              onClick={() => { setEditDriverTarget(null); setDriverModalOpen(true); }}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
            >
              <Plus size={16} /> Add New Driver
            </button>
          )}
        </div>
      </div>

      {defaultSection === 'dashboard' && <EmployeeAttendanceCard />}

      {renderSectionBody()}

      {/* Driver Profile Modal */}
      {selectedDriver && createPortal(
        <div className="modal-overlay erp-ref-modal-overlay" onClick={() => setSelectedDriver(null)}>
          <div className="modal-box glass-card erp-ref-modal" style={{ maxWidth: '560px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-hd">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '42px', height: '42px', borderRadius: '50%', background: '#eff6ff', color: '#2563eb',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1rem', flexShrink: 0
                }}>
                  {(selectedDriver.name || 'D').slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h2 style={{ margin: 0 }}>{selectedDriver.name}</h2>
                    <span style={{
                      padding: '2px 8px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700,
                      background: (selectedDriver.status || 'Active') === 'Active' ? '#dcfce7' : '#fee2e2',
                      color: (selectedDriver.status || 'Active') === 'Active' ? '#15803d' : '#b91c1c'
                    }}>
                      {selectedDriver.status || 'Active'}
                    </span>
                  </div>
                  <p style={{ margin: '2px 0 0', fontFamily: 'monospace' }}>{selectedDriver.driverId || 'Driver Profile'}</p>
                </div>
              </div>
              <button type="button" className="modal-close-btn" onClick={() => setSelectedDriver(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
                {[
                  { label: 'Driver ID', value: selectedDriver.driverId || '—', mono: true },
                  { label: 'Phone', value: selectedDriver.phone || '—' },
                  { label: 'Email', value: selectedDriver.email || '—' },
                  { label: 'Experience', value: selectedDriver.experience || '—' },
                  { label: 'License Number', value: selectedDriver.license || '—', mono: true },
                  { label: 'License Expiry', value: selectedDriver.licenseExpiryDate ? new Date(selectedDriver.licenseExpiryDate).toLocaleDateString() : '—' },
                  { label: 'Assigned Vehicle', value: selectedDriver.assignedVehicleName || 'Unassigned' },
                  { label: 'Assigned Route', value: selectedDriver.assignedRouteName || 'Unassigned' },
                  { label: 'Added By', value: selectedDriver.createdByName ? `${selectedDriver.createdByName} (${selectedDriver.createdByRole === 'DriverIncharge' ? 'Transport Incharge' : selectedDriver.createdByRole || 'Admin'})` : 'Admin' }
                ].map((item) => (
                  <div key={item.label} style={{ padding: '10px 12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '3px' }}>{item.label}</div>
                    <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0f172a', fontFamily: item.mono ? 'monospace' : 'inherit', wordBreak: 'break-word' }}>{item.value}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="modal-ft">
              <button type="button" className="btn-ghost" onClick={() => setSelectedDriver(null)}>Close</button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Shared Admin Driver Form Modal */}
      <DriverFormModal
        open={driverModalOpen}
        initialDriver={editDriverTarget}
        vehicles={vehicles}
        routes={routes}
        onClose={closeDriverModal}
        onSuccess={() => {
          loadData();
        }}
      />
    </div>
  );
};

export default DriverInchargeDashboard;
