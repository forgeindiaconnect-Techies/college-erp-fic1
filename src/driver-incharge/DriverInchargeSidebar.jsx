import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, CheckCircle, XCircle, Clock, UserCheck,
  Bus, MapPin, Navigation, CalendarCheck, Calendar, ClipboardList,
  BarChart3, User, LogOut, X
} from 'lucide-react';
import '../components/layout/Sidebar.css';

const NAV_ITEMS = [
  { label: 'Dashboard', path: '/driver-incharge/dashboard', icon: LayoutDashboard },
  { label: 'All Drivers', path: '/driver-incharge/drivers', icon: Users },
  { label: 'Active Drivers', path: '/driver-incharge/active-drivers', icon: CheckCircle },
  { label: 'Inactive Drivers', path: '/driver-incharge/inactive-drivers', icon: XCircle },
  { label: 'Expiring Licenses', path: '/driver-incharge/expiring-licenses', icon: Clock },
  { label: 'Driver Profiles', path: '/driver-incharge/profiles', icon: UserCheck },
  { label: 'Vehicle Assignments', path: '/driver-incharge/vehicles', icon: Bus },
  { label: 'Route Allocations', path: '/driver-incharge/routes', icon: MapPin },
  { label: 'Trip Operations', path: '/driver-incharge/trips', icon: Navigation },
  { label: 'Driver Attendance', path: '/driver-incharge/attendance', icon: CalendarCheck },
  { label: 'Leave Requests', path: '/driver-incharge/leaves', icon: Calendar },
  { label: 'Driver Tasks', path: '/driver-incharge/tasks', icon: ClipboardList },
  { label: 'Reports', path: '/driver-incharge/reports', icon: BarChart3 },
  { label: 'Profile', path: '/driver-incharge/profile', icon: User },
];

const DriverInchargeSidebar = ({ isOpen, onClose }) => {
  const navigate = useNavigate();

  let session = {};
  try {
    session = JSON.parse(sessionStorage.getItem('driverincharge_session') || '{}');
  } catch {}

  const handleLogout = () => {
    ['driverincharge_token', 'driverincharge_session', 'token', 'active_role', 'tenantId'].forEach(k => {
      sessionStorage.removeItem(k);
    });
    localStorage.removeItem('role');
    navigate('/login');
  };

  return (
    <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
      <div className="sidebar-header">
        <div>
          <div style={{ fontSize: '0.98rem', fontWeight: 700, color: '#ffffff', lineHeight: 1.2 }}>
            {session.collegeName || 'Transport Control'}
          </div>
          <div style={{ fontSize: '0.68rem', color: '#bae6fd', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
            Driver Incharge Portal
          </div>
        </div>
        <button type="button" className="sidebar-close-btn" onClick={onClose} aria-label="Close sidebar">
          <X size={18} />
        </button>
      </div>

      <nav className="sidebar-nav">
        <ul>
          {NAV_ITEMS.map(({ label, path, icon: Icon }) => (
            <li key={path}>
              <NavLink
                to={path}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={() => {
                  if (window.innerWidth < 1024) onClose?.();
                }}
              >
                <Icon size={18} />
                <span>{label}</span>
              </NavLink>
            </li>
          ))}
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
