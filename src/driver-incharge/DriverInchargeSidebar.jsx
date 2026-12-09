import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, CheckCircle, XCircle, Clock, UserCheck,
  Bus, MapPin, Navigation, CalendarCheck, Calendar, ClipboardList,
  BarChart3, User, LogOut, X, PlusCircle, ChevronDown, ChevronRight
} from 'lucide-react';
import '../components/layout/Sidebar.css';

const MENU_GROUPS = [
  {
    name: 'Driver Management',
    icon: Users,
    items: [
      { label: 'All Drivers', path: '/driver-incharge/drivers', icon: Users },
      { label: 'Add New Driver', path: '/driver-incharge/drivers?action=add', icon: PlusCircle },
      { label: 'Active Drivers', path: '/driver-incharge/active-drivers', icon: CheckCircle },
      { label: 'Inactive Drivers', path: '/driver-incharge/inactive-drivers', icon: XCircle },
      { label: 'Expiring Licenses', path: '/driver-incharge/expiring-licenses', icon: Clock },
      { label: 'Driver Profiles', path: '/driver-incharge/profiles', icon: UserCheck },
    ]
  },
  {
    name: 'Fleet & Routes',
    icon: Bus,
    items: [
      { label: 'College Buses', path: '/driver-incharge/buses', icon: Bus },
      { label: 'Vehicle Assignments', path: '/driver-incharge/vehicles', icon: Bus },
      { label: 'Route Allocations', path: '/driver-incharge/routes', icon: MapPin },
      { label: 'Trip Operations', path: '/driver-incharge/trips', icon: Navigation },
    ]
  },
  {
    name: 'Attendance & Operations',
    icon: CalendarCheck,
    items: [
      { label: 'Driver Attendance', path: '/driver-incharge/attendance', icon: CalendarCheck },
      { label: 'Leave Requests', path: '/driver-incharge/leaves', icon: Calendar },
      { label: 'Driver Tasks', path: '/driver-incharge/tasks', icon: ClipboardList },
    ]
  },
  {
    name: 'Reports & Profile',
    icon: BarChart3,
    items: [
      { label: 'Reports', path: '/driver-incharge/reports', icon: BarChart3 },
      { label: 'Profile', path: '/driver-incharge/profile', icon: User },
    ]
  }
];

const DriverInchargeSidebar = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [expandedGroups, setExpandedGroups] = useState({});

  let session = {};
  try {
    session = JSON.parse(sessionStorage.getItem('driverincharge_session') || '{}');
  } catch {}

  const isNavItemActive = (path) => {
    if (path === '/driver-incharge/drivers?action=add') {
      return location.pathname === '/driver-incharge/drivers' && location.search.includes('action=add');
    }
    if (path === '/driver-incharge/drivers') {
      return location.pathname === '/driver-incharge/drivers' && !location.search.includes('action=add');
    }
    return location.pathname === path;
  };

  const isGroupActive = (group) => group.items.some((item) => isNavItemActive(item.path));

  const isGroupExpanded = (group) => {
    if (expandedGroups[group.name] !== undefined) {
      return expandedGroups[group.name];
    }
    return isGroupActive(group);
  };

  const toggleGroup = (groupName) => {
    setExpandedGroups((prev) => {
      const current = prev[groupName] !== undefined
        ? prev[groupName]
        : MENU_GROUPS.find((g) => g.name === groupName && isGroupActive(g)) !== undefined;
      return { ...prev, [groupName]: !current };
    });
  };

  const handleNavClick = () => {
    if (window.innerWidth < 1024) onClose?.();
  };

  const handleLogout = () => {
    ['driverincharge_token', 'driverincharge_session', 'token', 'active_role', 'tenantId'].forEach((k) => {
      sessionStorage.removeItem(k);
    });
    localStorage.removeItem('role');
    navigate('/login');
  };

  return (
    <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
      <div className="sidebar-header">
        <div>
          <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#ffffff', lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '190px' }}>
            {session.collegeName || 'Transport Control'}
          </div>
          <div style={{ fontSize: '0.68rem', color: '#bae6fd', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
            Transport Incharge Portal
          </div>
        </div>
        <button type="button" className="sidebar-close-btn" onClick={onClose} aria-label="Close sidebar">
          <X size={20} />
        </button>
      </div>

      <nav className="sidebar-nav" style={{ overflowY: 'auto', flex: 1, paddingBottom: '2rem' }}>
        <ul>
          <li style={{ marginBottom: '0.5rem' }}>
            <Link
              to="/driver-incharge/dashboard"
              className={`nav-link ${location.pathname === '/driver-incharge/dashboard' ? 'active' : ''}`}
              onClick={handleNavClick}
            >
              <LayoutDashboard size={20} />
              <span>Dashboard</span>
            </Link>
          </li>

          {MENU_GROUPS.map((group) => {
            const GroupIcon = group.icon;
            const expanded = isGroupExpanded(group);
            const active = isGroupActive(group);

            return (
              <li key={group.name} style={{ marginBottom: '0.5rem' }}>
                <div
                  className={`nav-group-header ${active ? 'active' : ''}`}
                  onClick={() => toggleGroup(group.name)}
                  style={{ cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <GroupIcon size={20} />
                    <span>{group.name}</span>
                  </div>
                  {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                </div>

                <ul className={`nav-group-items ${expanded ? 'expanded' : 'collapsed'}`}>
                  {group.items.map(({ label, path, icon: Icon }) => (
                    <li key={path}>
                      <Link
                        to={path}
                        className={`nav-link ${isNavItemActive(path) ? 'active' : ''}`}
                        style={{ paddingLeft: '2.8rem' }}
                        onClick={handleNavClick}
                      >
                        <Icon size={18} />
                        <span>{label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="sidebar-footer">
        <button type="button" onClick={handleLogout}>
          <LogOut size={16} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default DriverInchargeSidebar;
