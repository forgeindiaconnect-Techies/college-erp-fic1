import React, { useState, useEffect } from 'react';
import { Plus, Settings, BookOpen, Search, CheckCircle, X } from 'lucide-react';
import { getAcademicYears, createAcademicYear, getRegulations, createRegulation } from '../../api/index';
import './AcademicMaster.css';

export default function AcademicMaster() {
  const [activeTab, setActiveTab] = useState('years');
  const [years, setYears] = useState([]);
  const [regulations, setRegulations] = useState([]);
  const [loading, setLoading] = useState(true);

  // Forms
  const [yearForm, setYearForm] = useState({ year: '', isActive: true });
  const [regForm, setRegForm] = useState({ regulationName: '', academicYearId: '', isActive: true });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [yrRes, regRes] = await Promise.all([
        getAcademicYears(),
        getRegulations()
      ]);
      setYears(yrRes.data || []);
      setRegulations(regRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateYear = async (e) => {
    e.preventDefault();
    try {
      await createAcademicYear(yearForm);
      setYearForm({ year: '', isActive: true });
      fetchData();
    } catch (err) {
      alert('Failed to create Academic Year');
    }
  };

  const handleCreateReg = async (e) => {
    e.preventDefault();
    try {
      await createRegulation(regForm);
      setRegForm({ regulationName: '', academicYearId: '', isActive: true });
      fetchData();
    } catch (err) {
      alert('Failed to create Regulation');
    }
  };

  return (
    <div className="academic-master-container animate-fade-in">
      <div className="erp-card academic-master-header-bar">
        <div>
          <h1 className="academic-master-header-title">
            <Settings size={22} className="text-primary" />
            Academic Master
          </h1>
          <p className="academic-master-header-sub">Manage core academic structures like Years and Regulations.</p>
        </div>

        <div className="erp-tabs">
          <button 
            type="button"
            className={`erp-tab-btn ${activeTab === 'years' ? 'active' : ''}`}
            onClick={() => setActiveTab('years')}
          >
            Academic Years
          </button>
          <button 
            type="button"
            className={`erp-tab-btn ${activeTab === 'regs' ? 'active' : ''}`}
            onClick={() => setActiveTab('regs')}
          >
            Regulations
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center p-12"><div className="loader"></div></div>
      ) : activeTab === 'years' ? (
        <div className="academic-master-grid">
          <div className="erp-card academic-master-card">
            <h3 className="academic-master-card-title" style={{ marginBottom: '1rem' }}><Plus size={18} /> New Academic Year</h3>
            <form onSubmit={handleCreateYear} style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between' }}>
              <div>
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '6px' }}>Year (e.g. 2026-2027)</label>
                  <input type="text" className="erp-input" 
                    value={yearForm.year} onChange={e => setYearForm({...yearForm, year: e.target.value})} required placeholder="2026-2027" />
                </div>
                <div style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input type="checkbox" checked={yearForm.isActive} onChange={e => setYearForm({...yearForm, isActive: e.target.checked})} id="isActY" />
                  <label htmlFor="isActY" style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-main, #172B4D)' }}>Active</label>
                </div>
              </div>
              <button type="submit" className="btn-primary" style={{ width: '100%' }}>Create Year</button>
            </form>
          </div>
          
          <div className="erp-card academic-master-card">
            <div className="academic-master-card-header">
              <h3 className="academic-master-card-title"><BookOpen size={18} /> Academic Years Directory</h3>
              <span className="academic-master-count-pill">{years.length} {years.length === 1 ? 'Year' : 'Years'}</span>
            </div>
            <div className="erp-table-wrap" style={{ width: '100%', minWidth: 0, overflowX: 'auto', flex: 1 }}>
              <table className="w-full text-left" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="p-4 font-medium text-gray-600">Year</th>
                    <th className="p-4 font-medium text-gray-600">Status</th>
                    <th className="p-4 font-medium text-gray-600">Created At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {years.map(y => (
                    <tr key={y._id} className="hover:bg-gray-50 transition-colors">
                      <td className="p-4 font-medium text-gray-800">{y.year}</td>
                      <td className="p-4">
                        <span className={`px-2 py-1 text-xs rounded-full ${y.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {y.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="p-4 text-sm text-gray-500">{new Date(y.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                  {years.length === 0 && <tr><td colSpan="3" className="p-8 text-center text-gray-500">No Academic Years defined</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="academic-master-grid">
          <div className="erp-card academic-master-card">
            <h3 className="academic-master-card-title" style={{ marginBottom: '1rem' }}><Plus size={18} /> New Regulation</h3>
            <form onSubmit={handleCreateReg} style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between' }}>
              <div>
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '6px' }}>Regulation Name (e.g. R2023)</label>
                  <input type="text" className="erp-input" 
                    value={regForm.regulationName} onChange={e => setRegForm({...regForm, regulationName: e.target.value})} required placeholder="R2023" />
                </div>
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '6px' }}>Academic Year</label>
                  <select className="erp-select"
                    value={regForm.academicYearId} onChange={e => setRegForm({...regForm, academicYearId: e.target.value})} required>
                    <option value="">Select Year</option>
                    {years.map(y => <option key={y._id} value={y._id}>{y.year}</option>)}
                  </select>
                </div>
                <div style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input type="checkbox" checked={regForm.isActive} onChange={e => setRegForm({...regForm, isActive: e.target.checked})} id="isActR" />
                  <label htmlFor="isActR" style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-main, #172B4D)' }}>Active</label>
                </div>
              </div>
              <button type="submit" className="btn-primary" style={{ width: '100%' }}>Create Regulation</button>
            </form>
          </div>
          
          <div className="erp-card academic-master-card">
            <div className="academic-master-card-header">
              <h3 className="academic-master-card-title"><BookOpen size={18} /> Regulations Directory</h3>
              <span className="academic-master-count-pill">{regulations.length} {regulations.length === 1 ? 'Regulation' : 'Regulations'}</span>
            </div>
            <div className="erp-table-wrap" style={{ width: '100%', minWidth: 0, overflowX: 'auto', flex: 1 }}>
              <table className="w-full text-left" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="p-4 font-medium text-gray-600">Regulation Name</th>
                    <th className="p-4 font-medium text-gray-600">Academic Year</th>
                    <th className="p-4 font-medium text-gray-600">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {regulations.map(r => (
                    <tr key={r._id} className="hover:bg-gray-50 transition-colors">
                      <td className="p-4 font-medium text-gray-800">{r.regulationName}</td>
                      <td className="p-4 text-gray-600">{r.academicYearId?.year || 'Unknown'}</td>
                      <td className="p-4">
                        <span className={`px-2 py-1 text-xs rounded-full ${r.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {r.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {regulations.length === 0 && <tr><td colSpan="3" className="p-8 text-center text-gray-500">No Regulations defined</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
