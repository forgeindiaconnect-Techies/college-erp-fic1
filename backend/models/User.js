import mongoose from 'mongoose';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ['Super Admin', 'Admin', 'Sub Admin', 'Principal', 'HOD', 'Staff', 'Student', 'Parent', 'Accounts', 'Hostel', 'Driver', 'DriverIncharge', 'Watchman', 'Librarian', 'Library', 'Placement', 'Placement Officer', 'Placement Cell'],
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  tenantId: {
    type: String,
    default: null // Will link users to a specific College (e.g. 'COL123')
  },
  collegeId: {
    type: String,
    default: null
  },
  phone: {
    type: String,
    default: null,
    trim: true,
    validate: {
      validator: function(v) {
        if (!v) return true;
        const d = String(v).trim().replace(/\D/g, '');
        const p10 = (d.length === 12 && d.startsWith('91')) ? d.slice(2) : ((d.length === 11 && d.startsWith('0')) ? d.slice(1) : d);
        return /^[6-9]\d{9}$/.test(p10);
      },
      message: 'Mobile number must contain exactly 10 digits starting with 6, 7, 8, or 9'
    }
  },
  wardenType: {
    type: String,
    enum: ['Boys Warden', 'Girls Warden'],
    default: null
  },
  department: {
    type: String,
    default: null  // For HOD/Staff: their assigned department (e.g. 'Computer Science')
  },
  referenceId: {
    type: String,
    default: null  // For Staff: their Staff ID (e.g. 'STF001'). For Student: their Reg No.
  },
  studentId: {
    type: String,
    default: null  // For Student users: their own student registration number
  },
  parentOf: {
    type: String,
    default: null  // For Parent users: the student ID of their child (e.g. 'CS2022001')
  },
  subjects: {
    type: [String],
    default: []    // For Staff users: array of subjects they teach
  },
  permissions: {
    type: [String],
    default: []    // For Sub Admin: array of accessible modules (e.g., 'students', 'staff', 'attendance')
  },
  status: {
    type: String,
    enum: ['Active', 'Inactive'],
    default: 'Active'
  }
}, { timestamps: true });

// Hash password and sync college identifiers before saving
userSchema.pre('save', async function () {
  if (this.email) {
    this.email = this.email.trim().toLowerCase();
  }
  if (this.phone) {
    const d = String(this.phone).trim().replace(/\D/g, '');
    this.phone = (d.length === 12 && d.startsWith('91')) ? d.slice(2) : ((d.length === 11 && d.startsWith('0')) ? d.slice(1) : d);
  }
  if (!this.collegeId && this.tenantId) {
    this.collegeId = this.tenantId;
  }
  if (!this.tenantId && this.collegeId) {
    this.tenantId = this.collegeId;
  }
  if (this.email) {
    this.email = this.email.trim().toLowerCase();
  }
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password
userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.models.User || mongoose.model('User', userSchema);
