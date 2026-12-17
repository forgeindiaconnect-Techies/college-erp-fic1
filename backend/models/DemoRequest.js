import mongoose from 'mongoose';

const demoRequestSchema = new mongoose.Schema(
  {
    institutionName: {
      type: String,
      required: [true, 'Institution / College Name is required'],
      trim: true,
    },
    contactPerson: {
      type: String,
      trim: true,
      default: '',
    },
    email: {
      type: String,
      required: [true, 'Email Address is required'],
      trim: true,
      lowercase: true,
    },
    mobile: {
      type: String,
      required: [true, 'Mobile Number is required'],
      trim: true,
    },
    preferredDemoDate: {
      type: String,
      trim: true,
      default: '',
    },
    message: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['Pending', 'Contacted', 'Scheduled', 'Completed', 'Rejected'],
      default: 'Pending',
    },
    remarks: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

const DemoRequest = mongoose.model('DemoRequest', demoRequestSchema);
export default DemoRequest;
