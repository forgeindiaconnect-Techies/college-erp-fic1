import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Calendar, Search, RefreshCw, Eye, Trash2, CheckCircle2,
  Clock, PhoneCall, XCircle, X, MessageSquare
} from 'lucide-react';
import { getDemoRequests, updateDemoRequest, deleteDemoRequest } from '../../api';
import './SuperAdminDashboard.css';

const STATUS_OPTIONS = ['Pending', 'Contacted', 'Scheduled', 'Completed', 'Rejected'];

export default function SuperAdminDemoRequests() {
  const [requests, setRequests] = useState([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, contacted: 0, scheduled: 0, completed: 0 });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [editStatus, setEditStatus] = useState('Pending');
  const [editRemarks, setEditRemarks] = useState('');
  const [editPreferredDate, setEditPreferredDate] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const res = await getDemoRequests();
      if (res?.data?.success) {
        setRequests(res.data.data || []);
        setSummary(res.data.summary || { total: 0, pending: 0, contacted: 0, scheduled: 0, completed: 0 });
      }
    } catch (err) {
      console.error('Failed to load demo requests:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      const matchesStatus = statusFilter === 'All' || r.status === statusFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch = !q ||
        (r.institutionName || '').toLowerCase().includes(q) ||
        (r.contactPerson || '').toLowerCase().includes(q) ||
        (r.email || '').toLowerCase().includes(q) ||
        (r.mobile || '').toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [requests, statusFilter, searchQuery]);

  const handleOpenModal = (req) => {
    setSelectedRequest(req);
    setEditStatus(req.status || 'Pending');
    setEditRemarks(req.remarks || '');
    setEditPreferredDate(req.preferredDemoDate || '');
  };

  const handleSave = async () => {
    if (!selectedRequest) return;
    try {
      setSaving(true);
      const res = await updateDemoRequest(selectedRequest._id, {
        status: editStatus,
        remarks: editRemarks,
        preferredDemoDate: editPreferredDate,
      });
      if (res?.data?.success) {
        setSelectedRequest(null);
        fetchRequests();
      }
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to update demo request.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this demo request?')) return;
    try {
      const res = await deleteDemoRequest(id);
      if (res?.data?.success) {
        if (selectedRequest?._id === id) setSelectedRequest(null);
        fetchRequests();
      }
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to delete demo request.');
    }
  };

  const getStatusBadge = (status) => {
    const map = {
      Pending: { bg: 'rgba(245, 158, 11, 0.14)', color: '#d97706' },
      Contacted: { bg: 'rgba(59, 130, 246, 0.14)', color: '#2563eb' },
      Scheduled: { bg: 'rgba(139, 92, 246, 0.14)', color: '#7c3aed' },
      Completed: { bg: 'rgba(16, 185, 129, 0.14)', color: '#059669' },
      Rejected: { bg: 'rgba(239, 68, 68, 0.14)', color: '#dc2626' },
    };
    const style = map[status] || map.Pending;
    return (
      <span style={{ padding: '4px 10px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700, background: style.bg, color: style.color }}>
        {status}
      </span>
    );
  };

  return (
    <div className="sa-dashboard-container" style={{ padding: '20px' }}>
      <div className="sa-header-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
        <div>
          <h1 className="sa-header-title">
            <Calendar size={24} />
            <span>Demo Requests</span>
          </h1>
          <p className="sa-header-subtitle">Manage institutional Book a Demo inquiries submitted from the landing page</p>
        </div>
        <button className="sa-btn sa-btn-primary" onClick={fetchRequests} disabled={loading}>
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="sa-kpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px', marginBottom: '20px' }}>
        <div className="sa-kpi-card" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>TOTAL REQUESTS</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)' }}>{summary.total}</div>
        </div>
        <div className="sa-kpi-card" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: '0.75rem', color: '#d97706', fontWeight: 700 }}>PENDING</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)' }}>{summary.pending}</div>
        </div>
        <div className="sa-kpi-card" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: '0.75rem', color: '#2563eb', fontWeight: 700 }}>CONTACTED</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)' }}>{summary.contacted}</div>
        </div>
        <div className="sa-kpi-card" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: '0.75rem', color: '#7c3aed', fontWeight: 700 }}>SCHEDULED</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)' }}>{summary.scheduled}</div>
        </div>
        <div className="sa-kpi-card" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 700 }}>COMPLETED</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)' }}>{summary.completed}</div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '16px', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1', minWidth: '240px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search institution, contact, email, or mobile..."
            style={{ width: '100%', padding: '9px 12px 9px 36px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-input)', color: 'var(--text-main)' }}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-input)', color: 'var(--text-main)', fontWeight: 600 }}
        >
          <option value="All">All Statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="sa-table-wrap" style={{ overflowX: 'auto', width: '100%' }}>
        <table className="sa-table">
          <thead>
            <tr>
              <th>S.No</th>
              <th>Institution Name</th>
              <th>Contact Person</th>
              <th>Email</th>
              <th>Mobile</th>
              <th>Preferred Demo Date</th>
              <th>Submitted Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="9" style={{ textAlign: 'center', padding: '2rem' }}>Loading demo requests...</td>
              </tr>
            ) : filteredRequests.length === 0 ? (
              <tr>
                <td colSpan="9" style={{ textAlign: 'center', padding: '2rem' }}>No demo requests found.</td>
              </tr>
            ) : (
              filteredRequests.map((req, idx) => (
                <tr key={req._id}>
                  <td>{idx + 1}</td>
                  <td style={{ fontWeight: 700 }}>{req.institutionName}</td>
                  <td>{req.contactPerson || '—'}</td>
                  <td>{req.email}</td>
                  <td>{req.mobile}</td>
                  <td>{req.preferredDemoDate || '—'}</td>
                  <td>{req.createdAt ? new Date(req.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</td>
                  <td>{getStatusBadge(req.status)}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => handleOpenModal(req)}
                        style={{ padding: '5px 10px', borderRadius: '6px', background: '#FFC83D', color: '#09234A', fontWeight: 700, fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        <Eye size={13} /> Manage
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(req._id)}
                        style={{ padding: '5px 10px', borderRadius: '6px', background: 'rgba(239, 68, 68, 0.14)', color: '#ef4444', fontWeight: 700, fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        title="Delete"
                      >
                        <Trash2 size={14} color="#ef4444" /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Manage / View Modal */}
      {selectedRequest && createPortal(
        <div className="sa-modal-overlay" onClick={() => setSelectedRequest(null)}>
          <div className="sa-modal-card" style={{ maxWidth: '520px', width: '92%', background: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--border-color)' }} onClick={(e) => e.stopPropagation()}>
            <div className="sa-modal-header" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>
                Demo Request Details
              </h3>
              <button type="button" onClick={() => setSelectedRequest(null)} style={{ background: 'transparent', color: 'var(--text-muted)' }}>
                <X size={18} />
              </button>
            </div>
            <div className="sa-modal-body" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '12px', overflowY: 'auto' }}>
              <div><strong>Institution:</strong> {selectedRequest.institutionName}</div>
              <div><strong>Contact Person:</strong> {selectedRequest.contactPerson || '—'}</div>
              <div><strong>Email:</strong> {selectedRequest.email}</div>
              <div><strong>Mobile:</strong> {selectedRequest.mobile}</div>
              {selectedRequest.message && <div><strong>Message:</strong> {selectedRequest.message}</div>}

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px', fontSize: '0.85rem' }}>Preferred Demo Date</label>
                <input
                  type="date"
                  value={editPreferredDate}
                  onChange={(e) => setEditPreferredDate(e.target.value)}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-input)', color: 'var(--text-main)' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px', fontSize: '0.85rem' }}>Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-input)', color: 'var(--text-main)' }}
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px', fontSize: '0.85rem' }}>Internal Remarks</label>
                <textarea
                  rows={3}
                  value={editRemarks}
                  onChange={(e) => setEditRemarks(e.target.value)}
                  placeholder="Add internal notes or follow-up details..."
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-input)', color: 'var(--text-main)' }}
                />
              </div>
            </div>
            <div style={{ padding: '14px 20px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" onClick={() => setSelectedRequest(null)} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'transparent', color: 'var(--text-main)' }}>
                Cancel
              </button>
              <button type="button" onClick={handleSave} disabled={saving} style={{ padding: '8px 16px', borderRadius: '8px', background: '#FFC83D', color: '#09234A', fontWeight: 700 }}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
