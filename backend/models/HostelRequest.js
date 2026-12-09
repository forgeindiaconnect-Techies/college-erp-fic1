import mongoose from 'mongoose';

const hostelRequestSchema = new mongoose.Schema({
  requestId: {
    type: String,
    unique: true,
    sparse: true
  },

  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },

  studentId: {
    type: String,
    required: true
  },

  studentName: {
    type: String,
    required: true
  },

  department: {
    type: String,
    default: ''
  },

  course: {
    type: String,
    default: ''
  },

  semester: {
    type: String,
    default: ''
  },

  academicYear: {
    type: String,
    default: ''
  },

  quotaName: {
    type: String,
    default: 'General Quota'
  },

  email: { type: String, default: '' },
  phone: { type: String, default: '' },
  year: { type: String, default: '' },
  preferredBlock: { type: String, default: '' },
  roomType: { type: String, default: '2-Sharing' },
  remarks: { type: String, default: '' },

  hostelRequired: {
    type: Boolean,
    default: true
  },

  hostelFee: {
    type: Number,
    default: 0
  },

  hostelFeeStatus: {
    type: String,
    enum: ['Pending', 'Partial', 'Paid'],
    default: 'Pending'
  },

  status: {
    type: String,
    enum: ['Pending', 'Pending Hostel Approval', 'Pending Accounts Approval', 'Approved', 'Rejected', 'Allocated'],
    default: 'Pending Hostel Approval'
  },

  currentStage: {
    type: String,
    enum: ['Hostel', 'Accounts', 'Completed', 'Rejected'],
    default: 'Hostel'
  },

  hostelApproval: {
    status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
    approverId: { type: String, default: '' },
    approverName: { type: String, default: '' },
    approverRole: { type: String, default: '' },
    remarks: { type: String, default: '' },
    timestamp: { type: Date }
  },

  accountsApproval: {
    status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
    approverId: { type: String, default: '' },
    approverName: { type: String, default: '' },
    approverRole: { type: String, default: '' },
    remarks: { type: String, default: '' },
    timestamp: { type: Date }
  },

  adminOverride: {
    overridden: { type: Boolean, default: false },
    action: { type: String, default: '' },
    approverId: { type: String, default: '' },
    approverName: { type: String, default: '' },
    remarks: { type: String, default: '' },
    timestamp: { type: Date }
  },

  feeEligibilityAdded: {
    type: Boolean,
    default: false
  },

  approvalHistory: [{
    stage: { type: String },
    action: { type: String },
    status: { type: String },
    approverId: { type: String },
    approverName: { type: String },
    approverRole: { type: String },
    department: { type: String },
    remarks: { type: String },
    timestamp: { type: Date, default: Date.now }
  }],

  block: {
    type: String,
    default: ''
  },

  room: {
    type: String,
    default: ''
  },

  bed: {
    type: String,
    default: ''
  },

  wardenName: {
    type: String,
    default: ''
  },

  collegeId: {
    type: String,
    default: ''
  }
}, { timestamps: true });

export default mongoose.model('HostelRequest', hostelRequestSchema);
