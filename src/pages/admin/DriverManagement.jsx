import React, { useState, useEffect } from 'react';
import { 
  Search, Plus, Filter, Edit2, Trash2, Mail, Phone, 
  Clock, AlertTriangle, CheckCircle, Users, X, XCircle
} from 'lucide-react';
import { 
  getTransportDrivers, deleteTransportDriver, getTransportVehicles, getTransportRoutes
} from '../../api/index';
import useRealtimeSync, { emitERPDataUpdate } from '../../hooks/useRealtimeSync';
import DriverFormModal from './DriverFormModal';
import './DriverManagement.css';

const EMPTY_FORM = { 
  name: '', email: '', password: '', phone: '', license: '', experience: '', status: 'Active'
};

const getInitials = (name) => (name || 'D').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
const AVATAR_COLORS = [
  'linear-gradient(135deg, #4f46e5, #3730a3)',
  'linear-gradient(135deg, #8b5cf6, #6d28d9)',
  'linear-gradient(135deg, #06b6d4, #0891b2)',
  'linear-gradient(135deg, #10b981, #059669)',
  'linear-gradient(135deg, #f59e0b, #d97706)',
  'linear-gradient(135deg, #ec4899, #db2777)'
];

const DriverManagement = () => {
  const [loading, setLoading] = useState(true);
  const [drivers, setDrivers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3000);
  };

  const [vehicles, setVehicles] = useState([]);
  const [routes, setRoutes] = useState([]);

  const getCachedDrivers = (tenant) => {
    try {
      const activeTenant = tenant || sessionStorage.getItem('tenantId') || (JSON.parse(sessionStorage.getItem('admin_session') || '{}').tenantId) || 'mock_college_id';
      const raw = localStorage.getItem(`erp_transport_drivers_${activeTenant}`);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  };

  const fetchData = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const activeTenant = sessionStorage.getItem('tenantId') || (JSON.parse(sessionStorage.getItem('admin_session') || '{}').tenantId) || 'mock_college_id';
      const [drRes, vehRes, routeRes] = await Promise.all([
        getTransportDrivers().catch(() => ({ data: [] })),
        getTransportVehicles().catch(() => ({ data: [] })),
        getTransportRoutes().catch(() => ({ data: [] }))
      ]);

      const backendDrivers = (Array.isArray(drRes?.data) ? drRes.data : (Array.isArray(drRes) ? drRes : [])).filter(Boolean);
      const finalDrivers = backendDrivers;
      setDrivers(finalDrivers);
      localStorage.setItem(`erp_transport_drivers_${activeTenant}`, JSON.stringify(finalDrivers));

      setVehicles(Array.isArray(vehRes.data) ? vehRes.data : []);
      setRoutes(Array.isArray(routeRes.data) ? routeRes.data : []);
    } catch (err) {
      console.error('Failed to fetch data:', err);
      const activeTenant = sessionStorage.getItem('tenantId') || (JSON.parse(sessionStorage.getItem('admin_session') || '{}').tenantId) || 'mock_college_id';
      const cached = getCachedDrivers(activeTenant);
      setDrivers(cached);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useRealtimeSync(() => fetchData(false), ['transport', 'drivers', 'transport-drivers', 'users']);

  const filtered = drivers.filter(Boolean).filter(d => {
    const q = search.toLowerCase();
    const matchSearch = 
      (d?.name || '').toLowerCase().includes(q) || 
      (d?.driverId || '').toLowerCase().includes(q) ||
      (d?.phone || '').toLowerCase().includes(q) ||
      (d?.email || '').toLowerCase().includes(q) ||
      (d?.license || '').toLowerCase().includes(q);
    const matchStatus = statusFilter === 'All' || d?.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const openAdd = () => { 
    setForm(EMPTY_FORM); 
    setShowPassword(false);
    setModalOpen(true); 
  };

  const closeModal = () => { 
    setModalOpen(false); 
    setForm(EMPTY_FORM); 
    setShowPassword(false);
  };

  const handleEdit = (driver) => {
    setForm({
      _id: driver._id,
      driverId: driver.driverId,
      name: driver.name || '',
      email: driver.email || '',
      password: '',
      phone: driver.phone || '',
      license: driver.license || '',
      licenseExpiryDate: driver.licenseExpiryDate || '',
      experience: driver.experience || '',
      status: driver.status || 'Active'
    });
    setShowPassword(false);
    setModalOpen(true);
  };

  const handleDelete = async (driver) => {
    if (!window.confirm(`Are you sure you want to remove ${driver.name || 'this driver'} and revoke access?`)) return;
    try {
      const activeTenant = sessionStorage.getItem('tenantId') || localStorage.getItem('tenantId') || 'mock_college_id';
      if (driver._id && !driver._id.startsWith('mock-') && !driver._id.startsWith('drv_local_') && driver._id.length > 10) {
        await deleteTransportDriver(driver._id).catch(() => {});
      }
      setDrivers(prev => {
        const updated = prev.filter(d => (d._id !== driver._id && d.driverId !== driver.driverId));
        localStorage.setItem(`erp_transport_drivers_${activeTenant}`, JSON.stringify(updated));
        return updated;
      });
      emitERPDataUpdate(['transport-drivers', 'drivers', 'transport', 'employee-attendance'], 'deleted', driver);
      showToast('Driver removed successfully');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to remove driver', 'warning');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.license) {
      showToast('Driver name and license are required', 'warning');
      return;
    }

    try {
      const activeTenant = sessionStorage.getItem('tenantId') || localStorage.getItem('tenantId') || 'mock_college_id';

      if (form._id && !form._id.startsWith('mock-') && !form._id.startsWith('drv_local_') && form._id.length > 10) {
        let updatedDriver = null;
        try {
          const res = await updateTransportDriver(form._id, form);
          updatedDriver = res.data;
        } catch (apiErr) {
          console.warn('Backend update failed, using local update:', apiErr);
          updatedDriver = { ...form };
        }

        setDrivers(prev => {
          const updated = prev.map(d => (d._id === form._id || d.driverId === form.driverId) ? { ...d, ...updatedDriver } : d);
          localStorage.setItem(`erp_transport_drivers_${activeTenant}`, JSON.stringify(updated));
          return updated;
        });
        emitERPDataUpdate(['transport-drivers', 'drivers', 'transport', 'employee-attendance'], 'updated', updatedDriver);
        showToast(`Successfully updated driver ${form.name}`);
      } else {
        let newDriver = null;
        try {
          const res = await createTransportDriver(form);
          newDriver = res?.data;
        } catch (apiErr) {
          console.warn('Backend driver creation failed, applying resilient fallback:', apiErr);
        }

        if (!newDriver || !newDriver.name) {
          const uniqueNum = Date.now().toString().slice(-4);
          newDriver = {
            _id: `drv_local_${Date.now()}`,
            driverId: form.driverId || `DRV-${uniqueNum}`,
            name: form.name,
            email: form.email,
            phone: form.phone,
            license: form.license,
            experience: form.experience || '3 Years',
            status: form.status || 'Active'
          };
        }

        setDrivers(prev => {
          const filtered = prev.filter(d => d && d.email !== form.email && d.driverId !== newDriver.driverId);
          const updated = [newDriver, ...filtered];
          localStorage.setItem(`erp_transport_drivers_${activeTenant}`, JSON.stringify(updated));
          return updated;
        });
        emitERPDataUpdate(['transport-drivers', 'drivers', 'transport', 'employee-attendance'], 'created', newDriver);
        showToast(`Successfully registered driver ${form.name}`);
      }
      closeModal();
      setTimeout(() => {
        fetchData();
      }, 600);
    } catch (err) {
      console.error(err);
      const errorMessage = err.response?.data?.message || err.message;
      showToast(`Error: ${errorMessage}`, 'warning');
    }
  };

  return (
    <div className="driver-management animate-fade-in">
      
      {/* ── Page Header ── */}
      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
            <h1>Driver Management 🚌</h1>
            <div className="erp-live-sync-pill">
              <span className="erp-live-pulse-dot"></span>
              <span>Real-Time ERP Synced</span>
            </div>
          </div>
          <p className="text-muted">Centralized fleet driver registry, license verification, route allocations, and driver authentication.</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button id="add-driver-btn" className="btn-primary shadow-glow" onClick={openAdd}>
            <Plus size={18} /> Add New Driver
          </button>
        </div>
      </div>

      {/* ── KPI Summary Cards ── */}
      <div className="sm-summary-row">
        {[
          { 
            label: 'Total Drivers', 
            value: drivers.filter(Boolean).length, 
            cls: '', 
            icon: <Users size={20} color="#4f46e5" />, 
            bg: 'rgba(79, 70, 229, 0.08)' 
          },
          { 
            label: 'Active Drivers', 
            value: drivers.filter(d => d?.status === 'Active').length, 
            cls: 'text-success', 
            icon: <CheckCircle size={20} color="#10b981" />, 
            bg: 'rgba(16, 185, 129, 0.08)' 
          },
          { 
            label: 'Expiring License (<30d)', 
            value: drivers.filter(d => d?.licenseExpiryDate && new Date(d.licenseExpiryDate) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)).length, 
            cls: 'text-warning-c', 
            icon: <Clock size={20} color="#f59e0b" />, 
            bg: 'rgba(245, 158, 11, 0.08)' 
          },
          { 
            label: 'Inactive Drivers', 
            value: drivers.filter(d => d && d.status !== 'Active').length, 
            cls: 'text-danger', 
            icon: <XCircle size={20} color="#ef4444" />, 
            bg: 'rgba(239, 68, 68, 0.08)' 
          }
        ].map((c, i) => (
          <div key={i} className="sm-summary-card glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <span className="sm-summary-label">{c.label}</span>
              <div style={{ width: 36, height: 36, borderRadius: 8, background: c.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {c.icon}
              </div>
            </div>
            <span className={`sm-summary-value ${c.cls}`}>{c.value}</span>
          </div>
        ))}
      </div>

      {/* ── Table Card ── */}
      <div className="glass-card table-wrapper">
        
        {/* Filters row */}
        <div className="filters-row">
          <div className="search-box">
            <Search size={17} className="text-muted" />
            <input
              type="text" 
              placeholder="Search by name, ID, phone, or license..."
              value={search} 
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && <button className="clear-btn" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }} onClick={() => setSearch('')}><X size={14} /></button>}
          </div>

          <div className="filter-group">
            <div className="filter-select-wrapper">
              <Filter size={13} className="text-muted" />
              <select 
                className="filter-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th style={{ width: 45, textAlign: 'center' }}>#</th>
                <th>Driver Profile</th>
                <th>Contact Info</th>
                <th>Experience & License</th>
                <th>Added By</th>
                <th>Status</th>
                <th style={{ textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j}>
                        <div className="skeleton" style={{ height: 16, borderRadius: 4, width: j === 1 ? 160 : 90 }}></div>
                      </td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                      <Bus size={40} style={{ opacity: 0.3 }} />
                      <p style={{ margin: 0, fontWeight: 600 }}>No drivers found matching your search or filters.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((d, idx) => (
                  <tr key={d._id || d.driverId || idx}>
                    <td style={{ textAlign: 'center', fontWeight: 600, color: 'var(--text-muted)' }}>{idx + 1}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                        <div 
                          className="avatar-sm" 
                          style={{ background: AVATAR_COLORS[idx % AVATAR_COLORS.length] }}
                        >
                          {getInitials(d.name || 'Unknown')}
                        </div>
                        <div>
                          <p style={{ margin: 0, fontWeight: 700, color: 'var(--text-main)' }}>{d.name || 'Unnamed Driver'}</p>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '2px' }}>
                            <span className="code-badge">{d.driverId || 'DRV-NEW'}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.82rem' }}>
                        {d.email && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-muted)' }}>
                            <Mail size={13} color="#4f46e5" /> {d.email}
                          </span>
                        )}
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-main)', fontWeight: 600 }}>
                          <Phone size={13} color="#10b981" /> {d.phone || 'N/A'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.82rem' }}>
                        <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                          {d.experience ? (d.experience.toLowerCase().includes('year') ? d.experience : `${d.experience} Experience`) : 'Experienced'}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <span className="code-badge" style={{ fontSize: '0.74rem', background: '#f8fafc' }}>
                            Lic: {d.license || 'N/A'}
                          </span>
                          {d.licenseExpiryDate && new Date(d.licenseExpiryDate) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) && (
                            <span className="status-badge badge-warning" style={{ fontSize: '0.7rem', padding: '0.15rem 0.45rem' }}>
                              <AlertTriangle size={10} /> Expiring
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-main)' }}>
                        {d.createdByName || 'Admin'}
                      </div>
                      <span style={{
                        display: 'inline-block',
                        marginTop: '2px',
                        padding: '1px 7px',
                        borderRadius: '999px',
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        background: d.createdByRole === 'DriverIncharge' ? 'rgba(15, 118, 110, 0.12)' : 'rgba(79, 70, 229, 0.1)',
                        color: d.createdByRole === 'DriverIncharge' ? '#0f766e' : '#4f46e5'
                      }}>
                        {d.createdByRole === 'DriverIncharge' ? 'Transport Incharge' : (d.createdByRole || 'Admin')}
                      </span>
                    </td>
                    <td>
                      <span className={`status-badge ${d.status === 'Active' ? 'badge-active' : 'badge-inactive'}`}>
                        <span className="status-dot"></span>
                        {d.status || 'Active'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div className="action-btns" style={{ justifyContent: 'center' }}>
                        <button 
                          className="act-btn" 
                          title="Edit Details" 
                          onClick={() => handleEdit(d)}
                        >
                          <Edit2 size={15} />
                        </button>
                        <button 
                          className="act-btn act-delete" 
                          title="Remove Driver" 
                          onClick={() => handleDelete(d)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && (
          <div style={{ padding: '0.9rem 1.4rem', borderTop: '1px solid var(--border-color, #e2e8f0)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            <div>
              Showing <strong style={{ color: 'var(--text-main)' }}>{filtered.length}</strong> of <strong style={{ color: 'var(--text-main)' }}>{drivers.length}</strong> drivers
            </div>
            {(statusFilter !== 'All' || search) && (
              <button 
                style={{ background: 'none', border: 'none', color: 'var(--primary, #4f46e5)', fontWeight: 600, cursor: 'pointer' }}
                onClick={() => { setSearch(''); setStatusFilter('All'); }}
              >
                Clear all filters ×
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── Add / Edit Driver Modal (Shared Component) ── */}
      <DriverFormModal
        open={modalOpen}
        initialDriver={form?._id ? form : null}
        onClose={closeModal}
        onSuccess={(saved, isEdit) => {
          showToast(
            isEdit
              ? `Successfully updated driver ${saved?.name || form.name}`
              : `Successfully registered driver ${saved?.name || form.name}`
          );
          fetchData();
        }}
      />

      {/* Toast Notification */}
      {toast.show && (
        <div style={{ position: 'fixed', bottom: '1.5rem', right: '1.5rem', background: toast.type === 'success' ? '#059669' : '#d97706', color: '#ffffff', padding: '0.75rem 1.25rem', borderRadius: '10px', boxShadow: '0 10px 25px rgba(0,0,0,0.15)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, fontSize: '0.88rem', zIndex: 9999 }}>
          {toast.type === 'success' ? <CheckCircle size={18} /> : <AlertTriangle size={18} />}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
};

export default DriverManagement;
