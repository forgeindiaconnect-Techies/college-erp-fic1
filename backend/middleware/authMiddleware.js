import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { context } from '../context.js';
import College from '../models/College.js';
import { calculateSubscriptionStatus } from '../utils/subscriptionHelper.js';

export const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.query && req.query.token) {
    token = req.query.token;
  }

  if (token) {
    try {
      // Accept frontend mock tokens to prevent 401 redirect loops in demo mode
      if (token.startsWith('mock-')) {
        let role = 'Student';
        if (token.includes('-superadmin')) role = 'Super Admin';
        else if (token.includes('-subadmin')) role = 'Sub Admin';
        else if (token.includes('-admin')) role = 'Admin';
        else if (token.includes('-principal')) role = 'Principal';
        else if (token.includes('-hod')) role = 'HOD';
        else if (token.includes('-staff')) role = 'Staff';
        else if (token.includes('-parent')) role = 'Parent';
        else if (token.includes('-accounts')) role = 'Accounts';
        else if (token.includes('-hostel')) role = 'Hostel';
        else if (token.includes('-driver')) role = 'Driver';
        else if (token.includes('-placement')) role = 'Placement';
        else if (token.includes('-librarian')) role = 'Librarian';
        else if (token.includes('-watchman')) role = 'Watchman';
        
        let referenceId = null;
        if (token.includes('-dynamic-')) {
          referenceId = token.split('-dynamic-')[1];
        } else if (role === 'Student' || role === 'Parent') {
          // Default mock student ID used in pre-seeded database
          referenceId = 'CS2022001';
        }
        
        let tenantId = 'mock_college_id';
        if (token.includes('-tenant-')) {
          tenantId = token.split('-tenant-')[1];
        }
        
        const permissions = role === 'Sub Admin' ? ['manage_students', 'manage_staff', 'manage_attendance'] : undefined;
        
        req.user = { role, _id: 'mock-id', department: 'Computer Science Engineering', referenceId, permissions, tenantId, collegeId: tenantId };
        return next();
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret_key');
      req.user = await User.findById(decoded.id).select('-password').setOptions({ skipTenant: true });

      if (!req.user) {
        return res.status(401).json({ message: 'Not authorized, user not found' });
      }

      // Mobile RBAC: If request originated from Mobile App, enforce permitted 7 roles
      const isMobileReq = decoded.clientPlatform === 'mobile' || req.headers['x-client-platform'] === 'mobile';
      const MOBILE_ALLOWED_ROLES = ['Staff', 'Student', 'Driver', 'Watchman', 'Parent', 'HOD', 'DriverIncharge', 'Transport Incharge'];
      if (isMobileReq && !MOBILE_ALLOWED_ROLES.includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: `Access Denied: Mobile Application APIs are restricted to Staff, Student, Driver, Watchman, Parent, HOD, and Transport Incharge roles only. Role '${req.user.role}' is unauthorized.`
        });
      }

      // Scope tenant context immediately upon authentication
      const store = context.getStore();
      if (req.user.role === 'Super Admin') {
        const requestedTenant = req.headers['x-tenant-id'] || req.headers['X-Tenant-Id'] || req.query.collegeId;
        if (requestedTenant && requestedTenant !== 'system' && requestedTenant !== 'all') {
          req.collegeId = requestedTenant;
          if (store) {
            store.set('collegeId', requestedTenant);
            const targetCol = await College.findOne({
              $or: [
                { tenantId: requestedTenant },
                { _id: (typeof requestedTenant === 'string' && requestedTenant.length === 24) ? requestedTenant : null }
              ]
            }).lean().setOptions({ skipTenant: true });
            if (targetCol) {
              store.set('collegeIds', [targetCol.tenantId, targetCol._id.toString(), targetCol._id]);
            } else {
              store.set('collegeIds', [requestedTenant]);
            }
          }
        } else {
          req.collegeId = 'system';
          if (store) store.set('collegeId', 'system');
        }
      } else {
        const tenantId = req.user.tenantId || req.user.collegeId;
        if (tenantId && tenantId !== 'system') {
          req.collegeId = tenantId;
          if (store) store.set('collegeId', tenantId);

          const college = await College.findOne({
            $or: [
              { tenantId: tenantId },
              { _id: (typeof tenantId === 'string' && tenantId.length === 24) ? tenantId : null }
            ]
          }).lean().setOptions({ skipTenant: true });

          if (college && store) {
            store.set('collegeIds', [college.tenantId, college._id.toString(), college._id]);
          } else if (store) {
            store.set('collegeIds', [tenantId]);
          }

          if (college && (college.isActive === false || college.subscriptionStatus === 'Deactivated' || college.subscriptionStatus === 'Suspended' || college.subscriptionStatus === 'Pending Approval')) {
            const isPending = college.subscriptionStatus === 'Pending Approval';
            const isSuspended = college.subscriptionStatus === 'Suspended';
            return res.status(403).json({
              success: false,
              isDeactivated: true,
              message: isPending
                ? 'Your college registration and subscription are currently pending Super Admin approval.'
                : isSuspended
                ? 'Your college subscription has been suspended by Super Admin. Please contact support.'
                : 'College is deactivated. Please contact Super Admin.'
            });
          }
        }
      }

      return next();
    } catch (err) {
      console.error(err);
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    res.status(401).json({ message: 'Not authorized, no token' });
  }
};

export const authorize = (...roles) => {
  const lowerRoles = roles.map(r => String(r || '').toLowerCase().trim());
  return (req, res, next) => {
    const userRole = String(req.user?.role || '').toLowerCase().trim();
    if (!req.user || (lowerRoles.length > 0 && !lowerRoles.includes(userRole))) {
      return res.status(403).json({ message: `User role ${req.user?.role || 'Unknown'} is not authorized` });
    }
    next();
  };
};

export const departmentScope = (req, res, next) => {
  // Admin, Principal, Accounts, Librarian, and Placement have unrestricted global access, never filter query
  const role = req.user?.role?.toLowerCase() || '';
  if (req.user && role !== 'admin' && role !== 'principal' && role !== 'sub admin' && role !== 'accounts' && role !== 'librarian' && role !== 'library' && role !== 'placement' && role !== 'placement officer') {
    // If it's a mock token, bypass strict backend department scoping 
    // since the frontend handles scoping and the mock department is hardcoded
    if (req.user._id !== 'mock-id' && req.user.department) {
      req.dept = req.user.department;
    }
  }
  next();
};

export const requirePermission = (moduleName) => {
  return (req, res, next) => {
    const role = req.user?.role?.toLowerCase() || '';
    // Admin has access to all modules implicitly
    if (req.user && role === 'admin') {
      return next();
    }
    
    // For Sub Admin, check if they have the specific permission
    if (req.user && role === 'sub admin') {
      if (!req.user.permissions || !req.user.permissions.includes(moduleName)) {
        return res.status(403).json({ message: `Sub Admin is not authorized to access module: ${moduleName}` });
      }
    }
    
    // Other roles bypass this specific permission check (they should be blocked by authorize() if not allowed)
    next();
  };
};

export const collegeScope = async (req, res, next) => {
  if (req.user) {
    const store = context.getStore();
    if (req.user.role === 'Super Admin') {
      const requestedTenant = req.headers['x-tenant-id'] || req.headers['X-Tenant-Id'] || req.query.collegeId;
      if (requestedTenant && requestedTenant !== 'system' && requestedTenant !== 'all') {
        req.collegeId = requestedTenant;
        if (store) {
          store.set('collegeId', requestedTenant);
          const targetCol = await College.findOne({
            $or: [
              { tenantId: requestedTenant },
              { _id: (typeof requestedTenant === 'string' && requestedTenant.length === 24) ? requestedTenant : null }
            ]
          }).lean().setOptions({ skipTenant: true });
          if (targetCol) {
            store.set('collegeIds', [targetCol.tenantId, targetCol._id.toString(), targetCol._id]);
          } else {
            store.set('collegeIds', [requestedTenant]);
          }
        }
      } else {
        req.collegeId = 'system';
        if (store) store.set('collegeId', 'system');
      }
    } else {
      const tenantId = req.user.tenantId || req.user.collegeId;
      req.collegeId = tenantId;
      if (store && tenantId) {
        store.set('collegeId', tenantId);
        if (!store.get('collegeIds')) {
          const college = await College.findOne({
            $or: [
              { tenantId: tenantId },
              { _id: (typeof tenantId === 'string' && tenantId.length === 24) ? tenantId : null }
            ]
          }).lean().setOptions({ skipTenant: true });
          if (college) {
            store.set('collegeIds', [college.tenantId, college._id.toString(), college._id]);
          } else {
            store.set('collegeIds', [tenantId]);
          }
        }
      }
    }
  }
  next();
};

export const checkSubscription = async (req, res, next) => {
  try {
    const tenantId = req.user?.tenantId || req.collegeId;
    if (tenantId && tenantId !== 'system' && tenantId !== 'mock_college_id') {
      const college = await College.findOne({ tenantId });
      if (college) {
        const subscription = calculateSubscriptionStatus(college);
        if (subscription.status === 'Expired') {
          return res.status(403).json({ message: 'Subscription Expired. Access restricted. Please renew/upgrade.' });
        }
      }
    }
    next();
  } catch (error) {
    next(error);
  }
};

export { checkCollegeStatus } from './checkCollegeStatus.js';

