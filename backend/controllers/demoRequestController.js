import DemoRequest from '../models/DemoRequest.js';

// Public: Submit a Book a Demo request
export const createDemoRequest = async (req, res) => {
  try {
    const {
      institutionName,
      contactPerson,
      email,
      mobile,
      preferredDemoDate,
      message,
    } = req.body;

    if (!institutionName || !email || !mobile) {
      return res.status(400).json({
        success: false,
        message: 'Institution Name, Email Address, and Mobile Number are required.',
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(String(email).trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }

    const cleanMobile = String(mobile).replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9.',
      });
    }

    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const existing = await DemoRequest.findOne({
      email: String(email).trim().toLowerCase(),
      createdAt: { $gte: oneDayAgo },
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A demo request with this email was already submitted recently.',
      });
    }

    const created = await DemoRequest.create({
      institutionName: String(institutionName).trim(),
      contactPerson: contactPerson ? String(contactPerson).trim() : '',
      email: String(email).trim().toLowerCase(),
      mobile: cleanMobile,
      preferredDemoDate: preferredDemoDate ? String(preferredDemoDate).trim() : '',
      message: message ? String(message).trim() : '',
    });

    return res.status(201).json({
      success: true,
      message: 'Demo request submitted successfully.',
      data: created,
    });
  } catch (error) {
    console.error('Error creating demo request:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to submit demo request.',
    });
  }
};

// Super Admin: Get all demo requests & summary counts
export const getDemoRequests = async (req, res) => {
  try {
    const requests = await DemoRequest.find().sort({ createdAt: -1 });
    const summary = {
      total: requests.length,
      pending: requests.filter((r) => r.status === 'Pending').length,
      contacted: requests.filter((r) => r.status === 'Contacted').length,
      scheduled: requests.filter((r) => r.status === 'Scheduled').length,
      completed: requests.filter((r) => r.status === 'Completed').length,
      rejected: requests.filter((r) => r.status === 'Rejected').length,
    };

    return res.json({
      success: true,
      data: requests,
      summary,
    });
  } catch (error) {
    console.error('Error fetching demo requests:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch demo requests.',
    });
  }
};

// Super Admin: Update demo request status / remarks / details
export const updateDemoRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, remarks, preferredDemoDate, contactPerson, institutionName, email, mobile, message } = req.body;

    const allowedStatuses = ['Pending', 'Contacted', 'Scheduled', 'Completed', 'Rejected'];
    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status value.',
      });
    }

    const updateFields = {};
    if (status !== undefined) updateFields.status = status;
    if (remarks !== undefined) updateFields.remarks = String(remarks).trim();
    if (preferredDemoDate !== undefined) updateFields.preferredDemoDate = String(preferredDemoDate).trim();
    if (contactPerson !== undefined) updateFields.contactPerson = String(contactPerson).trim();
    if (institutionName !== undefined) updateFields.institutionName = String(institutionName).trim();
    if (email !== undefined) updateFields.email = String(email).trim().toLowerCase();
    if (mobile !== undefined) updateFields.mobile = String(mobile).trim();
    if (message !== undefined) updateFields.message = String(message).trim();

    const updated = await DemoRequest.findByIdAndUpdate(id, updateFields, { new: true });
    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Demo request not found.',
      });
    }

    return res.json({
      success: true,
      message: 'Demo request updated successfully.',
      data: updated,
    });
  } catch (error) {
    console.error('Error updating demo request:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update demo request.',
    });
  }
};

// Super Admin: Delete demo request
export const deleteDemoRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await DemoRequest.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Demo request not found.',
      });
    }

    return res.json({
      success: true,
      message: 'Demo request deleted successfully.',
    });
  } catch (error) {
    console.error('Error deleting demo request:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete demo request.',
    });
  }
};
