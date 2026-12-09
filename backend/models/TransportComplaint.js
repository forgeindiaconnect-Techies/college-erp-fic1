import mongoose from 'mongoose';

const transportComplaintSchema = new mongoose.Schema({
  complaintId: { type: String, required: true, unique: true },
  studentId: { type: String, required: true },
  name: { type: String, required: true },
  busNumber: { type: String },
  routeId: { type: String },
  complaintType: { type: String, required: true },
  description: { type: String, required: true },
  status: { type: String, default: 'Pending' }, // Pending, Assigned, In Progress, Resolved, Closed
  assignedTo: { type: String }, // Staff/Admin/Driver assigned to resolve
  assignedBy: { type: String }, // Name of Admin or Transport Incharge who assigned it
  assignedByRole: { type: String }, // Role of assigner (Admin / DriverIncharge)
  department: { type: String }, // Assigned Department based on category
  priority: { type: String, default: 'Medium' },
  resolutionNote: { type: String }, // Note left by staff upon resolution
  resolvedAt: { type: Date },
  resolvedBy: { type: String },
  resolvedByRole: { type: String },
  acknowledgedByDriver: { type: Boolean, default: false },
  driverAcknowledgeNote: { type: String },
  reporterType: { type: String, default: 'Student' }, // Student, Parent, Driver
  replies: [{
    sender: { type: String },
    role: { type: String },
    message: { type: String },
    timestamp: { type: Date, default: Date.now }
  }],
  timeline: [{
    action: { type: String },
    details: { type: String },
    user: { type: String },
    role: { type: String },
    timestamp: { type: Date, default: Date.now }
  }]
, collegeId: { type: String } }, { timestamps: true });

export default mongoose.model('TransportComplaint', transportComplaintSchema);
