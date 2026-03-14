import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import {
  Plus, Search, Eye, Edit2, Trash2, X, ChevronLeft, ChevronRight,
  ArrowRightLeft, CheckCircle, PlusCircle, MinusCircle, AlertTriangle
} from 'lucide-react';

const API = 'http://localhost:5000/api/transfers';
const PRODUCTS_API = 'http://localhost:5000/api/products';

const statusColors = {
  Draft: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
  Waiting: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  Ready: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  Done: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  Cancelled: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
};

// Default empty row structure
const emptyRow = { 
  product_id: '', product_name: '', quantity: '1', unit: 'pcs', 
  from_location: '', to_location: '', available_stock: 0 
};

// Simplified warehouse/location list for dropdowns (in reality, these might come from an API)
const predefinedLocations = ['Main Warehouse', 'Production Floor', 'Rack A1', 'Rack B2', 'Storage Facility X', 'Storefront'];

const Transfers = () => {
  const [transfers, setTransfers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [warehouseFilter, setWarehouseFilter] = useState('All');

  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ 
    warehouse: '', transfer_date: '', notes: '', products: [{ ...emptyRow }] 
  });
  const [error, setError] = useState('');

  const [productsList, setProductsList] = useState([]);
  const [viewTransfer, setViewTransfer] = useState(null);
  const [validateConfirm, setValidateConfirm] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fetchTransfers = async (page = 1) => {
    try {
      const res = await axios.get(API, { params: { search, status: statusFilter, warehouse: warehouseFilter, page, limit: 8 } });
      setTransfers(res.data.transfers);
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

  useEffect(() => { fetchTransfers(); }, [search, statusFilter, warehouseFilter]);
  useEffect(() => { fetchProducts(); }, []);

  const openCreate = () => {
    setEditId(null);
    setForm({ 
      warehouse: '', transfer_date: new Date().toISOString().slice(0, 10), 
      notes: '', products: [{ ...emptyRow }] 
    });
    setError('');
    setShowModal(true);
  };

  const openEdit = (t) => {
    setEditId(t._id);
    setForm({
      warehouse: t.warehouse,
      transfer_date: new Date(t.transfer_date).toISOString().slice(0, 10),
      notes: t.notes || '',
      products: t.products.map(p => {
        const prodMatch = productsList.find(x => x._id === p.product_id);
        return { 
          product_id: p.product_id, product_name: p.product_name, 
          quantity: p.quantity, unit: p.unit,
          from_location: p.from_location, to_location: p.to_location,
          available_stock: prodMatch ? prodMatch.stock_quantity : 0 
        };
      })
    });
    setError('');
    setShowModal(true);
  };

  const addRow = () => setForm({ ...form, products: [...form.products, { ...emptyRow }] });
  const removeRow = (i) => setForm({ ...form, products: form.products.filter((_, idx) => idx !== i) });

  const updateRow = (i, field, value) => {
    const rows = [...form.products];
    rows[i][field] = value;
    
    // Auto-fill from product details
    if (field === 'product_id') {
      const p = productsList.find(x => x._id === value);
      if (p) { 
        rows[i].product_name = p.name; 
        rows[i].unit = p.unit; 
        rows[i].available_stock = p.stock_quantity; 
        // Auto default 'from_location' to the product's current warehouse
        if (!rows[i].from_location) rows[i].from_location = p.warehouse_location;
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
        ...p,
        quantity: parseInt(p.quantity) || 1
      }))
    };
    
    if (formToSubmit.products.some(p => !p.product_id)) return setError('Please select a product for each row.');
    if (formToSubmit.products.some(p => !p.from_location || !p.to_location)) return setError('Source and Destination locations are required.');
    
    // Validations: Custom Checks
    for (const p of formToSubmit.products) {
       if (p.from_location.toLowerCase() === p.to_location.toLowerCase()) {
         return setError(`Source and Destination cannot be the same for ${p.product_name}.`);
       }
       if (p.quantity > p.available_stock) {
         return setError(`Insufficient stock at source location for ${p.product_name}. Available: ${p.available_stock}`);
       }
    }

    try {
      if (editId) await axios.put(`${API}/${editId}`, formToSubmit);
      else await axios.post(API, formToSubmit);
      setShowModal(false);
      fetchTransfers(pagination.page);
    } catch (err) { setError(err.response?.data?.error || 'Something went wrong'); }
  };

  const handleValidate = async (id) => {
    setError('');
    try {
      await axios.post(`${API}/${id}/validate`);
      setValidateConfirm(null);
      fetchTransfers(pagination.page);
      fetchProducts(); // Refresh available stock globally
    } catch (err) { 
      alert(err.response?.data?.error || 'Validation failed');
      setValidateConfirm(null);
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API}/${id}`);
      setDeleteConfirm(null);
      fetchTransfers(pagination.page);
    } catch (err) { console.error(err); }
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
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Internal Transfers</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{pagination.total} transfers total</p>
            </div>
            <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
              <Plus size={16} /> Create Transfer
            </button>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-4 mb-6">
            <div className="flex items-center gap-2 bg-white dark:bg-[#1F2937] border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 flex-1 max-w-sm transition-colors duration-200">
              <Search size={16} className="text-gray-400 dark:text-gray-500" />
              <input type="text" placeholder="Search product or transfer ID..." className="bg-transparent border-none outline-none text-sm w-full text-gray-700 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select className="bg-white dark:bg-[#1F2937] border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="All">All Statuses</option>
              {['Draft', 'Waiting', 'Ready', 'Done', 'Cancelled'].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className="bg-white dark:bg-[#1F2937] border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200" value={warehouseFilter} onChange={(e) => setWarehouseFilter(e.target.value)}>
              <option value="All">All Warehouses</option>
              {warehouses.map((w, i) => <option key={i} value={w}>{w}</option>)}
            </select>
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-[#1F2937] rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden mb-6 transition-colors duration-200">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
                    <th className="px-5 py-3">Transfer ID</th>
                    <th className="px-5 py-3">Products</th>
                    <th className="px-5 py-3">Source → Destination</th>
                    <th className="px-5 py-3 text-right">Total Qty</th>
                    <th className="px-5 py-3">Warehouse</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {transfers.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="px-5 py-12 text-center bg-white dark:bg-[#111827]">
                        <ArrowRightLeft size={40} className="mx-auto text-gray-300 dark:text-gray-600 mb-3" />
                        <p className="text-sm text-gray-500 dark:text-gray-400">No internal transfers found.</p>
                      </td>
                    </tr>
                  ) : (
                    transfers.map((t) => (
                      <tr key={t._id} className="border-b border-gray-50 dark:border-gray-800 hover:bg-gray-50/50 dark:hover:bg-[#1E293B] bg-white dark:bg-[#111827] transition-colors">
                        <td className="px-5 py-3 text-sm font-mono font-medium text-gray-900 dark:text-white">{t.transfer_id}</td>
                        <td className="px-5 py-3 text-sm text-gray-600 dark:text-gray-400">
                          {t.products.length} item{t.products.length !== 1 ? 's' : ''}
                          <span className="text-gray-400 dark:text-gray-500 ml-1">({t.products.map(p => p.product_name).join(', ')})</span>
                        </td>
                        <td className="px-5 py-3 text-sm text-gray-600 dark:text-gray-400">
                           {t.products.length === 1 ? (
                              <div className="flex items-center gap-1.5"><span className="text-gray-500 dark:text-gray-400">{t.products[0].from_location}</span><ArrowRightLeft size={12} className="text-gray-400 dark:text-gray-500"/><span className="font-medium text-gray-800 dark:text-gray-300">{t.products[0].to_location}</span></div>
                           ) : 'Multiple Paths'}
                        </td>
                        <td className="px-5 py-3 text-sm font-semibold text-gray-900 dark:text-white text-right">{t.products.reduce((s, p) => s + p.quantity, 0).toLocaleString()}</td>
                        <td className="px-5 py-3 text-sm text-gray-600 dark:text-gray-400">{t.warehouse}</td>
                        <td className="px-5 py-3">
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[t.status]}`}>{t.status}</span>
                        </td>
                        <td className="px-5 py-3 text-sm text-gray-600 dark:text-gray-400">{new Date(t.transfer_date).toLocaleDateString()}</td>
                        <td className="px-5 py-3">
                          <div className="flex items-center justify-center gap-1">
                            <button onClick={() => setViewTransfer(t)} className="p-1.5 rounded-md text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors" title="View"><Eye size={14} /></button>
                            {t.status !== 'Done' && t.status !== 'Cancelled' && (
                              <>
                                <button onClick={() => openEdit(t)} className="p-1.5 rounded-md text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors" title="Edit"><Edit2 size={14} /></button>
                                <button onClick={() => setValidateConfirm(t._id)} className="p-1.5 rounded-md text-gray-400 hover:text-green-600 dark:hover:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/30 transition-colors" title="Validate"><CheckCircle size={14} /></button>
                                {t.status === 'Draft' && (
                                  <button onClick={() => setDeleteConfirm(t._id)} className="p-1.5 rounded-md text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors" title="Delete"><Trash2 size={14} /></button>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
                <p className="text-xs text-gray-500 dark:text-gray-400">Page {pagination.page} of {pagination.totalPages}</p>
                <div className="flex items-center gap-1">
                  <button onClick={() => fetchTransfers(pagination.page - 1)} disabled={pagination.page <= 1} className="p-1.5 rounded-md text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-30 transition-colors"><ChevronLeft size={16} /></button>
                  {Array.from({ length: pagination.totalPages }, (_, i) => (
                    <button key={i} onClick={() => fetchTransfers(i + 1)} className={`w-8 h-8 rounded-md text-xs font-medium transition-colors ${pagination.page === i + 1 ? 'bg-blue-600 text-white' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'}`}>{i + 1}</button>
                  ))}
                  <button onClick={() => fetchTransfers(pagination.page + 1)} disabled={pagination.page >= pagination.totalPages} className="p-1.5 rounded-md text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-30 transition-colors"><ChevronRight size={16} /></button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>      {/* Create / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#1F2937] border border-gray-100 dark:border-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl mx-4 max-h-[90vh] flex flex-col overflow-hidden transition-colors duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 shrink-0">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{editId ? 'Edit Transfer' : 'Create Internal Transfer'}</h3>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"><X size={18} /></button>
            </div>

            {error && <div className="mx-6 mt-4 bg-red-50 dark:bg-red-900/10 border-l-4 border-red-500 p-3 flex items-start gap-2"><AlertTriangle size={18} className="text-red-600 dark:text-red-400 mt-0.5" /><p className="text-sm text-red-700 dark:text-red-400 font-medium">{error}</p></div>}

            <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto flex-1">
              {/* Transfer Info */}
              <div>
                <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 border-b border-gray-100 dark:border-gray-800 pb-1">Transfer Information</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date</label>
                    <input type="date" required className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-gray-50 dark:bg-[#111827] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 css-color-scheme"
                      value={form.transfer_date} onChange={(e) => setForm({ ...form, transfer_date: e.target.value })} style={{ colorScheme: 'light dark' }}/>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Company Warehouse</label>
                    <input type="text" required className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#111827] text-gray-900 dark:text-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={form.warehouse} onChange={(e) => setForm({ ...form, warehouse: e.target.value })} placeholder="Global Warehouse Hub" />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
                    <input type="text" className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#111827] text-gray-900 dark:text-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional reason for transfer..." />
                  </div>
                </div>
              </div>

              {/* Product rows */}
              <div>
                <div className="flex items-center justify-between mb-3 text-sm font-semibold text-gray-900 dark:text-white border-b border-transparent pb-1">
                  <h4>Product Transfer Detail</h4>
                  <button type="button" onClick={addRow} className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 font-medium"><PlusCircle size={14} /> Add Product</button>
                </div>
                
                <div className="space-y-3">
                  {form.products.map((row, i) => {
                    const parsedQty = parseInt(row.quantity) || 0;
                    const isInvalidQty = row.product_id && parsedQty > row.available_stock;
                    const isSameLocation = row.product_id && row.from_location && row.to_location && row.from_location.toLowerCase() === row.to_location.toLowerCase();
                    const hasError = isInvalidQty || isSameLocation;
                    
                    return (
                      <div key={i} className={`flex flex-col md:flex-row items-start md:items-center gap-3 bg-gray-50/80 dark:bg-gray-800/50 rounded-xl p-3 border ${hasError ? 'border-red-300 bg-red-50/30' : 'border-gray-200 dark:border-gray-700'}`}>
                        {/* Product Select */}
                        <div className="flex-1 w-full flex flex-col min-w-[200px]">
                          <label className="text-xs text-gray-500 dark:text-gray-400 mb-1">Product</label>
                          <select required className="w-full px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-[#111827] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            value={row.product_id} onChange={(e) => updateRow(i, 'product_id', e.target.value)}>
                            <option value="">Select product...</option>
                            {productsList.map(p => <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>)}
                          </select>
                          {row.product_id && (
                            <span className="text-[10px] font-medium text-gray-500 dark:text-gray-400 mt-1 pl-1">
                              Avail. stock: <span className={isInvalidQty ? 'text-red-600 dark:text-red-400 font-bold' : 'text-green-600 dark:text-green-400 font-bold'}>{row.available_stock} {row.unit}</span>
                            </span>
                          )}
                        </div>

                        {/* From Location */}
                        <div className="flex-1 w-full flex flex-col min-w-[140px]">
                          <label className="text-xs text-gray-500 dark:text-gray-400 mb-1">From Location</label>
                          <select required className="w-full px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-[#111827] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            value={row.from_location} onChange={(e) => updateRow(i, 'from_location', e.target.value)}>
                            <option value="">Select Source...</option>
                            {predefinedLocations.map(loc => <option key={loc} value={loc}>{loc}</option>)}
                          </select>
                        </div>

                        <div className="hidden md:flex items-center text-gray-300 dark:text-gray-600 pt-5"><ArrowRightLeft size={16} /></div>

                        {/* To Location */}
                        <div className="flex-1 w-full flex flex-col min-w-[140px]">
                          <label className="text-xs text-gray-500 dark:text-gray-400 mb-1">To Location</label>
                          <select required className="w-full px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-[#111827] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            value={row.to_location} onChange={(e) => updateRow(i, 'to_location', e.target.value)}>
                            <option value="">Select Destination...</option>
                            {predefinedLocations.map(loc => <option key={loc} value={loc}>{loc}</option>)}
                          </select>
                        </div>

                        {/* Quantity */}
                        <div className="flex flex-col w-28 shrink-0">
                          <label className="text-xs text-gray-500 dark:text-gray-400 mb-1">Quantity</label>
                          <div className="flex items-center gap-1.5 focus-within:ring-2 focus-within:ring-blue-500 rounded-lg bg-white dark:bg-[#111827] border border-gray-300 dark:border-gray-600 px-2 shadow-sm">
                            <input type="number" min="1" required className={`w-full py-2 bg-transparent text-sm focus:outline-none ${isInvalidQty ? 'text-red-600 dark:text-red-400 font-bold' : 'text-gray-900 dark:text-white'}`}
                              placeholder="0" value={row.quantity} onChange={(e) => updateRow(i, 'quantity', e.target.value)} />
                            <span className="text-xs font-medium text-gray-400 dark:text-gray-500 select-none">{row.unit}</span>
                          </div>
                        </div>

                        {form.products.length > 1 && (
                          <button type="button" onClick={() => removeRow(i)} className="pt-5 p-2 text-red-400 hover:text-red-600 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"><Trash2 size={16} /></button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t border-gray-100 dark:border-gray-800">
                <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-[#1F2937] border border-gray-300 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors shadow-sm">Cancel</button>
                <button type="submit" className="px-6 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors shadow-sm">{editId ? 'Update Transfer' : 'Confirm Transfer'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      {viewTransfer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#1F2937] border border-gray-100 dark:border-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl mx-4 overflow-hidden transition-colors duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 rounded-lg"><ArrowRightLeft size={18} /></div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Transfer <span className="text-gray-500 dark:text-gray-400">{viewTransfer.transfer_id}</span></h3>
              </div>
              <button onClick={() => setViewTransfer(null)} className="p-2 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"><X size={18} /></button>
            </div>
            <div className="p-6 space-y-6">
              
              <div className="grid grid-cols-3 gap-6 text-sm">
                <div className="bg-gray-50 dark:bg-[#111827] p-4 rounded-xl border border-gray-100 dark:border-gray-800"><span className="text-gray-500 dark:text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1.5 block">Status</span> <span className={`px-2.5 py-1 rounded-full text-xs font-bold inline-block border bg-white dark:bg-[#111827] ${statusColors[viewTransfer.status].replace('bg-', 'border-').replace('-100', '-300')} ${statusColors[viewTransfer.status]}`}>{viewTransfer.status}</span></div>
                <div className="bg-gray-50 dark:bg-[#111827] p-4 rounded-xl border border-gray-100 dark:border-gray-800"><span className="text-gray-500 dark:text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1.5 block">Transfer Date</span> <span className="font-semibold text-gray-900 dark:text-white">{new Date(viewTransfer.transfer_date).toLocaleDateString()}</span></div>
                <div className="bg-gray-50 dark:bg-[#111827] p-4 rounded-xl border border-gray-100 dark:border-gray-800"><span className="text-gray-500 dark:text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1.5 block">Base Warehouse</span> <span className="font-semibold text-gray-900 dark:text-white">{viewTransfer.warehouse}</span></div>
              </div>

              {viewTransfer.notes && (
                <div className="text-sm bg-blue-50 dark:bg-blue-900/10 p-4 rounded-xl border border-blue-100 dark:border-blue-900/30 text-blue-800 dark:text-blue-300 shadow-inner">
                  <span className="font-bold flex items-center gap-2 mb-1.5"><Eye size={16} /> Notes</span>
                  {viewTransfer.notes}
                </div>
              )}

              <div>
                <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-3 ml-1">Items Processed</h4>
                <div className="bg-white dark:bg-[#1F2937] rounded-xl overflow-hidden border border-gray-200 dark:border-gray-800 shadow-sm">
                  <table className="w-full text-sm">
                    <thead><tr className="bg-gray-50 dark:bg-[#111827] text-xs text-gray-500 dark:text-gray-400 uppercase font-semibold tracking-wider border-b border-gray-200 dark:border-gray-800"><th className="px-5 py-3 text-left">Product</th><th className="px-5 py-3 text-left">Internal Movement</th><th className="px-5 py-3 text-right">Quantity</th></tr></thead>
                    <tbody>
                      {viewTransfer.products.map((p, i) => (
                        <tr key={i} className="border-b border-gray-100 dark:border-gray-800 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                          <td className="px-5 py-4 font-semibold text-gray-900 dark:text-white">{p.product_name}</td>
                          <td className="px-5 py-4">
                            <div className="flex flex-col gap-1">
                               <div className="flex items-center gap-2 text-xs"><span className="bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded font-medium">From</span> <span className="text-gray-800 dark:text-gray-200">{p.from_location}</span></div>
                               <div className="flex items-center gap-2 text-xs"><span className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 px-2 py-0.5 rounded font-medium">To</span> <span className="font-medium text-gray-800 dark:text-gray-200">{p.to_location}</span></div>
                            </div>
                          </td>
                          <td className="px-5 py-4 text-right">
                             <span className="text-lg font-bold text-gray-900 dark:text-white">{p.quantity}</span> <span className="text-gray-500 dark:text-gray-400 text-xs font-medium">{p.unit}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* Validate Confirmation */}
      {validateConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#1F2937] rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 text-center border border-gray-100 dark:border-gray-800 transition-colors duration-200">
            <div className="w-14 h-14 rounded-full bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center mx-auto mb-5 border-4 border-white dark:border-gray-800 shadow-sm ring-1 ring-blue-100 dark:ring-blue-900/50"><CheckCircle size={24} className="text-blue-600 dark:text-blue-400" /></div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Validate Transfer?</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 leading-relaxed">This will officially update product locations and create an internal stock ledger entry. The total product inventory count will remain entirely unchanged. This action is irreversible.</p>
            <div className="flex justify-center gap-3">
              <button onClick={() => setValidateConfirm(null)} className="px-5 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-[#1F2937] border border-gray-300 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors w-full">Cancel</button>
              <button onClick={() => handleValidate(validateConfirm)} className="px-5 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors shadow-sm w-full">Confirm Validation</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#1F2937] rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 text-center border border-gray-100 dark:border-gray-800 transition-colors duration-200">
            <div className="w-14 h-14 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center mx-auto mb-5 border-4 border-white dark:border-gray-800 shadow-sm ring-1 ring-red-100 dark:ring-red-900/50"><Trash2 size={24} className="text-red-500 dark:text-red-400" /></div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Delete Transfer?</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 leading-relaxed">This draft will be permanently removed from your internal transfers list.</p>
            <div className="flex justify-center gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="px-5 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-[#1F2937] border border-gray-300 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors w-full">Cancel</button>
              <button onClick={() => handleDelete(deleteConfirm)} className="px-5 py-2.5 text-sm font-medium text-white bg-red-600 rounded-xl hover:bg-red-700 transition-colors shadow-sm w-full">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Transfers;
