import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import {
  Plus, Search, Eye, Edit2, Trash2, X, ChevronLeft, ChevronRight,
  RotateCcw, CheckCircle, PlusCircle, MinusCircle, AlertTriangle, ArrowUpRight, ArrowDownRight, Minus
} from 'lucide-react';

const API = 'http://localhost:5000/api/adjustments';
const PRODUCTS_API = 'http://localhost:5000/api/products';

const statusColors = {
  Draft: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
  Waiting: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  Ready: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  Done: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  Cancelled: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
};

const emptyRow = { product_id: '', product_name: '', system_stock: 0, counted_stock: 0, difference: 0 };

const Adjustments = () => {
  const [adjustments, setAdjustments] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [warehouseFilter, setWarehouseFilter] = useState('All');

  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ 
    warehouse: '', adjustment_date: '', reason: '', notes: '', products: [{ ...emptyRow }] 
  });
  const [error, setError] = useState('');

  const [productsList, setProductsList] = useState([]);
  const [viewAdj, setViewAdj] = useState(null);
  const [validateConfirm, setValidateConfirm] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fetchAdjustments = async (page = 1) => {
    try {
      const res = await axios.get(API, { params: { search, status: statusFilter, warehouse: warehouseFilter, page, limit: 8 } });
      setAdjustments(res.data.adjustments);
      setWarehouses(res.data.warehouses);
      setPagination(res.data.pagination);
    } catch (err) { console.error(err); }
  };

  const fetchProducts = async () => {
    try {
      const res = await axios.get(PRODUCTS_API, { params: { limit: 500 } });
      setProductsList(res.data.products);
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchAdjustments(); }, [search, statusFilter, warehouseFilter]);
  useEffect(() => { fetchProducts(); }, []);

  const openCreate = () => {
    setEditId(null);
    setForm({ 
      warehouse: '', adjustment_date: new Date().toISOString().slice(0, 10), 
      reason: 'Manual Correction', notes: '', products: [{ ...emptyRow }] 
    });
    setError('');
    setShowModal(true);
  };

  const openEdit = (a) => {
    setEditId(a._id);
    setForm({
      warehouse: a.warehouse,
      adjustment_date: new Date(a.adjustment_date).toISOString().slice(0, 10),
      reason: a.reason,
      notes: a.notes || '',
      products: a.products.map(p => ({
        product_id: p.product_id, product_name: p.product_name, 
        system_stock: p.system_stock, counted_stock: p.counted_stock,
        difference: p.counted_stock - p.system_stock
      }))
    });
    setError('');
    setShowModal(true);
  };

  const addRow = () => setForm({ ...form, products: [...form.products, { ...emptyRow }] });
  const removeRow = (i) => setForm({ ...form, products: form.products.filter((_, idx) => idx !== i) });

  const updateRow = (i, field, value) => {
    const rows = [...form.products];
    if (field === 'counted_stock') {
      const val = parseInt(value);
      rows[i].counted_stock = isNaN(val) ? '' : Math.max(0, val);
      rows[i].difference = (isNaN(val) ? 0 : val) - rows[i].system_stock;
    } else if (field === 'product_id') {
      rows[i].product_id = value;
      const p = productsList.find(x => x._id === value);
      if (p) { 
        rows[i].product_name = p.name; 
        rows[i].system_stock = p.stock_quantity;
        rows[i].counted_stock = p.stock_quantity; // Default to match until overridden
        rows[i].difference = 0;
        if (!form.warehouse) setForm(prev => ({ ...prev, warehouse: p.warehouse_location || prev.warehouse }));
      }
    }
    setForm({ ...form, products: rows });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const formToSubmit = {
      ...form,
      products: form.products.map(p => ({
        ...p, counted_stock: parseInt(p.counted_stock) || 0
      }))
    };
    
    if (formToSubmit.products.some(p => !p.product_id)) return setError('Please select a product for each row.');

    try {
      if (editId) await axios.put(`${API}/${editId}`, formToSubmit);
      else await axios.post(API, formToSubmit);
      setShowModal(false);
      fetchAdjustments(pagination.page);
    } catch (err) { setError(err.response?.data?.error || 'Something went wrong'); }
  };

  const handleValidate = async (id) => {
    setError('');
    try {
      await axios.post(`${API}/${id}/validate`);
      setValidateConfirm(null);
      fetchAdjustments(pagination.page);
      fetchProducts(); // Refresh system stock across the board
    } catch (err) { 
      alert(err.response?.data?.error || 'Validation failed');
      setValidateConfirm(null);
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API}/${id}`);
      setDeleteConfirm(null);
      fetchAdjustments(pagination.page);
    } catch (err) { console.error(err); }
  };

  // Difference UI helper
  const renderDiff = (diff) => {
    if (diff > 0) return <span className="flex items-center justify-end gap-1 text-green-600 dark:text-green-400 font-bold"><ArrowUpRight size={14} /> +{diff}</span>;
    if (diff < 0) return <span className="flex items-center justify-end gap-1 text-red-600 dark:text-red-400 font-bold"><ArrowDownRight size={14} /> {diff}</span>;
    return <span className="flex items-center justify-end gap-1 text-gray-400 dark:text-gray-500 font-medium"><Minus size={14} /> 0</span>;
  };

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-[#111827] text-gray-800 dark:text-gray-200 font-sans transition-colors duration-200">
      <Sidebar />
      <main className="flex-1 flex flex-col overflow-hidden">
        <TopBar />
        <div className="flex-1 overflow-y-auto p-6">

          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Inventory Adjustments</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{pagination.total} adjustments recorded</p>
            </div>
            <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
              <Plus size={16} /> Create Adjustment
            </button>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-4 mb-6">
            <div className="flex items-center gap-2 bg-white dark:bg-[#1F2937] border border-gray-200 dark:border-gray-800 rounded-lg px-3 py-2 flex-1 max-w-sm transition-colors duration-200">
              <Search size={16} className="text-gray-400 dark:text-gray-500" />
              <input type="text" placeholder="Search product, reason or ID..." className="bg-transparent border-none outline-none text-sm w-full text-gray-700 dark:text-gray-300 placeholder-gray-400 dark:placeholder-gray-500" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select className="bg-white dark:bg-[#1F2937] border border-gray-200 dark:border-gray-800 rounded-lg px-3 py-2 text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="All">All Statuses</option>
              {['Draft', 'Waiting', 'Ready', 'Done', 'Cancelled'].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className="bg-white dark:bg-[#1F2937] border border-gray-200 dark:border-gray-800 rounded-lg px-3 py-2 text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200" value={warehouseFilter} onChange={(e) => setWarehouseFilter(e.target.value)}>
              <option value="All">All Locations</option>
              {warehouses.map((w, i) => <option key={i} value={w}>{w}</option>)}
            </select>
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-[#1F2937] rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden mb-6 transition-colors duration-200">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
                    <th className="px-5 py-3">Adjustment ID</th>
                    <th className="px-5 py-3">Products</th>
                    <th className="px-5 py-3">Location</th>
                    <th className="px-5 py-3">Reason</th>
                    <th className="px-5 py-3 text-right">Net Change</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {adjustments.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="px-5 py-12 text-center bg-white dark:bg-[#111827]">
                        <RotateCcw size={40} className="mx-auto text-gray-300 dark:text-gray-600 mb-3" />
                        <p className="text-sm text-gray-500 dark:text-gray-400">No adjustments found.</p>
                      </td>
                    </tr>
                  ) : (
                    adjustments.map((a) => {
                      const netChange = a.products.reduce((acc, p) => acc + (p.counted_stock - p.system_stock), 0);
                      return (
                        <tr key={a._id} className="border-b border-gray-50 dark:border-gray-800 hover:bg-gray-50/50 dark:hover:bg-[#1E293B] transition-colors bg-white dark:bg-[#111827]">
                          <td className="px-5 py-3 text-sm font-mono font-medium text-gray-900 dark:text-gray-200">{a.adjustment_id}</td>
                          <td className="px-5 py-3 text-sm text-gray-600 dark:text-gray-400">
                            {a.products.length} item{a.products.length !== 1 ? 's' : ''}
                            <span className="text-gray-400 dark:text-gray-500 ml-1 truncate max-w-[120px] inline-block align-bottom">({a.products.map(p => p.product_name).join(', ')})</span>
                          </td>
                          <td className="px-5 py-3 text-sm text-gray-600 dark:text-gray-400">{a.warehouse}</td>
                          <td className="px-5 py-3 text-sm text-gray-600 dark:text-gray-400">{a.reason}</td>
                          <td className="px-5 py-3 text-right pr-6">{renderDiff(netChange)}</td>
                          <td className="px-5 py-3">
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border border-transparent dark:border-white/10 ${statusColors[a.status]}`}>{a.status}</span>
                          </td>
                          <td className="px-5 py-3 text-sm text-gray-600 dark:text-gray-400">{new Date(a.adjustment_date).toLocaleDateString()}</td>
                          <td className="px-5 py-3">
                            <div className="flex items-center justify-center gap-1">
                              <button onClick={() => setViewAdj(a)} className="p-1.5 rounded-md text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors" title="View"><Eye size={14} /></button>
                              {a.status !== 'Done' && a.status !== 'Cancelled' && (
                                <>
                                  <button onClick={() => openEdit(a)} className="p-1.5 rounded-md text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors" title="Edit"><Edit2 size={14} /></button>
                                  <button onClick={() => setValidateConfirm(a._id)} className="p-1.5 rounded-md text-gray-400 hover:text-green-600 dark:hover:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/30 transition-colors" title="Validate"><CheckCircle size={14} /></button>
                                  {a.status === 'Draft' && (
                                    <button onClick={() => setDeleteConfirm(a._id)} className="p-1.5 rounded-md text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors" title="Delete"><Trash2 size={14} /></button>
                                  )}
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
                <p className="text-xs text-gray-500 dark:text-gray-400">Page {pagination.page} of {pagination.totalPages}</p>
                <div className="flex items-center gap-1">
                  <button onClick={() => fetchAdjustments(pagination.page - 1)} disabled={pagination.page <= 1} className="p-1.5 rounded-md text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-30 transition-colors"><ChevronLeft size={16} /></button>
                  {Array.from({ length: pagination.totalPages }, (_, i) => (
                    <button key={i} onClick={() => fetchAdjustments(i + 1)} className={`w-8 h-8 rounded-md text-xs font-medium transition-colors ${pagination.page === i + 1 ? 'bg-blue-600 text-white' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'}`}>{i + 1}</button>
                  ))}
                  <button onClick={() => fetchAdjustments(pagination.page + 1)} disabled={pagination.page >= pagination.totalPages} className="p-1.5 rounded-md text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-30 transition-colors"><ChevronRight size={16} /></button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Create / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-[#1F2937] rounded-2xl shadow-2xl w-full max-w-4xl mx-4 max-h-[90vh] flex flex-col overflow-hidden transition-colors duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 shrink-0 bg-gray-50/50 dark:bg-gray-800/30">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">{editId ? 'Edit Adjustment' : 'Create Inventory Adjustment'}</h3>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"><X size={18} /></button>
            </div>

            {error && <div className="mx-6 mt-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800/50 rounded-lg p-3 flex items-start gap-2"><AlertTriangle size={18} className="text-red-600 dark:text-red-400 mt-0.5" /><p className="text-sm text-red-700 dark:text-red-300 font-medium">{error}</p></div>}

            <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto flex-1">
              {/* Header Info */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">Date</label>
                  <input type="date" required className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-gray-50 dark:bg-[#111827] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 css-color-scheme"
                    value={form.adjustment_date} onChange={(e) => setForm({ ...form, adjustment_date: e.target.value })} style={{ colorScheme: 'light dark' }} />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">Location</label>
                  <input type="text" required className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-[#111827] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={form.warehouse} onChange={(e) => setForm({ ...form, warehouse: e.target.value })} placeholder="Main Warehouse" />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">Adjustment Reason</label>
                  <select className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-[#111827] text-gray-900 dark:text-white"
                     value={form.reason} onChange={(e) => setForm({...form, reason: e.target.value})}>
                     <option value="Manual Correction">Manual Stock Correction</option>
                     <option value="Damaged Goods">Damaged Goods / Spoilage</option>
                     <option value="Lost or Stolen">Lost or Stolen Items</option>
                     <option value="Counting Error">Inventory Cycle Counting Error</option>
                  </select>
                </div>
              </div>

              {/* Product Rows */}
              <div>
                <div className="flex items-center justify-between mb-3 border-b border-gray-100 dark:border-gray-800 pb-2">
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">Physical Count Entry</h4>
                  <button type="button" onClick={addRow} className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-bold bg-blue-50 dark:bg-blue-900/30 px-2 py-1 rounded-md transition-colors"><PlusCircle size={14} /> Add Product</button>
                </div>
                
                <div className="space-y-3">
                  {form.products.map((row, i) => (
                    <div key={i} className="flex flex-col md:flex-row items-center gap-3 bg-white dark:bg-gray-800/30 border border-gray-200 dark:border-gray-700 rounded-xl p-3 shadow-sm hover:border-gray-300 transition-colors">
                      <div className="flex-1 w-full">
                        <label className="text-[10px] uppercase font-bold text-gray-400 dark:text-gray-500 mb-1 block tracking-wider">Product</label>
                        <select required className="w-full px-2 py-2 border-b border-dashed border-gray-300 dark:border-gray-600 text-sm bg-transparent text-gray-900 dark:text-white focus:outline-none focus:border-blue-500 font-medium"
                          value={row.product_id} onChange={(e) => updateRow(i, 'product_id', e.target.value)}>
                          <option value="" className="text-gray-900 dark:bg-[#1F2937]">Select product...</option>
                          {productsList.map(p => <option key={p._id} value={p._id} className="text-gray-900 dark:bg-[#1F2937]">{p.name} ({p.sku})</option>)}
                        </select>
                      </div>

                      <div className="w-24 text-center bg-gray-50 dark:bg-gray-800/50 rounded-lg p-2 border border-gray-100 dark:border-gray-700">
                        <label className="text-[10px] uppercase font-bold text-gray-400 dark:text-gray-500 mb-0.5 block tracking-wider">System</label>
                        <div className="text-sm font-semibold text-gray-600 dark:text-gray-300">{row.product_id ? row.system_stock : '-'}</div>
                      </div>

                      <div className="w-28 text-center bg-blue-50 dark:bg-blue-900/20 rounded-lg p-2 border border-blue-100 dark:border-blue-900/30">
                        <label className="text-[10px] uppercase font-bold text-blue-400 dark:text-blue-500 mb-0.5 block tracking-wider">Counted</label>
                        <input type="number" min="0" required className="w-full text-center bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-700 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm font-bold text-blue-700 dark:text-blue-400 py-1"
                          value={row.counted_stock} onChange={(e) => updateRow(i, 'counted_stock', e.target.value)} disabled={!row.product_id} />
                      </div>

                      <div className="w-24 text-center bg-gray-50 dark:bg-gray-800/50 rounded-lg p-2 border border-gray-100 dark:border-gray-700">
                        <label className="text-[10px] uppercase font-bold text-gray-400 dark:text-gray-500 mb-0.5 block tracking-wider">Difference</label>
                        <div className="text-sm">{row.product_id ? renderDiff(row.difference) : <span className="text-gray-400 dark:text-gray-500">-</span>}</div>
                      </div>

                      {form.products.length > 1 && (
                        <button type="button" onClick={() => removeRow(i)} className="p-2 text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors bg-gray-50 dark:bg-gray-800"><Trash2 size={16} /></button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                 <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">Additional Notes</label>
                 <textarea className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-[#111827] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[80px]"
                    placeholder="Enter details on why this adjustment is necessary..." value={form.notes} onChange={(e) => setForm({...form, notes: e.target.value})} />
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t border-gray-100 dark:border-gray-800 mt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 text-sm font-bold text-gray-700 dark:text-gray-300 bg-white dark:bg-[#1F2937] border border-gray-300 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors shadow-sm">Cancel</button>
                <button type="submit" className="px-6 py-2.5 text-sm font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors shadow-sm">{editId ? 'Save Changes' : 'Record Adjustment'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      {viewAdj && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-[#1F2937] rounded-2xl shadow-2xl w-full max-w-2xl mx-4 overflow-hidden transition-colors duration-200">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl"><RotateCcw size={20} /></div>
                <div>
                   <h3 className="text-xl font-bold text-gray-900 dark:text-white leading-tight">Adjustment {viewAdj.adjustment_id}</h3>
                   <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{new Date(viewAdj.adjustment_date).toLocaleDateString()}</span>
                </div>
              </div>
              <button onClick={() => setViewAdj(null)} className="p-2 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"><X size={20} /></button>
            </div>
            
            <div className="p-6 space-y-6 bg-white dark:bg-[#1F2937] border-b border-gray-100 dark:border-gray-800">
              
              <div className="grid grid-cols-3 gap-4">
                <div className="border border-gray-100 dark:border-gray-800 rounded-xl p-3 bg-gray-50 dark:bg-gray-800/50"><span className="text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider block mb-1">Status</span> <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-block border bg-white dark:bg-[#111827] border-transparent dark:border-gray-700 ${statusColors[viewAdj.status]}`}>{viewAdj.status}</span></div>
                <div className="border border-gray-100 dark:border-gray-800 rounded-xl p-3 bg-gray-50 dark:bg-gray-800/50"><span className="text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider block mb-1">Location</span> <span className="text-sm font-bold text-gray-900 dark:text-white">{viewAdj.warehouse}</span></div>
                <div className="border border-gray-100 dark:border-blue-900/30 rounded-xl p-3 bg-blue-50/50 dark:bg-blue-900/10"><span className="text-[10px] text-blue-400 dark:text-blue-500 font-bold uppercase tracking-wider block mb-1">Reason</span> <span className="text-sm font-bold text-blue-900 dark:text-blue-400">{viewAdj.reason}</span></div>
              </div>

              <div>
                <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-3 border-b border-gray-100 dark:border-gray-800 pb-2">Count Discrepancies</h4>
                <div className="bg-white dark:bg-[#1F2937] rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
                  <table className="w-full text-sm">
                    <thead><tr className="bg-gray-50 dark:bg-gray-800/50 text-[10px] text-gray-500 dark:text-gray-400 uppercase font-bold tracking-wider border-b border-gray-200 dark:border-gray-700"><th className="px-4 py-3 text-left">Product</th><th className="px-4 py-3 text-center">System Output</th><th className="px-4 py-3 text-center text-blue-600 dark:text-blue-400">Actual Count</th><th className="px-4 py-3 text-right">Difference</th></tr></thead>
                    <tbody>
                      {viewAdj.products.map((p, i) => {
                        const diff = p.counted_stock - p.system_stock;
                        return (
                          <tr key={i} className="border-b border-gray-100 dark:border-gray-800 last:border-0 hover:bg-gray-50 dark:hover:bg-[#1E293B] bg-white dark:bg-[#111827] transition-colors">
                            <td className="px-4 py-3 font-semibold text-gray-900 dark:text-gray-200">{p.product_name}</td>
                            <td className="px-4 py-3 text-center text-gray-500 dark:text-gray-400">{p.system_stock}</td>
                            <td className="px-4 py-3 text-center font-bold text-blue-700 dark:text-blue-400 bg-blue-50/30 dark:bg-blue-900/20">{p.counted_stock}</td>
                            <td className="px-4 py-3 text-right pr-6">{renderDiff(diff)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
              
              {viewAdj.notes && (
                 <div><span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider block mb-1">Auditor Notes</span><p className="text-sm text-gray-700 dark:text-gray-300 italic border-l-2 border-gray-300 dark:border-gray-600 pl-3">{viewAdj.notes}</p></div>
              )}

            </div>
          </div>
        </div>
      )}

      {/* Validate / Delete Popups */}
      {validateConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-[#1F2937] rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 text-center transition-colors">
            <div className="w-14 h-14 rounded-full bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center mx-auto mb-5 border-4 border-white dark:border-[#1F2937] shadow-sm ring-1 ring-blue-100 dark:ring-blue-900/50"><CheckCircle size={24} className="text-blue-600 dark:text-blue-400" /></div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Apply Adjustment?</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 leading-relaxed">Validating this record will forcefully rewrite system inventory levels to identically match the physical count values entered here. Ledger entries will be created.</p>
            <div className="flex justify-center gap-3">
              <button onClick={() => setValidateConfirm(null)} className="px-5 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors w-full">Cancel</button>
              <button onClick={() => handleValidate(validateConfirm)} className="px-5 py-2.5 text-sm font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors shadow-sm w-full">Apply Now</button>
            </div>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-[#1F2937] rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 text-center transition-colors">
            <div className="w-14 h-14 rounded-full bg-red-50 dark:bg-red-900/30 flex items-center justify-center mx-auto mb-5 border-4 border-white dark:border-[#1F2937] shadow-sm ring-1 ring-red-100 dark:ring-red-900/50"><Trash2 size={24} className="text-red-500 dark:text-red-400" /></div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Delete Draft?</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 leading-relaxed">This unvalidated stock correction sheet will be removed.</p>
            <div className="flex justify-center gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="px-5 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors w-full">Cancel</button>
              <button onClick={() => handleDelete(deleteConfirm)} className="px-5 py-2.5 text-sm font-bold text-white bg-red-600 rounded-xl hover:bg-red-700 transition-colors shadow-sm w-full">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Adjustments;
