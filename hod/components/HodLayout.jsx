import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import HodSidebar from './HodSidebar';
import Navbar from '../../components/layout/Navbar';
import '../../components/layout/Layout.css';
import '../HodResponsive.css';

const HodLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth > 640);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 640) {
        setSidebarOpen(false);
      } else {
        setSidebarOpen(true);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="layout-container">
      <HodSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}
      <div className={`main-wrapper ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <Navbar role="HOD" onMenuToggle={() => setSidebarOpen(o => !o)} />
        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default HodLayout;

