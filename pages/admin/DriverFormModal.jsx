import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X, Eye, EyeOff, User, Mail, Phone, ShieldCheck, Clock, CheckCircle, AlertTriangle, Calendar
} from 'lucide-react';
import { createTransportDriver, updateTransportDriver } from '../../api/index';
import { emitERPDataUpdate } from '../../hooks/useRealtimeSync';
import {
  cleanPhoneInput,
  cleanEmailInput,
  getMobileValidationError,
  getEmailValidationError
} from '../../utils/validationHelper';

const EMPTY_FORM = {
  _id: null,
  driverId: '',
  name: '',
  email: '',
  password: '',
  phone: '',
  license: '',
  licenseExpiryDate: '',
  experience: '',
  assignedVehicle: '',
  assignedRoute: '',
  status: 'Active'
};

const DriverFormModal = ({
  open,
  initialDriver = null,
  vehicles = [],
  routes = [],
  onClose,
  onSuccess
}) => {
  const [form, setForm] = useState(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialDriver) {
      setForm({
        _id: initialDriver._id || null,
        driverId: initialDriver.driverId || '',
        name: initialDriver.name || '',
        email: initialDriver.email || '',
        password: '',
        phone: initialDriver.phone || '',
        license: initialDriver.license || '',
        licenseExpiryDate: initialDriver.licenseExpiryDate
          ? String(initialDriver.licenseExpiryDate).split('T')[0]
          : '',
        experience: initialDriver.experience || '',
        assignedVehicle: initialDriver.assignedVehicle || (initialDriver.assignedVehicleName && initialDriver.assignedVehicleName !== 'Unassigned' ? initialDriver.assignedVehicleName : ''),
        assignedRoute: initialDriver.assignedRoute || (initialDriver.assignedRouteName && initialDriver.assignedRouteName !== 'Unassigned' ? initialDriver.assignedRouteName : ''),
        status: initialDriver.status || 'Active'
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setShowPassword(false);
    setErrorMsg('');
  }, [open, initialDriver]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!form.name.trim() || !form.license.trim()) {
      setErrorMsg('Driver full name and driving license number are required.');
      return;
    }
    if (!form.email.trim()) {
      setErrorMsg('Login email is required.');
      return;
    }
    const emailErr = getEmailValidationError(form.email, 'Login Email');
    if (emailErr) {
      setErrorMsg(emailErr);
      return;
    }
    if (!form._id && !form.password.trim()) {
      setErrorMsg('Portal password is required for a new driver.');
      return;
    }
    if (!form.phone.trim()) {
      setErrorMsg('Contact phone number is required.');
      return;
    }
    const phoneErr = getMobileValidationError(form.phone, 'Contact Phone', true);
    if (phoneErr) {
      setErrorMsg(phoneErr);
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        license: form.license.trim(),
        experience: form.experience ? form.experience.trim() : '1 Year',
        assignedVehicle: form.assignedVehicle || '',
        assignedRoute: form.assignedRoute || '',
        status: form.status || 'Active'
      };
      if (form.licenseExpiryDate) {
        payload.licenseExpiryDate = form.licenseExpiryDate;
      }
      if (form.password && form.password.trim()) {
        payload.password = form.password.trim();
      }

      let savedDriver = null;
      if (form._id && !form._id.startsWith('mock-') && !form._id.startsWith('drv_local_') && form._id.length > 10) {
        const res = await updateTransportDriver(form._id, payload);
        savedDriver = res?.data;
        emitERPDataUpdate(['transport-drivers', 'drivers', 'transport', 'employee-attendance'], 'updated', savedDriver);
      } else {
        const res = await createTransportDriver(payload);
        savedDriver = res?.data;
        emitERPDataUpdate(['transport-drivers', 'drivers', 'transport', 'employee-attendance'], 'created', savedDriver);
      }

      onSuccess?.(savedDriver, Boolean(form._id));
      onClose?.();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to save driver.');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="modal-overlay erp-ref-modal-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose?.();
      }}
    >
      <div
        className="modal-box glass-card erp-ref-modal"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-hd">
          <div>
            <h2>{form._id ? 'Edit Driver Details' : 'Register New Driver'}</h2>
            <p className="text-muted">
              {form._id
                ? 'Update driver profile, license credentials, and phone numbers.'
                : 'Fill in the details to register a driver and generate system credentials.'}
            </p>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} disabled={submitting}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate autoComplete="off">
          <div className="modal-body">
            {errorMsg && (
              <div
                style={{
                  marginBottom: '10px',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#b91c1c',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <AlertTriangle size={15} />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="form-grid">
              <div className="fld" style={{ gridColumn: '1 / -1' }}>
                <label>
                  <User size={13} /> Driver Full Name <span className="req">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Ramesh Kumar"
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>

              <div className="fld">
                <label>
                  <Mail size={13} /> Login Email <span className="req">*</span>
                </label>
                <input
                  type="email"
                  name="driver_register_email"
                  autoComplete="off"
                  data-lpignore="true"
                  data-form-type="other"
                  placeholder="e.g. driver@college.edu"
                  value={form.email}
                  onChange={(e) => setForm((prev) => ({ ...prev, email: cleanEmailInput(e.target.value) }))}
                  onFocus={(e) => e.target.removeAttribute('readonly')}
                  readOnly={!form._id && !form.email}
                  autoCapitalize="none"
                  style={{ textTransform: 'lowercase' }}
                  required
                />
              </div>

              <div className="fld">
                <label>
                  Portal Password {form._id ? '(Optional)' : <span className="req">*</span>}
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="driver_register_password"
                    autoComplete="new-password"
                    data-lpignore="true"
                    data-form-type="other"
                    placeholder={form._id ? '••••••••' : 'Enter login password'}
                    value={form.password}
                    onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                    onFocus={(e) => e.target.removeAttribute('readonly')}
                    readOnly={!form._id && !form.password}
                    required={!form._id}
                    style={{ paddingRight: '2.5rem' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    style={{
                      position: 'absolute',
                      right: '8px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--text-muted)'
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="fld">
                <label>
                  <Phone size={13} /> Contact Phone <span className="req">*</span>
                </label>
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={form.phone}
                  onChange={(e) => setForm((prev) => ({ ...prev, phone: cleanPhoneInput(e.target.value) }))}
                  maxLength={10}
                  inputMode="numeric"
                  required
                />
              </div>

              <div className="fld">
                <label>
                  <ShieldCheck size={13} /> License Number <span className="req">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. TN-38-20180001234"
                  value={form.license}
                  onChange={(e) => setForm((prev) => ({ ...prev, license: e.target.value }))}
                  required
                />
              </div>

              <div className="fld">
                <label>
                  <Clock size={13} /> Experience Level
                </label>
                <input
                  type="text"
                  placeholder="e.g. 5 Years"
                  value={form.experience}
                  onChange={(e) => setForm((prev) => ({ ...prev, experience: e.target.value }))}
                />
              </div>

              <div className="fld">
                <label>
                  <Calendar size={13} /> License Expiry Date
                </label>
                <input
                  type="date"
                  value={form.licenseExpiryDate}
                  onChange={(e) => setForm((prev) => ({ ...prev, licenseExpiryDate: e.target.value }))}
                />
              </div>

              <div className="fld">
                <label>
                  <CheckCircle size={13} /> Account Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="fld">
                <label>Assigned Vehicle</label>
                <select
                  value={form.assignedVehicle}
                  onChange={(e) => setForm((prev) => ({ ...prev, assignedVehicle: e.target.value }))}
                >
                  <option value="">— Unassigned —</option>
                  {vehicles.map((v, idx) => {
                    const num = v.vehicleNumber || v.busNumber || v.regNo;
                    if (!num) return null;
                    return (
                      <option key={v._id || idx} value={num}>
                        {num}{v.model ? ` (${v.model})` : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="fld" style={{ gridColumn: '1 / -1' }}>
                <label>Assigned Route</label>
                <select
                  value={form.assignedRoute}
                  onChange={(e) => setForm((prev) => ({ ...prev, assignedRoute: e.target.value }))}
                >
                  <option value="">— Unassigned —</option>
                  {routes.map((r, idx) => {
                    const rName = r.name || r.routeId;
                    if (!rName) return null;
                    return (
                      <option key={r._id || idx} value={rName}>
                        {rName}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>
          </div>

          <div className="modal-ft">
            <button type="button" className="btn-ghost" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn-primary shadow-glow" disabled={submitting}>
              {submitting ? 'Saving...' : form._id ? 'Save Changes' : 'Create Driver Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default DriverFormModal;
