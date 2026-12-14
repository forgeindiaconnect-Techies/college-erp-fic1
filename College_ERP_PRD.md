# Product Requirements Document (PRD)
# College ERP Software — Multi-Tenant Campus Management Platform

**Document Version:** 1.0  
**Date:** December 14, 2026  
**Status:** Living Specification (Audited Against Current Repository State)  
**Target Audience:** Project Managers, Software Engineers, QA Engineers, DevOps, and Institutional Clients  

---

## Table of Contents
1. [Project Overview and Objectives](#1-project-overview-and-objectives)
2. [User Roles and Permissions](#2-user-roles-and-permissions)
3. [Super Admin and College Admin Modules](#3-super-admin-and-college-admin-modules)
4. [Accounts Management and Fee Management](#4-accounts-management-and-fee-management)
5. [HOD and Academic Management](#5-hod-and-academic-management)
6. [Staff and Student Management](#6-staff-and-student-management)
7. [Parent and Student Portals](#7-parent-and-student-portals)
8. [Library Management](#8-library-management)
9. [Transport Incharge and Driver Management](#9-transport-incharge-and-driver-management)
10. [Watchman and Visitor Management](#10-watchman-and-visitor-management)
11. [Mobile Application Features](#11-mobile-application-features)
12. [UI/UX Design Requirements](#12-uiux-design-requirements)
13. [Backend, Database and API Requirements](#13-backend-database-and-api-requirements)
14. [Authentication and Role-Based Access](#14-authentication-and-role-based-access)
15. [College-wise Multi-Tenant Data Isolation](#15-college-wise-multi-tenant-data-isolation)
16. [Reports, Notifications and Dashboard Features](#16-reports-notifications-and-dashboard-features)
17. [Testing and Deployment Requirements](#17-testing-and-deployment-requirements)
18. [Cross-Cutting Missing Features, Gaps & Known Limitations](#18-cross-cutting-missing-features-gaps--known-limitations)

---

## 1. Project Overview and Objectives

### 1.1 Product Summary
The **College ERP Software** is a full-stack, multi-tenant SaaS institutional management platform built with:
- **Web Application (`src/`)**: React 19 + Vite 8 + React Router 7 single-page application serving 13+ institutional portals and public landing/onboarding pages.
- **Mobile Application (`college-erp-mobile/`)**: Expo SDK 58 / React Native (`0.88.0-rc.4`) cross-platform mobile app (`com.college.erp`) with Expo Router, serving 7 operational and academic roles.
- **Backend API & Real-Time Engine (`backend/`)**: Node.js + Express 5 + MongoDB (Mongoose 9) + Socket.IO 4 + `node-cron`, with Cloudinary media support and an automatic `mongodb-memory-server` fallback for zero-config local development.

### 1.2 Core Objectives
- **Centralized Multi-College SaaS Operations**: Enable a platform **Super Admin** to onboard, approve, suspend, and monitor multiple colleges from a single deployment while strictly isolating each college's data.
- **End-to-End Academic & Administrative Digitization**: Unify admissions, academic hierarchy (Departments → Courses → Semesters → Sections → Subjects → Faculty Allocations → Timetables), attendance, internal/semester marks, assignments, examinations, and student promotions.
- **Financial & Operational Governance**: Manage fee structures, quotas, scholarships, student fee collection, receipts, staff payroll, and institutional expenses.
- **Campus Logistics, Safety & Student Services**: Digitize Library circulation, Transport fleet/route/driver/bus-entry tracking, Hostel administration, Placement drives, Business Referrals, and Watchman gate security (visitors, QR passes, vehicles, parcels, campus in/out).
- **Web + Mobile Synchronization**: Maintain real-time data consistency across web portals and the Android/iOS mobile app via a shared REST API and Socket.IO broadcasts (`dataUpdated`).

---

## 2. User Roles and Permissions

### 2.1 Existing Implemented Roles
Defined in `backend/models/User.js` (`role` enum) and routed in `src/App.jsx` and `college-erp-mobile/src/app/index.tsx`:

| Role | Web Portal (`/route`) | Mobile App Access | Scope / Primary Purpose |
|---|---|---|---|
| **Super Admin** | `/superadmin/*` | Blocked (403) | SaaS platform owner; manages colleges, trials, subscriptions, global referral configs, multi-talent events. |
| **Admin** | `/admin/*` | Blocked (403) | College-level administrator; full institutional access across academics, users, fees, reports, transport, watchman, referrals. |
| **Sub Admin** | `/admin/*` | Blocked (403) | Delegated college administrator gated by `requirePermission(moduleName)` and `user.permissions[]` (e.g., `manage_students`, `manage_staff`, `manage_attendance`). |
| **Principal** | `/principal/*` | Blocked (403) | Institutional leadership oversight; approvals, department/staff/student overviews, analytics, meetings, welfare, announcements. |
| **Accounts** | `/accounts/*` | Blocked (403) | Finance & HR operations; student registration, fee structures, fee collection, receipts, expenses, scholarships, daily/monthly staff attendance, salary/payroll. |
| **HOD** | `/hod/*` | **Allowed** | Department-scoped academic head; students, staff, subjects, faculty allocation, timetable, substitutions, assignments, exams, marks/results, leaves, placements, library, referrals. |
| **Staff** | `/staff/*` | **Allowed** | Faculty portal; class timetable, student attendance marking, CIA/semester marks, assignments, exam duty, leaves, payroll, library, placements, gate deliveries, referrals. |
| **Student** | `/student/*` | **Allowed** | Scholar portal; attendance, semester marks, assignments & submissions, class timetable, fees & receipts, hostel, library, placements, leave requests, notifications, referrals. |
| **Parent** | `/parent/*` | **Allowed** | Guardian portal linked via `parentOf` / `studentId`; child's attendance, marks, fees, timetable/exams, leave requests, transport, notifications, referrals. |
| **Transport Incharge (`DriverIncharge`)** | `/driver-incharge/*` | **Allowed** | Fleet & driver operations; driver CRUD + login provisioning, active/inactive/expiring licenses, buses, vehicles, routes, trips, driver attendance, leaves, tasks/complaints. |
| **Driver** | `/driver/*` | **Allowed** | Bus driver portal; assigned vehicle, route, student roster, trip management, daily attendance, tasks/complaints, leave requests, payroll, notifications, referrals. |
| **Watchman** | `/watchman/*` | **Allowed** | Gate security & logistics; campus in/out, visitor entry/exit, QR pass verification, pre-registered visitors, bus arrival/entry queue, vehicle register, parcel/delivery register, incidents, attendance shift, leaves, payroll. |
| **Hostel** (`Boys Warden` / `Girls Warden`) | `/hostel/*` | Blocked (403) | Hostel blocks, rooms, student allocations, hostel requests, gate passes, mess menu, hostel fees, complaints, visitors, attendance, referrals. |
| **Librarian / Library** | `/librarian/*` | Blocked (403) | Book inventory, copies/barcodes, issue/return circulation, return requests, clearance requests, reservations, digital library, student members, fines & analytics, referrals. |
| **Placement / Placement Officer** | `/placement/*` | Blocked (403) | Companies, job openings, student applications, eligibility tracker, training programs, interviews, selected students, reports, parcels, referrals. |

### 2.2 Existing vs. Planned Permissions
- **Existing**: Route-level role guards on React (`AdminGuard`, `HodGuard`, etc.), backend `protect` + `authorize(...roles)` + `departmentScope` + `requirePermission(module)` (Sub Admin) + `MOBILE_ALLOWED_ROLES` enforcement in `authMiddleware.js`, and Role Permissions UI (`/admin/permissions`).
- **Limitations / Planned**: Fine-grained `requirePermission` checks are enforced primarily for `Sub Admin` on selected endpoints; full matrix-driven dynamic permission enforcement across every custom role action is partially implemented.

---

## 3. Super Admin and College Admin Modules

### 3.1 Existing Features — Super Admin (`/superadmin/*`)
- **Platform Dashboard (`/superadmin/dashboard`)**: Cross-college overview and operational metrics.
- **College Management (`/superadmin/colleges`)**: Create, approve (`Pending Approval` → `Active`), deactivate, suspend, and manage tenant colleges (`tenantId`), plans, and credentials.
- **Subscription & Trial Lifecycle (`/superadmin/subscriptions`, `/superadmin/trials`, `/superadmin/payments`)**: Manage plans (`Trial`, `Premium`, `Elite`, custom plans) and trial dates (`trialStartDate`, `trialEndDate`), backed by daily `node-cron` expiry checks (`backend/cron/scheduler.js`).
- **Global Referral Governance (`/superadmin/business-referrals`, `/superadmin/referral-settings`)**: Manage platform-wide referral configurations, audit logs (`ReferralFormConfig`, `ReferralConfigAudit`), and payouts.
- **Multi-Talent Events (`/superadmin/college-multi-talent-event`)**: Cross-college event management.
- **Platform Reports & Settings (`/superadmin/reports`, `/superadmin/settings`)**.

### 3.2 Existing Features — College Admin (`/admin/*`)
- **Admin Dashboard (`/admin/dashboard`)**: Institutional KPIs, charts, and real-time activity.
- **User Provisioning**: Dedicated management consoles for **Principal** (`/admin/principal-management`), **HODs** (`/admin/hods`), **Accounts Officers** (`/admin/accounts-management`), **Librarians** (`/admin/librarian-management`), **Placement Officers** (`/admin/placement-management`), **Transport Incharge** (`/admin/transport-incharge`), **Drivers** (`/admin/drivers`), **Watchmen** (`/admin/watchman-management`), **Users & Sub-Admins** (`/admin/users`, `/admin/permissions`).
- **Academic Setup**: **Departments** (`/admin/departments`), **Academic Master / Structure** (`/admin/academic-master`, `/admin/academic-structure`), **Period Master** (`/admin/period-master`), **Subjects** (`/admin/subjects`), **Student-to-Section Allocation** (`/admin/student-section-allocation`), **Faculty-to-Subject Allocation** (`/admin/faculty-allocation`), **Class Advisor Allocation** (`/admin/class-advisor-allocation`), **Class Timetable** (`/admin/timetable`).
- **Academic Operations**: **Student Attendance** (`/admin/attendance`), **Staff Attendance** (`/admin/employee-attendance`), **Exam Timetable** (`/admin/exams`), **Results / CGPA** (`/admin/marks`), **Assignments** (`/admin/assignments` with submission inspection & file download), **Student Promotion** (`/admin/promotion`).
- **Campus & Operations Monitoring**: **Bus Tracking** (`/admin/bus-tracking`), **Transport** (`/admin/transport`), **Watchman Monitoring** (`/admin/watchman-monitoring`), **Visitor Approvals** (`/admin/visitor-approvals`), **Delivery & Parcel Management** (`/admin/parcels`), **Hostel** (`/admin/hostel`), **Library** (`/admin/library`), **Placement** (`/admin/placement`).
- **Governance & Comms**: **Announcements** (`/admin/announcements`), **Leave Requests** (`/admin/leaves`), **Activity Logs** (`/admin/activity-logs`), **System Analytics** (`/admin/analytics`), **Security Settings** (`/admin/settings`), **Subscription & Upgrade Plan** (`/admin/subscription`, `/upgrade-plan`).

### 3.3 Missing / Partial / Simulated Features
- **AI Assistant (`/admin/ai`, `AIAssistant.jsx`)**: Uses `MOCK_AI_RESPONSES` with a `1500ms` simulated timeout; **not connected** to a live LLM or live database query engine.
- **Super Admin College Onboarding**: Public `/get-access` and `/register` pages exist, but automated payment gateway checkout for SaaS subscription upgrades requires manual/admin verification in places.

---

## 4. Accounts Management and Fee Management

### 4.1 Existing Features (`/accounts/*` and `/admin/*` financial routes)
- **Accounts Dashboard (`/accounts/dashboard`)**: Financial summary KPIs and operational shortcuts.
- **Student Registration (`/accounts/student-registration`, `/admin/students`)**: Create student records with integrated **Student Login Credentials** (email, password, confirm password, show/hide toggle), duplicate email check, and atomic `User` + `Student` creation with rollback on failure.
- **Fee Structure & Quotas (`/accounts/fee-structure`, `/accounts/quota-management`, `/admin/fee-structure`, `/admin/quota-management`)**: Configure department/course/academic-year fee plans and admission quotas.
- **Fee Collection, Pending Fees & Payment History (`/accounts/fees-collection`, `/accounts/pending-fees`, `/accounts/payment-history`, `/admin/fees`)**: Record fee payments, track balances, view transaction logs, and generate **Receipts** (`/accounts/receipts`).
- **Scholarships & Hostel Requests (`/accounts/scholarships`, `/accounts/scholarship-management`, `/accounts/hostel-requests`)**: Manage scholarship applications/waivers and hostel fee requests.
- **Staff Payroll & Expenses (`/accounts/salary`, `/admin/payroll`, `/accounts/expenses`)**: Monthly salary slips (basic pay, allowances, deductions, net salary, payment status/mode) and expense tracking.
- **Staff Attendance Console (`/accounts/daily-attendance`, `/accounts/attendance`)**: Daily attendance marking across Teaching Staff, Non-Teaching Staff, and Transport Drivers with batch actions (`Mark All Present`, `Mark All Absent`, `Mark Unmarked as Present`) and **Monthly Attendance Record** Excel/XLS export.
- **Document Tracker (`/accounts/document-tracker`)**: Track compliance/document requirements assigned to HODs/Staff.

### 4.2 Limitations / Planned
- **Online Payment Gateway**: `razorpay` is declared in `package.json`, and `StudentFees.jsx` provides an **ERP Secured Payment Gateway** UI supporting UPI/QR, Card, and Net Banking inputs; however, live Razorpay webhook/signature settlement for production banking is not fully wired end-to-end (checkout records fee payments directly via ERP APIs).

---

## 5. HOD and Academic Management

### 5.1 Existing Features (`/hod/*` and `/principal/*`)
- **HOD Dashboard (`/hod`)**: Department KPIs, Daily Duty Attendance punch-in/out (`EmployeeAttendanceCard`), compliance document tracker, and quick navigation.
- **Department Directory (`/hod/students`, `/hod/staff`)**: Department-filtered student registration/directory and faculty load management.
- **Academic Operations**:
  - **Subjects (`/hod/subjects`)**, **Faculty Allocation (`/hod/faculty-allocation`)**, **Class Timetable (`/hod/timetable`)**, **Faculty Substitution (`/hod/substitution`)**.
  - **Assignments (`/hod/assignments`)**: View department assignments, inspect student submissions, view/download submitted files.
  - **Student Attendance (`/hod/attendance`)**: View department attendance, critical standings (`< 75%`), and mark daily attendance.
  - **Exam Duty Center (`/hod/exams`)**: Schedule exams, assign rooms/venues and invigilators.
  - **Results (`/hod/marks`)**: Review CIA & End-Semester marks submitted by faculty, approve or request revision with remarks.
  - **Student Promotion (`/hod/promotion`)**: Semester progression management.
- **Resources & Workflow**: **Placement (`/hod/placement`)**, **Library (`/hod/library`)**, **Leave Approvals (`/hod/leaves`)**, **Announcements (`/hod/announcements`)**, **Gate Deliveries (`/hod/parcels`)**, **Payroll (`/hod/payroll`)**, **Support (`/hod/support`)**, **Reports (`/hod/reports`)**, **Settings (`/hod/settings`)**.
- **Principal Portal (`/principal/*`)**: College-wide approvals (`/principal/approvals`), departments, HOD/staff/student overviews, attendance/exam/fee analytics, meetings & events (`/principal/meetings`), academic planning, faculty performance, student welfare (`/principal/welfare`), staff support, announcements, and placements.

### 5.2 Existing Placeholder / Incomplete Modules
- **Principal Placeholder Routes (`PrincipalPlaceholder.jsx`)**: Any Principal route pointing to `PrincipalPlaceholder` displays a *"Coming Soon!"* placeholder card rather than live functionality.
- **Generic Placeholder (`Placeholder.jsx`)**: Exists for under-construction web modules.

---

## 6. Staff and Student Management

### 6.1 Existing Features — Staff Portal (`/staff/*`)
- **Dashboard (`/staff/dashboard`)**: Daily Duty Attendance, schedule overview, KPIs, and notifications.
- **Class Timetable (`/staff/timetable`)**: Assigned class slots and live class session status.
- **Take Attendance (`/staff/attendance`)**: Mark period/date student attendance for allocated classes/sections.
- **Upload Marks (`/staff/marks`)**: Enter CIA 1/2/3 and End-Semester marks, view class average/pass%/distinction metrics, save drafts, and submit batches to HOD for moderation/approval.
- **Assignments (`/staff/assignments`)**: Create coursework tasks (`Create Coursework Task` modal), track turned-in counts, inspect submission folders, and download student files.
- **Exam Duty (`/staff/exams`)**, **My Students (`/staff/students`)**, **Leave Requests (`/staff/leaves`)**, **Announcements (`/staff/announcements`)**, **Payroll (`/staff/payroll`)**, **Placement (`/staff/placement`)**, **Library (`/staff/library`)**, **Gate Deliveries (`/staff/parcels`)**, **Support (`/staff/support`)**, **Settings/Profile (`/staff/settings`)**, **Business Referral (`/staff/referrals`)**.

### 6.2 Existing Features — Student Records & Onboarding
- Centralized `Student` + `User` + `StudentProfile` models supporting department, course, semester, section, roll/register number, academic year, and portal login provisioning from Admin, Accounts, and HOD portals.

---

## 7. Parent and Student Portals

### 7.1 Existing Features — Student Portal (`/student/*`)
- **Dashboard (`/student/dashboard`)**: Personalized overview, attendance %, CGPA/marks summary, fee status, upcoming classes/exams.
- **My Attendance (`/student/attendance`)**: Subject/date-wise attendance percentage and standing alerts.
- **Semester Marks (`/student/marks`)**: Internal CIA and semester examination results.
- **Assignments (`/student/assignments`)**: View assigned coursework, deadlines, and upload/submit assignment files.
- **My Class Timetable (`/student/timetable`)**: Monday–Saturday period-wise schedule with room numbers, faculty names, and semester selector.
- **Fee Status (`/student/fees`)**: Fee statement, installment/scholarship breakdown, payment modal, printable receipts, and No-Dues Clearance Certificate.
- **Hostel (`/student/hostel`)**, **Library (`/student/library`)**, **Placements (`/student/placements`)**, **Leave Requests (`/student/leaves`)**, **Notifications (`/student/notifications`)**, **Business Referral (`/student/referrals`)**.

### 7.2 Existing Features — Parent Portal (`/parent/*`)
- **Dashboard (`/parent/dashboard`)**: Linked to child via `user.parentOf` / `studentId`.
- **Child Monitoring**: **Attendance (`/parent/attendance`)**, **Marks (`/parent/marks`)**, **Fees (`/parent/fees`)**, **Timetable & Exams (`/parent/timetable`, `/parent/exams`)**, **Transport (`/parent/transport`)**, **Leave Requests (`/parent/leaves`)**, **Notifications (`/parent/notifications`)**, **Business Referral (`/parent/referrals`)**.

### 7.3 Limitations
- Parent accounts require `parentOf` to match the child's student ID/registration number; multi-child switching within a single parent account is not currently supported.

---

## 8. Library Management

### 8.1 Existing Features (`/librarian/*`, `/admin/library`, `/hod/library`, `/staff/library`, `/student/library`)
- **Librarian Dashboard (`/librarian/dashboard`)**: KPI summary of catalog, issued books, overdue returns, and pending requests.
- **Book Inventory & Copy Tracking (`/librarian/books`)**: Manage `Book` records (ISBN, title, author, category, department, rack/shelf, total/available copies) and individual `BookCopy` items with unique barcodes and accession numbers.
- **Circulation (`/librarian/issued`, `/librarian/returned-books`, `/librarian/returns`)**: Issue books to students/staff, process returns, and handle student/staff return requests.
- **Clearance, Reservations & Digital Library (`/librarian/clearance`, `/librarian/reservations`, `/librarian/digital`)**: Process no-dues library clearance requests, book reservations, and digital resources.
- **Student Members & Fines/Analytics (`/librarian/members`, `/librarian/reports`)**: Track member borrowing history, overdue fines, and library analytics.

---

## 9. Transport Incharge and Driver Management

### 9.1 Existing Features — Transport Incharge (`/driver-incharge/*`)
- **Operations Dashboard (`/driver-incharge/dashboard`)**: Fleet, driver, route, trip, and duty attendance overview.
- **Driver Management (`/driver-incharge/drivers`, `/active-drivers`, `/inactive-drivers`, `/expiring-licenses`, `/profiles`)**:
  - Strictly separated database-filtered views: All Drivers, Active Drivers only, Inactive Drivers only, and Expiring Licenses (within 30 days or expired, excluding missing expiry dates).
  - Integrated **Add New Driver** workflow (on All Drivers) that atomically creates both `TransportDriver` and `User` (`role: 'Driver'`) with hashed password so newly created drivers can log in immediately on mobile and web.
  - Edit driver, assign vehicle/route, view driver profile.
- **Fleet & Routes (`/driver-incharge/buses`, `/vehicles`, `/routes`, `/trips`)**:
  - **College Buses**: Live bus arrival/inside-campus status (`AdminBusTrackingPage`).
  - **Vehicle Assignments**: Create and manage `TransportVehicle` records and driver/route mappings.
  - **Route Allocations**: Create and manage `TransportRoute` records (route ID, stops, capacity, assigned vehicle & driver).
  - **Trip Operations**: View and manage transport trip logs.
- **Operations & HR (`/driver-incharge/attendance`, `/leaves`, `/tasks`, `/reports`, `/profile`)**: Mark daily driver attendance, approve/reject driver leaves, assign/update driver tasks & complaints (`PUT /transport/complaints/:id`, replies), export CSV reports.

### 9.2 Existing Features — Driver Portal (`/driver/*`)
- **Dashboard (`/driver/dashboard`)**, **My Route (`/driver/route`)**, **Bus Students (`/driver/students`)**, **Trip Management (`/driver/trip`)**, **My Vehicle (`/driver/vehicle`)**, **Tasks & Complaints (`/driver/tasks`)**, **Daily Attendance (`/driver/attendance`)**, **Leave Requests (`/driver/leaves`)**, **Payroll (`/driver/payroll`)**, **Notifications (`/driver/notifications`)**, **Referrals (`/driver/referrals`)**.

---

## 10. Watchman and Visitor Management

### 10.1 Existing Features (`/watchman/*` and `/verify-gate-pass`)
- **Gate Dashboard (`/watchman/dashboard`)**: Live overview of visitors inside campus, pending parcels, bus arrivals, and gate activity.
- **Visitor Management**:
  - **New Visitor Entry (`/watchman/visitor-entry`)** & **Visitor Exit (`/watchman/visitor-exit`)**.
  - **Pre-Registered Visitors (`/watchman/pre-registered`)** & **Visitor History (`/watchman/visitor-history`)**.
  - **QR Pass Verification (`/watchman/qr-verification`, `/verify-gate-pass`)**: Verify digital gate passes via QR scan/token.
- **Campus Member Movement (`/watchman/campus-in-out`, `/watchman/register-person`, `/watchman/members-register`, `/student-register`, `/staff-register`, `/hod-register`)**: Track student/staff/HOD campus in-out entries and QR scanning.
- **Bus Waiting Queue & Entry Tracking (`/watchman/bus-tracking`, `BusEntryTrackingPage.jsx`)**:
  - Supports multiple college buses arriving simultaneously in a **Waiting Queue** showing bus number, driver name, route, and arrival time.
  - Independent **Record Entry** per bus (with odometer, student count, and gate notes), transitioning only the recorded bus to `Inside Campus (Arrived)` while keeping other buses in `Waiting`, with duplicate-entry prevention.
- **Vehicle Register (`/watchman/vehicle-register`)** & **Incident Reports (`/watchman/incidents`)**.
- **Delivery & Campus Parcel Register (`/watchman/parcels`)**: Log incoming courier deliveries/parcels for Staff/HOD/Placement recipients, notify recipients, and record handover acknowledgements (`Pending Collection` → `Handed Over`).
- **Watchman HR (`/watchman/attendance-shift`, `/watchman/leaves`, `/watchman/payroll`, `/watchman/notifications`, `/watchman/profile`, `/watchman/change-password`)**.

---

## 11. Mobile Application Features

### 11.1 Architecture & Supported Roles (`college-erp-mobile/`)
- **Framework**: Expo SDK 58 + React Native + Expo Router (`com.college.erp`), built for Android APK (`eas.json` `preview` & `production` profiles) and iOS/Web.
- **Allowed Mobile Roles** (enforced on both UI login and backend `protect` middleware):
  1. **Student** (`StudentDashboard.tsx`)
  2. **Parent** (`ParentDashboard.tsx`)
  3. **Staff** (`StaffDashboard.tsx`)
  4. **HOD** (`HodDashboard.tsx`)
  5. **Driver** (`DriverDashboard.tsx`)
  6. **Transport Incharge (`DriverIncharge`)** (`TransportInchargeDashboard.tsx`)
  7. **Watchman** (`WatchmanDashboard.tsx`)
- *Note*: `Super Admin`, `Admin`, `Sub Admin`, `Principal`, `Accounts`, `Hostel`, `Librarian`, and `Placement` are explicitly blocked (`403 Access Denied`) from Mobile API access by design.

### 11.2 Implemented Mobile Capabilities
- **Unified Login (`src/app/index.tsx`)**: Email/password login, password visibility toggle, forgot password modal, API failover discovery (`EXPO_PUBLIC_API_URL` cloud URL + LAN/emulator detection in `src/services/api.ts`), and `expo-secure-store` token persistence.
- **Auto-Sync (`useMobileAutoSync`)**: Periodic 15-second background polling alongside pull-to-refresh across dashboards.
- **Role Dashboards**:
  - **HOD Mobile (`HodDashboard.tsx`)**: 21+ modules including live attendance percentage synced from `/attendance`, Students, Staff, Subjects, Faculty Allocation, Assignments (with submissions modal), Timetable, Substitution, Exams, Results, Placement, Library, Leave Approvals (with calendar date picker), Announcements, Gate Deliveries (`ParcelLog`), Support Tickets, Reports, Payroll, Settings, and Business Referral (`ReferralHub.tsx`).
  - **Staff Mobile (`StaffDashboard.tsx`)**: Duty attendance, timetable, student attendance, marks, assignments, leaves, payroll, library, placement, gate deliveries, Business Referral.
  - **Student & Parent Mobile (`StudentDashboard.tsx`, `ParentDashboard.tsx`)**: Attendance, marks, assignments, timetable, fees, library, placement, leaves, notifications, Business Referral.
  - **Transport Incharge & Driver Mobile (`TransportInchargeDashboard.tsx`, `DriverDashboard.tsx`)**: College buses, vehicle assignments, route allocations, trip operations, driver attendance (with UTC-safe date navigation), leave requests, driver tasks/complaints, driver directory/profiles, reports, profile.
  - **Watchman Mobile (`WatchmanDashboard.tsx`, `WatchmanLogisticsModule.tsx`)**: Simultaneous bus Waiting Queue & independent Record Entry, visitor entry/exit, parcel/delivery logging & handover, campus movement, incident reporting, attendance/leaves.

### 11.3 Mobile Limitations & Planned Items
- **No Offline Write Queue**: Read/write actions require active network connectivity to the backend API (Render cloud or LAN server).
- **Push Notifications**: Uses in-app notification polling/WebSocket sync rather than native FCM/APNs background push notifications.
- **EAS Build Dependency**: APK generation requires Expo EAS CLI (`eas build -p android --profile preview`) or local Android SDK prebuild.

---

## 12. UI/UX Design Requirements

### 12.1 Existing Design System
- **Web Design System**:
  - Responsive fixed sidebar + top header layout (`Sidebar.css`, `Layout.css`) supporting small, medium, and large laptops (`--sidebar-width` scales from `272px` down to `196px`, with mobile drawer collapsing cleanly at `<= 640px`).
  - Clean card-based ERP UI (`UserManagementCommon.css`, `glass-card`, `mgmt-kpi-card`, `mgmt-table-card`, `mgmt-modal-card`) with React Portal (`createPortal(..., document.body)`) modals so dialogs center cleanly over the full viewport with sticky footers.
  - Interactive data visualizations powered by `recharts` (Bar, Line, Area, Pie charts) and `lucide-react` iconography.
  - Light/Dark theme context (`ThemeContext` in `src/App.jsx`).
- **Mobile Design System**:
  - Native mobile-first card layouts, bottom tab bars (`Home`, `Modules`, `Leaves`, `Reports`, `Profile`), horizontal filter pills, and touch-friendly action sheets/modals tailored for small viewports (distinct from desktop tables).

### 12.2 UI/UX Standards & Known Gaps
- **Uniform Controls**: Consistent `38px–42px` input/select heights, single-layer filter cards, color-coded attendance status pills (Present = green, Absent = red, Late = amber, Leave = blue, LOP = rose), and wrapped sidebar labels without badge/chevron overlap.
- **Gap**: Some legacy CSS files still exist alongside newer `UserManagementCommon.css` styles, requiring ongoing consolidation into a single shared design token sheet.

---

## 13. Backend, Database and API Requirements

### 13.1 Technology Stack
- **Runtime**: Node.js (ES Modules `"type": "module"`)
- **Framework**: Express `^5.2.1`
- **Database**: MongoDB via Mongoose `^9.6.2` (with `mongodb-memory-server` `^11.1.0` fallback when Atlas/local MongoDB is unreachable)
- **Real-Time**: Socket.IO `^4.8.3`
- **File Uploads & Media**: `multer` `^2.4.0` + `cloudinary` `^2.5.1`
- **Scheduling**: `node-cron` `^4.2.1`
- **Security**: `jsonwebtoken` `^9.0.3`, `bcryptjs` `^3.0.3`, `cors` `^2.8.6`

### 13.2 Mounted API Route Groups (`backend/server.js`)
Over 55 route prefixes mounted under `/api/*`, including:
- **Core Auth & SaaS**: `/api/auth`, `/api/superadmin`, `/api/admin`, `/api/settings`, `/api/approvals`, `/api/analytics`, `/api/reports`
- **Users & HR**: `/api/students`, `/api/admissions`, `/api/staff`, `/api/accounts-officer`, `/api/librarian`, `/api/placement-officers`, `/api/employee-attendance`, `/api/salaries`, `/api/leaves`, `/api/documents`
- **Academics**: `/api/departments`, `/api/courses`, `/api/semesters`, `/api/sections`, `/api/subjects`, `/api/academic`, `/api/faculty-allocation`, `/api/class-advisor`, `/api/period-master`, `/api/timetable`, `/api/substitutions`, `/api/class-sessions`, `/api/class-monitoring`, `/api/attendance`, `/api/marks`, `/api/results`, `/api/exams`, `/api/assignments`
- **Finance**: `/api/fees`, `/api/fee-plans`, `/api/fee-structures`, `/api/quotas`, `/api/payments`, `/api/scholarships`, `/api/expenses`
- **Campus Modules**: `/api/library`, `/api/transport`, `/api/buses`, `/api/hostel`, `/api/placement`, `/api/welfare`, `/api/staff-support`, `/api/hod-support`, `/api/meetings`, `/api/notifications`, `/api/announcements`
- **Watchman & Gate**: `/api/watchman`, `/api/watchman/parcels`, `/api/parcels`, `/api/watchman/buses`, `/api/vehicles`
- **Referrals**: `/api/referrals`, `/api/referrals/config`, `/api/opportunities`
- **Real-Time**: `POST /api/realtime/broadcast` & Socket.IO events (`dataUpdated`, `<module>Updated`)

---

## 14. Authentication and Role-Based Access

### 14.1 Existing Implementation (`backend/middleware/authMiddleware.js` & `backend/models/User.js`)
- **Password Security**: `bcryptjs` hashing in `User` `pre('save')` hook; plain-text passwords are excluded (`select('-password')`).
- **JWT Authentication**: Bearer token extraction from `Authorization: Bearer <token>` header (or `req.query.token`), verified via `JWT_SECRET`.
- **Token Claims**: Encodes user `id`, `role`, `tenantId`, and `clientPlatform` (`mobile` vs `web`).
- **Role Enforcement**: `authorize(...roles)` performs case-insensitive role matching; `protect` enforces `MOBILE_ALLOWED_ROLES` for mobile clients.
- **College Status Gate**: `protect` checks the user's `College` record and blocks login/API access (`403`) if `isActive === false` or `subscriptionStatus` is `Deactivated`, `Suspended`, or `Pending Approval`.
- **Login Auditing**: `LoginLog` model tracks authentication events.

### 14.2 Security Limitations / Recommendations
- **Demo Mock Token Support**: `authMiddleware.js` (lines 18–51) currently accepts `mock-*` tokens for demo mode; **must be disabled or gated behind `NODE_ENV !== 'production'`** before strict production hardening.
- **JWT Fallback Secret**: Uses `'fallback_secret_key'` if `JWT_SECRET` is unset; production deployments must require `process.env.JWT_SECRET`.

---

## 15. College-wise Multi-Tenant Data Isolation

### 15.1 Existing Implementation (`backend/context.js` + `authMiddleware.js`)
- **Request-Scoped Context**: Uses Node.js `AsyncLocalStorage` (`context`) populated in `server.js` middleware and updated upon JWT verification in `protect` and `collegeScope`.
- **Automatic Mongoose Plugin**: `mongoose.plugin` in `backend/context.js` intercepts `find`, `findOne`, `findOneAndUpdate`, `updateOne`, `updateMany`, `countDocuments`, `deleteOne`, `deleteMany`, `insertMany`, and `aggregate` queries:
  - Automatically injects `{ $or: [{ collegeId: { $in: cids } }, { tenantId: { $in: cids } }] }` using `$and` so existing `$or` filters are preserved.
  - Supports matching both string `tenantId` (e.g., `COL001`) and MongoDB `College._id`.
  - Automatically tags `insertMany` documents with the active `collegeId` and `tenantId`.
- **Global System Exemptions**: Global models (`College`, `SystemSetting`, `Subscription`, `LoginLog`, `ReferralFormConfig`, `ReferralConfigAudit`) and `Super Admin` (`collegeId === 'system'`) bypass tenant filtering unless `Super Admin` passes `x-tenant-id` / `collegeId` to impersonate/inspect a specific college.

### 15.2 Limitations / Edge Cases
- Legacy `mock_college_id` / `unassigned_college` records exist in older seed routines and should be purged in clean production databases.
- Any route using raw MongoDB driver calls outside Mongoose or passing `{ skipTenant: true }` must enforce tenant checks manually.

---

## 16. Reports, Notifications and Dashboard Features

### 16.1 Existing Features
- **Institutional Reports (`ReportsManagement.jsx`, `backend/routes/reportsRoutes.js`)**:
  - Tabbed analytics for **All Reports**, **Attendance**, **CGPA**, **Fees**, **Department**, **Top Students**, **Low Attendance**, and **Staff Performance**.
  - Recharts visualizations (Department Performance bar chart, Semester-wise CGPA Trend line chart, Attendance Analytics area chart, Fees Analytics bar chart).
  - Export/Print support across Reports, Daily/Monthly Staff Attendance (`.xls` Excel export), and Transport Reports (CSV export).
- **Notifications & Announcements (`notificationRoutes.js`)**:
  - Role-targeted (`targetRoles`) and tenant-scoped notifications & announcements.
  - Automatic daily cron notifications (`backend/cron/scheduler.js` at `09:00 AM`) for trial expiry (1 day prior), subscription renewal (7 days prior), and automatic expiration deactivation.
- **Real-Time Synchronization**:
  - Socket.IO server (`io`) emits `dataUpdated` and `<module>Updated` events; frontend hooks (`useRealtimeSync.js`) and mobile hooks (`useMobileAutoSync.ts`) refresh active views automatically.

---

## 17. Testing and Deployment Requirements

### 17.1 Current Deployment Configuration
- **Web Frontend**: Deployed on **Vercel** (`vercel.json`):
  - Build: `npm run build` (`vite build` → `dist/`)
  - API Proxy Rewrite: `/api/(.*)` → `https://college-erp-software.onrender.com/api/$1`
  - SPA Fallback: `/(.*)` → `/index.html`
- **Backend API**: Hosted on **Render** (`https://college-erp-software.onrender.com/api`), started via `npm start` (`node backend/server.js`), requires environment variables (`MONGODB_URI`, `JWT_SECRET`, `CLOUDINARY_*`).
- **Mobile App**: Built via **Expo EAS** (`college-erp-mobile/eas.json`):
  - `preview` & `production` profiles configured to build Android `.apk` with `EXPO_PUBLIC_API_URL=https://college-erp-software.onrender.com/api`.

### 17.2 Existing Verification & Testing Artifacts
- **Manual / Ad-hoc E2E Verification Scripts** in `backend/scratch/` and `college-erp-mobile/scratch/` (e.g., `test_multi_college_isolation.js`, `test_bus_waiting_queue.js`, `test_referrals_e2e.js`).
- **Missing Automated Test Suite**: `backend/package.json` `"test"` script is currently `"echo \"Error: no test specified\" && exit 1"`, and root `package.json` has no Jest/Vitest/Playwright automated test runner.

### 17.3 Required Testing & Release Gates (Recommended)
- **Unit & Integration Tests**: Add automated API tests (Supertest + Vitest/Jest) covering auth/RBAC, multi-tenant isolation, fee calculations, attendance aggregation, and driver/student account provisioning.
- **E2E Regression**: Validate critical flows across Web (Vercel) and Mobile (Android APK) before release: login across all roles, student/driver creation → mobile login, attendance sync, assignment upload/download, and watchman bus waiting queue.
- **Lint & Build Gate**: Run `npm run lint` and `npm run build` (web) and `npm run lint` (mobile) in CI prior to merge.

---

## 18. Cross-Cutting Missing Features, Gaps & Known Limitations

1. **AI Assistant (`AIAssistant.jsx`)**: Currently returns hardcoded `MOCK_AI_RESPONSES` rather than querying live ERP data or an LLM.
2. **Production Payment Gateway**: `razorpay` is installed in `package.json`, but live Razorpay order verification/webhooks are not fully enforced in `StudentFees.jsx` checkout.
3. **Mock Auth Token Gate**: `mock-*` bearer tokens are accepted in `authMiddleware.js`; must be disabled in production.
4. **Automated Test Coverage**: No automated CI test suite (`npm test` is unconfigured).
5. **Native Push Notifications & Offline Mode**: Mobile app relies on active connectivity and 15s polling rather than FCM/APNs push delivery or offline local queuing.
6. **Principal Placeholder Routes**: `PrincipalPlaceholder.jsx` remains for unimplemented Principal sub-pages.
7. **Legacy Seed Artifacts**: `backend/server.js` contains legacy demo auto-seed blocks and local machine image sync paths (`C:/Users/...`) that are ignored safely in cloud environments but should be cleaned up for production-only deployments.
