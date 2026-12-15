import React from 'react';
import { ArrowRight } from 'lucide-react';
import '../../pages/Dashboard.css';

/**
 * Shared Admin-style Hero Banner + 3-Row Context Summary Card for Role Dashboards.
 * Automatically inherits Light Mode & Dark Mode styles from Dashboard.css.
 */
export function RoleHeroSection({
  title,
  highlight,
  subtitle,
  ctaLabel,
  onCta,
  ctaIcon,
  imageSrc = '/college_campus_hero.jpg',
  fallbackImageSrc = '/hero_banner_art.jpg',
  imageAlt = 'College Campus',
  summaryRows = [],
  lastUpdated = null,
}) {
  return (
    <div className="hero-overview-grid">
      <div className="hero-banner-card">
        <div className="hero-banner-content">
          <h1 className="hero-banner-title">
            {title}
            {highlight ? <span className="hero-highlight">{highlight}</span> : null}
          </h1>
          {subtitle ? <p className="hero-banner-subtitle">{subtitle}</p> : null}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            {ctaLabel && onCta ? (
              <button type="button" className="hero-cta-btn" onClick={onCta}>
                {ctaLabel} {ctaIcon || <ArrowRight size={16} />}
              </button>
            ) : null}
            {lastUpdated ? (
              <span style={{ fontSize: '0.74rem', color: 'rgba(226, 232, 240, 0.85)', fontWeight: 500 }}>
                Synced {new Date(lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            ) : null}
          </div>
        </div>

        <div className="hero-banner-art" aria-hidden="true">
          <img
            src={imageSrc}
            alt={imageAlt}
            className="hero-banner-photo"
            onError={(e) => {
              if (!e.currentTarget.dataset.fallback) {
                e.currentTarget.dataset.fallback = '1';
                e.currentTarget.src = fallbackImageSrc;
              }
            }}
          />
        </div>
      </div>

      <div className="academic-summary-card">
        <svg className="academic-people-watermark" viewBox="0 0 80 60" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <circle cx="24" cy="20" r="8" fill="#60a5fa" />
          <path d="M10 52 C10 38 38 38 38 52 Z" fill="#60a5fa" />
          <circle cx="52" cy="18" r="9" fill="#3b82f6" />
          <path d="M36 52 C36 36 68 36 68 52 Z" fill="#3b82f6" />
        </svg>

        {summaryRows.map((row, idx) => (
          <div className="academic-row" key={idx}>
            <div
              className="academic-icon-badge"
              style={{ background: row.iconBg || '#dbeafe', color: row.iconColor || '#2563eb' }}
            >
              {row.icon}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="academic-label">{row.label}</div>
              <div className="academic-value-row">
                <span className={idx === 1 ? 'academic-value-md' : 'academic-value-lg'} style={{ wordBreak: 'break-word' }}>
                  {row.value}
                </span>
                {row.pillText ? (
                  <span className={row.pillTone === 'trend' ? 'trend-pill-up' : 'status-pill-active'}>
                    {row.pillText}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Shared 4-Column Admin-style KPI Grid.
 */
export function RoleKpiGrid({ items = [] }) {
  return (
    <div className="kpi-mockup-grid">
      {items.map((item, idx) => (
        <div
          key={idx}
          className="kpi-mockup-card"
          onClick={item.onClick}
          style={{
            cursor: item.onClick ? 'pointer' : 'default',
            '--kpi-wave': item.waveColor || 'rgba(37, 99, 235, 0.1)',
          }}
        >
          <div
            className="kpi-mockup-icon"
            style={{
              background: item.iconGradient || 'linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)',
              boxShadow: item.iconShadow || '0 4px 12px rgba(37,99,235,0.28)',
            }}
          >
            {item.icon}
          </div>
          <div className="kpi-mockup-info">
            <div className="kpi-mockup-label">{item.label}</div>
            <div className="kpi-mockup-value-row">
              <span className="kpi-mockup-value">{item.value}</span>
              {item.badge ? (
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: item.badgeColor || '#16a34a' }}>
                  {item.badge}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Shared 4x2 Quick Access Tile Grid matching Admin Dashboard.
 */
export function RoleQuickAccessCard({ title = 'Quick Access', headerIcon, actionLabel, onAction, tiles = [] }) {
  return (
    <div className="mockup-panel-card" id="quick-access-section">
      <div className="mockup-panel-header">
        <h3 className="mockup-panel-title">
          {headerIcon}
          {title}
        </h3>
        {actionLabel && onAction ? (
          <button type="button" className="mockup-view-all" onClick={onAction}>
            {actionLabel} <ArrowRight size={14} />
          </button>
        ) : null}
      </div>
      <div className="quick-access-4x2">
        {tiles.map((tile, idx) => (
          <button
            key={idx}
            type="button"
            className="quick-tile-btn"
            onClick={tile.onClick}
          >
            <div className="quick-tile-icon" style={{ background: tile.bg || '#dbeafe', color: tile.color || '#2563eb' }}>
              {tile.icon}
            </div>
            <span className="quick-tile-label">{tile.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
