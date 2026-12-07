import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Users, CheckCircle, XCircle, Clock, Bus, MapPin, Navigation,
  Search, RefreshCw, Eye, X, ShieldCheck, Calendar, User
} from 'lucide-react';
import {
  getTransportDrivers,
  getTransportVehicles,
  getTransportRoutes,
  getLeaves
} from '../api/index';
import useRealtimeSync from '../hooks/useRealtimeSync';

const DriverInchargeDashboard = ({ defaultSection = 'dashboard' }) => {
  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(
    defaultSection === 'active' ? 'Active' : defaultSection === 'inactive' ? 'Inactive' : 'All'
  );
  const [routeFilter, setRouteFilter] = useState('All');
  const [vehicleFilter, setVehicleFilter] = useState('All');
  const [selectedDriver, setSelectedDriver] = useState(null);

  let session = {};
  try {
    session = JSON.parse(sessionStorage.getItem('driverincharge_session') || '{}');
  } catch {}

  useEffect(() => {
    if (defaultSection === 'active') setStatusFilter('Active');
    else if (defaultSection === 'inactive') setStatusFilter('Inactive');
    else setStatusFilter('All');
  }, [defaultSection]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [drvRes, vehRes, rtRes, lvRes] = await Promise.all([
        getTransportDrivers().catch(() => ({ data: [] })),
        getTransportVehicles().catch(() => ({ data: [] })),
        getTransportRoutes().catch(() => ({ data: [] })),
        getLeaves().catch(() => ({ data: [] }))
      ]);
      setDrivers(Array.isArray(drvRes?.data) ? drvRes.data : []);
      setVehicles(Array.isArray(vehRes?.data) ? vehRes.data : []);
      setRoutes(Array.isArray(rtRes?.data) ? rtRes.data : []);
      const allLeaves = Array.isArray(lvRes?.data) ? lvRes.data : (lvRes?.data?.leaves || []);
      setLeaves(allLeaves.filter(l => String(l.role || '').toLowerCase() === 'driver'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useRealtimeSync(loadData, ['transport', 'drivers', 'vehicles', 'routes', 'leaves']);

  // Enrich drivers with vehicle & route info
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
        assignedRouteName: assignedRoute?.name || assignedRoute?.routeId || 'Unassigned',
        assignedVehicleName: assignedVehicle?.vehicleNumber || assignedVehicle?.regNo || assignedRoute?.vehicle || 'Unassigned'
      };
    });
  }, [drivers, routes, vehicles]);

  const stats = useMemo(() => {
    const total = enrichedDrivers.length;
    const active = enrichedDrivers.filter(d => (d.status || 'Active') === 'Active').length;
    const inactive = total - active;
    const expiring = enrichedDrivers.filter(d => {
      if (!d.licenseExpiryDate) return false;
      const exp = new Date(d.licenseExpiryDate);
      return exp < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    }).length;
    return {
      total,
      active,
      inactive,
      expiring,
      vehiclesCount: vehicles.length,
      routesCount: routes.length
    };
  }, [enrichedDrivers, vehicles, routes]);

  const filteredDrivers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedDrivers.filter(d => {
      const matchSearch = !q ||
        (d.name || '').toLowerCase().includes(q) ||
        (d.driverId || '').toLowerCase().includes(q) ||
        (d.email || '').toLowerCase().includes(q) ||
        (d.phone || '').toLowerCase().includes(q);
      const isAct = (d.status || 'Active') === 'Active';
      const matchStatus = statusFilter === 'All' || (statusFilter === 'Active' ? isAct : !isAct);
      const matchRoute = routeFilter === 'All' || d.assignedRouteName === routeFilter;
      const matchVeh = vehicleFilter === 'All' || d.assignedVehicleName === vehicleFilter;
      const matchExp = defaultSection !== 'expiring' || (
        d.licenseExpiryDate && new Date(d.licenseExpiryDate) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      );
      return matchSearch && matchStatus && matchRoute && matchVeh && matchExp;
    });
  }, [enrichedDrivers, search, statusFilter, routeFilter, vehicleFilter, defaultSection]);

  if (defaultSection === 'profile') {
    return (
      <div className="animate-fade-in" style={{ maxWidth: '720px' }}>
        <div className="glass-card" style={{ padding: '24px', borderRadius: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '20px' }}>
            <div style={{ width: '52px', height: '52px', borderRadius: '12px', background: '#0f766e', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User size={26} />
            </div>
            <div>
              <h2 style={{ margin: 0 }}>{session.name || 'Driver Incharge'}</h2>
              <p className="text-muted" style={{ margin: '2px 0 0', fontSize: '0.88rem' }}>Role: DriverIncharge • {session.collegeName || 'Assigned College'}</p>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
            <div><span className="text-muted" style={{ fontSize: '0.78rem' }}>Email</span><div style={{ fontWeight: 600 }}>{session.email || '—'}</div></div>
            <div><span className="text-muted" style={{ fontSize: '0.78rem' }}>College / Tenant ID</span><div style={{ fontWeight: 600 }}>{session.tenantId || '—'}</div></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShieldCheck size={24} style={{ color: '#0f766e' }} />
            Driver Incharge Operations Console
          </h1>
          <p className="text-muted" style={{ margin: '4px 0 0', fontSize: '0.88rem' }}>
            Real-time fleet, driver status, vehicle & route oversight for {session.collegeName || 'your college'}.
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={loadData} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px' }}>
        {[
          { label: 'Total Drivers', value: stats.total, color: '#4f46e5', bg: '#eef2ff', icon: Users },
          { label: 'Active Drivers', value: stats.active, color: '#059669', bg: '#ecfdf5', icon: CheckCircle },
          { label: 'Inactive Drivers', value: stats.inactive, color: '#e11d48', bg: '#fff1f2', icon: XCircle },
          { label: 'Expiring Licenses', value: stats.expiring, color: '#d97706', bg: '#fffbeb', icon: Clock },
          { label: 'Assigned Vehicles', value: stats.vehiclesCount, color: '#2563eb', bg: '#eff6ff', icon: Bus },
          { label: 'Active Routes', value: stats.routesCount, color: '#0f766e', bg: '#f0fdfa', icon: MapPin },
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

      {/* Filters */}
      <div className="glass-card" style={{ padding: '14px 16px', borderRadius: '12px', display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
        <div className="search-box" style={{ flex: '1 1 240px', display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'var(--bg-primary)' }}>
          <Search size={16} className="text-muted" />
          <input
            type="text"
            placeholder="Search by driver name, ID, email, or phone..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ border: 'none', background: 'transparent', width: '100%', outline: 'none' }}
          />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ padding: '8px 12px', borderRadius: '8px' }}>
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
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
      </div>

      {/* Drivers Table */}
      <div className="glass-card table-container" style={{ borderRadius: '12px', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
              <th style={{ padding: '12px 14px' }}>Driver Name</th>
              <th style={{ padding: '12px 14px' }}>Driver ID</th>
              <th style={{ padding: '12px 14px' }}>Contact</th>
              <th style={{ padding: '12px 14px' }}>License</th>
              <th style={{ padding: '12px 14px' }}>Vehicle / Route</th>
              <th style={{ padding: '12px 14px' }}>Status</th>
              <th style={{ padding: '12px 14px', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="7" style={{ padding: '24px', textAlign: 'center' }}>Loading drivers...</td></tr>
            ) : filteredDrivers.length === 0 ? (
              <tr><td colSpan="7" style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)' }}>No drivers found for this college.</td></tr>
            ) : (
              filteredDrivers.map(d => (
                <tr key={d._id || d.driverId} style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ fontWeight: 700 }}>{d.name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{d.email}</div>
                  </td>
                  <td style={{ padding: '12px 14px', fontFamily: 'monospace', fontWeight: 600 }}>{d.driverId || '—'}</td>
                  <td style={{ padding: '12px 14px' }}>{d.phone || '—'}</td>
                  <td style={{ padding: '12px 14px' }}>
                    <div>{d.license || '—'}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {d.licenseExpiryDate ? `Exp: ${new Date(d.licenseExpiryDate).toLocaleDateString()}` : ''}
                    </div>
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ fontWeight: 600 }}>{d.assignedVehicleName}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{d.assignedRouteName}</div>
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    <span style={{
                      padding: '3px 10px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700,
                      background: (d.status || 'Active') === 'Active' ? '#dcfce7' : '#fee2e2',
                      color: (d.status || 'Active') === 'Active' ? '#15803d' : '#b91c1c'
                    }}>
                      {d.status || 'Active'}
                    </span>
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                    <button type="button" className="btn-secondary" onClick={() => setSelectedDriver(d)} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 12px', fontSize: '0.78rem' }}>
                      <Eye size={14} /> View Profile
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Leave Requests Summary if on leaves section */}
      {defaultSection === 'leaves' && (
        <div className="glass-card" style={{ padding: '16px', borderRadius: '12px' }}>
          <h3 style={{ margin: '0 0 10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar size={18} /> Driver Leave Requests ({leaves.length})
          </h3>
          {leaves.length === 0 ? (
            <p className="text-muted">No driver leave requests found.</p>
          ) : (
            leaves.map((l, idx) => (
              <div key={l._id || idx} style={{ padding: '10px 0', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between' }}>
                <div><strong>{l.staffName || l.name}</strong> — {l.leaveType || l.type}</div>
                <span>{l.status || 'Pending'}</span>
              </div>
            ))
          )}
        </div>
      )}

      {/* Driver Profile Modal */}
      {selectedDriver && (
        <div className="modal-overlay" onClick={() => setSelectedDriver(null)}>
          <div className="modal-box glass-card" style={{ maxWidth: '480px', width: '100%', padding: '24px' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0 }}>{selectedDriver.name}</h3>
              <button type="button" onClick={() => setSelectedDriver(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'grid', gap: '10px', fontSize: '0.9rem' }}>
              <div><strong>Driver ID:</strong> {selectedDriver.driverId || '—'}</div>
              <div><strong>Email:</strong> {selectedDriver.email || '—'}</div>
              <div><strong>Phone:</strong> {selectedDriver.phone || '—'}</div>
              <div><strong>License:</strong> {selectedDriver.license || '—'}</div>
              <div><strong>Experience:</strong> {selectedDriver.experience || '—'}</div>
              <div><strong>Assigned Vehicle:</strong> {selectedDriver.assignedVehicleName}</div>
              <div><strong>Assigned Route:</strong> {selectedDriver.assignedRouteName}</div>
              <div><strong>Status:</strong> {selectedDriver.status || 'Active'}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DriverInchargeDashboard;
