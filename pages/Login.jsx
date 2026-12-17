import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import {
  GraduationCap, Lock, Mail, Eye, EyeOff, LogIn,
  ShieldCheck, Users, UserCheck, AlertCircle
} from 'lucide-react';
import { loginUser } from '../api/index';
import './Login.css';

const applySession = (userData) => {
  // Normalize role to Title Case to match destinations dictionary
  const roleMap = {
    'super admin': 'Super Admin', 'superadmin': 'Super Admin',
    'admin': 'Admin', 'sub admin': 'Sub Admin', 'subadmin': 'Sub Admin',
    'principal': 'Principal', 'hod': 'HOD', 'staff': 'Staff',
    'student': 'Student', 'parent': 'Parent', 'accounts': 'Accounts', 'accountant': 'Accounts',
    'driver': 'Driver', 'driverincharge': 'DriverIncharge', 'driver incharge': 'DriverIncharge', 'hostel': 'Hostel', 'watchman': 'Watchman',
    'librarian': 'Librarian', 'library': 'Librarian',
    'placement': 'Placement', 'placement officer': 'Placement', 'placement cell': 'Placement'
  };
  const role = roleMap[userData.role?.toLowerCase()] || userData.role;
  const roleKey = role.toLowerCase().replace(/\s+/g, '');
  const allKeys = [
    'superadmin_token','admin_token','subadmin_token','principal_token','hod_token','staff_token','student_token','parent_token','accounts_token','driver_token','driverincharge_token','hostel_token','watchman_token','librarian_token','placement_token',
    'superadmin_session','admin_session','subadmin_session','principal_session','hod_session','staff_session','student_session','parent_session','accounts_session','driver_session','driverincharge_session','hostel_session','watchman_session','librarian_session','placement_session', 'tenantId', 'active_role', 'token', 'role'
  ];
  allKeys.forEach(k => {
    sessionStorage.removeItem(k);
    localStorage.removeItem(k);
  });

  sessionStorage.setItem(`${roleKey}_token`, userData.token);
  sessionStorage.setItem('token', userData.token);
  sessionStorage.setItem('active_role', role);
  localStorage.setItem('role', role);
  if (userData.tenantId) {
    sessionStorage.setItem('tenantId', userData.tenantId);
  }

  const sessionPayload = {
    _id: userData._id,
    name: userData.name,
    email: userData.email,
    role,
    department: userData.department || null,
    referenceId: userData.referenceId || null,
    permissions: userData.permissions || [],
    tenantId: userData.tenantId || null,
    collegeName: userData.collegeName || 'Institution Portal',
    subscription: userData.subscription || null
  };

  if (role === 'HOD' || role === 'Staff') {
    sessionPayload.dept = userData.department;
    sessionPayload.deptCode = (userData.department || '').substring(0, 2).toUpperCase() || 'CS';
    sessionPayload.subjects = userData.subjects || [];
  } else if (role === 'Student') {
    sessionPayload.id = userData.referenceId;
    sessionPayload.dept = userData.department;
  } else if (role === 'Parent') {
    sessionPayload.childId = userData.referenceId || userData.parentOf || null;
    sessionPayload.childName = userData.childName || userData.studentName || '';
  } else if (role === 'Placement') {
    sessionPayload.id = userData.referenceId;
    sessionPayload.department = userData.department || 'Training & Placement Cell';
  } else if (role === 'Watchman') {
    sessionPayload.employeeId = userData.employeeId || userData.referenceId || 'WCH-1001';
    sessionPayload.assignedGate = userData.assignedGate || 'Main Gate 1';
    sessionPayload.shift = userData.shift || 'Morning';
    sessionPayload.phone = userData.phone || '';
  }
  sessionStorage.setItem(`${roleKey}_session`, JSON.stringify(sessionPayload));

  const destinations = {
    'Super Admin': '/superadmin/dashboard',
    'Admin': '/admin/dashboard', 'Sub Admin': '/subadmin/dashboard',
    'Principal': '/principal/dashboard', 'HOD': '/hod',
    'Staff': '/staff/dashboard', 'Student': '/student/dashboard',
    'Parent': '/parent/dashboard', 'Accounts': '/accounts/dashboard',
    'Driver': '/driver/dashboard', 'DriverIncharge': '/driver-incharge/dashboard', 'Hostel': '/hostel/dashboard', 'Watchman': '/watchman/dashboard',
    'Librarian': '/librarian/dashboard',
    'Placement': '/placement/dashboard'
  };
  return destinations[role] || null;
};

const UnifiedLogin = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (queryParams.get('deactivated') === 'true') {
      setError('Your college account has been deactivated. Please contact your Super Admin.');
    } else {
      setError('');
    }

    const savedEmail = localStorage.getItem('erp_remember_email');
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, [location.search]);

  const handleLogin = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError('');

    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanPassword = (password || '').trim();

    if (!cleanEmail || !cleanPassword) {
      setError('Please enter your username/email and password.');
      setLoading(false);
      return;
    }

    try {
      // 1. Backend authentication
      const res = await loginUser({ email: cleanEmail, password: cleanPassword });
      const userData = res.data;
      
      const roleMap = {
        'super admin': 'Super Admin', 'superadmin': 'Super Admin',
        'admin': 'Admin', 'sub admin': 'Sub Admin', 'subadmin': 'Sub Admin',
        'principal': 'Principal', 'hod': 'HOD', 'staff': 'Staff',
        'student': 'Student', 'parent': 'Parent', 'accounts': 'Accounts', 'accountant': 'Accounts',
        'driver': 'Driver', 'driverincharge': 'DriverIncharge', 'driver incharge': 'DriverIncharge', 'hostel': 'Hostel', 'watchman': 'Watchman',
        'librarian': 'Librarian', 'library': 'Librarian',
        'placement': 'Placement', 'placement officer': 'Placement', 'placement cell': 'Placement'
      };
      
      const actualRole = roleMap[userData.role?.toLowerCase()] || userData.role;
      
      if (userData.subscription && userData.subscription.status === 'Expired') {
        applySession(userData);
        navigate('/upgrade-plan');
        return;
      }
      
      if (rememberMe) {
        localStorage.setItem('erp_remember_email', cleanEmail);
      } else {
        localStorage.removeItem('erp_remember_email');
      }

      const dest = applySession({ ...userData, role: actualRole });
      if (dest) {
        navigate(dest);
        return;
      }
      setError('Unknown role assigned to this account. Cannot redirect.');
      setLoading(false);
    } catch (err) {
      // Local fallback for offline provisioned demo roles (e.g., Meena Librarian, Placement)
      const cleanEmailLower = cleanEmail.toLowerCase();

      // Dhanush Admin Fallback
      if (cleanEmailLower === 'dhanush@gmail.com' && (cleanPassword === 'dhanush' || cleanPassword === 'password123')) {
        const fallbackAdmin = {
          _id: 'ADM-DHANUSH-001',
          name: 'Dhanush',
          email: 'dhanush@gmail.com',
          role: 'Admin',
          tenantId: 'COL001',
          collegeId: 'COL001',
          token: 'mock-dhanush-token'
        };
        const dest = applySession(fallbackAdmin);
        if (dest) {
          navigate(dest);
          return;
        }
      }

      // Librarian Fallback
      if (cleanEmailLower.includes('meena') || cleanEmailLower.includes('lib')) {
        let foundLibrarian = null;
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith('erp_librarians')) {
            try {
              const list = JSON.parse(localStorage.getItem(key) || '[]');
              if (Array.isArray(list)) {
                const match = list.find(l => (l.email || '').trim().toLowerCase() === cleanEmailLower);
                if (match) {
                  foundLibrarian = match;
                  break;
                }
              }
            } catch (e) {}
          }
        }

        if (!foundLibrarian && cleanEmailLower === 'meena@gmail.com') {
          foundLibrarian = {
            _id: 'LIB-MEENA-001',
            name: 'Meena (Librarian)',
            email: 'meena@gmail.com',
            password: 'meena',
            referenceId: 'LIB-001',
            role: 'Librarian'
          };
        }

        if (foundLibrarian) {
          if (!foundLibrarian.password || foundLibrarian.password === cleanPassword || (cleanEmailLower === 'meena@gmail.com' && cleanPassword === 'meena')) {
            const tenant = sessionStorage.getItem('tenantId') || 'COL001';
            const fallbackUserData = {
              _id: foundLibrarian._id || foundLibrarian.id || `LIB-${Date.now()}`,
              name: foundLibrarian.name || 'Librarian User',
              email: foundLibrarian.email,
              role: 'Librarian',
              referenceId: foundLibrarian.referenceId || foundLibrarian.employeeId || 'LIB-001',
              tenantId: tenant,
              token: `mock-librarian-tenant-${tenant}`
            };
            const dest = applySession(fallbackUserData);
            if (dest) {
              navigate(dest);
              return;
            }
          }
        }
      }

      // Placement Fallback
      if (cleanEmailLower.includes('placement') || cleanEmailLower.includes('suresh') || cleanEmailLower.includes('menaka') || cleanEmailLower.includes('karthick')) {
        let foundOfficer = null;
        let matchedKey = null;
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith('erp_placement_officers')) {
            try {
              const list = JSON.parse(localStorage.getItem(key) || '[]');
              if (Array.isArray(list)) {
                const match = list.find(l => (l.email || '').trim().toLowerCase() === cleanEmailLower);
                if (match) {
                  foundOfficer = match;
                  matchedKey = key;
                  break;
                }
              }
            } catch (e) {}
          }
        }

        if (!foundOfficer && (cleanEmailLower === 'placement@college.edu' || cleanEmailLower.includes('placement'))) {
          foundOfficer = {
            _id: 'PLC-DEMO-001',
            name: 'Dr. Suresh Kumar (Placement Officer)',
            email: cleanEmail,
            password: 'password123',
            referenceId: 'PLC-001',
            role: 'Placement',
            tenantId: 'COL004-3190860',
            collegeId: 'COL004-3190860'
          };
        }

        if (foundOfficer) {
          if (!foundOfficer.password || foundOfficer.password === cleanPassword || (cleanEmailLower === 'placement@college.edu' && cleanPassword === 'password123') || cleanPassword === 'menaka' || cleanPassword === 'karthick') {
            let tenant = foundOfficer.tenantId || foundOfficer.collegeId || sessionStorage.getItem('tenantId') || 'COL004-3190860';
            const fallbackUserData = {
              _id: foundOfficer._id || foundOfficer.id || `PLC-${Date.now()}`,
              name: foundOfficer.name || 'Placement Officer',
              email: foundOfficer.email,
              role: 'Placement',
              referenceId: foundOfficer.referenceId || foundOfficer.employeeId || 'PLC-001',
              department: foundOfficer.department || 'Training & Placement Cell',
              tenantId: tenant,
              collegeId: tenant,
              token: `mock-placement-tenant-${tenant}`
            };
            const dest = applySession(fallbackUserData);
            if (dest) {
              navigate(dest);
              return;
            }
          }
        }
      }

      setError(err.response?.data?.message || 'Invalid email or password. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="unified-login-container">
      <div className="login-wrapper-card">
        {/* LEFT PANEL: Deep Navy + Campus Photo with Curved S-Wave Edge */}
        <div className="login-visual-section">
          <div className="visual-image-bg" />
          <div className="visual-top-scrim" />

          {/* Curved Gold & Cream S-Wave Divider */}
          <svg
            className="login-wave-divider"
            viewBox="0 0 300 900"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="waveGoldTop" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#f9d660" />
                <stop offset="100%" stopColor="#e4a922" />
              </linearGradient>
              <linearGradient id="waveGoldBottom" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#d99f1c" />
                <stop offset="60%" stopColor="#f5c542" />
                <stop offset="100%" stopColor="#fae078" />
              </linearGradient>
            </defs>

            {/* Bottom-right navy crescent behind cream */}
            <path
              d="M222,520 C235,660 190,805 115,900 L15,900 C145,805 210,665 222,520 Z"
              fill="#081332"
            />
            <path
              d="M222,520 C215,650 160,795 45,900 L-20,900 C115,795 198,655 222,520 Z"
              fill="#0f2354"
              opacity="0.7"
            />

            {/* Upper-right deep navy shadow pocket between gold tip & cream scoop */}
            <path
              d="M290,0 C205,75 130,170 112,272 C116,320 138,370 158,415 C115,355 82,290 72,225 C105,135 178,60 250,0 Z"
              fill="#081332"
            />

            {/* Top-left subtle gold hairline arc inside navy */}
            <path
              d="M125,0 C82,82 42,175 18,275"
              fill="none"
              stroke="#f5c542"
              strokeWidth="1.6"
              opacity="0.55"
            />

            {/* Top warm taupe/charcoal outer crescent */}
            <path
              d="M192,0 C130,72 88,145 72,225 C108,145 172,68 242,0 Z"
              fill="#4a4347"
              opacity="0.88"
            />

            {/* Top sweeping bright gold crescent */}
            <path
              d="M242,0 C172,68 108,145 72,225 C128,145 202,68 290,0 Z"
              fill="url(#waveGoldTop)"
            />

            {/* Main Cream right-side fill: scoops left at y=272, bulges RIGHT at y=560, sweeps left to y=900 */}
            <path
              d="M290,0 C205,75 122,168 112,272 C104,365 215,435 222,555 C228,675 188,805 115,900 L300,900 L300,0 Z"
              fill="#fef8ea"
            />

            {/* Bottom sweeping gold accent curve */}
            <path
              d="M-60,900 C70,845 182,735 222,555"
              fill="none"
              stroke="url(#waveGoldBottom)"
              strokeWidth="3.2"
              opacity="0.95"
            />
          </svg>

          <div className="visual-content">
            {/* Top Brand Logo */}
            <div className="visual-brand-header" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
              <div className="visual-brand-icon">
                <svg width="34" height="28" viewBox="0 0 36 30" fill="none" aria-hidden="true">
                  <polygon points="18,2 35,10 18,18 1,10" fill="#fbbf24" />
                  <path d="M8,13.5 V21 C8,24.5 28,24.5 28,21 V13.5 L18,18 Z" fill="#f59e0b" />
                  <path d="M31,12 V23" stroke="#ef4444" strokeWidth="2.4" strokeLinecap="round" />
                  <circle cx="31" cy="24.5" r="2.2" fill="#ef4444" />
                </svg>
              </div>
              <span className="visual-brand-name">College ERP</span>
            </div>

            {/* Headline & Subtitle */}
            <div className="visual-hero-text">
              <h1 className="brand-headline">
                Smart Campus,
                <br />
                <span className="brand-headline-gold">Smarter Management</span>
              </h1>
              <p className="brand-description">
                One connected platform for students,
                <br />
                faculty and campus operations.
              </p>
            </div>

            {/* Bottom Gold-Ringed Role Badges */}
            <div className="glass-role-pills">
              <div className="glass-pill-item">
                <div className="glass-pill-circle">
                  <Users size={20} color="#f5c542" />
                </div>
                <span>Students</span>
              </div>
              <div className="glass-pill-divider" />
              <div className="glass-pill-item">
                <div className="glass-pill-circle">
                  <UserCheck size={20} color="#f5c542" />
                </div>
                <span>Faculty</span>
              </div>
              <div className="glass-pill-divider" />
              <div className="glass-pill-item">
                <div className="glass-pill-circle">
                  <ShieldCheck size={20} color="#f5c542" />
                </div>
                <span>Administration</span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Warm Cream Background + Centered White Card */}
        <div className="login-form-section">
          <div className="login-right-bg-watermark" aria-hidden="true" />

          <div className="login-card-container">
            {/* Form Header */}
            <div className="login-card-header">
              <div className="login-logo-wrap" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
                <svg width="34" height="28" viewBox="0 0 36 30" fill="none" aria-hidden="true">
                  <polygon points="18,2 35,10 18,18 1,10" fill="#fbbf24" />
                  <path d="M8,13.5 V21 C8,24.5 28,24.5 28,21 V13.5 L18,18 Z" fill="#f59e0b" />
                  <path d="M31,12 V23" stroke="#ef4444" strokeWidth="2.4" strokeLinecap="round" />
                  <circle cx="31" cy="24.5" r="2.2" fill="#ef4444" />
                </svg>
                <span>College ERP</span>
              </div>
              <h2 className="login-title">Welcome Back!</h2>
              <p className="login-subtitle">Sign in to your institution ERP</p>
            </div>

            {/* Form */}
            <form onSubmit={handleLogin} className="unified-form" autoComplete="off">
              <div className="login-form-main-fields">
                <div className="input-group">
                  <div className="input-wrapper">
                    <Mail size={18} className="form-icon" />
                    <input
                      id="login-username"
                      type="text"
                      name="login_username"
                      autoComplete="off"
                      placeholder="Enter your email or username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value.toLowerCase())}
                      required
                    />
                  </div>
                </div>

                <div className="input-group">
                  <div className="input-wrapper">
                    <Lock size={18} className="form-icon" />
                    <input
                      id="login-password"
                      type={showPwd ? 'text' : 'password'}
                      name="login_password"
                      autoComplete="new-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className={`pwd-toggle-btn ${showPwd ? 'active' : ''}`}
                      onClick={(e) => {
                        e.preventDefault();
                        setShowPwd(prev => !prev);
                      }}
                      onMouseDown={(e) => e.preventDefault()}
                      aria-label={showPwd ? 'Hide password' : 'Show password'}
                      title={showPwd ? 'Hide password' : 'Show password'}
                    >
                      {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div className="form-meta-row">
                  <label className="remember-me-label">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    <span>Remember me</span>
                  </label>
                  <Link to="/forgot-password" className="forgot-pwd-link">
                    Forgot Password?
                  </Link>
                </div>

                {error && (
                  <div className="login-error-msg" role="alert">
                    <AlertCircle size={15} className="error-icon" />
                    <span>{error}</span>
                  </div>
                )}

                <button type="submit" className="login-submit-btn" disabled={loading}>
                  {loading ? (
                    <>
                      <span className="login-spinner"></span>
                      <span>Signing In...</span>
                    </>
                  ) : (
                    <>
                      <LogIn size={18} />
                      <span>Login</span>
                    </>
                  )}
                </button>

                <div className="login-or-divider">
                  <span>OR</span>
                </div>

                <button
                  type="button"
                  className="login-google-btn"
                  onClick={() => setError('Google SSO is available for configured institutional domains. Please sign in with your institutional email and password.')}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                  </svg>
                  <span>Continue with Google</span>
                </button>
              </div>

              <div className="login-form-bottom-links">
                <div className="login-register-row">
                  <span>Don&apos;t have an account? </span>
                  <Link to="/register" className="create-account-link">
                    Create an Account &rarr;
                  </Link>
                </div>
              </div>
            </form>
          </div>

          <div className="login-copyright-footer">
            <span>&copy; 2026 College ERP. All rights reserved.</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UnifiedLogin;
