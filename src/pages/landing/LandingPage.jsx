import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { submitDemoRequest } from '../../api';
import {
  GraduationCap,
  Crown,
  Settings,
  Landmark,
  Users,
  User,
  UserCheck,
  Bus,
  BookOpen,
  IndianRupee,
  Home,
  ShieldCheck,
  Briefcase,
  Cloud,
  ArrowRight,
  ChevronDown,
  LayoutDashboard,
  Shield,
  Zap,
  CheckCircle2,
  Menu,
  X,
  FileText,
  Play,
  Award,
  Clock,
  Calendar,
  BarChart3,
  MessageSquare,
  Lock,
  Sun,
  Moon,
  Sparkles,
  Check,
  Building2,
  Phone,
  Mail
} from 'lucide-react';
import './LandingPage.css';

const KEY_FEATURES = [
  { id: 'students', title: 'Student Management', path: '/admin/students', role: 'Admin', bg: '#E0F2FE' },
  { id: 'staff', title: 'Staff Management', path: '/admin/staff', role: 'Admin', bg: '#E0E7FF' },
  { id: 'attendance', title: 'Attendance Management', path: '/admin/attendance', role: 'Admin', bg: '#FEF3C7' },
  { id: 'fees', title: 'Fee Management', path: '/admin/fees', role: 'Accounts', bg: '#FEF3C7' },
  { id: 'exams', title: 'Examination & Results', path: '/admin/exams', role: 'Admin', bg: '#FEF3C7' },
  { id: 'timetable', title: 'Timetable Management', path: '/admin/timetable', role: 'Admin', bg: '#E0F2FE' },
  { id: 'library', title: 'Library Management', path: '/librarian/dashboard', role: 'Librarian', bg: '#FCE7F3' },
  { id: 'transport', title: 'Transport Management', path: '/driver-incharge/dashboard', role: 'DriverIncharge', bg: '#FEF3C7' },
  { id: 'hostel', title: 'Hostel Management', path: '/hostel/dashboard', role: 'Hostel', bg: '#DCFCE7' },
  { id: 'placement', title: 'Placement Management', path: '/placement/dashboard', role: 'Placement', bg: '#DBEAFE' },
  { id: 'parent', title: 'Parent Portal', path: '/parent/dashboard', role: 'Parent', bg: '#E0E7FF' },
  { id: 'visitor', title: 'Visitor Management', path: '/watchman/dashboard', role: 'Watchman', bg: '#DBEAFE' }
];

function FeatureFilledIcon({ id }) {
  switch (id) {
    case 'students':
      return (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
          <path d="M12 3L1 8.5L12 14L21 9.5V16H23V8.5L12 3Z" fill="#1D4ED8" />
          <path d="M5 12.2V16.8C5 18.6 8.1 20 12 20C15.9 20 19 18.6 19 16.8V12.2L12 15.7L5 12.2Z" fill="#2563EB" />
        </svg>
      );
    case 'staff':
      return (
        <svg width="25" height="25" viewBox="0 0 24 24" fill="none">
          <circle cx="11" cy="7.5" r="3.8" fill="#1D4ED8" />
          <path d="M4.5 19.5C4.5 15.9 7.4 13.5 11 13.5C14.6 13.5 17.5 15.9 17.5 19.5H4.5Z" fill="#2563EB" />
          <path d="M10.2 13.6L11 17.5L11.8 13.6H10.2Z" fill="#DBEAFE" />
          <circle cx="17.8" cy="10.2" r="2.1" fill="#1E40AF" />
          <path d="M16.2 18.5C16.7 16.4 18.2 14.5 20.5 14.5C21.2 14.5 21.8 14.7 22 15V18.5H16.2Z" fill="#3B82F6" />
        </svg>
      );
    case 'attendance':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="4.5" width="18" height="16.5" rx="3" fill="#B45309" />
          <rect x="3" y="4.5" width="18" height="4.8" rx="2" fill="#92400E" />
          <rect x="7" y="2.2" width="2" height="4" rx="1" fill="#78350F" />
          <rect x="15" y="2.2" width="2" height="4" rx="1" fill="#78350F" />
          <rect x="6" y="11.5" width="2.5" height="2.3" rx="0.6" fill="#FEF3C7" />
          <rect x="10.7" y="11.5" width="2.5" height="2.3" rx="0.6" fill="#FEF3C7" />
          <rect x="15.5" y="11.5" width="2.5" height="2.3" rx="0.6" fill="#FEF3C7" />
          <rect x="6" y="15.7" width="2.5" height="2.3" rx="0.6" fill="#FEF3C7" />
          <rect x="10.7" y="15.7" width="2.5" height="2.3" rx="0.6" fill="#FEF3C7" />
          <rect x="15.5" y="15.7" width="2.5" height="2.3" rx="0.6" fill="#F59E0B" />
        </svg>
      );
    case 'fees':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path
            d="M7 4H17V6.2H13.4C14.2 6.8 14.7 7.6 14.9 8.5H17V10.6H14.9C14.5 13 12.6 14.6 9.8 14.8L15.6 20.5H12.5L6.8 14.8V12.8H9.2C11.1 12.8 12.2 12 12.5 10.6H7V8.5H12.4C12 7.2 11 6.2 9.2 6.2H7V4Z"
            fill="#D97706"
          />
        </svg>
      );
    case 'exams':
      return (
        <svg width="25" height="25" viewBox="0 0 24 24" fill="none">
          <path d="M6.5 4H17.5V10.2C17.5 13.3 15.1 15.7 12 15.7C8.9 15.7 6.5 13.3 6.5 10.2V4Z" fill="#D97706" />
          <path d="M6.5 5.5H3.5C3.5 8.5 4.8 10.5 6.5 11" stroke="#B45309" strokeWidth="2" strokeLinecap="round" />
          <path d="M17.5 5.5H20.5C20.5 8.5 19.2 10.5 17.5 11" stroke="#B45309" strokeWidth="2" strokeLinecap="round" />
          <rect x="10.6" y="15" width="2.8" height="3.5" fill="#B45309" />
          <rect x="8" y="18.2" width="8" height="2.4" rx="1" fill="#92400E" />
          <circle cx="12" cy="9.2" r="2.2" fill="#FEF3C7" />
        </svg>
      );
    case 'timetable':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="4.5" width="18" height="16.5" rx="3" fill="#0284C7" />
          <rect x="3" y="4.5" width="18" height="4.8" rx="2" fill="#0369A1" />
          <rect x="7" y="2.2" width="2" height="4" rx="1" fill="#0C4A6E" />
          <rect x="15" y="2.2" width="2" height="4" rx="1" fill="#0C4A6E" />
          <circle cx="12" cy="14.7" r="4.2" fill="#E0F2FE" />
          <path d="M12 12.5V14.8L13.6 15.8" stroke="#0369A1" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'library':
      return (
        <svg width="25" height="25" viewBox="0 0 24 24" fill="none">
          <path d="M2.5 5.5C2.5 4.7 3.2 4 4 4H10.5C11.3 4 12 4.7 12 5.5V19.5C11 18.7 9.5 18.2 7.5 18.2H4C3.2 18.2 2.5 17.5 2.5 16.7V5.5Z" fill="#9D174D" />
          <path d="M21.5 5.5C21.5 4.7 20.8 4 20 4H13.5C12.7 4 12 4.7 12 5.5V19.5C13 18.7 14.5 18.2 16.5 18.2H20C20.8 18.2 21.5 17.5 21.5 16.7V5.5Z" fill="#BE185D" />
          <path d="M5 8H9.5M5 11H9.5M14.5 8H19M14.5 11H19" stroke="#FCE7F3" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'transport':
      return (
        <svg width="25" height="25" viewBox="0 0 24 24" fill="none">
          <rect x="4" y="4" width="16" height="14" rx="3.5" fill="#D97706" />
          <rect x="6" y="6.5" width="12" height="5.5" rx="1.2" fill="#FEF3C7" />
          <circle cx="7.5" cy="14.8" r="1.3" fill="#FFFBEB" />
          <circle cx="16.5" cy="14.8" r="1.3" fill="#FFFBEB" />
          <rect x="5.5" y="18" width="2.8" height="2.5" rx="1" fill="#78350F" />
          <rect x="15.7" y="18" width="2.8" height="2.5" rx="1" fill="#78350F" />
        </svg>
      );
    case 'hostel':
      return (
        <svg width="25" height="25" viewBox="0 0 24 24" fill="none">
          <path d="M3 6.5C3 5.7 3.7 5 4.5 5C5.3 5 6 5.7 6 6.5V13H20C20.6 13 21 13.4 21 14V19H18.5V16.8H5.5V19H3V6.5Z" fill="#059669" />
          <rect x="7" y="8.2" width="4.2" height="3.8" rx="1.2" fill="#10B981" />
          <path d="M12 9H18.2C19.7 9 21 10.2 21 11.7V12.5H12V9Z" fill="#10B981" />
        </svg>
      );
    case 'placement':
      return (
        <svg width="25" height="25" viewBox="0 0 24 24" fill="none">
          <path d="M9 4.5C9 3.7 9.7 3 10.5 3H13.5C14.3 3 15 3.7 15 4.5V6.5H9V4.5Z" stroke="#1E40AF" strokeWidth="2" />
          <rect x="3" y="6.5" width="18" height="13.5" rx="2.8" fill="#1D4ED8" />
          <path d="M3 11.5H21" stroke="#DBEAFE" strokeWidth="1.4" />
          <rect x="10.4" y="10.2" width="3.2" height="3" rx="0.8" fill="#EFF6FF" />
        </svg>
      );
    case 'parent':
      return (
        <svg width="25" height="25" viewBox="0 0 24 24" fill="none">
          <circle cx="9.2" cy="7.5" r="3.4" fill="#1D4ED8" />
          <path d="M3.5 19.2C3.5 15.8 6 13.6 9.2 13.6C12.4 13.6 14.9 15.8 14.9 19.2H3.5Z" fill="#2563EB" />
          <circle cx="17.2" cy="10.8" r="2.4" fill="#1E40AF" />
          <path d="M14 19.2C14 16.9 15.4 15.2 17.4 15.2C19.4 15.2 20.8 16.9 20.8 19.2H14Z" fill="#3B82F6" />
        </svg>
      );
    case 'visitor':
    default:
      return (
        <svg width="25" height="25" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 2.5L19.5 5.5V11.8C19.5 16.4 16.3 20.3 12 21.8C7.7 20.3 4.5 16.4 4.5 11.8V5.5L12 2.5Z"
            fill="#1D4ED8"
          />
          <path
            d="M8.8 12.2L11.1 14.5L15.6 9.8"
            stroke="#FFFFFF"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

const ECOSYSTEM_ROLES_ROW1 = [
  { label: 'Super Admin', loginRole: 'Super Admin', ring: '#F5C542', spritePos: '4.9% 26.9%' },
  { label: 'College Admin', loginRole: 'Admin', ring: '#60A5FA', spritePos: '22.8% 26.9%' },
  { label: 'Principal', loginRole: 'Principal', ring: '#60A5FA', spritePos: '40.9% 26.9%' },
  { label: 'HOD', loginRole: 'HOD', ring: '#60A5FA', spritePos: '58.9% 26.9%' },
  { label: 'Staff', loginRole: 'Staff', ring: '#60A5FA', spritePos: '77.0% 26.9%' },
  { label: 'Student', loginRole: 'Student', ring: '#60A5FA', spritePos: '95.0% 26.9%' }
];

const ECOSYSTEM_ROLES_ROW2 = [
  { label: 'Parent', loginRole: 'Parent', ring: '#60A5FA', spritePos: '13.9% 75.7%' },
  { label: 'Accounts', loginRole: 'Accounts', ring: '#60A5FA', spritePos: '31.9% 75.7%' },
  { label: 'Librarian', loginRole: 'Librarian', ring: '#60A5FA', spritePos: '50.0% 75.7%' },
  { label: 'Transport Incharge', loginRole: 'DriverIncharge', ring: '#60A5FA', spritePos: '68.1% 75.7%' },
  { label: 'Watchman', loginRole: 'Watchman', ring: '#60A5FA', spritePos: '86.1% 75.7%' }
];

const POWERFUL_BENEFITS = [
  { title: 'Save Time', icon: Clock },
  { title: 'Reduce Manual Work', icon: Settings },
  { title: 'Easy Communication', icon: MessageSquare },
  { title: 'Centralized Management', icon: ShieldCheck },
  { title: 'Real-Time Updates', icon: Zap },
  { title: 'Access Anywhere', icon: Cloud }
];

const ATTENDANCE_BARS = [
  { month: 'Jan', h: 42 },
  { month: 'Feb', h: 52 },
  { month: 'Mar', h: 48 },
  { month: 'Apr', h: 58 },
  { month: 'May', h: 66 },
  { month: 'Jun', h: 74 }
];

const LandingPage = () => {
  const navigate = useNavigate();
  const [activeNav, setActiveNav] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showModulesDropdown, setShowModulesDropdown] = useState(false);
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [legalModal, setLegalModal] = useState(null);
  const [darkToggle, setDarkToggle] = useState(true);
  const [demoSubmitted, setDemoSubmitted] = useState(false);

  const modulesRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (modulesRef.current && !modulesRef.current.contains(e.target)) {
        setShowModulesDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const scrollToSection = (id) => {
    setActiveNav(id);
    setMobileMenuOpen(false);
    setShowModulesDropdown(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleRoleLogin = (roleName) => {
    navigate(`/login?role=${encodeURIComponent(roleName)}`);
  };

  const handleFeatureOpen = (feat) => {
    setShowModulesDropdown(false);
    const hasToken = Boolean(sessionStorage.getItem('token') || localStorage.getItem('token'));
    if (hasToken && feat.path) {
      navigate(feat.path);
    } else {
      navigate(`/login?role=${encodeURIComponent(feat.role || 'Admin')}`);
    }
  };

  return (
    <div className={`lp-root ${darkToggle ? '' : 'lp-light-accent'}`}>
      {/* ── 1. TOP NAVIGATION BAR ──────────────────────────────────── */}
      <header className="lp-navbar">
        <div className="lp-container lp-nav-inner">
          <div className="lp-brand" onClick={() => scrollToSection('home')}>
            <div className="lp-brand-cap">
              <GraduationCap size={26} color="#F5C542" strokeWidth={2.2} />
            </div>
            <span className="lp-brand-name">College ERP</span>
          </div>

          <nav className="lp-nav-links">
            <button
              type="button"
              className={`lp-nav-link ${activeNav === 'home' ? 'active' : ''}`}
              onClick={() => scrollToSection('home')}
            >
              Home
            </button>
            <button
              type="button"
              className={`lp-nav-link ${activeNav === 'features' ? 'active' : ''}`}
              onClick={() => scrollToSection('features')}
            >
              Features
            </button>
            <div className="lp-nav-dropdown-wrap" ref={modulesRef}>
              <button
                type="button"
                className={`lp-nav-link ${activeNav === 'roles' ? 'active' : ''}`}
                onClick={() => setShowModulesDropdown((prev) => !prev)}
              >
                <span>Modules</span>
                <ChevronDown size={14} />
              </button>
              {showModulesDropdown && (
                <div className="lp-modules-popover">
                  {KEY_FEATURES.map((f) => {
                    const IconComp = f.icon;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        className="lp-popover-item"
                        onClick={() => handleFeatureOpen(f)}
                      >
                        {IconComp && <IconComp size={15} color={f.color} />}
                        <span>{f.title}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <button
              type="button"
              className={`lp-nav-link ${activeNav === 'benefits' ? 'active' : ''}`}
              onClick={() => scrollToSection('benefits')}
            >
              Benefits
            </button>
            <button
              type="button"
              className={`lp-nav-link ${activeNav === 'contact' ? 'active' : ''}`}
              onClick={() => setShowContactModal(true)}
            >
              Contact
            </button>
          </nav>

          <div className="lp-nav-actions">
            <button
              type="button"
              className="lp-btn-login"
              onClick={() => navigate('/login')}
            >
              Login
            </button>
            <button
              type="button"
              className="lp-btn-gold"
              onClick={() => navigate('/register')}
            >
              <span>Get Started</span>
              <ArrowRight size={15} />
            </button>
            <button
              type="button"
              className="lp-mobile-menu-btn"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lp-mobile-drawer">
            <button type="button" onClick={() => scrollToSection('home')}>Home</button>
            <button type="button" onClick={() => scrollToSection('about')}>About</button>
            <button type="button" onClick={() => scrollToSection('features')}>Features</button>
            <button type="button" onClick={() => scrollToSection('roles')}>Who Can Access</button>
            <button type="button" onClick={() => scrollToSection('benefits')}>Benefits</button>
            <button type="button" onClick={() => { setMobileMenuOpen(false); setShowContactModal(true); }}>Contact</button>
            <div className="lp-mobile-drawer-btns">
              <button type="button" className="lp-btn-login" onClick={() => navigate('/login')}>Login</button>
              <button type="button" className="lp-btn-gold" onClick={() => navigate('/register')}>Get Started &rarr;</button>
            </div>
          </div>
        )}
      </header>

      {/* ── 2. HERO SECTION (DEEP NAVY + CURVED CREAM WAVE) ────────── */}
      <section className="lp-hero" id="home">
        <img
          src="/hero_banner_art.jpg?v=2"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = '/college_campus_hero.jpg';
          }}
          alt="Student and College Campus Building"
          className="lp-hero-bg-art"
        />
        <div className="lp-hero-scrim" aria-hidden="true" />
        <div className="lp-hero-glow" />
        <div className="lp-container lp-hero-grid">
          <div className="lp-hero-left">
            <h1 className="lp-hero-title">
              Smart College<br />
              Management<br />
              <span className="lp-gold-text">Starts Here</span>
            </h1>
            <p className="lp-hero-subtitle">
              Manage your entire college with one powerful platform. Simplify academics,
              administration, fees, attendance and campus operations.
            </p>
            <div className="lp-hero-cta-row">
              <button
                type="button"
                className="lp-btn-gold lp-btn-lg"
                onClick={() => navigate('/register')}
              >
                <span>Get Started</span>
                <ArrowRight size={16} />
              </button>
              <button
                type="button"
                className="lp-btn-demo lp-btn-lg"
                onClick={() => { setDemoSubmitted(false); setShowDemoModal(true); }}
              >
                <span className="lp-play-badge"><Play size={11} fill="currentColor" /></span>
                <span>Watch Demo</span>
              </button>
            </div>
          </div>

          <div className="lp-hero-right">
            <div className="lp-hero-stat-float">
              <div className="lp-float-icon">
                <Users size={18} color="#2563EB" />
              </div>
              <div className="lp-float-meta">
                <span className="lp-float-label">Ecosystem Portals</span>
                <div className="lp-float-val-row">
                  <strong>15 Roles</strong>
                  <span className="lp-float-up">Web + App</span>
                </div>
              </div>
              <div className="lp-float-bars">
                <span style={{ height: '42%' }} />
                <span style={{ height: '65%' }} />
                <span style={{ height: '55%' }} />
                <span style={{ height: '90%' }} />
              </div>
            </div>
          </div>
        </div>

        {/* Curved Cream Wave Bottom */}
        <div className="lp-hero-wave" aria-hidden="true">
          <svg viewBox="0 0 1440 120" preserveAspectRatio="none">
            <path
              d="M0,38 C280,105 560,112 880,68 C1140,32 1310,12 1440,34 L1440,120 L0,120 Z"
              fill="#F5C542"
              opacity="0.18"
            />
            <path
              d="M0,48 C290,115 580,116 900,72 C1150,38 1320,24 1440,46 L1440,120 L0,120 Z"
              fill="#FCF8EE"
            />
          </svg>
        </div>
      </section>

      {/* ── 3. ABOUT COLLEGE ERP (WARM CREAM SECTION) ──────────────── */}
      <section className="lp-cream-section lp-about-section" id="about">
        <div className="lp-container lp-about-grid">
          <div className="lp-about-visual">
            <div className="lp-about-illustration">
              <img
                src="/about_campus_bus.jpg?v=2"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/college_campus_hero.jpg';
                }}
                alt="Complete Campus Management Building and College Bus"
                className="lp-about-art-img"
              />
            </div>
          </div>

          <div className="lp-about-content">
            <div className="lp-eyebrow">
              <span className="lp-eyebrow-line" />
              <span>About College ERP</span>
            </div>
            <h2 className="lp-section-title-dark">
              A Complete Campus<br />Management Solution
            </h2>
            <p className="lp-about-desc">
              College ERP is a smart and easy-to-use platform that helps colleges manage
              students, staff, academics and operations in one place.
            </p>
            <ul className="lp-about-checks">
              <li>
                <span className="lp-check-circle"><Check size={12} strokeWidth={3} /></span>
                <span>Automate daily work</span>
              </li>
              <li>
                <span className="lp-check-circle"><Check size={12} strokeWidth={3} /></span>
                <span>Improve communication</span>
              </li>
              <li>
                <span className="lp-check-circle"><Check size={12} strokeWidth={3} /></span>
                <span>Focus more on education</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* ── 4. KEY FEATURES — EVERYTHING YOU NEED ──────────────────── */}
      <section className="lp-cream-section lp-features-section" id="features">
        <div className="lp-container">
          <div className="lp-center-head">
            <div className="lp-eyebrow lp-eyebrow-center">
              <span className="lp-eyebrow-line" />
              <span>Our Key Features</span>
            </div>
            <h2 className="lp-section-title-dark">Everything You Need</h2>
          </div>

          <div className="lp-features-grid">
            {KEY_FEATURES.map((feat) => (
              <button
                key={feat.id}
                type="button"
                className="lp-feature-card"
                onClick={() => handleFeatureOpen(feat)}
                title={`Open ${feat.title}`}
              >
                <div
                  className="lp-feature-icon-box"
                  style={{ backgroundColor: feat.bg }}
                >
                  <FeatureFilledIcon id={feat.id} />
                </div>
                <h3>{feat.title}</h3>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── 5. WHO CAN ACCESS? (DARK NAVY ECOSYSTEM BANNER) ────────── */}
      <section className="lp-cream-section lp-roles-wrap" id="roles">
        <div className="lp-container">
          <div className="lp-roles-banner">
            <div className="lp-roles-left">
              <div className="lp-roles-heading-row">
                <span className="lp-gold-vbar" />
                <h2>Who Can Access?</h2>
              </div>
              <p>A platform for everyone in your college ecosystem.</p>
              <button
                type="button"
                className="lp-btn-gold"
                onClick={() => navigate('/login')}
              >
                <span>Explore Roles</span>
                <ArrowRight size={15} />
              </button>
            </div>

            <div className="lp-roles-right">
              <div className="lp-roles-row lp-roles-row-6">
                {ECOSYSTEM_ROLES_ROW1.map((role) => (
                  <button
                    key={role.label}
                    type="button"
                    className="lp-role-avatar-btn"
                    onClick={() => handleRoleLogin(role.loginRole)}
                    title={`Sign in as ${role.label}`}
                  >
                    <div
                      className="lp-role-avatar-circle"
                      style={{
                        backgroundImage: "url('/role_avatars_pack.jpg?v=1')",
                        backgroundSize: '735% auto',
                        backgroundPosition: role.spritePos,
                        borderColor: role.ring
                      }}
                    />
                    <span>{role.label}</span>
                  </button>
                ))}
              </div>

              <div className="lp-roles-row lp-roles-row-5">
                {ECOSYSTEM_ROLES_ROW2.map((role) => (
                  <button
                    key={role.label}
                    type="button"
                    className="lp-role-avatar-btn"
                    onClick={() => handleRoleLogin(role.loginRole)}
                    title={`Sign in as ${role.label}`}
                  >
                    <div
                      className="lp-role-avatar-circle"
                      style={{
                        backgroundImage: "url('/role_avatars_pack.jpg?v=1')",
                        backgroundSize: '735% auto',
                        backgroundPosition: role.spritePos,
                        borderColor: role.ring
                      }}
                    />
                    <span>{role.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 6. ONE PLATFORM. MULTIPLE COLLEGES. ────────────────────── */}
      <section className="lp-cream-section lp-multitenant-section">
        <div className="lp-container lp-multitenant-grid">
          <div className="lp-multitenant-visual">
            <img
              src="/multitenant_cloud.jpg?v=2"
              alt="Multi-Tenant Secure Cloud Platform"
              className="lp-multitenant-art-img"
            />
          </div>

          <div className="lp-multitenant-content">
            <div className="lp-shield-row">
              <div className="lp-gold-shield-badge" aria-hidden="true">
                <svg width="46" height="50" viewBox="0 0 46 50" fill="none">
                  <defs>
                    <linearGradient id="lpShieldGrad" x1="0" y1="0" x2="46" y2="50" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#FFE17D" />
                      <stop offset="50%" stopColor="#F5C542" />
                      <stop offset="100%" stopColor="#D97706" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M23 2L42 9.5V23.5C42 35.6 33.9 44.7 23 48C12.1 44.7 4 35.6 4 23.5V9.5L23 2Z"
                    fill="url(#lpShieldGrad)"
                    stroke="#FFF3C4"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M15.5 24.5L20.5 29.5L31 19"
                    stroke="#0B132B"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div>
                <h2 className="lp-section-title-dark">One Platform. Multiple Colleges.</h2>
                <p>
                  Let multiple colleges use the same software while keeping their data
                  separate and secure.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 7. DASHBOARD PREVIEW & POWERFUL BENEFITS (DARK NAVY) ───── */}
      <section className="lp-dark-showcase" id="benefits">
        <div className="lp-showcase-top-wave" aria-hidden="true">
          <svg viewBox="0 0 1440 90" preserveAspectRatio="none">
            <path
              d="M0,0 L1440,0 L1440,18 C1180,68 780,10 380,62 C180,88 70,82 0,58 Z"
              fill="#FCF8EE"
            />
          </svg>
        </div>
        <div className="lp-cloud-beam" aria-hidden="true" />

        <div className="lp-container lp-showcase-grid">
          {/* Left: Embedded Dashboard Mockup Matching Screenshot */}
          <div className="lp-dash-preview-card">
            <div className="lp-dash-sidebar">
              <div className="lp-dash-sb-brand">
                <GraduationCap size={16} color="#F5C542" />
                <span>College ERP</span>
              </div>
              <div className="lp-dash-sb-item active">
                <LayoutDashboard size={13} />
                <span>Dashboard</span>
              </div>
              <div className="lp-dash-sb-item">
                <Users size={13} />
                <span>Students</span>
              </div>
              <div className="lp-dash-sb-item">
                <Calendar size={13} />
                <span>Attendance</span>
              </div>
              <div className="lp-dash-sb-item">
                <IndianRupee size={13} />
                <span>Fees</span>
              </div>
              <div className="lp-dash-sb-item">
                <BarChart3 size={13} />
                <span>Reports</span>
              </div>
              <div className="lp-dash-sb-item">
                <Settings size={13} />
                <span>Settings</span>
              </div>
            </div>

            <div className="lp-dash-main">
              <div className="lp-dash-main-top">
                <strong>Dashboard</strong>
                <span className="lp-dash-pill">Last 6 Months ▾</span>
              </div>

              <div className="lp-dash-kpis">
                <div className="lp-dash-kpi">
                  <div className="lp-dash-kpi-ico" style={{ background: '#DBEAFE', color: '#2563EB' }}>
                    <Users size={14} />
                  </div>
                  <div>
                    <small>Role Portals</small>
                    <strong>15 Roles</strong>
                  </div>
                </div>
                <div className="lp-dash-kpi">
                  <div className="lp-dash-kpi-ico" style={{ background: '#FEF3C7', color: '#D97706' }}>
                    <UserCheck size={14} />
                  </div>
                  <div>
                    <small>API Modules</small>
                    <strong>55+ Routes</strong>
                  </div>
                </div>
                <div className="lp-dash-kpi">
                  <div className="lp-dash-kpi-ico" style={{ background: '#CCFBF1', color: '#0D9488' }}>
                    <CheckCircle2 size={14} />
                  </div>
                  <div>
                    <small>Tenant Isolation</small>
                    <strong>100%</strong>
                  </div>
                </div>
              </div>

              <div className="lp-dash-charts-row">
                <div className="lp-dash-chart-box">
                  <span className="lp-dash-chart-title">Attendance &amp; Academic Sync</span>
                  <div className="lp-dash-bars">
                    {ATTENDANCE_BARS.map((b) => (
                      <div key={b.month} className="lp-dash-bar-col">
                        <div className="lp-dash-bar-fill" style={{ height: `${b.h}%` }} />
                        <small>{b.month}</small>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lp-dash-donut-box">
                  <span className="lp-dash-chart-title">Platform Uptime</span>
                  <div className="lp-dash-donut">
                    <div className="lp-dash-donut-inner">
                      <strong>Sync</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Powerful Benefits 3x2 Cards */}
          <div className="lp-benefits-right">
            <div className="lp-eyebrow lp-eyebrow-dark">
              <span className="lp-eyebrow-line" />
              <span>Powerful Benefits</span>
            </div>
            <div className="lp-benefits-grid">
              {POWERFUL_BENEFITS.map((b) => {
                const IconComp = b.icon;
                return (
                  <div key={b.title} className="lp-benefit-card">
                    <div className="lp-benefit-icon">
                      <IconComp size={20} color="#F5C542" />
                    </div>
                    <span>{b.title}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── 8. CTA BANNER ──────────────────────────────────────────── */}
        <div className="lp-container lp-cta-wrap">
          <div className="lp-cta-banner">
            <div className="lp-cta-left">
              <div className="lp-cta-cap">
                <GraduationCap size={28} color="#F5C542" />
              </div>
              <div>
                <h3>Ready to Transform Your College?</h3>
                <p>Join the smart campus management revolution today.</p>
              </div>
            </div>
            <div className="lp-cta-actions">
              <button
                type="button"
                className="lp-btn-gold"
                onClick={() => navigate('/register')}
              >
                <span>Get Started</span>
                <ArrowRight size={15} />
              </button>
              <button
                type="button"
                className="lp-btn-demo"
                onClick={() => { setDemoSubmitted(false); setShowDemoModal(true); }}
              >
                Book a Demo
              </button>
            </div>
            <svg
              className="lp-cta-campus-wm"
              viewBox="0 0 220 96"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M20 88H200M34 88V44H74V88M146 88V44H186V88M74 88V34L110 14L146 34V88M86 38H134M86 44V88M98 44V88M110 44V88M122 44V88M134 44V88M44 54H54V64H44V54ZM58 54H68V64H58V54ZM152 54H162V64H152V54ZM166 54H176V64H166V54ZM102 68H118V88H102V68Z"
                stroke="#F5C542"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        {/* ── 9. FOOTER ──────────────────────────────────────────────── */}
        <footer className="lp-footer" id="contact">
          <div className="lp-container lp-footer-top">
            <div className="lp-brand" onClick={() => scrollToSection('home')}>
              <div className="lp-brand-cap">
                <GraduationCap size={20} color="#F5C542" strokeWidth={2.4} />
              </div>
              <span className="lp-brand-name">College ERP</span>
            </div>

            <div className="lp-footer-links">
              <button type="button" onClick={() => scrollToSection('about')}>About</button>
              <button type="button" onClick={() => scrollToSection('features')}>Features</button>
              <button type="button" onClick={() => scrollToSection('roles')}>Modules</button>
              <button type="button" onClick={() => setShowContactModal(true)}>Contact</button>
              <button type="button" onClick={() => setLegalModal('privacy')}>Privacy Policy</button>
              <button type="button" onClick={() => setLegalModal('terms')}>Terms &amp; Conditions</button>
            </div>

            <div className="lp-footer-socials">
              <a href="#home" aria-label="Facebook">f</a>
              <a href="#home" aria-label="YouTube">▶</a>
              <a href="#home" aria-label="LinkedIn">in</a>
              <a href="#home" aria-label="X">𝕏</a>
            </div>
          </div>
          <div className="lp-footer-tagline">Smarter Campus. Brighter Future.</div>
        </footer>
      </section>

      {/* ── DEMO / BOOK A DEMO MODAL ──────────────────────────────── */}
      {showDemoModal && (
        <div className="lp-modal-backdrop" onClick={() => setShowDemoModal(false)}>
          <div className="lp-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="lp-modal-hd">
              <div>
                <h3>Interactive Platform Demo</h3>
                <p>Experience College ERP or schedule a guided walkthrough.</p>
              </div>
              <button type="button" onClick={() => setShowDemoModal(false)}><X size={20} /></button>
            </div>
            {demoSubmitted ? (
              <div className="lp-modal-success">
                <CheckCircle2 size={36} color="#10B981" />
                <h4>Demo Request Confirmed!</h4>
                <p>Our onboarding team will reach out with live credentials and a walkthrough.</p>
                <button type="button" className="lp-btn-gold" onClick={() => navigate('/login')}>
                  Try Portal Login Now &rarr;
                </button>
              </div>
            ) : (
              <form
                className="lp-modal-form"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const form = e.target;
                  const inputs = form.querySelectorAll('input');
                  const institutionName = inputs[0]?.value?.trim();
                  const contactPerson = inputs[1]?.value?.trim();
                  const email = inputs[2]?.value?.trim();
                  const mobile = (inputs[3]?.value || '').replace(/\D/g, '');
                  const preferredDemoDate = inputs[4]?.value?.trim() || '';
                  if (!/^[6-9]\d{9}$/.test(mobile)) {
                    alert('Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9.');
                    return;
                  }
                  try {
                    const res = await submitDemoRequest({ institutionName, contactPerson, email, mobile, preferredDemoDate });
                    if (res?.data?.success) {
                      setDemoSubmitted(true);
                    } else {
                      alert(res?.data?.message || 'Failed to submit demo request.');
                    }
                  } catch (err) {
                    alert(err?.response?.data?.message || 'Failed to submit demo request.');
                  }
                }}
              >
                <input type="text" required placeholder="College / Institution Name" />
                <input type="text" required placeholder="Contact Person Name" />
                <input type="email" required placeholder="Official Email Address" />
                <input
                  type="tel"
                  required
                  maxLength={10}
                  inputMode="numeric"
                  pattern="[6-9][0-9]{9}"
                  title="Enter a valid 10-digit mobile number starting with 6, 7, 8, or 9"
                  onInput={(e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10); }}
                  placeholder="Contact Number (10 digits, starts with 6-9)"
                />
                <input type="date" placeholder="Preferred Demo Date" title="Preferred Demo Date" />
                <div className="lp-modal-ft">
                  <button type="button" className="lp-btn-login" onClick={() => setShowDemoModal(false)}>Cancel</button>
                  <button type="submit" className="lp-btn-gold">Request Live Demo &rarr;</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ── CONTACT MODAL ─────────────────────────────────────────── */}
      {showContactModal && (
        <div className="lp-modal-backdrop" onClick={() => setShowContactModal(false)}>
          <div className="lp-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="lp-modal-hd">
              <div>
                <h3>Contact College ERP</h3>
                <p>Reach our institutional onboarding &amp; support desk.</p>
              </div>
              <button type="button" onClick={() => setShowContactModal(false)}><X size={20} /></button>
            </div>
            <div className="lp-contact-info">
              <div><Mail size={16} color="#F5C542" /> <span>support@collegeerp.edu</span></div>
              <div><Phone size={16} color="#F5C542" /> <span>+91 98765 43210</span></div>
            </div>
            <div className="lp-modal-ft">
              <button type="button" className="lp-btn-login" onClick={() => setShowContactModal(false)}>Close</button>
              <button type="button" className="lp-btn-gold" onClick={() => { setShowContactModal(false); navigate('/register'); }}>
                Register College &rarr;
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── LEGAL MODAL ───────────────────────────────────────────── */}
      {legalModal && (
        <div className="lp-modal-backdrop" onClick={() => setLegalModal(null)}>
          <div className="lp-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="lp-modal-hd">
              <div>
                <h3>{legalModal === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}</h3>
                <p>College ERP Multi-Tenant SaaS Platform</p>
              </div>
              <button type="button" onClick={() => setLegalModal(null)}><X size={20} /></button>
            </div>
            <p style={{ fontSize: '0.86rem', color: '#cbd5e1', lineHeight: 1.6, margin: '0 0 14px' }}>
              {legalModal === 'privacy'
                ? 'All institutional records, student profiles, fee ledgers, and attendance logs are strictly isolated per college tenantId/collegeId with JWT authentication and role-based access control.'
                : 'Access to web and mobile portals is governed by your institution administrator and Super Admin subscription status. Unauthorized role escalation or cross-tenant access is prohibited.'}
            </p>
            <div className="lp-modal-ft">
              <button type="button" className="lp-btn-gold" onClick={() => setLegalModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LandingPage;
