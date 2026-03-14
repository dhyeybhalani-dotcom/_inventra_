import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import { Warehouse as WHIcon, Search, Plus, MapPin, Phone, User, CheckCircle2, XCircle, Edit, Trash2, X } from 'lucide-react';

const API = 'http://localhost:5000/api/warehouses';

const Warehouse = () => {
  const [warehouses, setWarehouses] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ name: '', code: '', location: '', manager: '', contact: '', status: 'Active' });
  const [editingId, setEditingId] = useState(null);

  const currentUser = JSON.parse(sessionStorage.getItem('user') || '{}');
  const canEdit = ['Admin', 'Inventory Manager'].includes(currentUser.role);

  const fetchWarehouses = async (page = 1) => {
    try {
      const token = sessionStorage.getItem('token');
      const res = await axios.get(API, { 
        params: { search, page, limit: 10 },
        headers: { Authorization: `Bearer ${token}` }
      });
      setWarehouses(res.data.warehouses);
      setPagination(res.data.pagination);
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchWarehouses(); }, [search]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = sessionStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      if (editingId) {
        await axios.put(`${API}/${editingId}`, formData, { headers });
      } else {
        await axios.post(API, formData, { headers });
      }
      setShowModal(false);
      fetchWarehouses(pagination.page);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to save warehouse');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this warehouse?')) return;
    try {
      const token = sessionStorage.getItem('token');
      await axios.delete(`${API}/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      fetchWarehouses(pagination.page);
    } catch (err) {
      alert(err.response?.data?.error || 'Delete failed');
    }
  };

  const openAddModal = () => {
    setFormData({ name: '', code: '', location: '', manager: '', contact: '', status: 'Active' });
    setEditingId(null);
    setShowModal(true);
  };

  const openEditModal = (w) => {
    setFormData({ name: w.name, code: w.code, location: w.location, manager: w.manager, contact: w.contact, status: w.status });
    setEditingId(w._id);
    setShowModal(true);
  };

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-[#111827] text-gray-800 dark:text-gray-200 font-sans transition-colors duration-200">
      <Sidebar />
      <main className="flex-1 flex flex-col overflow-hidden">
        <TopBar />
        <div className="flex-1 overflow-y-auto p-6 md:p-8">

          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
            <div>
              <h2 className="text-2xl font-black text-gray-900 dark:text-white md:text-3xl flex items-center gap-2">
                 <WHIcon className="text-indigo-600 dark:text-indigo-400" size={28} />
                 Warehouse Management
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Manage all inventory hubs, locations, and personnel.</p>
            </div>
            {canEdit && (
              <button onClick={openAddModal} className="flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-xl font-bold shadow-md shadow-indigo-500/30 hover:bg-indigo-700 transition-all hover:-translate-y-0.5 shrink-0">
                <Plus size={18} /> Add Warehouse
              </button>
            )}
          </div>

          {/* Controls */}
          <div className="bg-white dark:bg-[#1F2937] rounded-2xl border border-gray-200 dark:border-gray-800 p-4 mb-6 shadow-sm flex flex-col md:flex-row justify-between items-center gap-4 transition-colors duration-200">
            <div className="flex items-center gap-3 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2.5 w-full md:w-96 focus-within:ring-2 focus-within:ring-indigo-500 transition-shadow text-gray-600 dark:text-gray-300">
              <Search size={18} className="text-gray-400 dark:text-gray-500 shrink-0" />
              <input type="text" placeholder="Search by name or code..." className="bg-transparent border-none outline-none text-sm w-full font-medium placeholder-gray-400 dark:placeholder-gray-500 text-gray-900 dark:text-white" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            {!canEdit && (
               <div className="px-4 py-2 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-900/50 text-yellow-800 dark:text-yellow-400 rounded-lg text-xs font-bold flex items-center gap-2">
                 ⚠️ View Only Mode (Admin/Manager required to edit)
               </div>
            )}
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-[#1F2937] rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm transition-colors duration-200">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                   <tr className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest border-b border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/30">
                    <th className="px-6 py-4">Warehouse & Code</th>
                    <th className="px-6 py-4">Location</th>
                    <th className="px-6 py-4">Manager</th>
                    <th className="px-6 py-4">Status</th>
                    {canEdit && <th className="px-6 py-4 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {warehouses.length === 0 ? (
                    <tr>
                      <td colSpan={canEdit ? "5" : "4"} className="px-6 py-16 text-center bg-white dark:bg-[#111827]">
                        <WHIcon size={48} className="mx-auto text-gray-200 dark:text-gray-700 mb-4" />
                        <p className="text-base font-semibold text-gray-900 dark:text-white">No warehouses configured</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Add a warehouse to start tracking inventory locations.</p>
                      </td>
                    </tr>
                  ) : (
                    warehouses.map((w) => (
                      <tr key={w._id} className="border-b border-gray-50 dark:border-gray-800 hover:bg-indigo-50/30 dark:hover:bg-[#1E293B] transition-colors bg-white dark:bg-[#111827]">
                        <td className="px-6 py-4">
                           <div className="font-bold text-gray-900 dark:text-white text-base">{w.name}</div>
                           <div className="text-xs font-mono font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20 px-2 py-0.5 rounded w-max mt-1">{w.code}</div>
                        </td>
                        <td className="px-6 py-4">
                           <div className="flex items-start gap-2 text-sm font-medium text-gray-600 dark:text-gray-400 max-w-[200px]">
                              <MapPin size={16} className="text-gray-400 dark:text-gray-500 shrink-0 mt-0.5" />
                              {w.location}
                           </div>
                        </td>
                        <td className="px-6 py-4">
                           <div className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2"><User size={14} className="text-gray-400 dark:text-gray-500"/> {w.manager}</div>
                           <div className="text-xs text-gray-500 dark:text-gray-400 font-medium flex items-center gap-2 mt-1"><Phone size={14} className="text-gray-400 dark:text-gray-500"/> {w.contact}</div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 w-max ${
                            w.status === 'Active' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800' : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800'
                          }`}>
                            {w.status === 'Active' ? <CheckCircle2 size={12}/> : <XCircle size={12}/>}
                            {w.status}
                          </span>
                        </td>
                        {canEdit && (
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button onClick={() => openEditModal(w)} className="p-2 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-colors" title="Edit"><Edit size={16} /></button>
                              <button onClick={() => handleDelete(w._id)} className="p-2 text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors" title="Delete"><Trash2 size={16} /></button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            
            {/* Pagination Controls */}
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-[#1F2937]">
                <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Page {pagination.page} / {pagination.totalPages}</p>
                <div className="flex gap-2">
                  <button onClick={() => fetchWarehouses(pagination.page - 1)} disabled={pagination.page <= 1} className="px-4 py-2 text-sm font-bold text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:dark:opacity-30 transition-colors">Prev</button>
                  <button onClick={() => fetchWarehouses(pagination.page + 1)} disabled={pagination.page >= pagination.totalPages} className="px-4 py-2 text-sm font-bold text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:dark:opacity-30 transition-colors">Next</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-[#1F2937] rounded-2xl shadow-2xl w-full max-w-xl mx-auto overflow-hidden animate-in fade-in zoom-in duration-200 flex flex-col max-h-[90vh] transition-colors">
            
            <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-gray-50/50 dark:bg-gray-800/30">
               <div className="flex items-center gap-3">
                 <div className="p-2 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 rounded-lg"><WHIcon size={20} /></div>
                 <h3 className="text-xl font-bold text-gray-900 dark:text-white">{editingId ? 'Edit Warehouse Data' : 'Establish New Warehouse'}</h3>
               </div>
               <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-black/5 dark:hover:bg-gray-800 transition-colors"><X size={20} /></button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6">
               <div className="grid grid-cols-2 gap-5">
                 <div className="col-span-1">
                   <label className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">Warehouse Name <span className="text-red-500 dark:text-red-400">*</span></label>
                   <input required type="text" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-[#111827] border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white dark:focus:bg-[#1F2937] transition-all text-sm font-semibold text-gray-900 dark:text-white" placeholder="e.g. Main Hub" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                 </div>
                 <div className="col-span-1">
                   <label className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">Identifier Code <span className="text-red-500 dark:text-red-400">*</span></label>
                   <input required type="text" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-[#111827] border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white dark:focus:bg-[#1F2937] transition-all text-sm font-semibold text-gray-900 dark:text-white font-mono" placeholder="e.g. WH-001" value={formData.code} onChange={e => setFormData({...formData, code: e.target.value})} />
                 </div>
               </div>

               <div>
                 <label className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">Location / Address <span className="text-red-500 dark:text-red-400">*</span></label>
                 <textarea required className="w-full px-4 py-3 bg-gray-50 dark:bg-[#111827] border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white dark:focus:bg-[#1F2937] transition-all text-sm font-semibold text-gray-900 dark:text-white resize-none h-20" placeholder="Full physical address..." value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})}></textarea>
               </div>

               <div className="grid grid-cols-2 gap-5 p-5 bg-blue-50/50 dark:bg-blue-900/10 rounded-xl border border-blue-100 dark:border-blue-900/30">
                 <div className="col-span-1">
                   <label className="text-[11px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-2 block">Facility Manager <span className="text-red-500 dark:text-red-400">*</span></label>
                   <input required type="text" className="w-full px-4 py-2 bg-white dark:bg-[#111827] border border-blue-200 dark:border-blue-900/50 rounded-lg focus:ring-2 focus:ring-blue-500 transition-all text-sm font-semibold text-gray-900 dark:text-white" value={formData.manager} onChange={e => setFormData({...formData, manager: e.target.value})} />
                 </div>
                 <div className="col-span-1">
                   <label className="text-[11px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-2 block">Manager Contact <span className="text-red-500 dark:text-red-400">*</span></label>
                   <input required type="text" className="w-full px-4 py-2 bg-white dark:bg-[#111827] border border-blue-200 dark:border-blue-900/50 rounded-lg focus:ring-2 focus:ring-blue-500 transition-all text-sm font-semibold text-gray-900 dark:text-white" placeholder="+123..." value={formData.contact} onChange={e => setFormData({...formData, contact: e.target.value})} />
                 </div>
               </div>

               <div>
                 <label className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">Operational Status</label>
                 <select className="w-full px-4 py-2.5 bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm font-bold text-gray-900 dark:text-white" value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})}>
                   <option value="Active">Operational (Active)</option>
                   <option value="Inactive">Closed (Inactive)</option>
                 </select>
               </div>
               
               <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex gap-3">
                 <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-3 text-sm font-bold text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-xl transition-colors">Cancel</button>
                 <button type="submit" className="flex-[2] px-4 py-3 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-lg shadow-indigo-500/30 dark:shadow-indigo-900/50">
                   {editingId ? 'Save Configurations' : 'Establish Framework'}
                 </button>
               </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Warehouse;
