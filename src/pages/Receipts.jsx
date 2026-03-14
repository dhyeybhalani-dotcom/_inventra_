import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import {
  Plus, Search, Eye, Edit2, Trash2, X, ChevronLeft, ChevronRight,
  FileText, CheckCircle, PlusCircle, MinusCircle
} from 'lucide-react';

const API = 'http://localhost:5000/api/receipts';
const PRODUCTS_API = 'http://localhost:5000/api/products';

const statusColors = {
  Draft: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
  Waiting: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  Ready: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  Done: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  Cancelled: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
};

const emptyRow = { product_id: '', product_name: '', quantity: '1', unit: 'pcs' };

const Receipts = () => {
  const [receipts, setReceipts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [warehouseFilter, setWarehouseFilter] = useState('All');

  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ supplier_name: '', warehouse: '', date: '', notes: '', products: [{ ...emptyRow }] });
  const [error, setError] = useState('');

  const [productsList, setProductsList] = useState([]);
  const [viewReceipt, setViewReceipt] = useState(null);
  const [validateConfirm, setValidateConfirm] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fetchReceipts = async (page = 1) => {
    try {
      const res = await axios.get(API, { params: { search, status: statusFilter, warehouse: warehouseFilter, page, limit: 8 } });
      setReceipts(res.data.receipts);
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

  useEffect(() => { fetchReceipts(); }, [search, statusFilter, warehouseFilter]);
  useEffect(() => { fetchProducts(); }, []);

  const openCreate = () => {
    setEditId(null);
    setForm({ supplier_name: '', warehouse: '', date: new Date().toISOString().slice(0, 10), notes: '', products: [{ ...emptyRow }] });
    setError('');
    setShowModal(true);
  };

  const openEdit = (r) => {
    setEditId(r._id);
    setForm({
      supplier_name: r.supplier_name, warehouse: r.warehouse,
      date: new Date(r.date).toISOString().slice(0, 10),
      notes: r.notes || '',
      products: r.products.map(p => ({ product_id: p.product_id, product_name: p.product_name, quantity: p.quantity, unit: p.unit }))
    });
    setError('');
    setShowModal(true);
  };

  const addRow = () => setForm({ ...form, products: [...form.products, { ...emptyRow }] });
  const removeRow = (i) => setForm({ ...form, products: form.products.filter((_, idx) => idx !== i) });

  const updateRow = (i, field, value) => {
    const rows = [...form.products];
    rows[i][field] = value;
    if (field === 'product_id') {
      const p = productsList.find(x => x._id === value);
      if (p) { rows[i].product_name = p.name; rows[i].unit = p.unit; }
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
        quantity: parseInt(p.quantity) || 1 // Validate and ensure it's a number on submit
      }))
    };
    if (formToSubmit.products.some(p => !p.product_id)) return setError('Please select a product for each row.');
    try {
      if (editId) await axios.put(`${API}/${editId}`, formToSubmit);
      else await axios.post(API, formToSubmit);
      setShowModal(false);
      fetchReceipts(pagination.page);
    } catch (err) { setError(err.response?.data?.error || 'Something went wrong'); }
  };

  const handleValidate = async (id) => {
    try {
      await axios.post(`${API}/${id}/validate`);
      setValidateConfirm(null);
      fetchReceipts(pagination.page);
      fetchProducts();
    } catch (err) { console.error(err); }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API}/${id}`);
      setDeleteConfirm(null);
      fetchReceipts(pagination.page);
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
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Receipts (Incoming Goods)</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{pagination.total} receipts total</p>
            </div>
            <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
              <Plus size={16} /> Create Receipt
            </button>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-4 mb-6">
            <div className="flex items-center gap-2 bg-white dark:bg-[#1F2937] border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 flex-1 max-w-sm transition-colors duration-200">
              <Search size={16} className="text-gray-400 dark:text-gray-500" />
              <input type="text" placeholder="Search supplier or product..." className="bg-transparent border-none outline-none text-sm w-full text-gray-700 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500" value={search} onChange={(e) => setSearch(e.target.value)} />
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
                    <th className="px-5 py-3">Receipt ID</th>
                    <th className="px-5 py-3">Supplier</th>
                    <th className="px-5 py-3">Products</th>
                    <th className="px-5 py-3 text-right">Total Qty</th>
                    <th className="px-5 py-3">Warehouse</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {receipts.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="px-5 py-12 text-center bg-white dark:bg-[#111827]">
                        <FileText size={40} className="mx-auto text-gray-300 dark:text-gray-600 mb-3" />
                        <p className="text-sm text-gray-500 dark:text-gray-400">No receipts found.</p>
                      </td>
                    </tr>
                  ) : (
                    receipts.map((r) => (
                      <tr key={r._id} className="border-b border-gray-50 dark:border-gray-800 hover:bg-gray-50/50 dark:hover:bg-[#1E293B] bg-white dark:bg-[#111827] transition-colors">
                        <td className="px-5 py-3 text-sm font-mono font-medium text-gray-900 dark:text-white">{r.receipt_id}</td>
                        <td className="px-5 py-3 text-sm text-gray-700 dark:text-gray-300">{r.supplier_name}</td>
                        <td className="px-5 py-3 text-sm text-gray-600 dark:text-gray-400">
                          {r.products.length} item{r.products.length !== 1 ? 's' : ''}
                          <span className="text-gray-400 dark:text-gray-500 ml-1">({r.products.map(p => p.product_name).join(', ')})</span>
                        </td>
                        <td className="px-5 py-3 text-sm font-semibold text-gray-900 dark:text-white text-right">{r.products.reduce((s, p) => s + p.quantity, 0).toLocaleString()}</td>
                        <td className="px-5 py-3 text-sm text-gray-600 dark:text-gray-400">{r.warehouse}</td>
                        <td className="px-5 py-3">
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[r.status]}`}>{r.status}</span>
                        </td>
                        <td className="px-5 py-3 text-sm text-gray-600 dark:text-gray-400">{new Date(r.date).toLocaleDateString()}</td>
                        <td className="px-5 py-3">
                          <div className="flex items-center justify-center gap-1">
                            <button onClick={() => setViewReceipt(r)} className="p-1.5 rounded-md text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors" title="View"><Eye size={14} /></button>
                            {r.status !== 'Done' && r.status !== 'Cancelled' && (
                              <>
                                <button onClick={() => openEdit(r)} className="p-1.5 rounded-md text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors" title="Edit"><Edit2 size={14} /></button>
                                <button onClick={() => setValidateConfirm(r._id)} className="p-1.5 rounded-md text-gray-400 hover:text-green-600 dark:hover:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/30 transition-colors" title="Validate"><CheckCircle size={14} /></button>
                                <button onClick={() => setDeleteConfirm(r._id)} className="p-1.5 rounded-md text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors" title="Delete"><Trash2 size={14} /></button>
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
                  <button onClick={() => fetchReceipts(pagination.page - 1)} disabled={pagination.page <= 1} className="p-1.5 rounded-md text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-30 transition-colors"><ChevronLeft size={16} /></button>
                  {Array.from({ length: pagination.totalPages }, (_, i) => (
                    <button key={i} onClick={() => fetchReceipts(i + 1)} className={`w-8 h-8 rounded-md text-xs font-medium transition-colors ${pagination.page === i + 1 ? 'bg-blue-600 text-white' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'}`}>{i + 1}</button>
                  ))}
                  <button onClick={() => fetchReceipts(pagination.page + 1)} disabled={pagination.page >= pagination.totalPages} className="p-1.5 rounded-md text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-30 transition-colors"><ChevronRight size={16} /></button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Create / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#1F2937] border border-gray-100 dark:border-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] flex flex-col overflow-hidden transition-colors duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 shrink-0">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{editId ? 'Edit Receipt' : 'Create Receipt'}</h3>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"><X size={18} /></button>
            </div>

            {error && <div className="mx-6 mt-4 bg-red-50 dark:bg-red-900/10 border-l-4 border-red-500 p-3"><p className="text-sm text-red-700 dark:text-red-400">{error}</p></div>}

            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Supplier Name</label>
                  <input type="text" required className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#111827] text-gray-900 dark:text-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={form.supplier_name} onChange={(e) => setForm({ ...form, supplier_name: e.target.value })} placeholder="ABC Suppliers" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Warehouse</label>
                  <input type="text" required className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#111827] text-gray-900 dark:text-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={form.warehouse} onChange={(e) => setForm({ ...form, warehouse: e.target.value })} placeholder="Main Store" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Receipt Date</label>
                  <input type="date" required className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#111827] text-gray-900 dark:text-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 css-color-scheme"
                    value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} style={{ colorScheme: 'light dark' }}/>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
                  <input type="text" className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#111827] text-gray-900 dark:text-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional notes" />
                </div>
              </div>

              {/* Product rows */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Products</label>
                  <button type="button" onClick={addRow} className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 font-medium"><PlusCircle size={14} /> Add Row</button>
                </div>
                <div className="space-y-2">
                  {form.products.map((row, i) => (
                    <div key={i} className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800/50 rounded-lg p-2.5">
                      <select required className="flex-1 px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-[#111827] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={row.product_id} onChange={(e) => updateRow(i, 'product_id', e.target.value)}>
                        <option value="">Select product...</option>
                        {productsList.map(p => <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>)}
                      </select>
                      <input type="number" min="1" required className="w-24 px-2 py-1.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#111827] text-gray-900 dark:text-white rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Qty" value={row.quantity} onChange={(e) => updateRow(i, 'quantity', e.target.value)} />
                      <span className="text-xs text-gray-500 dark:text-gray-400 w-12">{row.unit}</span>
                      {form.products.length > 1 && (
                        <button type="button" onClick={() => removeRow(i)} className="p-1 text-red-400 hover:text-red-600 dark:hover:text-red-300"><MinusCircle size={16} /></button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
                <button type="submit" className="px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors">{editId ? 'Update Receipt' : 'Create Receipt'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Receipt Modal */}
      {viewReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#1F2937] border border-gray-100 dark:border-gray-800 rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden transition-colors duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Receipt {viewReceipt.receipt_id}</h3>
              <button onClick={() => setViewReceipt(null)} className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"><X size={18} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-gray-500 dark:text-gray-400">Supplier:</span> <span className="font-medium text-gray-900 dark:text-white">{viewReceipt.supplier_name}</span></div>
                <div><span className="text-gray-500 dark:text-gray-400">Warehouse:</span> <span className="font-medium text-gray-900 dark:text-white">{viewReceipt.warehouse}</span></div>
                <div><span className="text-gray-500 dark:text-gray-400">Date:</span> <span className="font-medium text-gray-900 dark:text-white">{new Date(viewReceipt.date).toLocaleDateString()}</span></div>
                <div><span className="text-gray-500 dark:text-gray-400">Status:</span> <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[viewReceipt.status]}`}>{viewReceipt.status}</span></div>
              </div>
              {viewReceipt.notes && <div className="text-sm"><span className="text-gray-500 dark:text-gray-400">Notes:</span> <span className="text-gray-700 dark:text-gray-300">{viewReceipt.notes}</span></div>}
              <div>
                <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Products</h4>
                <div className="bg-gray-50 dark:bg-[#111827] rounded-lg overflow-hidden border border-gray-100 dark:border-gray-800">
                  <table className="w-full text-sm">
                    <thead><tr className="text-xs text-gray-400 dark:text-gray-500 uppercase border-b border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30"><th className="px-3 py-2 text-left">Product</th><th className="px-3 py-2 text-right">Qty</th><th className="px-3 py-2">Unit</th></tr></thead>
                    <tbody>
                      {viewReceipt.products.map((p, i) => (
                        <tr key={i} className="border-b border-gray-100 dark:border-gray-800 last:border-0 hover:bg-gray-50/50 dark:hover:bg-[#1E293B] bg-white dark:bg-[#111827]"><td className="px-3 py-2 font-medium text-gray-900 dark:text-white">{p.product_name}</td><td className="px-3 py-2 text-right text-gray-900 dark:text-gray-200">{p.quantity}</td><td className="px-3 py-2 text-gray-500 dark:text-gray-400">{p.unit}</td></tr>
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
          <div className="bg-white dark:bg-[#1F2937] border border-gray-100 dark:border-gray-800 rounded-xl shadow-2xl w-full max-w-sm mx-4 p-6 text-center transition-colors duration-200">
            <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/20 flex items-center justify-center mx-auto mb-4"><CheckCircle size={20} className="text-green-600 dark:text-green-400" /></div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Validate Receipt?</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">This will increase product stock quantities and record movements in the stock ledger. This action cannot be undone.</p>
            <div className="flex justify-center gap-3">
              <button onClick={() => setValidateConfirm(null)} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
              <button onClick={() => handleValidate(validateConfirm)} className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors">Validate</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#1F2937] border border-gray-100 dark:border-gray-800 rounded-xl shadow-2xl w-full max-w-sm mx-4 p-6 text-center transition-colors duration-200">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/20 flex items-center justify-center mx-auto mb-4"><Trash2 size={20} className="text-red-600 dark:text-red-400" /></div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Delete Receipt?</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">This receipt will be permanently removed.</p>
            <div className="flex justify-center gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
              <button onClick={() => handleDelete(deleteConfirm)} className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Receipts;
