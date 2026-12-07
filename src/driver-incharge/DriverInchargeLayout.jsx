import React, { useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import DriverInchargeSidebar from './DriverInchargeSidebar';
import Navbar from '../components/layout/Navbar';
import '../components/layout/Layout.css';

export const DriverInchargeGuard = ({ children }) => {
  const session = sessionStorage.getItem('driverincharge_session');
  if (session) return children;
  return <Navigate to="/login" replace />;
};

const DriverInchargeLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth >= 1024);

  return (
    <div className="layout-container">
      <DriverInchargeSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      {sidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)}></div>
      )}
      <div className={`main-wrapper ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <Navbar role="DriverIncharge" onMenuToggle={() => setSidebarOpen(o => !o)} />
        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DriverInchargeLayout;
