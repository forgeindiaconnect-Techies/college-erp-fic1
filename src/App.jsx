import React, { useState, useEffect, createContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import { getSettings } from './api/index';
import ScrollToTop from './components/ScrollToTop';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, info: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.error("ErrorBoundary caught:", error, info);
    this.setState({ info });
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '20px', background: '#fee', color: '#900', fontFamily: 'monospace' }}>
          <h2>Frontend Crash! <button onClick={() => window.location.reload()} style={{ marginLeft: '12px', fontSize: '13px', padding: '4px 10px', cursor: 'pointer' }}>🔄 Reload Page</button></h2>
          <p>{this.state.error?.toString()}</p>
          <pre>{this.state.info?.componentStack}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

// Admin Layout & Pages
import GlobalLockdown from './components/layout/GlobalLockdown';
import Layout from './components/layout/Layout';
import Dashboard from './pages/Dashboard';
import StudentManagement from './pages/students/StudentManagement';
import StaffManagement from './pages/staff/StaffManagement';
import DepartmentManagement from './pages/departments/DepartmentManagement';
import DepartmentDashboard from './pages/departments/DepartmentDashboard';
import AttendanceManagement from './pages/attendance/AttendanceManagement';
import EmployeeAttendanceReports from './admin/pages/EmployeeAttendanceReports';
import CgpaManagement from './pages/cgpa/CgpaManagement';
import FeesManagement from './pages/fees/FeesManagement';
import TimetableManagement from './pages/TimetableManagement';
import Settings from './pages/Settings';
import ReportsManagement from './pages/reports/ReportsManagement';
import GetAccess from './pages/GetAccess';
import UnifiedLogin from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import HodManagement from './pages/hod/HodManagement';
import StudentPromotion from './pages/StudentPromotion';
import Placeholder from './pages/Placeholder';
import ParentsManagement from './pages/parents/ParentsManagement';
import SubjectsManagement from './pages/subjects/SubjectsManagement';
import ExamsManagement from './pages/exams/ExamsManagement';
import LeavesManagement from './pages/leaves/LeavesManagement';
import AnnouncementsManagement from './pages/announcements/AnnouncementsManagement';
import RolePermissions from './pages/permissions/RolePermissions';
import ActivityLogs from './pages/activity-logs/ActivityLogs';
import SystemAnalytics from './pages/analytics/SystemAnalytics';
import LibraryManagement from './pages/library/LibraryManagement';
import LibrarianManagement from './pages/library/LibrarianManagement';
import TransportManagement from './pages/transport/TransportManagement';
import ResolveComplaintPage from './pages/transport/ResolveComplaintPage';
import AdminBusTrackingPage from './pages/transport/AdminBusTrackingPage';
import DriverManagement from './pages/admin/DriverManagement';
import TransportInchargeManagement from './pages/admin/TransportInchargeManagement';
import AdminWatchmanManagement from './pages/watchman/AdminWatchmanManagement';
import AdminWatchmanTracking from './pages/watchman/AdminWatchmanTracking';
import HostelManagement from './pages/hostel/HostelManagement';
import HostelRequestsPage from './pages/hostel/HostelRequestsPage';
import HostelDashboard from './pages/hostel/HostelDashboard';
import HostelLayout from './hostel/components/HostelLayout';
import PlacementManagement from './pages/placement/PlacementManagement';
import PlacementOfficerManagement from './pages/placement/PlacementOfficerManagement';
import AdminAssignments from './pages/assignments/AdminAssignments';
import AccountsOfficerManagement from './pages/accounts-officer/AccountsOfficerManagement';
import AIAssistant from './pages/ai/AIAssistant';
import SettingsSecurity from './pages/settings/SettingsSecurity';
import LandingPage from './pages/landing/LandingPage';
import AcademicStructure from './pages/academic/AcademicStructure';
import AcademicMaster from './pages/academic/AcademicMaster';
import StudentSectionAllocation from './pages/academic/StudentSectionAllocation';
import FacultyAllocation from './pages/academic/FacultyAllocation';
import ClassAdvisorAllocation from './pages/academic/ClassAdvisorAllocation';
import PeriodMaster from './pages/academic/PeriodMaster';

// Super Admin Layout & Pages
import SuperAdminLayout from './superadmin/components/SuperAdminLayout';
import PrincipalManagement from './pages/principal/PrincipalManagement';
import UserManagement from './pages/admin/UserManagement';
import SuperAdminDashboard from './superadmin/pages/SuperAdminDashboard';
import SuperAdminColleges from './superadmin/pages/SuperAdminColleges';
import SuperAdminSubscriptions from './superadmin/pages/SuperAdminSubscriptions';
import SuperAdminTrials from './superadmin/pages/SuperAdminTrials';
import SuperAdminPayments from './superadmin/pages/SuperAdminPayments';
import SuperAdminReports from './superadmin/pages/SuperAdminReports';
import SuperAdminSettings from './superadmin/pages/SuperAdminSettings';
import SuperAdminReferrals from './superadmin/pages/SuperAdminReferrals';
import SuperAdminDemoRequests from './superadmin/pages/SuperAdminDemoRequests';
import AdminReferralManagement from './pages/referrals/AdminReferralManagement';
import PersonalReferrals from './pages/referrals/PersonalReferrals';
import BusinessReferralLanding from './pages/business-referral/BusinessReferralLanding';
import BusinessReferralIncentives from './pages/business-referral/BusinessReferralIncentives';
import BusinessReferralCreditCard from './pages/business-referral/BusinessReferralCreditCard';
import BusinessReferralInsurance from './pages/business-referral/BusinessReferralInsurance';
import BusinessReferralJob from './pages/business-referral/BusinessReferralJob';
import BusinessReferralAccountOpening from './pages/business-referral/BusinessReferralAccountOpening';
import BusinessReferralSettings from './superadmin/pages/BusinessReferralSettings';
import CollegeMultiTalentEvent from './superadmin/pages/CollegeMultiTalentEvent';

import PrincipalLayout from './principal/components/PrincipalLayout';
import PrincipalDashboard from './principal/pages/PrincipalDashboard';
import PrincipalPlaceholder from './principal/pages/PrincipalPlaceholder';
import PrincipalDepartments from './principal/pages/PrincipalDepartments';
import PrincipalApprovals from './principal/pages/PrincipalApprovals';
import PrincipalReports from './principal/pages/PrincipalReports';
import PrincipalCommunicationCenter from './principal/pages/PrincipalCommunicationCenter';
import PrincipalMeetingsEvents from './principal/pages/PrincipalMeetingsEvents';
import PrincipalAcademicPlanning from './principal/pages/PrincipalAcademicPlanning';
import PrincipalFacultyPerformance from './principal/pages/PrincipalFacultyPerformance';
import PrincipalStudentWelfare from './principal/pages/PrincipalStudentWelfare';
import PrincipalStaffSupport from './principal/pages/PrincipalStaffSupport';
import PrincipalHodManagement from './principal/pages/PrincipalHodManagement';
import PrincipalStaffOverview from './principal/pages/PrincipalStaffOverview';
import PrincipalStudentsOverview from './principal/pages/PrincipalStudentsOverview';
import PrincipalAttendanceAnalytics from './principal/pages/PrincipalAttendanceAnalytics';
import PrincipalExamsResults from './principal/pages/PrincipalExamsResults';
import PrincipalFeesOverview from './principal/pages/PrincipalFeesOverview';
import PrincipalPlacements from './principal/pages/PrincipalPlacements';
import PrincipalAssignments from './principal/pages/PrincipalAssignments';
import PrincipalAnnouncements from './principal/pages/PrincipalAnnouncements';



// HOD Layout & Pages
import HodLayout from './hod/components/HodLayout';
import HodLogin from './hod/pages/HodLogin';
import HodDashboard from './hod/pages/HodDashboard';
import HodStudents from './hod/pages/HodStudents';
import HodStaff from './hod/pages/HodStaff';
import HodAttendance from './hod/pages/HodAttendance';
import HodMarks from './hod/pages/HodMarks';
import HodTimetable from './hod/pages/HodTimetable';
import HodSubstitution from './hod/pages/HodSubstitution';
import HodSubjects from './hod/pages/HodSubjects';
import HodFacultyAllocation from './hod/pages/HodFacultyAllocation';
import HodExams from './hod/pages/HodExams';
import HodLeaves from './hod/pages/HodLeaves';
import HodReports from './hod/pages/HodReports';
import HodAnnouncements from './hod/pages/HodAnnouncements';
import HodSettings from './hod/pages/HodSettings';
import HodAssignments from './hod/pages/HodAssignments';
import HodPayroll from './hod/pages/HodPayroll';
import HodPlacements from './hod/pages/HodPlacements';
import HodLibrary from './hod/pages/HodLibrary';
import HodSupport from './hod/pages/HodSupport';

// Staff Layout & Pages
import StaffLayout from './staff/components/StaffLayout';
import StaffLogin from './staff/pages/StaffLogin';
import StaffDashboard from './staff/pages/StaffDashboard';
import StaffAttendance from './staff/pages/StaffAttendance';
import StaffMarks from './staff/pages/StaffMarks';
import StaffAssignments from './staff/pages/StaffAssignments';
import StaffTimetable from './staff/pages/StaffTimetable';
import StaffStudents from './staff/pages/StaffStudents';
import StaffLeaves from './staff/pages/StaffLeaves';
import StaffAnnouncements from './staff/pages/StaffAnnouncements';
import StaffExams from './staff/pages/StaffExams';
import StaffPayroll from './staff/pages/StaffPayroll';
import StaffPlacements from './staff/pages/StaffPlacements';
import StaffLibrary from './staff/pages/StaffLibrary';
import StaffSupport from './staff/pages/StaffSupport';
import StaffSettings from './staff/pages/StaffSettings';
import StaffDeliveryParcelPage from './staff/pages/StaffDeliveryParcelPage';
import AdminDeliveryParcelManagement from './pages/admin/AdminDeliveryParcelManagement';

// Student Layout & Pages
import StudentLayout from './student/components/StudentLayout';
import StudentLogin from './student/pages/StudentLogin';
import StudentDashboard from './student/pages/StudentDashboard';
import StudentAttendance from './student/pages/StudentAttendance';
import StudentMarks from './student/pages/StudentMarks';
import StudentAssignments from './student/pages/StudentAssignments';
import StudentFees from './student/pages/StudentFees';
import StudentTimetable from './student/pages/StudentTimetable';
import StudentLeaves from './student/pages/StudentLeaves';
import StudentSettings from './student/pages/StudentSettings';
import StudentAnnouncements from './student/pages/StudentAnnouncements';
import StudentExams from './student/pages/StudentExams';
import StudentHostel from './student/pages/StudentHostel';
import StudentPlacements from './student/pages/StudentPlacements';
import StudentLibrary from './student/pages/StudentLibrary';
import StudentWelfare from './student/pages/StudentWelfare';
import StudentTransport from './student/pages/StudentTransport';

// Parent Layout & Pages
import ParentLayout from './parent/components/ParentLayout';
import ParentLogin from './parent/pages/ParentLogin';
import ParentDashboard from './parent/pages/ParentDashboard';
import ParentAttendance from './parent/pages/ParentAttendance';
import ParentMarks from './parent/pages/ParentMarks';
import ParentFees from './parent/pages/ParentFees';
import ParentNotifications from './parent/pages/ParentNotifications';
import ParentLeaves from './parent/pages/ParentLeaves';
import ParentTimetable from './parent/pages/ParentTimetable';
import ParentTransport from './parent/pages/ParentTransport';

import AdminSubscription from './pages/AdminSubscription';

import PaymentHistory from './accounts/pages/PaymentHistory';
import Expenses from './accounts/pages/Expenses';
import Scholarships from './accounts/pages/Scholarships';

// Accounts Layout & Pages
import AccountsLayout from './accounts/components/AccountsLayout';
import AccountsLogin from './accounts/pages/AccountsLogin';
import AccountsDashboard from './accounts/pages/AccountsDashboard';
import FeeStructure from './accounts/pages/FeeStructure';
import QuotaManagement from './accounts/pages/QuotaManagement';
import ScholarshipManagement from './accounts/pages/ScholarshipManagement';
import StudentRegistration from './accounts/pages/StudentRegistration';
import FeesCollection from './accounts/pages/FeesCollection';
import PendingFees from './accounts/pages/PendingFees';
import Salary from './accounts/pages/Salary';
import Receipts from './accounts/pages/Receipts';
import AccountsReports from './accounts/pages/AccountsReports';
import DailyAttendance from './accounts/pages/DailyAttendance';
import DocumentTracker from './accounts/pages/DocumentTracker';

// Driver Layout & Pages
import DriverLayout from './driver/components/DriverLayout';
import DriverDashboard from './driver/pages/DriverDashboard';
import DriverRoute from './driver/pages/DriverRoute';
import DriverStudents from './driver/pages/DriverStudents';
import DriverTripManagement from './driver/pages/DriverTripManagement';
import DriverVehicle from './driver/pages/DriverVehicle';
import DriverTasks from './driver/pages/DriverTasks';
import DriverPayroll from './driver/pages/DriverPayroll';
import DriverNotifications from './driver/pages/DriverNotifications';
import DriverAttendance from './driver/pages/DriverAttendance';
import DriverLeaves from './driver/pages/DriverLeaves';
import DriverInchargeLayout, { DriverInchargeGuard } from './driver-incharge/DriverInchargeLayout';
import DriverInchargeDashboard from './driver-incharge/DriverInchargeDashboard';

// Librarian Layout & Pages
import LibrarianLayout from './librarian/components/LibrarianLayout';
import LibrarianDashboard from './librarian/pages/LibrarianDashboard';
import PlacementLayout, { PlacementGuard } from './placement/components/PlacementLayout';

import PlacementDashboard from './placement/pages/PlacementDashboard';

// Watchman Layout & Pages
import WatchmanLayout from './watchman/components/WatchmanLayout';
import WatchmanDashboard from './watchman/pages/WatchmanDashboard';
import VisitorEntryPage from './watchman/pages/VisitorEntryPage';
import VisitorExitPage from './watchman/pages/VisitorExitPage';
import QrVerificationPage from './watchman/pages/QrVerificationPage';
import PreRegisteredVisitorsPage from './watchman/pages/PreRegisteredVisitorsPage';
import DeliveryParcelPage from './watchman/pages/DeliveryParcelPage';
import VehicleRegisterPage from './watchman/pages/VehicleRegisterPage';
import BusEntryTrackingPage from './watchman/pages/BusEntryTrackingPage';
import StudentRegisterPage from './watchman/pages/StudentRegisterPage';
import StaffRegisterPage from './watchman/pages/StaffRegisterPage';
import CampusMembersRegisterPage from './watchman/pages/CampusMembersRegisterPage';
import AttendanceShiftPage from './watchman/pages/AttendanceShiftPage';
import IncidentReportsPage from './watchman/pages/IncidentReportsPage';
import VisitorHistoryPage from './watchman/pages/VisitorHistoryPage';
import WatchmanNotificationsPage from './watchman/pages/WatchmanNotificationsPage';
import WatchmanProfilePage from './watchman/pages/WatchmanProfilePage';
import WatchmanChangePasswordPage from './watchman/pages/WatchmanChangePasswordPage';
import CampusInOutPage from './watchman/pages/CampusInOutPage';
import RegisterPersonPage from './watchman/pages/RegisterPersonPage';
import WatchmanLeaves from './watchman/pages/WatchmanLeaves';
import WatchmanPayroll from './watchman/pages/WatchmanPayroll';

import Unauthorized from './pages/Unauthorized';
import UpgradePlan from './pages/UpgradePlan';

import './index.css';

export const ThemeContext = createContext({ theme: 'light', toggleTheme: () => {} });
export const SettingsContext = createContext({ collegeSettings: null, setCollegeSettings: () => {} });

const hasAnyOtherSession = (excludeKey) => {
  const keys = ['superadmin_session', 'admin_session', 'subadmin_session', 'principal_session', 'hod_session', 'staff_session', 'student_session', 'parent_session', 'accounts_session', 'driver_session', 'driverincharge_session', 'hostel_session', 'watchman_session', 'librarian_session', 'placement_session'];
  return keys.some(key => key !== excludeKey && sessionStorage.getItem(key));
};

const SuperAdminGuard = ({ children }) => {
  const session = sessionStorage.getItem('superadmin_session');
  if (session) return children;
  if (hasAnyOtherSession('superadmin_session')) return <Navigate to="/unauthorized" replace />;
  return <Navigate to="/login" replace />;
};

const AdminGuard = ({ children }) => {
  const session = sessionStorage.getItem('admin_session') || sessionStorage.getItem('librarian_session');
  if (session) return children;
  if (hasAnyOtherSession('admin_session') && !sessionStorage.getItem('librarian_session')) return <Navigate to="/unauthorized" replace />;
  return <Navigate to="/login" replace />;
};

const PrincipalGuard = ({ children }) => {
  const session = sessionStorage.getItem('principal_session');
  if (session) return children;
  if (hasAnyOtherSession('principal_session')) return <Navigate to="/unauthorized" replace />;
  return <Navigate to="/login" replace />;
};



const HodGuard = ({ children }) => {
  const session = sessionStorage.getItem('hod_session');
  if (session) return children;
  if (hasAnyOtherSession('hod_session')) return <Navigate to="/unauthorized" replace />;
  return <Navigate to="/login" replace />;
};

const StaffGuard = ({ children }) => {
  const session = sessionStorage.getItem('staff_session');
  if (session) return children;
  if (hasAnyOtherSession('staff_session')) return <Navigate to="/unauthorized" replace />;
  return <Navigate to="/login" replace />;
};

const StudentGuard = ({ children }) => {
  const session = sessionStorage.getItem('student_session');
  if (session) return children;
  if (hasAnyOtherSession('student_session')) return <Navigate to="/unauthorized" replace />;
  return <Navigate to="/login" replace />;
};

const ParentGuard = ({ children }) => {
  const session = sessionStorage.getItem('parent_session');
  if (session) return children;
  if (hasAnyOtherSession('parent_session')) return <Navigate to="/unauthorized" replace />;
  return <Navigate to="/login" replace />;
};

const AccountsGuard = ({ children }) => {
  const session = sessionStorage.getItem('accounts_session') || sessionStorage.getItem('admin_session') || sessionStorage.getItem('superadmin_session');
  if (session) return children;
  if (hasAnyOtherSession('accounts_session') && !sessionStorage.getItem('admin_session') && !sessionStorage.getItem('superadmin_session')) return <Navigate to="/unauthorized" replace />;
  return <Navigate to="/login" replace />;
};

const LibrarianGuard = ({ children }) => {
  const session = sessionStorage.getItem('librarian_session') || sessionStorage.getItem('admin_session') || sessionStorage.getItem('superadmin_session');
  if (session) return children;
  if (hasAnyOtherSession('librarian_session') && !sessionStorage.getItem('admin_session') && !sessionStorage.getItem('superadmin_session')) return <Navigate to="/unauthorized" replace />;
  return <Navigate to="/login" replace />;
};

const DriverGuard = ({ children }) => {
  const session = sessionStorage.getItem('driver_session');
  if (session) return children;
  if (hasAnyOtherSession('driver_session')) return <Navigate to="/unauthorized" replace />;
  return <Navigate to="/login" replace />;
};

const HostelGuard = ({ children }) => {
  const session = sessionStorage.getItem('hostel_session');
  if (session) return children;
  if (hasAnyOtherSession('hostel_session')) return <Navigate to="/unauthorized" replace />;
  return <Navigate to="/login" replace />;
};

const WatchmanGuard = ({ children }) => {
  const session = sessionStorage.getItem('watchman_session') || sessionStorage.getItem('admin_session') || sessionStorage.getItem('superadmin_session');
  if (session) return children;
  if (hasAnyOtherSession('watchman_session') && !sessionStorage.getItem('admin_session') && !sessionStorage.getItem('superadmin_session')) return <Navigate to="/unauthorized" replace />;
  return <Navigate to="/login" replace />;
};

const TransportComplaintRedirect = () => {
  const { id } = useParams();
  const driverSession = sessionStorage.getItem('driver_session');
  if (driverSession) {
    return <Navigate to={`/driver/complaint/${id}`} replace />;
  }
  return <Navigate to={`/admin/transport/complaints/${id}`} replace />;
};

function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('erp-theme') === 'dark' ? 'dark' : 'light');
  const [collegeSettings, setCollegeSettings] = useState({
    collegeName: '',
    primaryColor: '#0d9488',
    secondaryColor: '#059669'
  });

  // Derive the active token to re-trigger settings fetch on login / logout
  const getActiveToken = () => {
    const keys = ['superadmin_token', 'admin_token', 'subadmin_token', 'principal_token', 'hod_token', 'staff_token', 'student_token', 'parent_token', 'accounts_token', 'driver_token', 'hostel_token', 'watchman_token', 'librarian_token', 'placement_token'];
    for (const key of keys) {
      const val = sessionStorage.getItem(key);
      if (val) return val;
    }
    return '';
  };
  const [activeToken, setActiveToken] = useState(getActiveToken());

  // Poll for token changes every 2.5s so we react to SPA token updates without excess CPU wakeups
  useEffect(() => {
    const interval = setInterval(() => {
      const current = getActiveToken();
      if (current !== activeToken) {
        setActiveToken(current);
      }
    }, 2500);
    return () => clearInterval(interval);
  }, [activeToken]);

  useEffect(() => {
    const savedTheme = localStorage.getItem('erp-theme') === 'dark' ? 'dark' : 'light';
    setTheme(savedTheme);
    document.body.classList.toggle('dark', savedTheme === 'dark');
    document.documentElement.classList.toggle('dark', savedTheme === 'dark');

    // Fetch college settings
    const fetchCollegeSettings = async () => {
        if (false) {
        // fetch settings regardless
        return;
      }
      try {
        const res = await getSettings();
        if (res.data) {
          setCollegeSettings(res.data);
          if (res.data.primaryColor) {
            document.documentElement.style.setProperty('--primary-color', res.data.primaryColor);
            // Derive a darker/lighter shade if needed, or just use as main tint
            document.documentElement.style.setProperty('--brand-color', res.data.primaryColor);
          }
          if (res.data.secondaryColor) {
            document.documentElement.style.setProperty('--secondary-color', res.data.secondaryColor);
          }
        } else {
          setCollegeSettings(null);
        }
      } catch (err) {
        // keep existing collegeSettings on error
      }
    };

    fetchCollegeSettings();
  }, [activeToken]);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('erp-theme', newTheme);
    document.body.classList.toggle('dark', newTheme === 'dark');
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
  };

  return (
    <ErrorBoundary>
      <SettingsContext.Provider value={{ collegeSettings, setCollegeSettings }}>
        <ThemeContext.Provider value={{ theme, toggleTheme }}>
          <BrowserRouter>
            <ScrollToTop />
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/landing" element={<LandingPage />} />
            <Route path="/login" element={<UnifiedLogin />} />
            <Route path="/get-access" element={<GetAccess />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/unauthorized" element={<Unauthorized />} />
            <Route path="/upgrade-plan" element={<AdminGuard><UpgradePlan /></AdminGuard>} />
            <Route path="/register" element={<GetAccess />} />


            {/* Redirect old login pages to unified login */}
            <Route path="/admin/login" element={<Navigate to="/login" replace />} />
            <Route path="/principal/login" element={<Navigate to="/login" replace />} />
            <Route path="/hod/login" element={<Navigate to="/login" replace />} />
            <Route path="/staff/login" element={<Navigate to="/login" replace />} />
            <Route path="/student/login" element={<Navigate to="/login" replace />} />
            <Route path="/parent/login" element={<Navigate to="/login" replace />} />
            <Route path="/accounts/login" element={<Navigate to="/login" replace />} />
            <Route path="/hostel/login" element={<Navigate to="/login" replace />} />
            <Route path="/superadmin/login" element={<Navigate to="/login" replace />} />

            {/* ── SUPER ADMIN ROUTES ── */}
            <Route path="/superadmin" element={<SuperAdminGuard><SuperAdminLayout /></SuperAdminGuard>}>
              <Route index element={<Navigate to="/superadmin/dashboard" replace />} />
              <Route path="dashboard" element={<SuperAdminDashboard />} />
              <Route path="colleges" element={<SuperAdminColleges />} />
              <Route path="subscriptions" element={<SuperAdminSubscriptions />} />
            <Route path="demo-requests" element={<SuperAdminDemoRequests />} />
              <Route path="trials" element={<SuperAdminTrials />} />
              <Route path="payments" element={<SuperAdminPayments />} />
              <Route path="business-referrals" element={<SuperAdminReferrals />} />
              <Route path="business-referral" element={<BusinessReferralLanding />} />
              <Route path="business-referral/credit-card" element={<BusinessReferralCreditCard />} />
              <Route path="business-referral/insurance" element={<BusinessReferralInsurance />} />
              <Route path="business-referral/job-referral" element={<BusinessReferralJob />} />
              <Route path="business-referral/account-opening" element={<BusinessReferralAccountOpening />} />
              <Route path="business-referral/incentives" element={<BusinessReferralIncentives />} />
              <Route path="referrals" element={<PersonalReferrals />} />
              <Route path="business-referral/my-referrals" element={<PersonalReferrals />} />
              <Route path="referral-settings" element={<BusinessReferralSettings />} />
              <Route path="business-referral-settings" element={<BusinessReferralSettings />} />
              <Route path="college-multi-talent-event" element={<CollegeMultiTalentEvent />} />
              <Route path="multi-talent-event" element={<CollegeMultiTalentEvent />} />
              <Route path="reports" element={<SuperAdminReports />} />
              <Route path="settings" element={<SuperAdminSettings />} />
            </Route>

            {/* ── ADMIN ROUTES ── */}
            <Route path="/admin" element={<AdminGuard><GlobalLockdown><Layout /></GlobalLockdown></AdminGuard>}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard"     element={<Dashboard />} />
              <Route path="principal-management" element={<PrincipalManagement />} />
              <Route path="hostel-management" element={<HostelManagement />} />
              <Route path="hostel-requests" element={<HostelRequestsPage mode="admin" />} />
              <Route path="user-management" element={<UserManagement />} />
              <Route path="departments"   element={<DepartmentManagement />} />
              <Route path="departments/:id" element={<DepartmentDashboard />} />
              <Route path="hods"          element={<HodManagement />} />
              <Route path="students"      element={<StudentManagement />} />
              <Route path="student-registration" element={<StudentRegistration />} />
              <Route path="promotion"     element={<StudentPromotion />} />
              <Route path="staff"         element={<StaffManagement />} />
              <Route path="parents"       element={<ParentsManagement />} />
              <Route path="academic"      element={<AcademicStructure />} />
              <Route path="academic-master" element={<AcademicMaster />} />
              <Route
                path="student-section-allocation"
                element={<StudentSectionAllocation />}
              />
              <Route path="faculty-allocation" element={<FacultyAllocation />} />
              <Route path="class-advisor-allocation" element={<ClassAdvisorAllocation />} />
              <Route path="period-master" element={<PeriodMaster />} />
              <Route path="subjects"      element={<SubjectsManagement />} />
              <Route path="attendance"    element={<AttendanceManagement />} />
              <Route path="employee-attendance" element={<EmployeeAttendanceReports />} />
              <Route path="timetable"     element={<TimetableManagement />} />
              <Route path="exams"         element={<ExamsManagement />} />
              <Route path="marks"         element={<CgpaManagement />} />
              <Route path="marks-cgpa"    element={<CgpaManagement />} />
              <Route path="leaves"        element={<LeavesManagement />} />
              <Route path="fees"          element={<FeesManagement />} />
              <Route path="fee-structure" element={<FeeStructure />} />
              <Route path="hostel-requests" element={<HostelRequestsPage mode="accounts" />} />
              <Route path="quota-management" element={<QuotaManagement />} />
              <Route path="scholarship-management" element={<ScholarshipManagement />} />
              <Route
                path="student-welfare"
                element={<PrincipalStudentWelfare />}
              />
              <Route path="payroll"       element={<Salary />} />
              <Route path="reports"       element={<ReportsManagement />} />
              <Route path="library"       element={<LibraryManagement />} />
              <Route path="librarian-management" element={<LibrarianManagement />} />
              <Route path="transport"     element={<TransportManagement />} />
              <Route path="transport/complaints/:id" element={<ResolveComplaintPage />} />
              <Route path="bus-tracking"  element={<AdminBusTrackingPage />} />
              <Route path="buses"         element={<AdminBusTrackingPage />} />
              <Route path="drivers"       element={<DriverManagement />} />
              <Route path="transport-incharge" element={<TransportInchargeManagement />} />
              <Route path="hostel"        element={<HostelDashboard />} />
              <Route path="hostel-dashboard" element={<HostelDashboard />} />
              <Route path="placement"     element={<PlacementManagement />} />
              <Route path="placements"    element={<PlacementManagement />} />
              <Route path="placement-management" element={<PlacementOfficerManagement />} />
              <Route path="assignments"   element={<AdminAssignments />} />
              <Route path="accounts-management" element={<AccountsOfficerManagement />} />
              <Route path="watchman" element={<AdminWatchmanManagement />} />
              <Route path="watchman-management" element={<AdminWatchmanManagement />} />
              <Route path="watchman-monitoring" element={<AdminWatchmanTracking />} />
              <Route path="watchman-tracking" element={<AdminWatchmanTracking />} />
              <Route path="visitor-approvals" element={<AdminWatchmanTracking defaultTab="visitor_approvals" />} />
              <Route path="visitor-approval" element={<AdminWatchmanTracking defaultTab="visitor_approvals" />} />
              <Route path="student-entry-management" element={<AdminWatchmanTracking />} />
              <Route path="parcels" element={<AdminDeliveryParcelManagement />} />
              <Route path="parcel" element={<AdminDeliveryParcelManagement />} />
              <Route path="deliveries" element={<AdminDeliveryParcelManagement />} />
              <Route path="delivery" element={<AdminDeliveryParcelManagement />} />
              <Route path="delivery-dashboard" element={<AdminDeliveryParcelManagement />} />
              <Route path="delivery-parcels" element={<AdminDeliveryParcelManagement />} />
              <Route path="delivery-and-parcels" element={<AdminDeliveryParcelManagement />} />
              <Route path="parcel-management" element={<AdminDeliveryParcelManagement />} />
              <Route path="delivery-management" element={<AdminDeliveryParcelManagement />} />
              <Route path="ai"            element={<AIAssistant />} />
              <Route path="announcements" element={<AnnouncementsManagement />} />
              <Route path="permissions"   element={<RolePermissions />} />
              <Route path="settings"      element={<SettingsSecurity />} />
              <Route path="activity-logs" element={<ActivityLogs />} />
              <Route path="analytics"     element={<SystemAnalytics />} />
              <Route path="subscription"  element={<AdminSubscription />} />
              <Route path="business-referral" element={<BusinessReferralLanding />} />
              <Route path="business-referral/incentives" element={<BusinessReferralIncentives />} />
              <Route path="business-referral/credit-card" element={<BusinessReferralCreditCard />} />
              <Route path="business-referral/insurance" element={<BusinessReferralInsurance />} />
              <Route path="business-referral/job-referral" element={<BusinessReferralJob />} />
              <Route path="business-referral/account-opening" element={<BusinessReferralAccountOpening />} />
              <Route path="business-referrals" element={<AdminReferralManagement />} />
              <Route path="referrals" element={<PersonalReferrals />} />
              <Route path="business-referral/my-referrals" element={<PersonalReferrals />} />
            </Route>



            {/* ── PRINCIPAL ROUTES ── */}
            <Route path="/principal" element={<PrincipalGuard><GlobalLockdown><PrincipalLayout /></GlobalLockdown></PrincipalGuard>}>
              <Route index element={<Navigate to="/principal/dashboard" replace />} />
              <Route path="dashboard"     element={<PrincipalDashboard />} />
              <Route path="approvals"     element={<PrincipalApprovals />} />
              <Route path="departments"   element={<PrincipalDepartments />} />
              <Route path="hods"          element={<PrincipalHodManagement />} />
              <Route path="staff"         element={<PrincipalStaffOverview />} />
              <Route path="students"      element={<PrincipalStudentsOverview />} />
              <Route path="attendance"    element={<PrincipalAttendanceAnalytics />} />
              <Route path="exams"         element={<PrincipalExamsResults />} />
              <Route path="assignments"   element={<PrincipalAssignments />} />
              <Route path="fees"          element={<PrincipalFeesOverview />} />
              <Route path="communication" element={<PrincipalCommunicationCenter />} />
              <Route path="announcements" element={<PrincipalAnnouncements />} />
              <Route path="meetings"       element={<PrincipalMeetingsEvents />} />
              <Route path="academic-planning" element={<PrincipalAcademicPlanning />} />
              <Route path="faculty-performance" element={<PrincipalFacultyPerformance />} />
              <Route path="student-welfare" element={<PrincipalStudentWelfare />} />
              <Route path="staff-support" element={<PrincipalStaffSupport />} />
              <Route path="reports"       element={<PrincipalReports />} />
              <Route path="placement"     element={<PrincipalPlacements />} />
              <Route path="placements"    element={<PrincipalPlacements />} />
              <Route path="settings"      element={<Settings />} />
              <Route path="referrals"     element={<PersonalReferrals />} />
              <Route path="business-referral" element={<BusinessReferralLanding />} />
              <Route path="business-referral/incentives" element={<BusinessReferralIncentives />} />
              <Route path="business-referral/credit-card" element={<BusinessReferralCreditCard />} />
              <Route path="business-referral/insurance" element={<BusinessReferralInsurance />} />
              <Route path="business-referral/job-referral" element={<BusinessReferralJob />} />
              <Route path="business-referral/account-opening" element={<BusinessReferralAccountOpening />} />
              <Route path="parcels"       element={<StaffDeliveryParcelPage />} />
              <Route path="deliveries"    element={<StaffDeliveryParcelPage />} />
            </Route>

            {/* ── HOD ROUTES ── */}
            <Route path="/hod" element={<HodGuard><GlobalLockdown><HodLayout /></GlobalLockdown></HodGuard>}>
              <Route index element={<HodDashboard />} />
              <Route path="students"      element={<StudentRegistration />} />
              <Route path="student-registration" element={<StudentRegistration />} />
              <Route path="staff"         element={<HodStaff />} />
              <Route path="attendance"    element={<AttendanceManagement />} />
              <Route path="marks"         element={<HodMarks />} />
              <Route path="timetable"     element={<HodTimetable />} />
              <Route path="substitution"  element={<HodSubstitution />} />
              <Route path="assignments"   element={<HodAssignments />} />
              <Route path="subjects"      element={<HodSubjects />} />
              <Route path="faculty-allocation" element={<HodFacultyAllocation />} />
              <Route path="exams"         element={<HodExams />} />
              <Route path="promotion"     element={<StudentPromotion />} />
              <Route path="reports"       element={<HodReports />} />
              <Route path="leaves"        element={<HodLeaves />} />
              <Route path="announcements" element={<HodAnnouncements />} />
              <Route path="payroll"       element={<HodPayroll />} />
              <Route path="support"       element={<HodSupport />} />
              <Route path="placement"     element={<HodPlacements />} />
              <Route path="placements"    element={<HodPlacements />} />
              <Route path="library"       element={<HodLibrary />} />
              <Route path="settings"      element={<HodSettings />} />
              <Route path="referrals"     element={<PersonalReferrals />} />
              <Route path="business-referral" element={<BusinessReferralLanding />} />
              <Route path="business-referral/incentives" element={<BusinessReferralIncentives />} />
              <Route path="business-referral/credit-card" element={<BusinessReferralCreditCard />} />
              <Route path="business-referral/insurance" element={<BusinessReferralInsurance />} />
              <Route path="business-referral/job-referral" element={<BusinessReferralJob />} />
              <Route path="business-referral/account-opening" element={<BusinessReferralAccountOpening />} />
              <Route path="parcels"       element={<StaffDeliveryParcelPage />} />
              <Route path="deliveries"    element={<StaffDeliveryParcelPage />} />
            </Route>

            {/* ── STAFF ROUTES ── */}
            <Route path="/staff" element={<StaffGuard><GlobalLockdown><StaffLayout /></GlobalLockdown></StaffGuard>}>
              <Route index element={<Navigate to="/staff/dashboard" replace />} />
              <Route path="dashboard"  element={<StaffDashboard />} />
              <Route path="attendance" element={<StaffAttendance />} />
              <Route path="marks"      element={<StaffMarks />} />
              <Route path="assignments" element={<StaffAssignments />} />
              <Route path="timetable"  element={<StaffTimetable />} />
              <Route path="students"   element={<StaffStudents />} />
              <Route path="leaves"     element={<StaffLeaves />} />
              <Route path="announcements" element={<StaffAnnouncements />} />
              <Route path="exams"      element={<StaffExams />} />
              <Route path="payroll"    element={<StaffPayroll />} />
              <Route path="placement"  element={<StaffPlacements />} />
              <Route path="placements" element={<StaffPlacements />} />
              <Route path="library"    element={<StaffLibrary />} />
              <Route path="support"    element={<StaffSupport />} />
              <Route path="settings"   element={<StaffSettings />} />
              <Route path="profile"    element={<StaffSettings />} />
              <Route path="parcels"    element={<StaffDeliveryParcelPage />} />
              <Route path="deliveries" element={<StaffDeliveryParcelPage />} />
              <Route path="referrals"  element={<PersonalReferrals />} />
              <Route path="business-referral" element={<BusinessReferralLanding />} />
              <Route path="business-referral/incentives" element={<BusinessReferralIncentives />} />
              <Route path="business-referral/credit-card" element={<BusinessReferralCreditCard />} />
              <Route path="business-referral/insurance" element={<BusinessReferralInsurance />} />
              <Route path="business-referral/job-referral" element={<BusinessReferralJob />} />
              <Route path="business-referral/account-opening" element={<BusinessReferralAccountOpening />} />
            </Route>

            {/* ── STUDENT ROUTES ── */}
            <Route path="/student" element={<StudentGuard><GlobalLockdown><StudentLayout /></GlobalLockdown></StudentGuard>}>
              <Route index element={<Navigate to="/student/dashboard" replace />} />
              <Route path="dashboard"   element={<StudentDashboard />} />
              <Route path="attendance"  element={<StudentAttendance />} />
              <Route path="marks"       element={<StudentMarks />} />
              <Route path="assignments" element={<StudentAssignments />} />
              <Route path="fees"        element={<StudentFees />} />
              <Route path="timetable"   element={<StudentTimetable />} />
              <Route path="leaves"      element={<StudentLeaves />} />
              <Route path="settings"    element={<StudentSettings />} />
              <Route path="announcements" element={<StudentAnnouncements />} />
              <Route path="exams"       element={<StudentExams />} />
              <Route path="hostel"      element={<StudentHostel />} />
              <Route path="placement"   element={<StudentPlacements />} />
              <Route path="placements"  element={<StudentPlacements />} />
              <Route path="library"     element={<StudentLibrary />} />
              <Route path="welfare"     element={<StudentWelfare />} />
              <Route path="transport"   element={<StudentTransport />} />
              <Route path="referrals"   element={<PersonalReferrals />} />
              <Route path="business-referral" element={<BusinessReferralLanding />} />
              <Route path="business-referral/incentives" element={<BusinessReferralIncentives />} />
              <Route path="business-referral/credit-card" element={<BusinessReferralCreditCard />} />
              <Route path="business-referral/insurance" element={<BusinessReferralInsurance />} />
              <Route path="business-referral/job-referral" element={<BusinessReferralJob />} />
              <Route path="business-referral/account-opening" element={<BusinessReferralAccountOpening />} />
            </Route>

            {/* ── PARENT ROUTES ── */}
            <Route path="/parent" element={<ParentGuard><GlobalLockdown><ParentLayout /></GlobalLockdown></ParentGuard>}>
              <Route index element={<Navigate to="/parent/dashboard" replace />} />
              <Route path="dashboard" element={<ParentDashboard />} />
              <Route path="attendance" element={<ParentAttendance />} />
              <Route path="marks" element={<ParentMarks />} />
              <Route path="fees" element={<ParentFees />} />
              <Route path="notifications" element={<ParentNotifications />} />
              <Route path="leaves" element={<ParentLeaves />} />
              <Route path="timetable" element={<ParentTimetable />} />
              <Route path="exams" element={<ParentTimetable />} />
              <Route path="transport" element={<ParentTransport />} />
              <Route path="referrals" element={<PersonalReferrals />} />
              <Route path="business-referral" element={<BusinessReferralLanding />} />
              <Route path="business-referral/incentives" element={<BusinessReferralIncentives />} />
              <Route path="business-referral/credit-card" element={<BusinessReferralCreditCard />} />
              <Route path="business-referral/insurance" element={<BusinessReferralInsurance />} />
              <Route path="business-referral/job-referral" element={<BusinessReferralJob />} />
              <Route path="business-referral/account-opening" element={<BusinessReferralAccountOpening />} />
            </Route>

            {/* ── ACCOUNTS ROUTES ── */}
            <Route path="/accounts" element={<AccountsGuard><GlobalLockdown><AccountsLayout /></GlobalLockdown></AccountsGuard>}>
              <Route index element={<Navigate to="/accounts/dashboard" replace />} />
              <Route path="dashboard" element={<AccountsDashboard />} />
              <Route path="document-tracker" element={<DocumentTracker />} />
              <Route path="fee-structure" element={<FeeStructure />} />
              <Route path="hostel-requests" element={<HostelRequestsPage mode="accounts" />} />
              <Route path="quota-management" element={<QuotaManagement />} />
              <Route path="scholarship-management" element={<ScholarshipManagement />} />
              <Route path="student-registration" element={<StudentRegistration />} />
              <Route path="fees-collection" element={<FeesCollection />} />
              <Route path="pending-fees" element={<PendingFees />} />
              <Route path="payment-history" element={<PaymentHistory />} />
              <Route path="daily-attendance" element={<DailyAttendance />} />
              <Route path="attendance" element={<DailyAttendance />} />
              <Route path="salary" element={<Salary />} />
              <Route path="receipts" element={<Receipts />} />
              <Route path="expenses" element={<Expenses />} />
              <Route path="reports" element={<AccountsReports />} />
              <Route path="scholarships" element={<Scholarships />} />
              <Route path="referrals" element={<PersonalReferrals />} />
              <Route path="business-referral" element={<BusinessReferralLanding />} />
              <Route path="business-referral/incentives" element={<BusinessReferralIncentives />} />
              <Route path="business-referral/credit-card" element={<BusinessReferralCreditCard />} />
              <Route path="business-referral/insurance" element={<BusinessReferralInsurance />} />
              <Route path="business-referral/job-referral" element={<BusinessReferralJob />} />
              <Route path="business-referral/account-opening" element={<BusinessReferralAccountOpening />} />
            </Route>

            {/* ── DRIVER ROUTES ── */}
            <Route path="/driver" element={<DriverGuard><GlobalLockdown><DriverLayout /></GlobalLockdown></DriverGuard>}>
              <Route index element={<Navigate to="/driver/dashboard" replace />} />
              <Route path="dashboard" element={<DriverDashboard />} />
              <Route path="route" element={<DriverRoute />} />
              <Route path="students" element={<DriverStudents />} />
              <Route path="trip" element={<DriverTripManagement />} />
              <Route path="trips" element={<DriverTripManagement />} />
              <Route path="vehicle" element={<DriverVehicle />} />
              <Route path="tasks" element={<DriverTasks />} />
              <Route path="tasks/:id" element={<ResolveComplaintPage />} />
              <Route path="complaint/:id" element={<ResolveComplaintPage />} />
              <Route path="payroll" element={<DriverPayroll />} />
              <Route path="leaves" element={<DriverLeaves />} />
              <Route path="leave-request" element={<DriverLeaves />} />
              <Route path="notifications" element={<DriverNotifications />} />
              <Route path="attendance" element={<DriverAttendance />} />
              <Route path="referrals"  element={<PersonalReferrals />} />
              <Route path="business-referral" element={<BusinessReferralLanding />} />
              <Route path="business-referral/incentives" element={<BusinessReferralIncentives />} />
              <Route path="business-referral/credit-card" element={<BusinessReferralCreditCard />} />
              <Route path="business-referral/insurance" element={<BusinessReferralInsurance />} />
              <Route path="business-referral/job-referral" element={<BusinessReferralJob />} />
              <Route path="business-referral/account-opening" element={<BusinessReferralAccountOpening />} />
            </Route>

            {/* ── DRIVER INCHARGE ROUTES ── */}
            <Route path="/driver-incharge" element={<DriverInchargeGuard><GlobalLockdown><DriverInchargeLayout /></GlobalLockdown></DriverInchargeGuard>}>
              <Route index element={<Navigate to="/driver-incharge/dashboard" replace />} />
              <Route path="dashboard" element={<DriverInchargeDashboard defaultSection="dashboard" />} />
              <Route path="drivers" element={<DriverInchargeDashboard defaultSection="all" />} />
              <Route path="active-drivers" element={<DriverInchargeDashboard defaultSection="active" />} />
              <Route path="inactive-drivers" element={<DriverInchargeDashboard defaultSection="inactive" />} />
              <Route path="expiring-licenses" element={<DriverInchargeDashboard defaultSection="expiring" />} />
              <Route path="profiles" element={<DriverInchargeDashboard defaultSection="profiles" />} />
              <Route path="buses" element={<AdminBusTrackingPage />} />
              <Route path="vehicles" element={<DriverInchargeDashboard defaultSection="vehicles" />} />
              <Route path="routes" element={<DriverInchargeDashboard defaultSection="routes" />} />
              <Route path="trips" element={<DriverInchargeDashboard defaultSection="trips" />} />
              <Route path="attendance" element={<DriverInchargeDashboard defaultSection="attendance" />} />
              <Route path="leaves" element={<DriverInchargeDashboard defaultSection="leaves" />} />
              <Route path="tasks" element={<DriverInchargeDashboard defaultSection="tasks" />} />
              <Route path="reports" element={<DriverInchargeDashboard defaultSection="reports" />} />
              <Route path="profile" element={<DriverInchargeDashboard defaultSection="profile" />} />
            </Route>

            {/* ── HOSTEL WARDEN ROUTES ── */}
            <Route path="/hostel" element={<HostelGuard><GlobalLockdown><HostelLayout /></GlobalLockdown></HostelGuard>}>
              <Route index element={<Navigate to="/hostel/dashboard" replace />} />
              <Route path="dashboard" element={<HostelDashboard />} />
              <Route path="blocks" element={<HostelDashboard defaultTab="Hostel Blocks" />} />
              <Route path="rooms" element={<HostelDashboard defaultTab="Rooms" />} />
              <Route path="allocations" element={<HostelDashboard defaultTab="Student Allocation" />} />
              <Route path="requests" element={<HostelRequestsPage mode="hostel" />} />
              <Route path="gate-passes" element={<HostelDashboard defaultTab="Gate Passes" />} />
              <Route path="wardens" element={<HostelDashboard defaultTab="Wardens" />} />
              <Route path="mess-menu" element={<HostelDashboard defaultTab="Mess Menu" />} />
              <Route path="fees" element={<HostelDashboard defaultTab="Hostel Fees" />} />
              <Route path="complaints" element={<HostelDashboard defaultTab="Complaints" />} />
              <Route path="visitors" element={<HostelDashboard defaultTab="Visitors" />} />
              <Route path="attendance" element={<HostelDashboard defaultTab="Attendance" />} />
              <Route path="reports" element={<HostelDashboard defaultTab="Reports" />} />
              <Route path="referrals" element={<PersonalReferrals />} />
              <Route path="business-referral" element={<BusinessReferralLanding />} />
              <Route path="business-referral/incentives" element={<BusinessReferralIncentives />} />
              <Route path="business-referral/credit-card" element={<BusinessReferralCreditCard />} />
              <Route path="business-referral/insurance" element={<BusinessReferralInsurance />} />
              <Route path="business-referral/job-referral" element={<BusinessReferralJob />} />
              <Route path="business-referral/account-opening" element={<BusinessReferralAccountOpening />} />
            </Route>

            {/* ── LIBRARIAN ROUTES ── */}
            <Route path="/librarian" element={<LibrarianGuard><GlobalLockdown><LibrarianLayout /></GlobalLockdown></LibrarianGuard>}>
              <Route index element={<Navigate to="/librarian/dashboard" replace />} />
              <Route path="dashboard" element={<LibrarianDashboard defaultTab="Dashboard" />} />
              <Route path="books" element={<LibrarianDashboard defaultTab="Book Inventory" />} />
              <Route path="issued" element={<LibrarianDashboard defaultTab="Issued Books" />} />
              <Route path="returned-books" element={<LibrarianDashboard defaultTab="Returned Books" />} />
              <Route path="circulation" element={<LibrarianDashboard defaultTab="Issued Books" />} />
              <Route path="returns" element={<LibrarianDashboard defaultTab="Return Requests" />} />
              <Route path="clearance" element={<LibrarianDashboard defaultTab="Clearance Requests" />} />
              <Route path="reservations" element={<LibrarianDashboard defaultTab="Reservations" />} />
              <Route path="digital" element={<LibrarianDashboard defaultTab="Digital Library" />} />
              <Route path="members" element={<LibrarianDashboard defaultTab="Student Members" />} />
              <Route path="reports" element={<LibrarianDashboard defaultTab="Fines & Analytics" />} />
              <Route path="referrals" element={<PersonalReferrals />} />
              <Route path="business-referral" element={<BusinessReferralLanding />} />
              <Route path="business-referral/incentives" element={<BusinessReferralIncentives />} />
              <Route path="business-referral/credit-card" element={<BusinessReferralCreditCard />} />
              <Route path="business-referral/insurance" element={<BusinessReferralInsurance />} />
              <Route path="business-referral/job-referral" element={<BusinessReferralJob />} />
              <Route path="business-referral/account-opening" element={<BusinessReferralAccountOpening />} />
            </Route>

            {/* ── PLACEMENT OFFICER ROUTES ── */}
            <Route path="/placement" element={<PlacementGuard><GlobalLockdown><PlacementLayout /></GlobalLockdown></PlacementGuard>}>
              <Route index element={<Navigate to="/placement/dashboard" replace />} />
              <Route path="dashboard" element={<PlacementDashboard defaultTab="Dashboard" />} />
              <Route path="companies" element={<PlacementDashboard defaultTab="Companies" />} />
              <Route path="jobs" element={<PlacementDashboard defaultTab="Job Openings" />} />
              <Route path="applications" element={<PlacementDashboard defaultTab="Applications" />} />
              <Route path="eligibility" element={<PlacementDashboard defaultTab="Eligibility Tracker" />} />
              <Route path="training" element={<PlacementDashboard defaultTab="Training Programs" />} />
              <Route path="interviews" element={<PlacementDashboard defaultTab="Interviews" />} />
              <Route path="selections" element={<PlacementDashboard defaultTab="Selected Students" />} />
              <Route path="reports" element={<PlacementDashboard defaultTab="Reports" />} />
              <Route path="referrals" element={<PersonalReferrals />} />
              <Route path="business-referral" element={<BusinessReferralLanding />} />
              <Route path="business-referral/incentives" element={<BusinessReferralIncentives />} />
              <Route path="business-referral/credit-card" element={<BusinessReferralCreditCard />} />
              <Route path="business-referral/insurance" element={<BusinessReferralInsurance />} />
              <Route path="business-referral/job-referral" element={<BusinessReferralJob />} />
              <Route path="business-referral/account-opening" element={<BusinessReferralAccountOpening />} />
              <Route path="parcels"       element={<StaffDeliveryParcelPage />} />
              <Route path="deliveries"    element={<StaffDeliveryParcelPage />} />
            </Route>

            {/* ── WATCHMAN ROUTES ── */}
            <Route path="/watchman" element={<WatchmanGuard><GlobalLockdown><WatchmanLayout /></GlobalLockdown></WatchmanGuard>}>
              <Route index element={<Navigate to="/watchman/dashboard" replace />} />
              <Route path="dashboard" element={<WatchmanDashboard />} />
              <Route path="campus-in-out" element={<CampusInOutPage />} />
              <Route path="campus-movement" element={<CampusInOutPage />} />
              <Route path="register-person" element={<RegisterPersonPage />} />
              <Route path="register" element={<RegisterPersonPage />} />
              <Route path="visitor-entry" element={<VisitorEntryPage />} />
              <Route path="visitor-exit" element={<VisitorExitPage />} />
              <Route path="visitor-pass-verification" element={<QrVerificationPage />} />
              <Route path="qr-verification" element={<QrVerificationPage />} />
              <Route path="pre-registered" element={<PreRegisteredVisitorsPage />} />
              <Route path="parcels" element={<DeliveryParcelPage />} />
              <Route path="parcel" element={<DeliveryParcelPage />} />
              <Route path="deliveries" element={<DeliveryParcelPage />} />
              <Route path="delivery" element={<DeliveryParcelPage />} />
              <Route path="delivery-parcels" element={<DeliveryParcelPage />} />
              <Route path="delivery-dashboard" element={<DeliveryParcelPage />} />
              <Route path="vehicle-register" element={<VehicleRegisterPage />} />
              <Route path="vehicles" element={<VehicleRegisterPage />} />
              <Route path="bus-tracking" element={<BusEntryTrackingPage />} />
              <Route path="buses" element={<BusEntryTrackingPage />} />
              <Route path="members-register" element={<CampusMembersRegisterPage />} />
              <Route path="members" element={<CampusMembersRegisterPage />} />
              <Route path="student-register" element={<CampusMembersRegisterPage defaultTab="student" />} />
              <Route path="staff-register" element={<CampusMembersRegisterPage defaultTab="staff" />} />
              <Route path="hod-register" element={<CampusMembersRegisterPage defaultTab="hod" />} />
              <Route path="attendance-shift" element={<AttendanceShiftPage />} />
              <Route path="attendance" element={<AttendanceShiftPage />} />
              <Route path="leaves" element={<WatchmanLeaves />} />
              <Route path="leave-request" element={<WatchmanLeaves />} />
              <Route path="payroll" element={<WatchmanPayroll />} />
              <Route path="incidents" element={<IncidentReportsPage />} />
              <Route path="visitor-history" element={<VisitorHistoryPage />} />
              <Route path="verify" element={<QrVerificationPage />} />
              <Route path="notifications" element={<WatchmanNotificationsPage />} />
              <Route path="profile" element={<WatchmanProfilePage />} />
              <Route path="settings" element={<WatchmanProfilePage />} />
              <Route path="change-password" element={<WatchmanChangePasswordPage />} />
            </Route>

            {/* Direct Verification Route for Mobile Camera / Google Lens Scans */}
            <Route path="/verify-gate-pass" element={<QrVerificationPage />} />

            {/* Convenience Aliases */}
            <Route path="/transport/complaints/:id" element={<TransportComplaintRedirect />} />
            <Route path="/transport" element={<Navigate to="/admin/transport" replace />} />
            <Route path="/delivery-dashboard" element={<Navigate to="/admin/parcels" replace />} />
            <Route path="/parcels" element={<Navigate to="/admin/parcels" replace />} />
            <Route path="/deliveries" element={<Navigate to="/admin/parcels" replace />} />

            {/* Catch-all Wildcard Route: Placed at the very end so all role and public routes resolve first */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        </ThemeContext.Provider>
      </SettingsContext.Provider>
    </ErrorBoundary>
  );
}

export default App;











