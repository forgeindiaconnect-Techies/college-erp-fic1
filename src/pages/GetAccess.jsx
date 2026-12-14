import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Building2,
  User,
  Mail,
  Phone,
  Lock,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Zap,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Crown,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Info,
  ChevronRight,
  Settings,
  Star,
  UserPlus,
  Layers,
  GraduationCap,
  TrendingUp,
  Sun,
  Moon,
  Eye,
  EyeOff,
  Activity,
  Server,
  Award,
  Globe,
  Check
} from 'lucide-react';
import { registerCollege, createRegistrationOrder } from '../api';
import {
  cleanPhoneInput,
  cleanEmailInput,
  getMobileValidationError,
  getEmailValidationError
} from '../utils/validationHelper';
import './GetAccess.css';

const SUBSCRIPTION_PLANS = [
  {
    id: 'Trial',
    name: '1-Day Free Trial',
    badge: 'Instant Access',
    monthlyPrice: 0,
    annualPrice: 0,
    desc: 'Full access to core campus modules for instant evaluation without commitment.',
    features: [
      'Full Student & Staff Information System',
      'Daily Attendance & Leave Management',
      'Basic Gradebook & Marks Entry',
      'Campus Notices & Announcements',
      'No Credit Card Required'
    ]
  },
  {
    id: 'Starter',
    name: 'Starter Plan',
    badge: 'Small Institutions',
    monthlyPrice: 10000,
    annualPrice: 100000,
    desc: 'Essential administrative foundation tailored for colleges up to 500 students.',
    features: [
      'Up to 500 Active Students',
      'Student, Staff & HOD Directory',
      'Daily Attendance with SMS Alerts',
      'Course & Subject Allocation',
      'Standard Email & In-App Support'
    ]
  },
  {
    id: 'Basic',
    name: 'Basic Plan',
    badge: 'Growing Colleges',
    monthlyPrice: 15000,
    annualPrice: 150000,
    desc: 'Comprehensive academic and fee operations for institutions up to 1,500 students.',
    features: [
      'Up to 1,500 Active Students',
      'Complete Examination & Grading Engine',
      'Automated Fees Collection & Receipts',
      'Library Management System & Barcodes',
      'Class Timetable Scheduling'
    ]
  },
  {
    id: 'Premium',
    name: 'Premium Plan',
    badge: 'Most Popular',
    isPopular: true,
    monthlyPrice: 20000,
    annualPrice: 200000,
    desc: 'Complete full-suite ERP connecting every campus department seamlessly.',
    features: [
      'Unlimited Students & Faculty',
      'Hostel & Mess Management System',
      'Fleet & Transport Route Tracking',
      'Training & Placement Cell Portal',
      'Parent Communication Tracker',
      'Accounts & Expense Ledgers'
    ]
  },
  {
    id: 'Elite',
    name: 'Elite Enterprise',
    badge: 'Multi-Campus',
    monthlyPrice: 35000,
    annualPrice: 350000,
    desc: 'State-of-the-art infrastructure with custom integrations and dedicated support.',
    features: [
      'Multi-Campus & Multi-Institution Support',
      'Dedicated Isolated Database Tenant',
      'AI Student Analytics & Predictions',
      'Custom Role-Based Security Policies',
      '24/7 Dedicated Account Manager & SLA'
    ]
  }
];

const GetAccess = () => {
  const navigate = useNavigate();

  // Multi-step workflow state
  const [currentStep, setCurrentStep] = useState(1);

  // Step 1: Registration Form
  const [formData, setFormData] = useState({
    collegeName: '',
    adminName: '',
    email: '',
    phone: '',
    password: '',
    principalName: '',
    principalEmail: '',
    principalPassword: ''
  });

  const [showPrincipalFields, setShowPrincipalFields] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showPrincipalPassword, setShowPrincipalPassword] = useState(false);
  const [inputsUnlocked, setInputsUnlocked] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  // Step 2: Subscription Plan Selection
  const [billingCycle, setBillingCycle] = useState('Monthly');
  const [selectedPlanId, setSelectedPlanId] = useState('Premium');

  // Loading & Global Alerts
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  // Step 3: Registration Success Result
  const [registrationResult, setRegistrationResult] = useState(null);

  // Check if current visitor has Super Admin session
  const isSuperAdminSession = !!sessionStorage.getItem('superadmin_token');

  // Form input changes with automatic sanitization
  const handleChange = (e) => {
    const { name, value } = e.target;
    let sanitizedValue = value;

    // Automatic email lowercase conversion
    if (name === 'email' || name === 'principalEmail') {
      sanitizedValue = cleanEmailInput(value);
    }
    // Strict 10-digit Indian phone sanitization (digits only, max 10)
    else if (name === 'phone') {
      sanitizedValue = cleanPhoneInput(value);
    }

    setFormData((prev) => ({ ...prev, [name]: sanitizedValue }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (apiError) setApiError('');
  };

  // Password strength calculator
  const calculatePasswordStrength = (pwd) => {
    if (!pwd) return { score: 0, text: '', class: '' };
    let score = 0;
    if (pwd.length >= 6) score += 1;
    if (pwd.length >= 10) score += 1;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
    if (/[0-9]/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;

    if (score <= 2) return { score: 1, text: 'Weak', class: 'active-weak' };
    if (score <= 3) return { score: 2, text: 'Medium', class: 'active-medium' };
    return { score: 3, text: 'Strong', class: 'active-strong' };
  };

  const pwdStrength = calculatePasswordStrength(formData.password);

  // Step 1 Form Validation
  const validateStep1 = () => {
    const errors = {};

    if (!formData.collegeName.trim()) {
      errors.collegeName = 'College or institution name is required.';
    }

    if (!formData.adminName.trim()) {
      errors.adminName = 'Administrator name is required.';
    }

    const emailErr = getEmailValidationError(formData.email, 'Admin email');
    if (emailErr) {
      errors.email = emailErr;
    }

    const phoneErr = getMobileValidationError(formData.phone, 'Contact mobile number');
    if (phoneErr) {
      errors.phone = phoneErr;
    }

    if (!formData.password) {
      errors.password = 'Password is required.';
    } else if (formData.password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    if (showPrincipalFields) {
      if (formData.principalEmail) {
        const principalEmailErr = getEmailValidationError(formData.principalEmail, 'Principal email');
        if (principalEmailErr) {
          errors.principalEmail = principalEmailErr;
        }
      }
      if (formData.principalPassword && formData.principalPassword.length < 6) {
        errors.principalPassword = 'Principal password must be at least 6 characters.';
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNextToPlans = (e) => {
    e.preventDefault();
    if (validateStep1()) {
      setApiError('');
      setCurrentStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Helper to load Razorpay checkout script
  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  // Submit Registration and Subscription
  const handleFinalSubmit = async (attemptPayment = false) => {
    setLoading(true);
    setApiError('');

    const selectedPlan = SUBSCRIPTION_PLANS.find((p) => p.id === selectedPlanId) || SUBSCRIPTION_PLANS[0];
    const planPrice = billingCycle === 'Annually' ? selectedPlan.annualPrice : selectedPlan.monthlyPrice;

    // If client requested Razorpay payment and price > 0
    if (attemptPayment && planPrice > 0) {
      try {
        const isLoaded = await loadRazorpayScript();
        if (isLoaded) {
          const orderRes = await createRegistrationOrder({
            planName: selectedPlan.name,
            amount: planPrice
          });

          if (orderRes.data && orderRes.data.orderId) {
            const { orderId, keyId, amount, currency } = orderRes.data;

            const options = {
              key: keyId,
              amount,
              currency,
              name: formData.collegeName,
              description: `${selectedPlan.name} (${billingCycle}) Subscription`,
              order_id: orderId,
              handler: async function (paymentResponse) {
                // Payment verified on checkout, submit registration with signature
                await executeRegistration({
                  subscriptionPlan: selectedPlan.id,
                  billingCycle,
                  razorpayPaymentId: paymentResponse.razorpay_payment_id,
                  razorpayOrderId: paymentResponse.razorpay_order_id,
                  razorpaySignature: paymentResponse.razorpay_signature
                });
              },
              prefill: {
                name: formData.adminName,
                email: formData.email,
                contact: formData.phone
              },
              theme: {
                color: '#4f46e5'
              },
              modal: {
                ondismiss: function () {
                  setLoading(false);
                }
              }
            };

            const rzp = new window.Razorpay(options);
            rzp.open();
            return;
          }
        }
      } catch (payErr) {
        console.warn('Payment checkout unavailable, proceeding with pending verification state:', payErr.message);
      }
    }

    // Default flow: Free Trial or Pending-Payment state (verified confirmation required)
    await executeRegistration({
      subscriptionPlan: selectedPlan.id,
      billingCycle
    });
  };

  const executeRegistration = async (subscriptionDetails) => {
    try {
      const payload = {
        ...formData,
        ...subscriptionDetails
      };

      const res = await registerCollege(payload);

      setRegistrationResult({
        tenantId: res.data.tenantId,
        collegeName: res.data.collegeName || formData.collegeName,
        adminName: res.data.adminName || formData.adminName,
        email: res.data.email || formData.email,
        subscriptionPlan: res.data.subscriptionPlan || subscriptionDetails.subscriptionPlan,
        subscriptionStatus: res.data.subscriptionStatus || 'Pending Approval',
        paymentStatus: res.data.paymentStatus || 'Pending',
        amount: res.data.amount,
        billingCycle: res.data.billingCycle || billingCycle
      });

      setCurrentStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Registration failed:', err);
      const msg = err.response?.data?.message || 'Failed to submit registration. Please verify details and try again.';
      setApiError(msg);
      // If validation error points to email or duplicate, keep user on relevant step
      if (msg.toLowerCase().includes('email') || msg.toLowerCase().includes('name')) {
        setCurrentStep(1);
      }
    } finally {
      setLoading(false);
    }
  };

  const selectedPlanObj = SUBSCRIPTION_PLANS.find((p) => p.id === selectedPlanId) || SUBSCRIPTION_PLANS[0];
  const activePlanPrice = billingCycle === 'Annually' ? selectedPlanObj.annualPrice : selectedPlanObj.monthlyPrice;

  return (
    <div className="client-reg-page">
      {/* Full-bleed Decorative Background Layer */}
      <div className="reg-bg-decor" aria-hidden="true">
        <img src="/register_bg.jpg" alt="" className="reg-bg-full-img" />
      </div>
      {/* Top Navigation — Deep Navy matching Landing Page */}
      <header className="client-reg-navbar">
        <div className="client-reg-nav-inner">
          <div className="client-reg-logo-box" onClick={() => navigate('/')}>
            <div className="client-reg-brand-cap">
              <GraduationCap size={20} color="#0b132b" strokeWidth={2.4} />
            </div>
            <span className="client-reg-brand-name">College ERP</span>
          </div>

          <nav className="client-reg-nav-links" aria-label="Primary">
            <button type="button" className="is-active" onClick={() => navigate('/')}>Home</button>
            <button type="button" onClick={() => navigate('/#features')}>Features</button>
            <button type="button" onClick={() => navigate('/#roles')}>
              Modules <ChevronDown size={14} />
            </button>
            <button type="button" onClick={() => navigate('/#benefits')}>Benefits</button>
            <button type="button" onClick={() => navigate('/#contact')}>Contact</button>
          </nav>

          <div className="client-reg-nav-actions">
            <div className="client-reg-theme-pill" aria-hidden="true">
              <Sun size={13} className="theme-sun-icon" />
              <span className="theme-pill-knob">
                <Moon size={11} />
              </span>
            </div>
            <Link to="/login" className="client-reg-login-pill">
              Login
            </Link>
            <button
              type="button"
              className="client-reg-getstarted-pill"
              onClick={() => setCurrentStep(1)}
            >
              <span>Get Started</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="client-reg-main-content">
        {/* Stepper Progress */}
        <div className="client-reg-stepper">
          <div className="stepper-track-bg">
            <div
              className="stepper-track-progress"
              style={{
                width: currentStep === 1 ? '0%' : currentStep === 2 ? '50%' : '100%'
              }}
            ></div>
          </div>

          <div className={`stepper-step ${currentStep >= 1 ? 'active' : ''} ${currentStep > 1 ? 'completed' : ''}`}>
            <div className="step-circle">{currentStep > 1 ? <CheckCircle2 size={18} /> : '1'}</div>
            <span className="step-label">
              <span className="desktop-step-text">01. Institution Details</span>
              <span className="mobile-step-text">Details</span>
            </span>
          </div>

          <div className={`stepper-step ${currentStep >= 2 ? 'active' : ''} ${currentStep > 2 ? 'completed' : ''}`}>
            <div className="step-circle">{currentStep > 2 ? <CheckCircle2 size={18} /> : '2'}</div>
            <span className="step-label">
              <span className="desktop-step-text">02. Subscription Plan</span>
              <span className="mobile-step-text">Plans</span>
            </span>
          </div>

          <div className={`stepper-step ${currentStep === 3 ? 'active completed' : ''}`}>
            <div className="step-circle">{currentStep === 3 ? <CheckCircle2 size={18} /> : '3'}</div>
            <span className="step-label">
              <span className="desktop-step-text">03. Confirmation</span>
              <span className="mobile-step-text">Confirm</span>
            </span>
          </div>
        </div>

        {/* Global Error Banner */}
        {apiError && (
          <div className="reg-alert-box error" style={{ maxWidth: '650px', margin: '0 auto 1.5rem' }}>
            <AlertCircle size={20} />
            <span>{apiError}</span>
          </div>
        )}

        {/* ── STEP 1: INSTITUTION & ADMIN DETAILS ────────────────── */}
        {currentStep === 1 && (
          <div className="erp-register-layout">
            {/* Left Showcase Panel: Real-Time ERP Capabilities & Campus Visual */}
            <div className="erp-showcase-panel">
              {/* Featured Campus Visual Card */}
              <div className="erp-showcase-hero-card">
                <img
                  src="/college_campus_hero.jpg"
                  alt="Modern College Campus"
                  className="erp-showcase-img"
                />
                <div className="erp-showcase-overlay">
                  <div className="erp-live-badge">
                    <span className="live-pulse-dot"></span>
                    <span>LIVE ERP CLOUD 4.0</span>
                  </div>
                  <div className="erp-hero-caption">
                    <h3>Enterprise Campus OS</h3>
                    <p>Unified digital ecosystem for academic, administrative &amp; financial operations.</p>
                  </div>
                </div>
              </div>

              {/* Real-time ERP Feature Matrix */}
              <div className="erp-highlights-card">
                <h4 className="erp-highlights-title">
                  <Star size={16} fill="#2563eb" color="#2563eb" />
                  <span>Real-Time Enterprise Capabilities</span>
                </h4>

                <div className="erp-modules-list">
                  <div className="erp-module-item">
                    <div className="module-icon-wrap blue">
                      <Zap size={17} fill="#2563eb" />
                    </div>
                    <div className="module-info">
                      <strong>Smart Attendance &amp; RFID</strong>
                      <p>Biometric facial sync with automated SMS &amp; WhatsApp parent alerts.</p>
                    </div>
                    <ChevronRight size={16} className="module-chevron" />
                  </div>

                  <div className="erp-module-item">
                    <div className="module-icon-wrap emerald">
                      <GraduationCap size={17} />
                    </div>
                    <div className="module-info">
                      <strong>Autonomous Exam &amp; CGPA Engine</strong>
                      <p>Semester ranks, instant hall ticket issuing &amp; NEP 2020 gradebooks.</p>
                    </div>
                    <ChevronRight size={16} className="module-chevron" />
                  </div>

                  <div className="erp-module-item">
                    <div className="module-icon-wrap purple">
                      <CreditCard size={17} />
                    </div>
                    <div className="module-info">
                      <strong>Online Fees &amp; Reconciliation</strong>
                      <p>Automated receipts, UPI/Razorpay &amp; instant ledger sync.</p>
                    </div>
                    <ChevronRight size={16} className="module-chevron" />
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Registration Form Card */}
            <div className="client-reg-card erp-form-card">
              <div className="client-reg-card-header">
                <div className="card-badge-pill">
                  <Building2 size={14} />
                  <span>Tenant Provisioning</span>
                </div>
                <h1 className="client-reg-card-title">Register Your Institution</h1>
                <p className="client-reg-card-subtitle">
                  Configure your college administrative credentials. Your dedicated ERP tenant will be spun up under enterprise role isolation.
                </p>
              </div>

              <form onSubmit={handleNextToPlans} autoComplete="off">
                <div className="reg-form-grid">
                  {/* College / Institution Name */}
                  <div className="reg-form-group reg-field-full">
                    <label>
                      <Building2 size={16} /> College / Institution Name *
                    </label>
                    <div className="reg-input-wrap">
                      <Building2 size={18} className="reg-input-icon" />
                      <input
                        type="text"
                        name="collegeName"
                        className="reg-input"
                        placeholder="e.g. Oxford Institute of Technology & Sciences"
                        value={formData.collegeName}
                        onChange={handleChange}
                        autoComplete="off"
                        required
                      />
                    </div>
                    {formErrors.collegeName && <span className="reg-error-text">{formErrors.collegeName}</span>}
                  </div>

                  {/* Administrator Name */}
                  <div className="reg-form-group">
                    <label>
                      <User size={16} /> Administrator Full Name *
                    </label>
                    <div className="reg-input-wrap">
                      <User size={18} className="reg-input-icon" />
                      <input
                        type="text"
                        name="adminName"
                        className="reg-input"
                        placeholder="e.g. Dr. Ramesh Kumar"
                        value={formData.adminName}
                        onChange={handleChange}
                        autoComplete="off"
                        required
                      />
                    </div>
                    {formErrors.adminName && <span className="reg-error-text">{formErrors.adminName}</span>}
                  </div>

                  {/* Admin Email */}
                  <div className="reg-form-group">
                    <label>
                      <Mail size={16} /> Official Admin Email *
                    </label>
                    <div className="reg-input-wrap">
                      <Mail size={18} className="reg-input-icon" />
                      <input
                        type="email"
                        name="email"
                        className="reg-input"
                        placeholder="admin@institution.edu"
                        value={formData.email}
                        onChange={handleChange}
                        autoComplete="off"
                        readOnly={!inputsUnlocked}
                        onFocus={() => setInputsUnlocked(true)}
                        onMouseDown={() => setInputsUnlocked(true)}
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck="false"
                        style={{ textTransform: 'lowercase' }}
                        required
                      />
                    </div>
                    {formErrors.email && <span className="reg-error-text">{formErrors.email}</span>}
                  </div>

                  {/* Mobile Number */}
                  <div className="reg-form-group">
                    <label>
                      <Phone size={16} /> Contact Mobile Number *
                    </label>
                    <div className="reg-input-wrap">
                      <Phone size={18} className="reg-input-icon" />
                      <input
                        type="tel"
                        name="phone"
                        className="reg-input"
                        placeholder="e.g. 9876543210"
                        value={formData.phone}
                        onChange={handleChange}
                        autoComplete="off"
                        maxLength={10}
                        inputMode="numeric"
                        pattern="[6-9][0-9]{9}"
                        required
                      />
                    </div>
                    {formErrors.phone && <span className="reg-error-text">{formErrors.phone}</span>}
                  </div>

                  {/* Admin Password */}
                  <div className="reg-form-group">
                    <label>
                      <Lock size={16} /> Admin Password *
                    </label>
                    <div className="reg-input-wrap">
                      <Lock size={18} className="reg-input-icon" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        className="reg-input has-toggle-btn"
                        placeholder="Create a secure password"
                        value={formData.password}
                        onChange={handleChange}
                        autoComplete="new-password"
                        readOnly={!inputsUnlocked}
                        onFocus={() => setInputsUnlocked(true)}
                        onMouseDown={() => setInputsUnlocked(true)}
                        required
                        minLength={6}
                      />
                      <button
                        type="button"
                        className="reg-pwd-toggle-btn"
                        onClick={() => setShowPassword(!showPassword)}
                        tabIndex={-1}
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {formData.password && (
                      <div className="pwd-strength-container">
                        <div className="pwd-strength-bars">
                          <div className={`pwd-bar ${pwdStrength.score >= 1 ? pwdStrength.class : ''}`}></div>
                          <div className={`pwd-bar ${pwdStrength.score >= 2 ? pwdStrength.class : ''}`}></div>
                          <div className={`pwd-bar ${pwdStrength.score >= 3 ? pwdStrength.class : ''}`}></div>
                        </div>
                        <span className="pwd-strength-label">Password Strength: {pwdStrength.text}</span>
                      </div>
                    )}
                    {formErrors.password && <span className="reg-error-text">{formErrors.password}</span>}
                  </div>

                  {/* Optional Principal Account Toggle */}
                  <div className="reg-field-full">
                    <div
                      className={`optional-principal-toggle ${showPrincipalFields ? 'is-on' : ''}`}
                      onClick={() => setShowPrincipalFields(!showPrincipalFields)}
                      role="switch"
                      aria-checked={showPrincipalFields}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setShowPrincipalFields(!showPrincipalFields);
                        }
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div className="principal-toggle-icon">
                          <Settings size={18} />
                        </div>
                        <div>
                          <strong className="toggle-title">
                            Add Principal Console Account (Optional)
                          </strong>
                          <p className="toggle-subtitle">
                            Grant access to the principal with full privileges.
                          </p>
                        </div>
                      </div>
                      <span className={`reg-switch-track ${showPrincipalFields ? 'on' : ''}`}>
                        <span className="reg-switch-thumb" />
                      </span>
                    </div>

                    {showPrincipalFields && (
                      <div className="optional-principal-box">
                        <div className="reg-form-grid">
                          <div className="reg-form-group">
                            <label>
                              <User size={15} /> Principal Full Name
                            </label>
                            <div className="reg-input-wrap">
                              <User size={18} className="reg-input-icon" />
                              <input
                                type="text"
                                name="principalName"
                                className="reg-input"
                                placeholder="e.g. Dr. S. Ramanathan"
                                value={formData.principalName}
                                onChange={handleChange}
                              />
                            </div>
                          </div>

                          <div className="reg-form-group">
                            <label>
                              <Mail size={15} /> Principal Email
                            </label>
                            <div className="reg-input-wrap">
                              <Mail size={18} className="reg-input-icon" />
                              <input
                                type="email"
                                name="principalEmail"
                                className="reg-input"
                                placeholder="principal@institution.edu"
                                value={formData.principalEmail}
                                onChange={handleChange}
                                autoComplete="off"
                                readOnly={!inputsUnlocked}
                                onFocus={() => setInputsUnlocked(true)}
                                onMouseDown={() => setInputsUnlocked(true)}
                                autoCapitalize="none"
                                autoCorrect="off"
                                spellCheck="false"
                                style={{ textTransform: 'lowercase' }}
                              />
                            </div>
                            {formErrors.principalEmail && (
                              <span className="reg-error-text">{formErrors.principalEmail}</span>
                            )}
                          </div>

                          <div className="reg-form-group reg-field-full">
                            <label>
                              <Lock size={15} /> Principal Password
                            </label>
                            <div className="reg-input-wrap">
                              <Lock size={18} className="reg-input-icon" />
                              <input
                                type={showPrincipalPassword ? 'text' : 'password'}
                                name="principalPassword"
                                className="reg-input has-toggle-btn"
                                placeholder="Create principal login password (min 6 characters)"
                                value={formData.principalPassword}
                                onChange={handleChange}
                                autoComplete="new-password"
                                readOnly={!inputsUnlocked}
                                onFocus={() => setInputsUnlocked(true)}
                                onMouseDown={() => setInputsUnlocked(true)}
                                minLength={6}
                              />
                              <button
                                type="button"
                                className="reg-pwd-toggle-btn"
                                onClick={() => setShowPrincipalPassword(!showPrincipalPassword)}
                                tabIndex={-1}
                                aria-label="Toggle password visibility"
                              >
                                {showPrincipalPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                              </button>
                            </div>
                            {formErrors.principalPassword && (
                              <span className="reg-error-text">{formErrors.principalPassword}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="reg-actions-stack">
                  <button type="submit" className="btn-reg-navy btn-reg-full">
                    <UserPlus size={17} />
                    <span>Continue to Subscription</span>
                    <ArrowRight size={17} />
                  </button>

                  <div className="reg-or-divider">
                    <span>OR</span>
                  </div>

                  <button
                    type="button"
                    className="btn-reg-google"
                    onClick={() => setApiError('Google Workspace provisioning is available for verified institutional domains. Please complete the form above to continue.')}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                      <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                    </svg>
                    <span>Continue with Google</span>
                  </button>

                  <div className="reg-login-redirect">
                    <span>Already have an account? </span>
                    <Link to="/login" className="reg-login-link">
                      Login here &rarr;
                    </Link>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── STEP 2: SUBSCRIPTION PLAN SELECTION ────────────────── */}
        {currentStep === 2 && (
          <div className="client-reg-card">
            <div className="client-reg-card-header">
              <h1 className="client-reg-card-title">Select Your Subscription Plan</h1>
              <p className="client-reg-card-subtitle">
                Choose the best package for <strong>{formData.collegeName || 'your institution'}</strong>. All client subscriptions are securely recorded and managed under Super Admin oversight.
              </p>
            </div>

            {/* Billing Cycle Toggle */}
            <div className="billing-cycle-toggle-wrap">
              <button
                type="button"
                className={`billing-cycle-btn ${billingCycle === 'Monthly' ? 'active' : ''}`}
                onClick={() => setBillingCycle('Monthly')}
              >
                Monthly Billing
              </button>
              <button
                type="button"
                className={`billing-cycle-btn ${billingCycle === 'Annually' ? 'active' : ''}`}
                onClick={() => setBillingCycle('Annually')}
              >
                <span>Annual Billing</span>
                <span className="save-discount-badge">Save 20%</span>
              </button>
            </div>

            {/* Plans Grid */}
            <div className="plans-grid">
              {SUBSCRIPTION_PLANS.map((plan) => {
                const isSelected = selectedPlanId === plan.id;
                const price = billingCycle === 'Annually' ? plan.annualPrice : plan.monthlyPrice;

                return (
                  <div
                    key={plan.id}
                    className={`plan-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedPlanId(plan.id)}
                  >
                    {plan.isPopular && <div className="plan-badge-top">Recommended</div>}

                    <div className="plan-header">
                      <div className="plan-name-wrap">
                        <span className="plan-name">{plan.name}</span>
                        <span className={`plan-status-badge ${plan.id === 'Trial' ? 'active' : 'pending'}`}>
                          {plan.id === 'Trial' ? 'Active Trial' : 'Pending Approval'}
                        </span>
                      </div>

                      <div className="plan-price-row">
                        <span className="plan-price">
                          {price === 0 ? 'Free' : `₹${price.toLocaleString('en-IN')}`}
                        </span>
                        {price > 0 && (
                          <span className="plan-period">
                            /{billingCycle === 'Annually' ? 'yr' : 'mo'}
                          </span>
                        )}
                      </div>

                      <p className="plan-desc">{plan.desc}</p>
                    </div>

                    <ul className="plan-features-list">
                      {plan.features.map((feat, idx) => (
                        <li key={idx} className="plan-feature-item">
                          <CheckCircle2 size={16} color="#34d399" style={{ flexShrink: 0, marginTop: '2px' }} />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="plan-select-radio">
                      <input
                        type="radio"
                        name="planChoice"
                        checked={isSelected}
                        onChange={() => setSelectedPlanId(plan.id)}
                        style={{ accentColor: '#4f46e5' }}
                      />
                      <span>{isSelected ? 'Selected Plan' : 'Select Plan'}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Selected Plan Summary Banner */}
            <div className="selected-plan-banner">
              <div>
                <span className="banner-sub-label">
                  Selected Plan
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '2px' }}>
                  <strong className="banner-title">
                    {selectedPlanObj.name} ({billingCycle})
                  </strong>
                  <span className="banner-badge">
                    {activePlanPrice === 0 ? '₹0 (Free)' : `₹${activePlanPrice.toLocaleString('en-IN')}`}
                  </span>
                </div>
              </div>

              <div className="selected-plan-status-col">
                <span className="banner-sub-label">Status on Registration:</span>
                <div className="selected-plan-status-badges">
                  <span className="status-badge-inline pending-approval">
                    Subscription: Pending Approval
                  </span>
                  <span className="status-badge-inline pending-payment">
                    Payment: Pending Verification
                  </span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="reg-actions-row">
              <button
                type="button"
                className="btn-reg-secondary"
                onClick={() => {
                  setApiError('');
                  setCurrentStep(1);
                }}
                disabled={loading}
              >
                <ArrowLeft size={18} />
                <span>Back to Details</span>
              </button>

              <div className="reg-step2-submit-group">
                {activePlanPrice > 0 && (
                  <button
                    type="button"
                    className="btn-reg-secondary btn-reg-razorpay"
                    onClick={() => handleFinalSubmit(true)}
                    disabled={loading}
                  >
                    <CreditCard size={18} />
                    <span>Pay Online (Razorpay)</span>
                  </button>
                )}

                <button
                  type="button"
                  className="btn-reg-primary"
                  onClick={() => handleFinalSubmit(false)}
                  disabled={loading}
                >
                  {loading ? (
                    'Processing Registration...'
                  ) : (
                    <>
                      <Zap size={18} />
                      <span>
                        {activePlanPrice === 0 ? 'Activate Free Trial' : 'Submit Registration (Pending Payment)'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 3: REGISTRATION CONFIRMATION / SUCCESS ────────── */}
        {currentStep === 3 && registrationResult && (
          <div className="client-reg-card success-screen-card">
            <div className="success-badge-icon">
              <CheckCircle2 size={40} />
            </div>

            <h1 className="client-reg-card-title">Registration Submitted!</h1>

            <div className="success-tenant-pill">
              <span>TENANT ID: {registrationResult.tenantId}</span>
            </div>

            <p className="client-reg-card-subtitle">
              Your college record for <strong>{registrationResult.collegeName}</strong> has been created in the system.
            </p>

            {/* Registration Summary Details */}
            <div className="success-summary-box">
              <div className="summary-row">
                <span className="summary-label">College / Institution</span>
                <span className="summary-val">{registrationResult.collegeName}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Administrator Account</span>
                <span className="summary-val">{registrationResult.adminName}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Registered Admin Email</span>
                <span className="summary-val">{registrationResult.email}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Selected Plan</span>
                <span className="summary-val">
                  {registrationResult.subscriptionPlan} ({registrationResult.billingCycle})
                </span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Subscription Status</span>
                <span className="summary-val">
                  <span className={`status-badge-inline ${registrationResult.subscriptionStatus === 'Active' ? 'active' : 'pending-approval'}`}>
                    {registrationResult.subscriptionStatus}
                  </span>
                </span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Payment Status</span>
                <span className="summary-val">
                  <span className={`status-badge-inline ${registrationResult.paymentStatus === 'Paid' ? 'paid' : 'pending-payment'}`}>
                    {registrationResult.paymentStatus}
                  </span>
                </span>
              </div>
            </div>

            {/* Informational Guidance Notice */}
            <div className="info-notice-banner">
              <Info size={22} color="#2563eb" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong style={{ color: '#1e40af', display: 'block', marginBottom: '4px', fontWeight: 800 }}>
                  Super Admin Authorization &amp; Access Policy
                </strong>
                <span>
                  All client registrations and subscription activations are managed exclusively via the{' '}
                  <strong>Super Admin Dashboard</strong>. To maintain multi-tenant security, newly registered accounts are pending approval until authorized.
                </span>
              </div>
            </div>

            {/* Action Routing */}
            <div className="success-actions-row">
              {isSuperAdminSession ? (
                <button
                  type="button"
                  className="btn-reg-primary"
                  onClick={() => navigate('/superadmin/subscriptions')}
                >
                  <Crown size={18} />
                  <span>Open Super Admin Subscriptions</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn-reg-primary"
                    onClick={() => navigate('/login?role=Admin')}
                  >
                    <span>Proceed to Login</span>
                    <ArrowRight size={18} />
                  </button>
                  <button
                    type="button"
                    className="btn-reg-secondary"
                    onClick={() => navigate('/')}
                  >
                    <span>Return to Home</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default GetAccess;
