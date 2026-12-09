import express from 'express';
import mongoose from 'mongoose';
import HostelBlock from '../models/HostelBlock.js';
import HostelRoom from '../models/HostelRoom.js';
import HostelStudent from '../models/HostelStudent.js';
import HostelComplaint from '../models/HostelComplaint.js';
import Student from '../models/Student.js';
import HostelRequest from '../models/HostelRequest.js';
import FeeStructure from '../models/FeeStructure.js';
import User from '../models/User.js';
import { protect, authorize, collegeScope } from '../middleware/authMiddleware.js';
import { sendNotification } from '../utils/notificationHelper.js';

const router = express.Router();

// @desc    Get all hostel blocks
// @route   GET /api/hostel/blocks
// @access  Private
router.get('/blocks', protect, collegeScope, async (req, res) => {
  try {
    const collegeId = req.collegeId || req.user?.collegeId || req.user?.tenantId;
    const filter = (req.user?.role !== 'Super Admin' && collegeId && collegeId !== 'system')
      ? { $or: [{ collegeId }, { tenantId: collegeId }, { collegeId: { $exists: false } }] }
      : {};
    const blocks = await HostelBlock.find(filter);
    res.json(blocks);
  } catch (error) {
    res.status(500).json({ message: 'Server Error fetching blocks' });
  }
});

// @desc    Create a new hostel block
// @route   POST /api/hostel/blocks
// @access  Private
router.post('/blocks', protect, collegeScope, async (req, res) => {
  try {
    const { blockId, name, warden, capacity } = req.body;
    const collegeId = req.collegeId || req.user?.collegeId || req.user?.tenantId || '';

    let block = await HostelBlock.findOne({
      $or: [{ name }, { blockId }],
      ...(collegeId ? { collegeId } : {})
    });

    if (block) {
      if (warden) block.warden = warden;
      if (capacity !== undefined) block.capacity = Number(capacity);
      await block.save();
    } else {
      block = await HostelBlock.create({
        blockId: blockId || `B${Date.now().toString().slice(-4)}`,
        name,
        warden: warden || 'Unassigned',
        capacity: Number(capacity) || 100,
        occupied: 0,
        collegeId
      });
    }

    req.app.get('io')?.emit('dataUpdated', { module: 'hostel', action: 'block_created' });
    res.status(201).json(block);
  } catch (error) {
    console.error('Error creating hostel block:', error);
    res.status(500).json({ message: error.message || 'Server Error creating block' });
  }
});

// @desc    Get all hostel rooms
// @route   GET /api/hostel/rooms
// @access  Private
router.get('/rooms', protect, collegeScope, async (req, res) => {
  try {
    const collegeId = req.collegeId || req.user?.collegeId || req.user?.tenantId;
    const filter = (req.user?.role !== 'Super Admin' && collegeId && collegeId !== 'system')
      ? { $or: [{ collegeId }, { tenantId: collegeId }, { collegeId: { $exists: false } }] }
      : {};
    const rooms = await HostelRoom.find(filter).sort({ createdAt: -1 });
    res.json(rooms);
  } catch (error) {
    res.status(500).json({ message: 'Server Error fetching rooms' });
  }
});

// @desc    Create a new hostel room
// @route   POST /api/hostel/rooms
// @access  Private
router.post('/rooms', protect, collegeScope, async (req, res) => {
  try {
    const { roomId, block, type, capacity } = req.body;
    const collegeId = req.collegeId || req.user?.collegeId || req.user?.tenantId || '';

    let room = await HostelRoom.findOne({
      roomId,
      ...(collegeId ? { collegeId } : {})
    });

    if (room) {
      room.block = block || room.block;
      room.type = type || room.type;
      room.capacity = Number(capacity) || room.capacity;
      await room.save();
    } else {
      room = await HostelRoom.create({
        roomId,
        block: block || 'Boys Hostel A',
        type: type || '2-Sharing',
        capacity: Number(capacity) || 2,
        occupied: 0,
        status: 'Available',
        collegeId
      });
    }

    req.app.get('io')?.emit('dataUpdated', { module: 'hostel', action: 'room_created' });
    res.status(201).json(room);
  } catch (error) {
    console.error('Error creating hostel room:', error);
    res.status(500).json({ message: error.message || 'Server Error creating room' });
  }
});

// Helper: Apply configured Hostel Fee Structure to approved student (never invents fake fees)
const applyConfiguredHostelFee = async (hostelReq, collegeId) => {
  try {
    const student = hostelReq.student ? await Student.findById(hostelReq.student) : null;
    const feePlans = await FeeStructure.find({
      $or: [{ collegeId }, { tenantId: collegeId }]
    }).lean().catch(() => []);

    // Look for an actual configured hostel fee in FeeStructure
    let configuredHostelFee = 0;
    for (const plan of feePlans) {
      if (Number(plan.hostelFee) > 0) {
        configuredHostelFee = Number(plan.hostelFee);
        break;
      }
      if (Array.isArray(plan.components)) {
        const comp = plan.components.find(c => /hostel/i.test(c.name || c.title || '') && Number(c.amount) > 0);
        if (comp) {
          configuredHostelFee = Number(comp.amount);
          break;
        }
      }
    }

    hostelReq.hostelFee = configuredHostelFee;
    hostelReq.feeEligibilityAdded = true;

    if (student) {
      student.hostelRequired = true;
      if (configuredHostelFee > 0) {
        student.hostelFee = configuredHostelFee;
        student.hostelFeeAmount = configuredHostelFee;
        if (!student.hostelFeeStatus) student.hostelFeeStatus = 'Pending';
      }
      await student.save();
    }

    return configuredHostelFee > 0;
  } catch (err) {
    console.warn('applyConfiguredHostelFee warning:', err.message);
    return false;
  }
};

// @desc    Get all hostel requests
// @route   GET /api/hostel/requests
// @access  Private
router.get('/requests', protect, collegeScope, async (req, res) => {
  try {
    const collegeId = req.collegeId || req.user?.collegeId || req.user?.tenantId;
    const filter = (req.user?.role === 'Super Admin' && (!collegeId || collegeId === 'system'))
      ? {}
      : { $or: [{ collegeId }, { tenantId: collegeId }] };

    if (req.user?.role === 'Student') {
      const studentFilter = [];
      if (req.user.referenceId) studentFilter.push({ studentId: req.user.referenceId });
      if (req.user.email) studentFilter.push({ email: req.user.email });
      if (req.user.name) studentFilter.push({ studentName: req.user.name });
      if (studentFilter.length > 0) {
        filter.$and = [{ $or: filter.$or || [{}] }, { $or: studentFilter }];
        delete filter.$or;
      }
    }

    const requests = await HostelRequest.find(filter).sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    console.error('Error fetching hostel requests:', error);
    res.status(500).json({ message: 'Server Error fetching hostel requests' });
  }
});

// @desc    Create a hostel request for an existing student
// @route   POST /api/hostel/requests
// @access  Private
router.post('/requests', protect, authorize('Student', 'Admin', 'Sub Admin', 'Principal', 'Accounts', 'HOD', 'Hostel'), collegeScope, async (req, res) => {
  try {
    const { studentId, preferredBlock, roomType, academicYear, remarks } = req.body;
    const lookupId = studentId || req.user?.referenceId || req.user?.email || req.user?._id;

    if (!lookupId) {
      return res.status(400).json({ message: 'Student ID is required' });
    }

    let student = null;
    if (mongoose.Types.ObjectId.isValid(lookupId)) {
      student = await Student.findById(lookupId);
    }
    if (!student) {
      student = await Student.findOne({
        $or: [{ id: lookupId }, { admissionNo: lookupId }, { email: lookupId }]
      });
    }

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const collegeId = req.collegeId || student.collegeId || req.user?.collegeId || req.user?.tenantId || '';

    const existingRequest = await HostelRequest.findOne({
      student: student._id,
      collegeId,
      status: { $nin: ['Rejected', 'Cancelled'] }
    });

    if (existingRequest) {
      return res.status(409).json({
        message: 'An active hostel request already exists for this student.',
        request: existingRequest
      });
    }

    const requestId = `HREQ-${Date.now().toString().slice(-6)}`;
    const hostelRequest = await HostelRequest.create({
      requestId,
      student: student._id,
      studentId: student.id || student.admissionNo || String(student._id),
      studentName: student.name,
      email: student.email || req.user?.email || '',
      phone: student.phone || student.mobile || '',
      year: String(student.year || student.semester || ''),
      department: student.department || student.dept || '',
      course: student.course || '',
      semester: String(student.semester || student.sem || ''),
      academicYear: academicYear || student.academicYear || '',
      quotaName: student.quotaName || 'General Quota',
      preferredBlock: preferredBlock || '',
      roomType: roomType || '2-Sharing',
      remarks: remarks || '',
      hostelRequired: true,
      hostelFee: 0,
      hostelFeeStatus: 'Pending',
      status: 'Pending Hostel Approval',
      currentStage: 'Hostel',
      hostelApproval: { status: 'Pending' },
      accountsApproval: { status: 'Pending' },
      collegeId,
      approvalHistory: [{
        stage: 'Submission',
        action: 'Submitted',
        status: 'Pending Hostel Approval',
        approverId: String(req.user?._id || ''),
        approverName: req.user?.name || student.name,
        approverRole: req.user?.role || 'Student',
        department: 'Student',
        remarks: remarks || 'Hostel accommodation application submitted.',
        timestamp: new Date()
      }]
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('dataUpdated', { module: 'hostel', action: 'request_created', data: hostelRequest });
      io.emit('dataUpdated', { module: 'hostel-requests', action: 'request_created', data: hostelRequest });
      io.emit('dataUpdated', { module: 'accounts', action: 'request_created', data: hostelRequest });
    }

    res.status(201).json(hostelRequest);
  } catch (error) {
    console.error('Error creating hostel request:', error);
    res.status(500).json({ message: 'Server Error creating hostel request' });
  }
});

// @desc    Hostel department approval / rejection (Stage 1)
// @route   PUT /api/hostel/requests/:id/hostel-action
// @access  Private (Hostel / Admin)
router.put('/requests/:id/hostel-action', protect, authorize('Hostel', 'Admin', 'Sub Admin', 'Principal', 'Super Admin'), collegeScope, async (req, res) => {
  try {
    const { action, remarks } = req.body;
    if (!['Approved', 'Rejected'].includes(action)) {
      return res.status(400).json({ message: 'Action must be Approved or Rejected' });
    }

    const collegeId = req.collegeId || req.user?.collegeId || req.user?.tenantId;
    const hostelReq = await HostelRequest.findById(req.params.id);
    if (!hostelReq) return res.status(404).json({ message: 'Hostel request not found' });
    if (req.user?.role !== 'Super Admin' && collegeId && hostelReq.collegeId && hostelReq.collegeId !== collegeId) {
      return res.status(403).json({ message: 'Access denied: request belongs to another college' });
    }

    if (hostelReq.status === 'Rejected' || hostelReq.hostelApproval?.status === 'Approved') {
      return res.status(400).json({ message: `Cannot perform Hostel action on request with status "${hostelReq.status}".` });
    }

    hostelReq.hostelApproval = {
      status: action,
      approverId: String(req.user?._id || ''),
      approverName: req.user?.name || 'Hostel Warden',
      approverRole: req.user?.role || 'Hostel',
      remarks: remarks || '',
      timestamp: new Date()
    };

    if (action === 'Approved') {
      hostelReq.status = 'Pending Accounts Approval';
      hostelReq.currentStage = 'Accounts';
    } else {
      hostelReq.status = 'Rejected';
      hostelReq.currentStage = 'Rejected';
    }

    hostelReq.approvalHistory = hostelReq.approvalHistory || [];
    hostelReq.approvalHistory.push({
      stage: 'Hostel Approval',
      action,
      status: hostelReq.status,
      approverId: String(req.user?._id || ''),
      approverName: req.user?.name || 'Hostel Warden',
      approverRole: req.user?.role || 'Hostel',
      department: 'Hostel',
      remarks: remarks || (action === 'Approved' ? 'Approved by Hostel. Forwarded to Accounts.' : 'Rejected by Hostel.'),
      timestamp: new Date()
    });

    await hostelReq.save();

    const io = req.app.get('io');
    if (io) {
      io.emit('dataUpdated', { module: 'hostel', action: 'updated', data: hostelReq });
      io.emit('dataUpdated', { module: 'hostel-requests', action: 'updated', data: hostelReq });
      io.emit('dataUpdated', { module: 'accounts', action: 'updated', data: hostelReq });
    }

    res.json(hostelReq);
  } catch (error) {
    console.error('Error in hostel-action:', error);
    res.status(500).json({ message: error.message || 'Server Error processing hostel action' });
  }
});

// @desc    Accounts department approval / rejection (Stage 2) + Fee Structure Integration
// @route   PUT /api/hostel/requests/:id/accounts-action
// @access  Private (Accounts / Admin)
router.put('/requests/:id/accounts-action', protect, authorize('Accounts', 'Admin', 'Sub Admin', 'Principal', 'Super Admin'), collegeScope, async (req, res) => {
  try {
    const { action, remarks } = req.body;
    if (!['Approved', 'Rejected'].includes(action)) {
      return res.status(400).json({ message: 'Action must be Approved or Rejected' });
    }

    const collegeId = req.collegeId || req.user?.collegeId || req.user?.tenantId;
    const hostelReq = await HostelRequest.findById(req.params.id);
    if (!hostelReq) return res.status(404).json({ message: 'Hostel request not found' });
    if (req.user?.role !== 'Super Admin' && collegeId && hostelReq.collegeId && hostelReq.collegeId !== collegeId) {
      return res.status(403).json({ message: 'Access denied: request belongs to another college' });
    }

    if (hostelReq.status === 'Rejected' || hostelReq.hostelApproval?.status !== 'Approved') {
      return res.status(400).json({
        message: 'Accounts cannot approve or act on a request before Hostel approval (or on a rejected request).'
      });
    }
    if (hostelReq.accountsApproval?.status === 'Approved') {
      return res.status(400).json({ message: 'Accounts has already approved this request.' });
    }

    hostelReq.accountsApproval = {
      status: action,
      approverId: String(req.user?._id || ''),
      approverName: req.user?.name || 'Accounts Officer',
      approverRole: req.user?.role || 'Accounts',
      remarks: remarks || '',
      timestamp: new Date()
    };

    let feeStructureConfigured = true;
    if (action === 'Approved') {
      hostelReq.status = 'Approved';
      hostelReq.currentStage = 'Completed';
      feeStructureConfigured = await applyConfiguredHostelFee(hostelReq, hostelReq.collegeId || collegeId);
    } else {
      hostelReq.status = 'Rejected';
      hostelReq.currentStage = 'Rejected';
    }

    hostelReq.approvalHistory = hostelReq.approvalHistory || [];
    hostelReq.approvalHistory.push({
      stage: 'Accounts Approval',
      action,
      status: hostelReq.status,
      approverId: String(req.user?._id || ''),
      approverName: req.user?.name || 'Accounts Officer',
      approverRole: req.user?.role || 'Accounts',
      department: 'Accounts',
      remarks: remarks || (action === 'Approved' ? 'Approved by Accounts. Hostel fee eligibility activated.' : 'Rejected by Accounts.'),
      timestamp: new Date()
    });

    await hostelReq.save();

    const io = req.app.get('io');
    if (io) {
      io.emit('dataUpdated', { module: 'hostel', action: 'updated', data: hostelReq });
      io.emit('dataUpdated', { module: 'hostel-requests', action: 'updated', data: hostelReq });
      io.emit('dataUpdated', { module: 'accounts', action: 'updated', data: hostelReq });
      io.emit('dataUpdated', { module: 'fees', action: 'updated', data: hostelReq });
    }

    res.json({ ...hostelReq.toObject(), feeStructureConfigured });
  } catch (error) {
    console.error('Error in accounts-action:', error);
    res.status(500).json({ message: error.message || 'Server Error processing accounts action' });
  }
});

// @desc    Admin override action (recorded separately in audit history)
// @route   PUT /api/hostel/requests/:id/admin-override
// @access  Private (Admin / Principal / Super Admin)
router.put('/requests/:id/admin-override', protect, authorize('Admin', 'Sub Admin', 'Principal', 'Super Admin'), collegeScope, async (req, res) => {
  try {
    const { action, remarks } = req.body;
    if (!['Approved', 'Rejected'].includes(action)) {
      return res.status(400).json({ message: 'Action must be Approved or Rejected' });
    }

    const collegeId = req.collegeId || req.user?.collegeId || req.user?.tenantId;
    const hostelReq = await HostelRequest.findById(req.params.id);
    if (!hostelReq) return res.status(404).json({ message: 'Hostel request not found' });
    if (req.user?.role !== 'Super Admin' && collegeId && hostelReq.collegeId && hostelReq.collegeId !== collegeId) {
      return res.status(403).json({ message: 'Access denied: request belongs to another college' });
    }

    hostelReq.adminOverride = {
      overridden: true,
      action,
      approverId: String(req.user?._id || ''),
      approverName: req.user?.name || 'Admin',
      remarks: remarks || '',
      timestamp: new Date()
    };

    if (action === 'Approved') {
      if (hostelReq.hostelApproval?.status !== 'Approved') {
        hostelReq.hostelApproval = {
          status: 'Approved',
          approverId: String(req.user?._id || ''),
          approverName: `${req.user?.name || 'Admin'} (Override)`,
          approverRole: req.user?.role || 'Admin',
          remarks: remarks || 'Admin Override',
          timestamp: new Date()
        };
      }
      if (hostelReq.accountsApproval?.status !== 'Approved') {
        hostelReq.accountsApproval = {
          status: 'Approved',
          approverId: String(req.user?._id || ''),
          approverName: `${req.user?.name || 'Admin'} (Override)`,
          approverRole: req.user?.role || 'Admin',
          remarks: remarks || 'Admin Override',
          timestamp: new Date()
        };
      }
      hostelReq.status = 'Approved';
      hostelReq.currentStage = 'Completed';
      await applyConfiguredHostelFee(hostelReq, hostelReq.collegeId || collegeId);
    } else {
      hostelReq.status = 'Rejected';
      hostelReq.currentStage = 'Rejected';
    }

    hostelReq.approvalHistory = hostelReq.approvalHistory || [];
    hostelReq.approvalHistory.push({
      stage: 'Admin Override',
      action,
      status: hostelReq.status,
      approverId: String(req.user?._id || ''),
      approverName: req.user?.name || 'Admin',
      approverRole: req.user?.role || 'Admin',
      department: 'Admin Override',
      remarks: remarks || `Admin override: ${action}`,
      timestamp: new Date()
    });

    await hostelReq.save();

    const io = req.app.get('io');
    if (io) {
      io.emit('dataUpdated', { module: 'hostel', action: 'updated', data: hostelReq });
      io.emit('dataUpdated', { module: 'hostel-requests', action: 'updated', data: hostelReq });
      io.emit('dataUpdated', { module: 'accounts', action: 'updated', data: hostelReq });
      io.emit('dataUpdated', { module: 'fees', action: 'updated', data: hostelReq });
    }

    res.json(hostelReq);
  } catch (error) {
    console.error('Error in admin-override:', error);
    res.status(500).json({ message: error.message || 'Server Error processing admin override' });
  }
});

// @desc    Approve and allocate room for a hostel request
// @route   PUT /api/hostel/requests/:id/allocate
// @access  Private
router.put('/requests/:id/allocate', protect, authorize('Admin', 'Sub Admin', 'Principal', 'Accounts', 'HOD', 'Hostel'), collegeScope, async (req, res) => {
  try {
    const { block, blockWing, hostelName, room, roomNumber, bed, bedNumber, wardenName, wardenContact, hostelFeeAmount, hostelFeeStatus } = req.body;
    const reqId = req.params.id;

    const assignedBlock = hostelName || block || blockWing || 'Boys Hostel A';
    const assignedRoom = room || roomNumber || '';
    const assignedBed = bed || bedNumber || '1';
    const assignedWarden = wardenName || 'Mr. Ramesh Kumar';

    let hostelReq = null;
    if (mongoose.Types.ObjectId.isValid(reqId)) {
      hostelReq = await HostelRequest.findById(reqId);
    }
    if (!hostelReq) {
      hostelReq = await HostelRequest.findOne({
        $or: [{ studentId: reqId }, { student: mongoose.Types.ObjectId.isValid(reqId) ? reqId : null }]
      });
    }

    if (hostelReq) {
      hostelReq.block = assignedBlock;
      hostelReq.room = assignedRoom;
      hostelReq.bed = assignedBed;
      hostelReq.wardenName = assignedWarden;
      if (hostelFeeAmount !== undefined) hostelReq.hostelFee = Number(hostelFeeAmount);
      if (hostelFeeStatus) hostelReq.hostelFeeStatus = hostelFeeStatus === 'paid' ? 'Paid' : 'Pending';
      hostelReq.status = 'Allocated';
      await hostelReq.save();
    }

    // Also update Student document
    let student = null;
    if (hostelReq?.student) {
      student = await Student.findById(hostelReq.student);
    }
    if (!student && mongoose.Types.ObjectId.isValid(reqId)) {
      student = await Student.findById(reqId);
    }
    if (!student) {
      student = await Student.findOne({ id: reqId });
    }

    if (student) {
      student.hostelRequired = 'yes';
      student.hostelerStatus = 'Hosteler';
      student.hostelName = assignedBlock;
      student.blockWing = assignedBlock;
      student.roomNumber = assignedRoom;
      student.bedNumber = assignedBed;
      student.wardenName = assignedWarden;
      if (wardenContact) student.wardenContact = wardenContact;
      if (hostelFeeAmount !== undefined) {
        student.hostelFee = Number(hostelFeeAmount);
        student.hostelFeeAmount = Number(hostelFeeAmount);
      }
      if (hostelFeeStatus) student.hostelFeeStatus = hostelFeeStatus;
      await student.save();
    }

    req.app.get('io')?.emit('dataUpdated', { module: 'hostel', action: 'allocated' });
    req.app.get('io')?.emit('dataUpdated', { module: 'students', action: 'updated' });
    req.app.get('io')?.emit('dataUpdated', { module: 'fees', action: 'updated' });
    req.app.get('io')?.emit('dataUpdated', { module: 'admissions', action: 'updated' });

    res.json({ message: 'Room allocated successfully', request: hostelReq, student });
  } catch (error) {
    console.error('Error allocating hostel room:', error);
    res.status(500).json({ message: 'Server Error allocating hostel room' });
  }
});

// @desc    Get all hostel students
// @route   GET /api/hostel/students
// @access  Private
router.get('/students', protect, collegeScope, async (req, res) => {
  try {
    const students = await HostelStudent.find({})
      .populate({
        path: 'studentProfile',
        populate: { path: 'user', select: 'name email phone' }
      });
    res.json(students);
  } catch (error) {
    res.status(500).json({ message: 'Server Error fetching students' });
  }
});

// @desc    Get all hostel complaints
// @route   GET /api/hostel/complaints
// @access  Private
router.get('/complaints', protect, collegeScope, async (req, res) => {
  try {
    const { studentId } = req.query;
    const filter = studentId ? { studentId } : {};
    const complaints = await HostelComplaint.find(filter).sort({ createdAt: -1 });
    res.json(complaints);
  } catch (error) {
    res.status(500).json({ message: 'Server Error fetching complaints' });
  }
});

// @desc    Create a new hostel complaint
// @route   POST /api/hostel/complaints
// @access  Private
router.post('/complaints', protect, collegeScope, async (req, res) => {
  try {
    const { studentId, studentName, room, category, title, description, priority } = req.body;
    
    // Generate a unique ID like HC001
    const count = await HostelComplaint.countDocuments();
    const complaintId = `HC${String(count + 1).padStart(3, '0')}`;

    const newComplaint = new HostelComplaint({
      complaintId,
      studentId,
      studentName: studentName || 'Unknown Student',
      room: room || 'Not Assigned',
      category,
      title: title || category,
      description,
      priority: priority || 'Medium',
      status: 'Pending Review'
    });

    const savedComplaint = await newComplaint.save();
    const collegeId = req.collegeId || req.user?.collegeId || 'unassigned_college';

    await sendNotification(req, {
      targetRoles: ['Admin', 'Principal'],
      collegeId,
      tenantId: collegeId,
      title: 'New Hostel Maintenance Complaint',
      message: `${savedComplaint.studentName} (Room ${savedComplaint.room}) logged a hostel issue: ${savedComplaint.title}`,
      category: 'hostel',
      type: 'Warning'
    });

    res.status(201).json(savedComplaint);
  } catch (error) {
    console.error('Error creating complaint:', error);
    res.status(500).json({ message: 'Server Error creating complaint' });
  }
});

// @desc    Update a hostel complaint status
// @route   PUT /api/hostel/complaints/:id
// @access  Private
router.put('/complaints/:id', protect, collegeScope, async (req, res) => {
  try {
    const { status, resolutionRemarks } = req.body;
    
    const complaint = await HostelComplaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    if (status) complaint.status = status;
    if (resolutionRemarks !== undefined) complaint.resolutionRemarks = resolutionRemarks;
    
    if (status === 'Resolved' || status === 'Rejected') {
      complaint.closedDate = Date.now();
    }

    const updatedComplaint = await complaint.save();
    const collegeId = req.collegeId || req.user?.collegeId || 'unassigned_college';

    const studentUser = await User.findOne({ referenceId: updatedComplaint.studentId });
    if (studentUser) {
      await sendNotification(req, {
        receiverId: studentUser._id,
        collegeId,
        tenantId: collegeId,
        title: 'Hostel Complaint Status Updated',
        message: `Your hostel complaint (${updatedComplaint.complaintId}) status is now: ${updatedComplaint.status}`,
        category: 'hostel',
        type: updatedComplaint.status === 'Resolved' ? 'Success' : 'Info'
      });
    }

    res.json(updatedComplaint);
  } catch (error) {
    console.error('Error updating complaint:', error);
    res.status(500).json({ message: 'Server Error updating complaint' });
  }
});

export default router;



