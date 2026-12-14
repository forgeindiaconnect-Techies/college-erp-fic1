import React, { useState, useContext } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { SettingsContext } from '../../App';
import { 
  X, Home, LayoutDashboard, Building2, GraduationCap, Users, Heart, BookOpen, 
  Calendar, CalendarCheck, FileSpreadsheet, BookOpenCheck, Inbox, FileBarChart, 
  ClipboardList, Megaphone, ShieldCheck, Shield, Settings, ChevronRight, ChevronDown, 
  Wallet, Activity, PieChart, LogOut, Library, Bus, Building, Briefcase, Bot, Layers, Clock, Award, Network,
  CreditCard, ScanLine, Package, UserCheck
} from 'lucide-react';
import '../../components/layout/Sidebar.css';

const Sidebar = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [expandedGroups, setExpandedGroups] = useState({});
  const { collegeSettings } = useContext(SettingsContext) || {};

  const toggleGroup = (groupName) => {
    setExpandedGroups(prev => ({ ...prev, [groupName]: !prev[groupName] }));
  };

  const isBusinessReferralActive = location.pathname.startsWith('/admin/business-referral') || location.pathname.startsWith('/admin/business-referrals');
  const isBusinessReferralExpanded = expandedGroups['Business Referral'] !== undefined
    ? expandedGroups['Business Referral']
    : isBusinessReferralActive;

  const adminBusinessReferralItems = [
    { name: 'All Categories', path: '/admin/business-referral', exact: true, icon: <Layers size={16} /> },
    { name: 'Credit Cards', path: '/admin/business-referral/credit-card', icon: <CreditCard size={16} /> },
    { name: 'Insurance', path: '/admin/business-referral/insurance', icon: <ShieldCheck size={16} /> },
    { name: 'Job Openings', path: '/admin/business-referral/job-referral', icon: <Briefcase size={16} /> },
    { name: 'Bank Accounts', path: '/admin/business-referral/account-opening', icon: <Building size={16} /> },
    { name: 'Incentives & Rules', path: '/admin/business-referral/incentives', icon: <Award size={16} /> },
    { name: 'Management Console', path: '/admin/business-referrals', icon: <FileBarChart size={16} /> }
  ];

  const handleLogout = () => {
    sessionStorage.removeItem('admin_session');
    sessionStorage.removeItem('admin_token');
    navigate('/login');
  };

  const menuGroups = [
    {
      name: 'User Management',
      icon: <Users size={20} />,
      items: [
        { name: 'Accounts Officer', path: '/admin/accounts-management', icon: <Wallet size={20} /> },
        { name: 'Principal', path: '/admin/principal-management', icon: <GraduationCap size={20} /> },
        { name: 'Hostel', path: '/admin/hostel-management', icon: <Building size={20} /> },
        { name: 'HODs', path: '/admin/hods', icon: <GraduationCap size={20} /> },
        { name: 'Staff', path: '/admin/staff', icon: <GraduationCap size={20} /> },
        { name: 'Students', path: '/admin/students', icon: <Users size={20} /> },
        { name: 'Parents', path: '/admin/parents', icon: <Heart size={20} /> },
        { name: 'Drivers Management', path: '/admin/drivers', icon: <Bus size={20} /> },
        { name: 'Transport Incharge', path: '/admin/transport-incharge', icon: <UserCheck size={20} /> },
        { name: 'Library', path: '/admin/librarian-management', icon: <Library size={20} /> },
        { name: 'Placement', path: '/admin/placement-management', icon: <Briefcase size={20} /> },
        { name: 'Watchman Management', path: '/admin/watchman-management', icon: <Shield size={20} /> }
      ]
    },
    {
      name: 'Academic',
      icon: <Layers size={20} />,
      items: [
        { name: 'Academic Master', path: '/admin/academic-master', icon: <Settings size={20} /> },
        { name: 'Academic Structure', path: '/admin/academic', icon: <Layers size={20} /> },
        {
          name: 'Student to Section',
          path: '/admin/student-section-allocation',
          icon: <Users size={20} />
        },
        {
          name: 'Faculty to Subject',
          path: '/admin/faculty-allocation',
          icon: <GraduationCap size={20} />
        },
        { name: 'Subjects', path: '/admin/subjects', icon: <BookOpen size={20} /> },
        { name: 'Class Timetable', path: '/admin/timetable', icon: <Calendar size={20} /> },
        { name: 'Student Attendance', path: '/admin/attendance', icon: <CalendarCheck size={20} /> },
        { name: 'Staff Attendance', path: '/admin/employee-attendance', icon: <CalendarCheck size={20} /> },
        { name: 'Exam Timetable', path: '/admin/exams', icon: <FileSpreadsheet size={20} /> },
        { name: 'Student Promotion', path: '/admin/promotion', icon: <GraduationCap size={20} /> },
        { name: 'Results', path: '/admin/marks', icon: <BookOpenCheck size={20} /> },
        { name: 'Assignments', path: '/admin/assignments', icon: <ClipboardList size={20} /> }
      ]
    },
    {
      name: 'Attendance',
      icon: <CalendarCheck size={20} />,
      items: [
        { name: 'Student Attendance', path: '/admin/attendance', icon: <CalendarCheck size={20} /> },
        { name: 'Staff Attendance', path: '/admin/employee-attendance', icon: <CalendarCheck size={20} /> }
      ]
    },
    {
      name: 'Fee Management',
      icon: <Wallet size={20} />,
      items: [
        { name: 'Fee Structure', path: '/admin/fee-structure', icon: <Layers size={20} /> },
        { name: 'Fees & Collections', path: '/admin/fees', icon: <Wallet size={20} /> },
        { name: 'Quota Management', path: '/admin/quota-management', icon: <Award size={20} /> },
        { name: 'Scholarship Management', path: '/admin/scholarship-management', icon: <Award size={20} /> },
        { name: 'Student Welfare', path: '/admin/student-welfare', icon: <Heart size={20} /> },
        { name: 'Payroll', path: '/admin/payroll', icon: <FileSpreadsheet size={20} /> }
      ]
    },
    {
      name: 'Resources',
      icon: <Library size={20} />,
      items: [
        { name: 'Library', path: '/admin/library', icon: <Library size={20} />, flag: 'libraryEnabled' },
        { name: 'Transport', path: '/admin/transport', icon: <Bus size={20} />, flag: 'transportEnabled' },
        { name: 'Bus Gate Tracking', path: '/admin/bus-tracking', icon: <Bus size={20} />, flag: 'transportEnabled' },
        { name: 'Hostel', path: '/admin/hostel', icon: <Building size={20} />, flag: 'hostelEnabled' },
        { name: 'Hostel Requests', path: '/admin/hostel-requests', icon: <Inbox size={20} />, flag: 'hostelEnabled' },
        { name: 'Placement', path: '/admin/placement', icon: <Briefcase size={20} />, flag: 'placementEnabled' },
        { name: 'Delivery & Parcels', path: '/admin/parcels', icon: <Package size={20} /> },
        { name: 'Watchman Monitoring', path: '/admin/watchman-monitoring', icon: <ShieldCheck size={20} /> },
        { name: 'Visitor Approvals', path: '/admin/visitor-approvals', icon: <UserCheck size={20} /> }
      ].filter(item => !item.flag || !collegeSettings || collegeSettings[item.flag] !== false)
    },
    {
      name: 'Communication',
      icon: <Megaphone size={20} />,
      items: [
        { name: 'Announcements', path: '/admin/announcements', icon: <Megaphone size={20} /> },
        { name: 'Leave Requests', path: '/admin/leaves', icon: <Inbox size={20} /> }
      ]
    },
    {
      name: 'Reports & Analytics',
      icon: <PieChart size={20} />,
      items: [
        { name: 'Reports', path: '/admin/reports', icon: <FileBarChart size={20} /> },
        { name: 'Activity Logs', path: '/admin/activity-logs', icon: <Activity size={20} /> }
      ]
    },
    {
      name: 'Administration',
      icon: <Settings size={20} />,
      items: [
        { name: 'Settings & Security', path: '/admin/settings', icon: <ShieldCheck size={20} className="text-red-500" /> },
        { name: 'My Subscription', path: '/admin/subscription', icon: <Wallet size={20} style={{ color: '#f59e0b' }} /> }
      ]
    }
  ];

  const getAdminSession = () => {
    try {
      return JSON.parse(sessionStorage.getItem('admin_session') || '{}');
    } catch(e) {
      return {};
    }
  };
  const adminSession = getAdminSession();
  const displayCollegeName = adminSession?.collegeName || collegeSettings?.collegeName || 'Institution Portal';

  const handleNavClick = () => {
    if (window.innerWidth <= 768 && onClose) {
      onClose();
    }
  };

  return (
    <>
      {isOpen && <div className="sidebar-overlay" onClick={onClose} />}
      
      <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-header">
          {collegeSettings?.collegeLogo ? (
            <img 
              src={collegeSettings.collegeLogo} 
              alt={displayCollegeName} 
              style={{ height: '32px', objectFit: 'contain' }} 
            />
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', maxWidth: '210px' }}>
              <div style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, rgba(251, 191, 36, 0.2) 0%, rgba(245, 158, 11, 0.12) 100%)',
                border: '1px solid rgba(251, 191, 36, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fbbf24',
                flexShrink: 0
              }}>
                <GraduationCap size={20} />
              </div>
              <span style={{ fontWeight: 700, fontSize: '1.05rem', color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {displayCollegeName === 'Institution Portal' ? 'College ERP' : displayCollegeName}
              </span>
            </div>
          )}
          <button className="sidebar-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        
        <nav className="sidebar-nav" style={{ overflowY: 'auto', flex: 1, paddingBottom: '2rem' }}>
          <ul>
            <li style={{ marginBottom: '0.5rem' }}>
              <NavLink 
                to="/admin/dashboard" 
                end={true}
                className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
                onClick={handleNavClick}
              >
                <Home size={20} />
                <span>Dashboard</span>
              </NavLink>
            </li>


            <li style={{ marginBottom: '0.5rem' }}>
              <div 
                className={`nav-group-header ${isBusinessReferralActive ? 'active' : ''}`}
                onClick={() => toggleGroup('Business Referral')}
                style={{ cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Network size={20} />
                  <span>Business Referral</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ 
                    background: '#10b981', 
                    color: '#ffffff', 
                    fontSize: '9px', 
                    fontWeight: 800, 
                    padding: '2px 6px', 
                    borderRadius: '10px', 
                    letterSpacing: '0.5px',
                    textTransform: 'uppercase',
                    lineHeight: '1.2'
                  }}>New</span>
                  {isBusinessReferralExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                </div>
              </div>

              <ul className={`nav-group-items ${isBusinessReferralExpanded ? 'expanded' : 'collapsed'}`}>
                {adminBusinessReferralItems.map((item, i) => (
                  <li key={i}>
                    <NavLink 
                      to={item.path} 
                      end={item.exact}
                      className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
                      style={{ paddingLeft: '2.8rem' }}
                      onClick={handleNavClick}
                    >
                      {item.icon}
                      <span>{item.name}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </li>

            {menuGroups.map((group, idx) => (
              <li key={idx} style={{ marginBottom: '0.5rem' }}>
                <div 
                  className="nav-group-header" 
                  onClick={() => toggleGroup(group.name)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {group.icon}
                    <span>{group.name}</span>
                  </div>
                  {expandedGroups[group.name] ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                </div>
                
                <ul className={`nav-group-items ${expandedGroups[group.name] ? 'expanded' : 'collapsed'}`}>
                  {group.items.map((item, i) => (
                    <li key={i}>
                      <NavLink 
                        to={item.path} 
                        end={item.exact}
                        className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
                        style={{ paddingLeft: '2.8rem' }}
                        onClick={handleNavClick}
                      >
                        {item.icon}
                        <span>{item.name}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </li>
            ))}

            <li style={{ marginBottom: '0.5rem' }}>
              <NavLink
                to="/admin/settings"
                className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
                onClick={handleNavClick}
              >
                <Settings size={20} />
                <span>Settings</span>
              </NavLink>
            </li>
          </ul>
        </nav>

        {/* Decorative academic crest accent */}
        <div className="sidebar-deco" aria-hidden="true">
          <svg viewBox="0 0 240 118" fill="none" xmlns="http://www.w3.org/2000/svg" className="sidebar-deco-svg">
            <defs>
              <linearGradient id="goldRibbon" x1="0" y1="0" x2="240" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#f59e0b" />
                <stop offset="50%" stopColor="#fbbf24" />
                <stop offset="100%" stopColor="#2563eb" stopOpacity="0.4" />
              </linearGradient>
              <linearGradient id="capTop" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1e3a8a" />
                <stop offset="100%" stopColor="#0b1d45" />
              </linearGradient>
            </defs>

            {/* Sweeping gold-to-blue wave */}
            <path d="M0 84 Q75 60 155 88 T240 72 L240 118 L0 118 Z" fill="url(#goldRibbon)" opacity="0.85" />
            <path d="M0 96 Q90 78 170 98 T240 88 L240 118 L0 118 Z" fill="#06142e" opacity="0.9" />

            {/* Stacked 3D Books */}
            <g transform="translate(62, 12)">
              {/* Bottom Blue Book */}
              <rect x="6" y="70" width="96" height="14" rx="3" fill="#2563eb" />
              <rect x="12" y="73" width="84" height="8" rx="1.5" fill="#e2e8f0" />
              <rect x="4" y="69" width="12" height="16" rx="2" fill="#1d4ed8" />

              {/* Middle Green Book */}
              <rect x="12" y="55" width="86" height="14" rx="3" fill="#16a34a" />
              <rect x="18" y="58" width="74" height="8" rx="1.5" fill="#f8fafc" />
              <rect x="10" y="54" width="12" height="16" rx="2" fill="#15803d" />

              {/* Top Teal/Sky Book */}
              <rect x="18" y="40" width="74" height="14" rx="3" fill="#0284c7" />
              <rect x="24" y="43" width="62" height="8" rx="1.5" fill="#f1f5f9" />
              <rect x="16" y="39" width="11" height="16" rx="2" fill="#0369a1" />

              {/* Graduation Cap */}
              <path d="M32 28 V37 C32 42 78 42 78 37 V28 Z" fill="#0f2347" />
              <polygon points="55,4 102,20 55,34 8,20" fill="url(#capTop)" stroke="#60a5fa" strokeWidth="1.2" />
              <circle cx="55" cy="19" r="3" fill="#fbbf24" />
              <line x1="92" y1="23" x2="92" y2="42" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="92" cy="43" r="3" fill="#fbbf24" />
            </g>
          </svg>
        </div>

        <div className="sidebar-footer" style={{ marginTop: 'auto', padding: '1rem', borderTop: '1px solid var(--sidebar-border)' }}>
          <button 
            onClick={handleLogout} 
            style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '12px', padding: '8px 16px', color: '#ffffff', background: '#ef4444', border: 'none', cursor: 'pointer', fontWeight: 500, fontSize: '0.9rem', borderRadius: '8px', transition: 'all 0.2s' }}
            onMouseOver={(e) => e.currentTarget.style.background = '#dc2626'}
            onMouseOut={(e) => e.currentTarget.style.background = '#ef4444'}
          >
            <LogOut size={20} />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;





