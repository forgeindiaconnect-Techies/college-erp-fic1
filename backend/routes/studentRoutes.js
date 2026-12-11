import { validateMobileNumber, validateEmail, normalizeEmail, cleanMobileNumber } from '../utils/validationHelper.js';
import express from 'express';
import Student from '../models/Student.js';
import mongoose from 'mongoose';
import Section from '../models/Section.js';
import { protect, authorize, departmentScope, requirePermission, collegeScope, checkSubscription } from '../middleware/authMiddleware.js';
import User from '../models/User.js';
import bcrypt from 'bcryptjs';
import FeeStructure from '../models/FeeStructure.js';
import StudentFee from '../models/StudentFee.js';
import HostelRequest from '../models/HostelRequest.js';
import Quota from '../models/Quota.js';
import TransportStudent from '../models/TransportStudent.js';
import { sendNotification } from '../utils/notificationHelper.js';
import { recordAdmissionPayment, updateAdmissionPayment, deleteAdmissionPayment } from '../controllers/admissionController.js';


const router = express.Router();

// Payment routes for Students / Admissions
router.put('/:id/payment', protect, authorize('Admin', 'Sub Admin', 'Principal', 'HOD', 'Accounts'), collegeScope, recordAdmissionPayment);
router.post('/:id/payment', protect, authorize('Admin', 'Sub Admin', 'Principal', 'HOD', 'Accounts'), collegeScope, recordAdmissionPayment);
router.put('/:id/payment/:paymentId', protect, authorize('Admin', 'Sub Admin', 'Principal', 'HOD', 'Accounts'), collegeScope, updateAdmissionPayment);
router.delete('/:id/payment/:paymentId', protect, authorize('Admin', 'Sub Admin', 'Principal', 'HOD', 'Accounts'), collegeScope, deleteAdmissionPayment);


// Get all students
router.get('/', protect, authorize('Admin', 'Sub Admin', 'Principal', 'HOD', 'Staff', 'Accounts', 'Hostel', 'Librarian', 'Library', 'Super Admin', 'Placement', 'Placement Officer', 'PlacementOfficer', 'Placement Cell'), collegeScope, async (req, res) => {
  try {
    const dept = req.dept || req.query.dept;
    const targetCollegeId = req.collegeId || req.user?.tenantId || req.user?.collegeId;
    
    let query = {};
    if (req.user?.role !== 'Super Admin' && targetCollegeId && targetCollegeId !== 'system') {
      query.$or = [
        { collegeId: targetCollegeId },
        { tenantId: targetCollegeId }
      ];
    }

    if (dept) {
      const deptFilter = { $or: [{ dept: dept }, { department: dept }] };
      if (query.$or) {
        query = { $and: [query, deptFilter] };
      } else {
        query = deptFilter;
      }
    }

    const students = await Student.find(query).lean();
    res.json(students);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Purge all student records
router.all('/purge-all', protect, authorize('Admin', 'Sub Admin', 'Principal', 'HOD', 'Accounts'), collegeScope, async (req, res) => {
  try {
    const targetCollegeId = req.collegeId || req.user?.tenantId || req.user?.collegeId;
    const purgeFilter = (req.user?.role !== 'Super Admin' && targetCollegeId && targetCollegeId !== 'system')
      ? { $or: [{ collegeId: targetCollegeId }, { tenantId: targetCollegeId }] }
      : {};

    const students = await Student.find(purgeFilter);
    const emails = students.map(s => s.email).filter(Boolean);
    const ids = students.map(s => s.id).filter(Boolean);

    await Student.deleteMany(purgeFilter);
    if (emails.length > 0) {
      const userPurgeFilter = { email: { $in: emails }, role: 'Student' };
      if (req.user?.role !== 'Super Admin' && targetCollegeId && targetCollegeId !== 'system') {
        userPurgeFilter.$or = [{ collegeId: targetCollegeId }, { tenantId: targetCollegeId }];
      }
      await User.deleteMany(userPurgeFilter);
    }
    if (ids.length > 0) {
      try {
        await FeeStructure.deleteMany({ studentId: { $in: ids } });
        await StudentFee.deleteMany({ admissionNo: { $in: ids } });
      } catch (fErr) {
        console.warn('Fee bulk cleanup note:', fErr.message);
      }
    }

    req.app.get('io')?.emit('dataUpdated', { module: 'students', action: 'purged' });
    res.json({ message: `Purged ${students.length} student records successfully` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get student by ID
router.get('/:id', protect, collegeScope, async (req, res) => {
  try {
    const targetCollegeId = req.collegeId || req.user?.tenantId || req.user?.collegeId;
    // If Student or Parent, they can only view their own record
    const allowedUserIds = [req.user.referenceId, req.user.parentOf, req.user.studentId].filter(Boolean);
    if ((req.user.role === 'Student' || req.user.role === 'Parent') && !allowedUserIds.includes(req.params.id)) {
      return res.status(403).json({ message: 'Unauthorized to view this record' });
    }
    
    let query = {
      $or: [
        { id: req.params.id },
        ...(mongoose.Types.ObjectId.isValid(req.params.id) ? [{ _id: req.params.id }] : [])
      ]
    };
    if (req.user?.role !== 'Super Admin' && targetCollegeId && targetCollegeId !== 'system') {
      query = {
        $and: [
          query,
          {
            $or: [
              { collegeId: targetCollegeId },
              { tenantId: targetCollegeId }
            ]
          }
        ]
      };
    }

    const student = await Student.findOne(query);
    if (!student) return res.status(404).json({ message: 'Student not found' });
    
    // If HOD/Staff, ensure they can only view students in their dept
    // Student model uses field 'dept', User model uses 'department'
    if ((req.user.role === 'HOD' || req.user.role === 'Staff') && student.dept !== req.user.department) {
      return res.status(403).json({ message: 'Student is outside your department scope' });
    }
    
    res.json(student);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Create a new student / Admission
router.post('/', protect, authorize('Admin', 'Sub Admin', 'Principal', 'HOD', 'Accounts'), requirePermission('manage_students'), collegeScope, checkSubscription, async (req, res) => {
  const paidAmount = Number(req.body.paidAmount !== undefined ? req.body.paidAmount : (req.body.amountPaid !== undefined ? req.body.amountPaid : 0));
  const remainingFee = Number(req.body.remainingFee !== undefined ? req.body.remainingFee : (req.body.balanceFee !== undefined ? req.body.balanceFee : 0));
  const paymentStatus = req.body.paymentStatus || (paidAmount > 0 && remainingFee === 0 ? 'Paid' : paidAmount > 0 ? 'Partial' : 'Pending');

  const fb = req.body.feeBreakdown || {};
  const isHostel = Boolean(req.body.hostelRequired === 'yes' || req.body.hostelRequired === true || req.body.hostel === 'Yes' || req.body.dormFacility);
  const isTransport = Boolean(req.body.transportRequired === 'yes' || req.body.transportRequired === true || req.body.transport === 'Yes' || req.body.busFacility);

  const tuitionFee = Number(req.body.tuitionFee !== undefined ? req.body.tuitionFee : (fb.tuitionFee || 0));
  const hostelFee = isHostel ? Number(req.body.hostelFee !== undefined ? req.body.hostelFee : (req.body.hostelFeeAmount || fb.hostelFee || 0)) : 0;
  const transportFee = isTransport ? Number(req.body.transportFee !== undefined ? req.body.transportFee : (req.body.transportFeeAmount || fb.transportFee || 0)) : 0;
  const otherFee = Number(req.body.otherFee !== undefined ? req.body.otherFee : (fb.otherFee || fb.otherFees || 0));

  const verifiedTotal = Number(req.body.totalFee) || (tuitionFee + hostelFee + transportFee + otherFee);
  let normalFee = Number(req.body.normalFee !== undefined ? req.body.normalFee : (req.body.totalFee || tuitionFee || 0));
  let discountAmount = Number(req.body.discountAmount || 0);
  let quota = req.body.quota || null;
  let quotaName = req.body.quotaName || req.body.admissionQuota || 'General Quota';

  // Step 54.12: Backend quota recalculation & verification
  if (quota && quota !== 'general' && quota !== 'General Quota') {
    try {
      const matchedQuota = await Quota.findOne({
        $or: [{ _id: mongoose.Types.ObjectId.isValid(quota) ? quota : null }, { quotaName: quotaName }],
        status: 'active'
      });
      if (matchedQuota) {
        quota = matchedQuota._id;
        quotaName = matchedQuota.quotaName;
        if (matchedQuota.normalFee > 0 && normalFee === 0) {
          normalFee = matchedQuota.normalFee;
        }
        if (matchedQuota.discountType === 'fixed') {
          discountAmount = matchedQuota.discountValue;
        } else if (matchedQuota.discountType === 'percentage') {
          discountAmount = (normalFee * matchedQuota.discountValue) / 100;
        }
        if (discountAmount > normalFee) {
          discountAmount = normalFee;
        }
      }
    } catch (qErr) {
      console.warn('Backend quota verification note:', qErr.message);
    }
  }

  // Step 49.14 & Step 54.12: Add Backend Validation
  if (normalFee < 0) {
    return res.status(400).json({ message: "Normal fee cannot be negative" });
  }
  if (discountAmount < 0) {
    return res.status(400).json({ message: "Discount cannot be negative" });
  }
  if (normalFee > 0 && discountAmount > normalFee) {
    return res.status(400).json({ message: "Discount cannot exceed the normal fee" });
  }

  const calculatedFinalFee = Math.max(0, normalFee - discountAmount);
  const finalFee = req.body.finalFee !== undefined ? Number(req.body.finalFee) : (discountAmount > 0 ? (calculatedFinalFee + hostelFee + transportFee + otherFee) : verifiedTotal);

  if (finalFee > 0 && paidAmount > finalFee) {
    return res.status(400).json({ message: "Paid amount cannot exceed final fee" });
  }
  if (remainingFee < 0) {
    return res.status(400).json({ message: "Remaining fee cannot be negative" });
  }

  const collegeId = req.collegeId || req.user?.tenantId || req.user?.collegeId || 'unassigned_college';
  const autoStudentId = req.body.id || req.body.admissionNo || `STU-${Date.now().toString().slice(-6)}`;
  const autoStudentName = req.body.name || [req.body.firstName, req.body.lastName].filter(Boolean).join(' ') || 'Student';
  const autoStudentEmail = (req.body.email && req.body.email.trim().toLowerCase()) || `${autoStudentId.toLowerCase().replace(/[^a-z0-9]/g, '')}@student.college.edu`;
  const autoStudentDept = req.body.dept || req.body.department || 'General';
  const autoStudentSem = String(req.body.sem || req.body.semester || 'Sem 1');

  // Mobile number validation and duplicate check
  const rawPhone = (req.body.phone || req.body.mobile || req.body.contactNumber || '').trim();
  let cleanPhone = rawPhone.replace(/\D/g, '');
  let phone10 = cleanPhone;
  if (rawPhone) {
    const pVal = validateMobileNumber(rawPhone, 'Mobile number', false);
    if (!pVal.isValid) {
      return res.status(400).json({ message: pVal.message });
    }
    phone10 = pVal.cleaned;

    // Check duplicate mobile number
    const duplicatePhoneStudent = await Student.findOne({
      $or: [
        { phone: phone10 },
        { phone: `+91${phone10}` },
        { phone: `+91 ${phone10}` },
        { phone: rawPhone },
        { phone: cleanPhone },
        { mobile: phone10 },
        { mobile: cleanPhone }
      ],
      ...(collegeId && collegeId !== 'unassigned_college' ? { $and: [{ $or: [{ collegeId }, { tenantId: collegeId }] }] } : {})
    });

    if (duplicatePhoneStudent) {
      return res.status(400).json({
        message: `Mobile number "${rawPhone}" is already registered to student ${duplicatePhoneStudent.name} (ID: ${duplicatePhoneStudent.id}). Duplicate mobile numbers are not allowed.`
      });
    }
  }

  // Check for duplicate email in Student or User before creating records
  const existingEmailUser = await User.findOne({ email: autoStudentEmail }).setOptions({ skipTenant: true });
  if (existingEmailUser) {
    return res.status(400).json({
      message: `Email "${autoStudentEmail}" is already registered in the system. Duplicate email addresses are not allowed.`
    });
  }
  const existingEmailStudent = await Student.findOne({
    email: autoStudentEmail,
    ...(collegeId && collegeId !== 'unassigned_college' ? { $or: [{ collegeId }, { tenantId: collegeId }] } : {})
  });
  if (existingEmailStudent) {
    return res.status(400).json({
      message: `Email "${autoStudentEmail}" is already registered to student ${existingEmailStudent.name} (ID: ${existingEmailStudent.id}).`
    });
  }

  // Generate and permanently associate unique QR code
  const autoQrCode = req.body.qrCode || `STU-QR-${autoStudentId}`;

  const cleanBody = { ...req.body };
  delete cleanBody._id;
  delete cleanBody.password;
  delete cleanBody.confirmPassword;

  const student = new Student({
    ...cleanBody,
    id: autoStudentId,
    admissionNo: autoStudentId,
    name: autoStudentName,
    email: autoStudentEmail,
    phone: rawPhone || phone10,
    mobile: rawPhone || phone10,
    qrCode: autoQrCode,
    dept: autoStudentDept,
    department: autoStudentDept,
    sem: autoStudentSem,
    semester: Number(String(req.body.semester || 1).replace(/\D/g, '')) || 1,
    course: req.body.course || '',
    feeType: req.body.feeType || 'all',
    quota,
    quotaName,
    normalFee,
    discountAmount,
    finalFee,
    hostelRequired: isHostel ? 'yes' : 'no',
    transportRequired: isTransport ? 'yes' : 'no',
    tuitionFee,
    hostelFee,
    transportFee,
    otherFee,
    totalFee: finalFee || verifiedTotal,
    paidAmount,
    amountPaid: paidAmount,
    remainingFee,
    balanceFee: remainingFee,
    paymentStatus,
    collegeId,
    tenantId: collegeId,
  });
  try {
    const newStudent = await student.save();
    let studentUser = null;

    // Create linked User authentication account (required for mobile & web login)
    const loginPassword = req.body.password && String(req.body.password).trim()
      ? String(req.body.password).trim()
      : 'password123';
    const validUserPhone = phone10 && /^[6-9]\d{9}$/.test(phone10) ? phone10 : null;
    try {
      studentUser = new User({
        name: newStudent.name,
        email: autoStudentEmail,
        password: loginPassword,
        role: 'Student',
        department: newStudent.dept,
        referenceId: newStudent.id,
        studentId: newStudent.id,
        tenantId: collegeId,
        collegeId: collegeId,
        phone: validUserPhone,
        status: newStudent.status || 'Active'
      });
      await studentUser.save();
    } catch (userErr) {
      await Student.findByIdAndDelete(newStudent._id).catch(() => {});
      return res.status(400).json({
        message: `Failed to create student login account: ${userErr.message}`
      });
    }
    
    // Create a FeeStructure for the student
    try {
      const fb = req.body.feeBreakdown || {};
      const feeStructure = new FeeStructure({
        collegeId: newStudent.collegeId || collegeId,
        studentId: newStudent.id,
        academicYear: newStudent.academicYear || `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
        course: newStudent.course || 'General',
        department: newStudent.dept || newStudent.department || 'General',
        semester: Number(newStudent.semester || 1),
        tuitionFee: Number(fb.tuitionFee) || Number(req.body.tuitionFee) || 15000,
        admissionFee: Number(fb.admissionFee) || 2500,
        universityFee: Number(fb.universityFee) || 1500,
        marksheetVerification: Number(fb.marksheetVerification) || 500,
        specialFee: Number(fb.specialFee) || 2000,
        englishLabNssId: Number(fb.englishLabNssId) || 1000,
        computerLab: Number(fb.computerLab) || 1000,
        stationary: Number(fb.stationary) || 1000,
        pta: Number(fb.pta) || 500,
        examFee: Number(fb.examFee) || 1500,
        libraryFee: Number(fb.libraryFee) || 1000,
        hostelFee: (req.body.hostelRequired === 'yes' || req.body.hostel === 'Yes') ? (Number(req.body.hostelFeeAmount) || 40000) : 0,
        transportFee: (req.body.transportRequired === 'yes' || req.body.transport === 'Yes') ? (Number(req.body.transportFeeAmount) || 15000) : 0,
        totalAmount: Number(req.body.totalFee) || 26000
      });
      await feeStructure.save();
    } catch (feeErr) {
      console.error('Failed to create FeeStructure for Student:', feeErr);
    }

    // Create or Update StudentFee account record
    try {
      let semNumber = 1;
      if (typeof newStudent.sem === 'number') {
        semNumber = newStudent.sem;
      } else if (typeof newStudent.sem === 'string') {
        const match = newStudent.sem.match(/\d+/);
        if (match) semNumber = parseInt(match[0], 10);
      }

      const existingStudentFee = await StudentFee.findOne({
        collegeId: newStudent.collegeId || collegeId,
        studentId: newStudent._id,
        academicYear:
          newStudent.academicYear ||
          `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
      });

      if (existingStudentFee) {
        const paymentAmount =
          Number(req.body.amountPaid || 0);

        const currentPaid =
          Number(existingStudentFee.paidAmount || 0);

        const finalAmount =
          Number(
            existingStudentFee.finalAmount ||
            req.body.finalAssessedFee ||
            req.body.totalFee ||
            0
          );

        const newPaidAmount =
          currentPaid + paymentAmount;

        const newBalance =
          Math.max(
            0,
            finalAmount - newPaidAmount
          );

        const newStatus =
          newPaidAmount <= 0
            ? "PENDING"
            : newPaidAmount >= finalAmount
              ? "PAID"
              : "PARTIALLY_PAID";

        existingStudentFee.paidAmount =
          newPaidAmount;

        existingStudentFee.balanceAmount =
          newBalance;

        existingStudentFee.status =
          newStatus;

        existingStudentFee.paymentMode =
          req.body.paymentMode || "Cash";

        existingStudentFee.receiptNo =
          req.body.receiptNumber ||
          existingStudentFee.receiptNo ||
          "";

        existingStudentFee.lastPaymentDate =
          paymentAmount > 0
            ? new Date()
            : existingStudentFee.lastPaymentDate;

        if (paymentAmount > 0) {
          existingStudentFee.payments =
            existingStudentFee.payments || [];

          existingStudentFee.payments.push({
            amount: paymentAmount,
            paymentMode:
              req.body.paymentMode || "Cash",
            receiptNo:
              req.body.receiptNumber || "",
            paymentDate: new Date(),
          });
        }

        await existingStudentFee.save();
      } else {
        await StudentFee.create({
          collegeId: newStudent.collegeId || collegeId,

          studentId: newStudent._id,

          admissionNo: newStudent.id || "ST-TEMP",

          academicYear:
            newStudent.academicYear ||
            `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,

          course:
            newStudent.courseId ||
            newStudent.course ||
            "",

          department:
            newStudent.dept ||
            newStudent.department ||
            "",

          semester:
            Number(newStudent.semester) || 1,

          quota:
            req.body.quota ||
            "General / Merit",

          feeItems: [
            {
              feeType: "Admission & Processing Fee",
              amount: Number(
                req.body.feeBreakdown?.admissionFee || 0
              ),
            },

            {
              feeType: "Tuition Fee (Semester 1)",
              amount: Number(
                req.body.feeBreakdown?.tuitionFee || 0
              ),
            },

            {
              feeType: "University / Exam Affiliation Fee",
              amount: Number(
                req.body.feeBreakdown?.universityFee || 0
              ),
            },

            {
              feeType: "Marksheet & Document Verification",
              amount: Number(
                req.body.feeBreakdown?.marksheetVerification || 0
              ),
            },

            {
              feeType: "Special / Lab Equipment Fee",
              amount: Number(
                req.body.feeBreakdown?.specialFee || 0
              ),
            },

            {
              feeType: "Computer & Software Lab Access",
              amount: Number(
                req.body.feeBreakdown?.computerLab || 0
              ),
            },

            {
              feeType: "English Language Lab & NSS / ID Card",
              amount: Number(
                req.body.feeBreakdown?.englishLabNssId || 0
              ),
            },

            {
              feeType: "Stationery & Syllabus Kit",
              amount: Number(
                req.body.feeBreakdown?.stationary || 0
              ),
            },

            {
              feeType: "Parent Teacher Association (PTA)",
              amount: Number(
                req.body.feeBreakdown?.pta || 0
              ),
            },

            {
              feeType: "Other Institutional Amenities",
              amount: Number(
                req.body.feeBreakdown?.otherFee || 0
              ),
            },
          ],

          normalAmount:
            Number(
              req.body.normalFee ||
              req.body.totalFee ||
              0
            ),

          concessionAmount:
            Number(
              req.body.quotaConcession || 0
            ),

          finalAmount:
            Number(
              req.body.finalAssessedFee ||
              req.body.totalFee ||
              0
            ),

          totalAmount:
            Number(
              req.body.finalAssessedFee ||
              req.body.totalFee ||
              0
            ),

          paidAmount:
            Number(req.body.amountPaid || 0),

          balanceAmount: Math.max(
            0,
            Number(
              req.body.finalAssessedFee ||
              req.body.totalFee ||
              0
            ) -
              Number(req.body.amountPaid || 0)
          ),

          status:
            Number(req.body.amountPaid || 0) <= 0
              ? "PENDING"
              : Number(req.body.amountPaid || 0) >=
                Number(
                  req.body.finalAssessedFee ||
                  req.body.totalFee ||
                  0
                )
                ? "PAID"
                : "PARTIALLY_PAID",

          paymentMode:
            req.body.paymentMode || "Cash",

          receiptNo:
            req.body.receiptNumber || "",

          lastPaymentDate:
            Number(req.body.amountPaid || 0) > 0
              ? new Date()
              : null,

          payments:
            Number(req.body.amountPaid || 0) > 0
              ? [
                  {
                    amount: Number(
                      req.body.amountPaid || 0
                    ),
                    paymentMode:
                      req.body.paymentMode || "Cash",
                    receiptNo:
                      req.body.receiptNumber || "",
                    paymentDate: new Date(),
                  },
                ]
              : [],
        });
      }
    } catch (studentFeeErr) {
      console.error('Failed to create StudentFee record for Student:', studentFeeErr);
    }

    // Send Notification to newly created Student User
    if (studentUser && studentUser._id) {
      await sendNotification(req, {
        receiverId: studentUser._id,
        collegeId,
        tenantId: collegeId,
        title: 'New Student Profile Created',
        message: `Welcome ${newStudent.name}! Your student profile (${newStudent.id}) has been created successfully.`,
        category: 'student',
        type: 'Success'
      });
    }

    // Send Notification to Creator
    if (req.user && req.user._id) {
      await sendNotification(req, {
        receiverId: req.user._id,
        collegeId,
        tenantId: collegeId,
        title: 'Student Created',
        message: `Student ${newStudent.name} (${newStudent.id}) was successfully added to ${newStudent.dept || 'department'}.`,
        category: 'student',
        type: 'Info'
      });
    }

    if (isTransport || newStudent.transportRequired === 'yes') {
      try {
        let ts = await TransportStudent.findOne({ studentId: newStudent.id });
        if (!ts) {
          await TransportStudent.create({
            studentId: newStudent.id,
            name: newStudent.name,
            routeId: newStudent.busRoute || '',
            pickupPoint: newStudent.pickupPoint || 'Campus Gate',
            feeStatus: newStudent.transportFeeStatus || 'Pending',
            amount: newStudent.transportFee || newStudent.transportFeeAmount || 15000,
            vehicleNumber: newStudent.vehicleNumber || newStudent.busNumber || '',
            driverName: newStudent.driverName || '',
            collegeId: newStudent.collegeId || collegeId
          });
        }
      } catch (tsErr) {
        console.error('Failed to sync TransportStudent during student creation:', tsErr);
      }
    }

    req.app.get('io').emit('dataUpdated', { module: 'students', action: 'created' });
    res.status(201).json(newStudent);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Allocate multiple students to an academic section
router.put(
  '/allocate-section',
  protect,
  authorize('Admin', 'Sub Admin', 'Principal', 'HOD'),
  requirePermission('manage_students'),
  collegeScope,
  checkSubscription,
  async (req, res) => {
    try {
      const {
        studentIds,
        departmentId,
        departmentName,
        courseId,
        semesterId,
        semesterName,
        sectionId,
        sectionName,
        academicYearId
      } = req.body;

      if (!Array.isArray(studentIds) || studentIds.length === 0) {
        return res.status(400).json({
          message: 'Select at least one student'
        });
      }

      if (
        !departmentId ||
        !courseId ||
        !semesterId ||
        !sectionId
      ) {
        return res.status(400).json({
          message:
            'Department, course, semester and section are required'
        });
      }

      const collegeId =
        req.collegeId ||
        req.user.collegeId ||
        req.user.tenantId;

      const sectionIdentifiers = [{ id: sectionId }];

      if (mongoose.Types.ObjectId.isValid(sectionId)) {
        sectionIdentifiers.push({ _id: sectionId });
      }

      const section = await Section.findOne({
        collegeId,
        $or: sectionIdentifiers
      });

      if (!section) {
        return res.status(404).json({
          message: 'Section not found for this college'
        });
      }

      const objectIds = studentIds.filter((id) =>
        mongoose.Types.ObjectId.isValid(id)
      );

      const studentFilter = {
        collegeId,
        $or: [
          { id: { $in: studentIds } },
          { _id: { $in: objectIds } }
        ]
      };

      const result = await Student.updateMany(studentFilter, {
        $set: {
          departmentId,
          dept: departmentName,
          courseId,
          semesterId,
          sem: semesterName,
          sectionId,
          section: sectionName || section.name,
          academicYearId: academicYearId || null
        }
      });

      req.app.get('io')?.emit('dataUpdated', {
        module: 'students',
        action: 'section-allocated',
        sectionId
      });

      res.json({
        message: `${result.modifiedCount} student(s) allocated successfully`,
        matchedCount: result.matchedCount,
        modifiedCount: result.modifiedCount
      });
    } catch (error) {
      res.status(500).json({
        message: error.message
      });
    }
  }
);

// Step 32: Record payment for student / admission
router.put('/:id/payment', protect, authorize('Admin', 'Sub Admin', 'Principal', 'HOD', 'Accounts'), collegeScope, recordAdmissionPayment);
router.post('/:id/payment', protect, authorize('Admin', 'Sub Admin', 'Principal', 'HOD', 'Accounts'), collegeScope, recordAdmissionPayment);

// Step 34.7 & 34.8: Edit and delete payment endpoints
router.put('/:id/payment/:paymentId', protect, authorize('Admin', 'Sub Admin', 'Principal', 'HOD', 'Accounts'), collegeScope, updateAdmissionPayment);
router.delete('/:id/payment/:paymentId', protect, authorize('Admin', 'Sub Admin', 'Principal', 'HOD', 'Accounts'), collegeScope, deleteAdmissionPayment);

// Update student
router.put('/:id', protect, authorize('Admin', 'Sub Admin', 'Principal', 'HOD', 'Accounts', 'Hostel'), requirePermission('manage_students'), collegeScope, checkSubscription, async (req, res) => {
  try {
    const studentId = req.params.id;
    const targetCollegeId = req.collegeId || req.user?.collegeId || req.user?.tenantId;
    let query = {
      $or: [
        { id: studentId },
        ...(mongoose.Types.ObjectId.isValid(studentId) ? [{ _id: studentId }] : [])
      ]
    };
    if (req.user?.role !== 'Super Admin' && targetCollegeId && targetCollegeId !== 'system') {
      query = {
        $and: [
          query,
          { $or: [{ collegeId: targetCollegeId }, { tenantId: targetCollegeId }] }
        ]
      };
    }

    // If mobile number is provided/updated, validate format and uniqueness
    const rawPhone = (req.body.phone || req.body.mobile || req.body.contactNumber || '').trim();
    if (rawPhone) {
      const cleanPhone = rawPhone.replace(/\D/g, '');
      const pVal = validateMobileNumber(rawPhone, 'Mobile number', false);
    if (!pVal.isValid) {
      return res.status(400).json({ message: pVal.message });
    }
    const phone10 = pVal.cleaned;

      // Check if another student has this mobile number
      const duplicatePhoneStudent = await Student.findOne({
        id: { $ne: studentId },
        _id: { $ne: mongoose.Types.ObjectId.isValid(studentId) ? studentId : new mongoose.Types.ObjectId() },
        $or: [
          { phone: phone10 },
          { phone: `+91${phone10}` },
          { phone: `+91 ${phone10}` },
          { phone: rawPhone },
          { phone: cleanPhone },
          { mobile: phone10 },
          { mobile: cleanPhone }
        ],
        ...(targetCollegeId && targetCollegeId !== 'system' && targetCollegeId !== 'unassigned_college' ? { $or: [{ collegeId: targetCollegeId }, { tenantId: targetCollegeId }] } : {})
      });

      if (duplicatePhoneStudent) {
        return res.status(400).json({
          message: `Mobile number "${rawPhone}" is already registered to student ${duplicatePhoneStudent.name} (ID: ${duplicatePhoneStudent.id}). Duplicate mobile numbers are not allowed.`
        });
      }

      req.body.phone = rawPhone;
      req.body.mobile = rawPhone;
    }

    if (req.body.email) req.body.email = req.body.email.trim().toLowerCase();
    if (req.body.fatherEmail) req.body.fatherEmail = req.body.fatherEmail.trim().toLowerCase();
    if (req.body.guardianEmail) req.body.guardianEmail = req.body.guardianEmail.trim().toLowerCase();
    const updatedStudent = await Student.findOneAndUpdate(
      query,
      req.body,
      { new: true }
    );
    
    if (updatedStudent) {
      if (req.body.roomNumber) {
        try {
          await HostelRequest.updateMany(
            { $or: [{ studentId: updatedStudent.id }, { student: updatedStudent._id }] },
            {
              $set: {
                status: 'Allocated',
                room: req.body.roomNumber,
                block: req.body.blockWing || req.body.hostelName || 'Boys Hostel A',
                bed: req.body.bedNumber || '1',
                wardenName: req.body.wardenName || ''
              }
            }
          );
          req.app.get('io')?.emit('dataUpdated', { module: 'hostel', action: 'allocated' });
        } catch (hErr) {
          console.warn('Hostel request sync note:', hErr);
        }
      }

      const collegeId = targetCollegeId || 'unassigned_college';
      const studentUser = await User.findOne({ referenceId: updatedStudent.id });
      if (updatedStudent.transportRequired === 'yes' || req.body.transportRequired === 'yes' || req.body.busRoute || req.body.vehicleNumber) {
        try {
          let ts = await TransportStudent.findOne({ studentId: updatedStudent.id });
          if (!ts) {
            await TransportStudent.create({
              studentId: updatedStudent.id,
              name: updatedStudent.name,
              routeId: updatedStudent.busRoute || req.body.busRoute || '',
              pickupPoint: updatedStudent.pickupPoint || req.body.pickupPoint || 'Campus Gate',
              feeStatus: updatedStudent.transportFeeStatus || 'Pending',
              amount: updatedStudent.transportFee || updatedStudent.transportFeeAmount || 15000,
              vehicleNumber: updatedStudent.vehicleNumber || updatedStudent.busNumber || req.body.vehicleNumber || '',
              driverName: updatedStudent.driverName || req.body.driverName || '',
              collegeId: updatedStudent.collegeId || collegeId
            });
          } else {
            ts.name = updatedStudent.name || ts.name;
            if (req.body.busRoute) ts.routeId = req.body.busRoute;
            if (req.body.pickupPoint) ts.pickupPoint = req.body.pickupPoint;
            if (req.body.vehicleNumber) ts.vehicleNumber = req.body.vehicleNumber;
            if (req.body.driverName) ts.driverName = req.body.driverName;
            await ts.save();
          }
          req.app.get('io')?.emit('dataUpdated', { module: 'transport', action: 'allocated', studentId: updatedStudent.id });
        } catch (tsErr) {
          console.warn('Transport sync note on student update:', tsErr);
        }
      }

      if (studentUser) {
        await sendNotification(req, {
          receiverId: studentUser._id,
          collegeId,
          tenantId: collegeId,
          title: 'Profile Updated',
          message: `Your student profile information has been updated.`,
          category: 'student',
          type: 'Info'
        });
      }
    }

    req.app.get('io')?.emit('dataUpdated', { module: 'students', action: 'updated' });
    res.json(updatedStudent);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Delete student
router.delete('/:id', protect, authorize('Admin', 'Sub Admin', 'Principal', 'HOD', 'Accounts'), collegeScope, async (req, res) => {
  try {
    const studentId = req.params.id;
    const targetCollegeId = req.collegeId || req.user?.collegeId || req.user?.tenantId;
    let query = {
      $or: [
        { id: studentId },
        ...(mongoose.Types.ObjectId.isValid(studentId) ? [{ _id: studentId }] : [])
      ]
    };
    if (req.user?.role !== 'Super Admin' && targetCollegeId && targetCollegeId !== 'system') {
      query = {
        $and: [
          query,
          { $or: [{ collegeId: targetCollegeId }, { tenantId: targetCollegeId }] }
        ]
      };
    }

    const deletedStudent = await Student.findOneAndDelete(query);
    const collegeId = targetCollegeId || 'unassigned_college';

    if (deletedStudent && deletedStudent.email) {
      await User.findOneAndDelete({ email: deletedStudent.email });
      try {
        await FeeStructure.deleteMany({ studentId: deletedStudent.id });
        await StudentFee.deleteMany({ admissionNo: deletedStudent.id });
      } catch (fErr) {
        console.warn('Fee cleanup note:', fErr.message);
      }
    }

    try {
      const Mark = (await import('../models/Mark.js')).default;
      await Mark.deleteMany({ studentId });
    } catch(err) {
      console.warn('Failed to delete marks for student:', err.message);
    }
    
    req.app.get('io')?.emit('dataUpdated', { module: 'students', action: 'deleted' });
    res.json({ message: 'Student deleted successfully', id: studentId });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Purge all student records
router.post('/purge-all', protect, authorize('Admin', 'Sub Admin', 'Principal', 'HOD', 'Accounts'), collegeScope, async (req, res) => {
  try {
    const collegeId = req.collegeId || req.user?.collegeId || req.user?.tenantId || 'unassigned_college';
    const filter = (req.user?.role !== 'Super Admin' && collegeId && collegeId !== 'system')
      ? { $or: [{ collegeId }, { tenantId: collegeId }] }
      : {};
    const students = await Student.find(filter);
    const emails = students.map(s => s.email).filter(Boolean);
    const ids = students.map(s => s.id).filter(Boolean);

    await Student.deleteMany(filter);
    if (emails.length > 0) {
      await User.deleteMany({ email: { $in: emails }, role: 'Student' });
    }
    if (ids.length > 0) {
      try {
        await FeeStructure.deleteMany({ studentId: { $in: ids } });
        await StudentFee.deleteMany({ admissionNo: { $in: ids } });
      } catch (fErr) {
        console.warn('Fee bulk cleanup note:', fErr.message);
      }
    }

    req.app.get('io')?.emit('dataUpdated', { module: 'students', action: 'purged' });
    res.json({ message: `Purged ${students.length} student records successfully` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});



// Bulk Promote / Graduate Students
router.post('/promote', protect, authorize('Admin', 'Sub Admin', 'Principal', 'HOD'), collegeScope, checkSubscription, async (req, res) => {
  try {
    const { studentIds, currentSem, nextSem, isGraduation } = req.body;
    if (!studentIds || !Array.isArray(studentIds) || studentIds.length === 0) {
      return res.status(400).json({ message: 'No student IDs provided for promotion' });
    }

    const updatedStudents = [];
    const collegeId = req.collegeId || req.user.collegeId || 'unassigned_college';

    for (const id of studentIds) {
      const student = await Student.findOne({ id });
      if (student) {
        const historyEntry = {
          semester: currentSem || student.sem,
          promotedDate: new Date(),
          promotedTo: isGraduation ? 'Graduated' : nextSem,
          status: 'Passed'
        };

        if (!student.academicHistory) student.academicHistory = [];
        student.academicHistory.push(historyEntry);

        if (isGraduation) {
          student.status = 'Graduated';
        } else if (nextSem) {
          student.sem = nextSem;
        }

        await student.save();
        updatedStudents.push(student);

        // Send real-time notification
        const studentUser = await User.findOne({ referenceId: student.id });
        if (studentUser) {
          await sendNotification(req, {
            receiverId: studentUser._id,
            collegeId,
            tenantId: collegeId,
            title: isGraduation ? 'Academic Status: Graduated 🎉' : `Promoted to ${nextSem}!`,
            message: isGraduation ? 'Congratulations! You have completed all requirements and graduated.' : `You have been successfully promoted from ${currentSem} to ${nextSem}.`,
            category: 'student',
            type: 'Success'
          });
        }
      }
    }

    req.app.get('io').emit('dataUpdated', { module: 'students', action: 'promoted' });
    res.json({ message: `Successfully processed promotion for ${updatedStudents.length} students`, students: updatedStudents });
  } catch (err) {
    console.error('Error promoting students:', err);
    res.status(500).json({ message: err.message });
  }
});

export default router;


