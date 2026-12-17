import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Building2, Search, RefreshCw, Eye, CheckCircle2, XCircle,
  Clock, ShieldAlert, X, AlertTriangle, Check, UserCheck
} from 'lucide-react';
import {
  getHostelRequests,
  hostelActionRequest,
  accountsActionHostelRequest,
  adminOverrideHostelRequest
} from '../../api/index';
import useRealtimeSync, { emitERPDataUpdate } from '../../hooks/useRealtimeSync';

const STATUS_BADGE = {
  'Pending Hostel Approval': { bg: '#fef3c7', color: '#b45309', border: '#fde68a' },
  'Pending': { bg: '#fef3c7', color: '#b45309', border: '#fde68a' },
  'Pending Accounts Approval': { bg: '#eff6ff', color: '#102F5E', border: '#bfdbfe' },
  'Approved': { bg: '#dcfce7', color: '#15803d', border: '#bbf7d0' },
  'Allocated': { bg: '#dcfce7', color: '#15803d', border: '#bbf7d0' },
  'Rejected': { bg: '#fee2e2', color: '#b91c1c', border: '#fecaca' }
};

const StagePill = ({ label, status, approver }) => {
  const s = status || 'Pending';
  const style = s === 'Approved'
    ? { bg: '#dcfce7', color: '#15803d', border: '#bbf7d0' }
    : s === 'Rejected'
      ? { bg: '#fee2e2', color: '#b91c1c', border: '#fecaca' }
      : { bg: '#fef3c7', color: '#b45309', border: '#fde68a' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: '4px', width: 'fit-content',
        padding: '2px 8px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700,
        background: style.bg, color: style.color, border: `1px solid ${style.border}`
      }}>
        {label ? `${label}: ${s}` : s}
      </span>
      {approver && (
        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted, #64748b)' }}>by {approver}</span>
      )}
    </div>
  );
};

const HostelRequestsPage = ({ mode = 'admin' }) => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedReq, setSelectedReq] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchRequests = useCallback(async (showSpinner = true) => {
    try {
      if (showSpinner) setLoading(true);
      const res = await getHostelRequests();
      setRequests(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to fetch hostel requests:', err);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRequests(true);
  }, [fetchRequests]);

  useRealtimeSync(() => fetchRequests(false), ['hostel', 'hostel-requests', 'accounts', 'fees']);

  const stats = useMemo(() => {
    const total = requests.length;
    const pendingHostel = requests.filter(r => (r.status === 'Pending Hostel Approval' || r.status === 'Pending')).length;
    const pendingAccounts = requests.filter(r => r.status === 'Pending Accounts Approval').length;
    const approved = requests.filter(r => r.status === 'Approved' || r.status === 'Allocated').length;
    const rejected = requests.filter(r => r.status === 'Rejected').length;
    return { total, pendingHostel, pendingAccounts, approved, rejected };
  }, [requests]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter(r => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (r.requestId || '').toLowerCase().includes(q) ||
        (r.studentName || '').toLowerCase().includes(q) ||
        (r.studentId || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q)
      );
    });
  }, [requests, search, statusFilter]);

  const handleDecision = async (reqItem, action) => {
    if (!reqItem?._id) return;
    try {
      setSubmitting(true);
      let res;
      if (mode === 'hostel') {
        res = await hostelActionRequest(reqItem._id, { action, remarks: remarks.trim() });
      } else if (mode === 'accounts') {
        res = await accountsActionHostelRequest(reqItem._id, { action, remarks: remarks.trim() });
      } else {
        res = await adminOverrideHostelRequest(reqItem._id, { action, remarks: remarks.trim() });
      }
      emitERPDataUpdate(['hostel', 'hostel-requests', 'accounts', 'fees'], 'updated', res?.data);
      if (mode === 'accounts' && action === 'Approved' && res?.data?.feeStructureConfigured === false) {
        alert('Approved! Note: Hostel fee structure is not configured for this college yet.');
      }
      setSelectedReq(null);
      setRemarks('');
      await fetchRequests(false);
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to update hostel request.');
    } finally {
      setSubmitting(false);
    }
  };

  const titleMap = {
    hostel: 'Hostel Requests — Hostel Approval',
    accounts: 'Hostel Requests — Accounts & Fee Eligibility',
    admin: 'Hostel Requests — Central Admin Oversight'
  };

  const subtitleMap = {
    hostel: 'Review student hostel applications, approve or reject Stage 1, and forward to Accounts.',
    accounts: 'Track all student hostel applications in real time and approve Stage 2 to activate hostel fee eligibility.',
    admin: 'Full visibility of Hostel & Accounts approvals, audit history, and Admin override controls.'
  };

  return (
    <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '1440px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ background: 'var(--bg-card, #ffffff)', borderRadius: '14px', border: '1px solid var(--border-color, #e2e8f0)', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ background: 'linear-gradient(135deg, #102F5E, #0B2348)', color: '#FFC83D', padding: '10px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Building2 size={20} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>{titleMap[mode]}</h1>
            <p style={{ margin: '2px 0 0', fontSize: '0.84rem', color: 'var(--text-muted, #64748b)' }}>{subtitleMap[mode]}</p>
          </div>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => fetchRequests(true)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 14px', fontSize: '0.82rem' }}
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px' }}>
        <div style={{ background: 'var(--bg-card, #fff)', border: '1px solid var(--border-color, #e2e8f0)', borderLeft: '4px solid #3b82f6', borderRadius: '12px', padding: '12px 16px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#3b82f6', textTransform: 'uppercase' }}>Total Requests</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-main, #0f172a)', marginTop: '2px' }}>{stats.total}</div>
        </div>
        <div style={{ background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)', borderLeft: '4px solid #f59e0b', borderRadius: '12px', padding: '12px 16px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#f59e0b', textTransform: 'uppercase' }}>Pending Hostel</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#f59e0b', marginTop: '2px' }}>{stats.pendingHostel}</div>
        </div>
        <div style={{ background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.3)', borderLeft: '4px solid #3b82f6', borderRadius: '12px', padding: '12px 16px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#3b82f6', textTransform: 'uppercase' }}>Pending Accounts</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#3b82f6', marginTop: '2px' }}>{stats.pendingAccounts}</div>
        </div>
        <div style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', borderLeft: '4px solid #10b981', borderRadius: '12px', padding: '12px 16px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#10b981', textTransform: 'uppercase' }}>Approved</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#10b981', marginTop: '2px' }}>{stats.approved}</div>
        </div>
        <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderLeft: '4px solid #ef4444', borderRadius: '12px', padding: '12px 16px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#ef4444', textTransform: 'uppercase' }}>Rejected</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#ef4444', marginTop: '2px' }}>{stats.rejected}</div>
        </div>
      </div>

      {/* Filter & Table */}
      <div style={{ background: 'var(--bg-card, #ffffff)', borderRadius: '14px', border: '1px solid var(--border-color, #e2e8f0)', padding: '16px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--bg-primary, #f8fafc)', border: '1px solid var(--border-color, #cbd5e1)', borderRadius: '8px', padding: '7px 12px', flex: '1 1 240px', maxWidth: '340px' }}>
            <Search size={15} style={{ color: 'var(--text-muted, #64748b)' }} />
            <input
              type="text"
              placeholder="Search Request ID, student name, reg no..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: '0.84rem', color: 'var(--text-main, #0f172a)' }}
            />
          </div>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border-color, #cbd5e1)', background: 'var(--bg-primary, #f8fafc)', color: 'var(--text-main, #0f172a)', fontSize: '0.84rem', fontWeight: 600 }}
          >
            <option value="All">All Statuses</option>
            <option value="Pending Hostel Approval">Pending Hostel Approval</option>
            <option value="Pending Accounts Approval">Pending Accounts Approval</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        <div style={{ width: '100%', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '780px' }}>
            <thead>
              <tr>
                <th style={{ padding: '10px 12px' }}>Request ID</th>
                <th style={{ padding: '10px 12px' }}>Student &amp; Reg No</th>
                <th style={{ padding: '10px 12px' }}>Dept &amp; Year</th>
                <th style={{ padding: '10px 12px' }}>Hostel Approval</th>
                <th style={{ padding: '10px 12px' }}>Accounts Approval</th>
                <th style={{ padding: '10px 12px' }}>Overall Status</th>
                <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted, #64748b)' }}>Loading hostel requests...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan="7" style={{ padding: '36px', textAlign: 'center', color: 'var(--text-muted, #64748b)', fontWeight: 600 }}>No hostel requests found.</td></tr>
              ) : (
                filtered.map(r => {
                  const overall = STATUS_BADGE[r.status] || STATUS_BADGE['Pending'];
                  const canHostelAct = mode === 'hostel' && (r.status === 'Pending Hostel Approval' || r.status === 'Pending');
                  const canAccountsAct = mode === 'accounts' && r.hostelApproval?.status === 'Approved' && r.accountsApproval?.status === 'Pending' && r.status !== 'Rejected';

                  return (
                    <tr key={r._id} style={{ borderBottom: '1px solid var(--border-color, #f1f5f9)', fontSize: '0.84rem' }}>
                      <td style={{ padding: '10px 12px', fontFamily: 'monospace', fontWeight: 700, color: 'var(--text-main, #1e293b)' }}>
                        {r.requestId || String(r._id).slice(-6).toUpperCase()}
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>{r.studentName}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted, #64748b)', fontFamily: 'monospace' }}>{r.studentId}</div>
                      </td>
                      <td style={{ padding: '10px 12px', color: 'var(--text-main, #475569)' }}>
                        <div>{r.department || '—'}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted, #94a3b8)' }}>{r.year ? `Year ${r.year}` : ''} {r.roomType ? `• ${r.roomType}` : ''}</div>
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <StagePill status={r.hostelApproval?.status} approver={r.hostelApproval?.approverName} />
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <StagePill status={r.accountsApproval?.status} approver={r.accountsApproval?.approverName} />
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <span style={{
                          padding: '3px 9px', borderRadius: '999px', fontSize: '0.74rem', fontWeight: 700,
                          background: overall.bg, color: overall.color, border: `1px solid ${overall.border}`, whiteSpace: 'nowrap'
                        }}>
                          {r.status}
                        </span>
                      </td>
                      <td style={{ padding: '10px 12px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => { setSelectedReq(r); setRemarks(''); }}
                            style={{ padding: '5px 10px', fontSize: '0.76rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          >
                            <Eye size={13} /> {canHostelAct || canAccountsAct || mode === 'admin' ? 'Review' : 'View'}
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
      </div>

      {/* Review / Details Modal */}
      {selectedReq && createPortal(
        <div className="modal-overlay erp-ref-modal-overlay" onClick={() => !submitting && setSelectedReq(null)}>
          <div className="modal-box glass-card erp-ref-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '580px' }}>
            <div className="modal-hd">
              <div>
                <h2>Hostel Request {selectedReq.requestId || ''}</h2>
                <p>{selectedReq.studentName} ({selectedReq.studentId}) • {selectedReq.department || 'General'}</p>
              </div>
              <button type="button" className="modal-close-btn" onClick={() => setSelectedReq(null)}><X size={20} /></button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', background: 'var(--bg-primary, #f8fafc)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color, #e2e8f0)', fontSize: '0.82rem', color: 'var(--text-main, #0f172a)' }}>
                <div><strong>Preferred Block:</strong> {selectedReq.preferredBlock || 'Any'}</div>
                <div><strong>Room Type:</strong> {selectedReq.roomType || '2-Sharing'}</div>
                <div><strong>Contact:</strong> {selectedReq.phone || selectedReq.email || '—'}</div>
                <div><strong>Current Status:</strong> {selectedReq.status}</div>
                {selectedReq.remarks && <div style={{ gridColumn: '1 / -1' }}><strong>Student Remarks:</strong> {selectedReq.remarks}</div>}
              </div>

              {(selectedReq.status === 'Approved' || selectedReq.status === 'Allocated') && (
                <div style={{
                  padding: '10px 12px', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 600,
                  background: selectedReq.hostelFee > 0 ? 'rgba(16, 185, 129, 0.14)' : 'rgba(245, 158, 11, 0.14)',
                  border: `1px solid ${selectedReq.hostelFee > 0 ? 'rgba(16, 185, 129, 0.35)' : 'rgba(245, 158, 11, 0.35)'}`,
                  color: selectedReq.hostelFee > 0 ? '#10b981' : '#f59e0b',
                  display: 'flex', alignItems: 'center', gap: '8px'
                }}>
                  {selectedReq.hostelFee > 0
                    ? <><CheckCircle2 size={16} /> Hostel Fee Eligibility Active: ₹{selectedReq.hostelFee.toLocaleString()}</>
                    : <><AlertTriangle size={16} /> Hostel fee structure is not configured.</>
                  }
                </div>
              )}

              {/* Audit History */}
              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted, #475569)', textTransform: 'uppercase', marginBottom: '6px' }}>Approval Audit History</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '160px', overflowY: 'auto' }}>
                  {(selectedReq.approvalHistory || []).map((h, i) => (
                    <div key={i} style={{ padding: '8px 10px', borderRadius: '6px', background: 'var(--bg-primary, #f8fafc)', border: '1px solid var(--border-color, #e2e8f0)', fontSize: '0.78rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>
                        <span>{h.stage} — {h.action}</span>
                        <span style={{ color: 'var(--text-muted, #64748b)', fontWeight: 500 }}>{h.timestamp ? new Date(h.timestamp).toLocaleString() : ''}</span>
                      </div>
                      <div style={{ color: 'var(--text-muted, #475569)', marginTop: '2px' }}>
                        {h.approverName} ({h.department || h.approverRole}) {h.remarks ? `• "${h.remarks}"` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Remarks */}
              {((mode === 'hostel' && (selectedReq.status === 'Pending Hostel Approval' || selectedReq.status === 'Pending')) ||
                (mode === 'accounts' && selectedReq.hostelApproval?.status === 'Approved' && selectedReq.accountsApproval?.status === 'Pending' && selectedReq.status !== 'Rejected') ||
                mode === 'admin') && (
                <div className="fld">
                  <label>{mode === 'admin' ? 'Admin Override Remarks' : 'Approval / Rejection Remarks'}</label>
                  <textarea
                    rows={2}
                    placeholder="Enter remarks or reason..."
                    value={remarks}
                    onChange={e => setRemarks(e.target.value)}
                  />
                </div>
              )}
            </div>
            <div className="modal-ft">
              <button type="button" className="btn-ghost" onClick={() => setSelectedReq(null)} disabled={submitting}>Close</button>
              {mode === 'hostel' && (selectedReq.status === 'Pending Hostel Approval' || selectedReq.status === 'Pending') && (
                <>
                  <button type="button" className="btn-ghost" style={{ color: '#dc2626' }} disabled={submitting} onClick={() => handleDecision(selectedReq, 'Rejected')}>Reject</button>
                  <button type="button" className="btn-primary shadow-glow" disabled={submitting} onClick={() => handleDecision(selectedReq, 'Approved')}>Approve &amp; Forward to Accounts</button>
                </>
              )}
              {mode === 'accounts' && selectedReq.hostelApproval?.status === 'Approved' && selectedReq.accountsApproval?.status === 'Pending' && selectedReq.status !== 'Rejected' && (
                <>
                  <button type="button" className="btn-ghost" style={{ color: '#dc2626' }} disabled={submitting} onClick={() => handleDecision(selectedReq, 'Rejected')}>Reject</button>
                  <button type="button" className="btn-primary shadow-glow" disabled={submitting} onClick={() => handleDecision(selectedReq, 'Approved')}>Approve &amp; Activate Fee</button>
                </>
              )}
              {mode === 'admin' && (
                <>
                  <button type="button" className="btn-ghost" style={{ color: '#dc2626' }} disabled={submitting} onClick={() => handleDecision(selectedReq, 'Rejected')}>Override: Reject</button>
                  <button type="button" className="btn-primary shadow-glow" disabled={submitting} onClick={() => handleDecision(selectedReq, 'Approved')}>Override: Approve</button>
                </>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default HostelRequestsPage;
