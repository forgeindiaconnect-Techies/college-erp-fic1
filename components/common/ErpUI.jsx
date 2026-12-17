import React from 'react';
import { Inbox, Loader2, AlertTriangle, X, Plus, RefreshCw } from 'lucide-react';
import '../../pages/admin/UserManagementCommon.css';

/**
 * Unified User Management Header Card matching AccountsOfficerManagement design.
 */
export const MgmtHeaderCard = ({
  syncLabel = 'Real-Time Directory Sync Active',
  title,
  subtitle,
  onSync,
  syncing = false,
  addLabel,
  addId,
  onAdd,
  extraActions,
  department,
  permissionLevel,
  lastSynced,
}) => (
  <div className="mgmt-header-card">
    <div className="mgmt-header-bar" style={{ background: 'linear-gradient(90deg, #102F5E, #10b981, #06b6d4)' }} />
    <div className="mgmt-header-top">
      <div className="mgmt-header-title-area">
        <div className="mgmt-sync-badge">
          <span className="mgmt-sync-dot" />
          <span>{syncLabel}</span>
        </div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="mgmt-header-actions">
        {extraActions}
        {onSync && (
          <button type="button" className="mgmt-btn-secondary" onClick={onSync}>
            <RefreshCw size={15} className={syncing ? 'spinning' : ''} />
            <span>{syncing ? 'Syncing...' : 'Sync Data'}</span>
          </button>
        )}
        {addLabel && onAdd && (
          <button type="button" id={addId} className="mgmt-btn-primary" onClick={onAdd}>
            <Plus size={16} /> {addLabel}
          </button>
        )}
      </div>
    </div>
    {(department || permissionLevel || lastSynced) && (
      <div className="mgmt-header-meta">
        {department && <span className="meta-item">Department: <strong>{department}</strong></span>}
        {department && permissionLevel && <span className="meta-bullet">•</span>}
        {permissionLevel && <span className="meta-item">Permission Level: <strong>{permissionLevel}</strong></span>}
        {(department || permissionLevel) && <span className="meta-bullet">•</span>}
        <span className="meta-item">Last Synced: <strong>{lastSynced || new Date().toLocaleTimeString()}</strong></span>
      </div>
    )}
  </div>
);

/**
 * Reusable enterprise page header matching the College ERP Navy/Royal-Blue theme.
 */
export const ErpPageHeader = ({ title, subtitle, icon, actions, badge }) => (
  <div className="erp-page-header">
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
      {icon && (
        <div
          style={{
            width: 42,
            height: 42,
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #0B2348 0%, #102F5E 100%)',
            color: '#F5C542',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            boxShadow: '0 4px 12px rgba(11, 35, 72, 0.22)',
          }}
        >
          {icon}
        </div>
      )}
      <div style={{ minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <h1>{title}</h1>
          {badge && <span className="erp-badge erp-badge-blue">{badge}</span>}
        </div>
        {subtitle && <p>{subtitle}</p>}
      </div>
    </div>
    {actions && <div className="erp-header-actions">{actions}</div>}
  </div>
);

/**
 * Reusable KPI stat card with circular icon and subtle pastel accent.
 */
export const ErpStatCard = ({ label, value, trend, icon, color = '#0B2348', bgTint = '#EFF6FF', onClick }) => (
  <div
    className="kpi-mockup-card"
    onClick={onClick}
    style={{
      cursor: onClick ? 'pointer' : 'default',
      background: `linear-gradient(135deg, #FFFFFF 60%, ${bgTint} 100%)`,
    }}
  >
    <div
      className="kpi-mockup-icon"
      style={{
        background: color,
        boxShadow: `0 4px 12px ${color}40`,
      }}
    >
      {icon}
    </div>
    <div className="kpi-mockup-info">
      <div className="kpi-mockup-label">{label}</div>
      <div className="kpi-mockup-value-row">
        <span className="kpi-mockup-value">{value}</span>
        {trend && <span style={{ fontSize: '0.74rem', fontWeight: 700, color }}>{trend}</span>}
      </div>
    </div>
  </div>
);

/**
 * Reusable empty state panel.
 */
export const ErpEmptyState = ({ title = 'No records found', description = 'Try adjusting your search or filters.', icon, action }) => (
  <div className="erp-empty-state">
    <div
      style={{
        width: 48,
        height: 48,
        borderRadius: '50%',
        background: '#EFF5FF',
        color: '#0B2348',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        margin: '0 auto 0.75rem',
      }}
    >
      {icon || <Inbox size={22} />}
    </div>
    <h4 style={{ margin: '0 0 4px', fontSize: '1rem', fontWeight: 700, color: '#0F172A' }}>{title}</h4>
    <p style={{ margin: 0, fontSize: '0.84rem', color: '#64748B' }}>{description}</p>
    {action && <div style={{ marginTop: '1rem' }}>{action}</div>}
  </div>
);

/**
 * Reusable loading spinner state.
 */
export const ErpLoadingState = ({ label = 'Loading records...' }) => (
  <div className="erp-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '2.5rem', color: '#475569' }}>
    <Loader2 size={20} className="animate-spin" style={{ color: '#0B2348' }} />
    <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{label}</span>
  </div>
);

/**
 * Reusable confirmation dialog modal.
 */
export const ErpConfirmModal = ({ open, title = 'Confirm Action', message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false, onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <div
      className="modal-overlay"
      style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
    >
      <div className="erp-modal" style={{ width: '100%', maxWidth: '420px', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem 1.25rem', borderBottom: '1px solid #E2E8F0', background: '#F8FBFF' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#0B2348' }}>
            <AlertTriangle size={18} color={danger ? '#EF4444' : '#0B2348'} />
            <span>{title}</span>
          </div>
          <button type="button" onClick={onCancel} style={{ background: 'transparent', color: '#64748B', padding: '4px' }}>
            <X size={18} />
          </button>
        </div>
        <div style={{ padding: '1.25rem', fontSize: '0.9rem', color: '#334155', lineHeight: 1.5 }}>{message}</div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', padding: '0.85rem 1.25rem', borderTop: '1px solid #E2E8F0', background: '#FAFCFF' }}>
          <button type="button" className="btn-outline" onClick={onCancel}>{cancelLabel}</button>
          <button type="button" className={danger ? 'btn-danger' : 'btn-primary'} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
};
