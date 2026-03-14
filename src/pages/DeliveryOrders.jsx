import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import {
  Plus, Search, Eye, Edit2, Trash2, X, ChevronLeft, ChevronRight,
  Truck, CheckCircle, PlusCircle, MinusCircle, AlertTriangle
} from 'lucide-react';

const API = 'http://localhost:5000/api/delivery-orders';
const PRODUCTS_API = 'http://localhost:5000/api/products';

const statusColors = {
  Draft: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
  Waiting: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  Ready: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  Packed: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  Done: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  Cancelled: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
};

const emptyRow = { product_id: '', product_name: '', quantity: '1', unit: 'pcs', available_stock: 0 };

const DeliveryOrders = () => {
  const [orders, setOrders] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [warehouseFilter, setWarehouseFilter] = useState('All');

  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ 
    customer_name: '', contact_number: '', delivery_address: '', 
    warehouse: '', delivery_date: '', notes: '', products: [{ ...emptyRow }] 
  });
  const [error, setError] = useState('');

  const [productsList, setProductsList] = useState([]);
  const [viewOrder, setViewOrder] = useState(null);
  const [validateConfirm, setValidateConfirm] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fetchOrders = async (page = 1) => {
    try {
      const res = await axios.get(API, { params: { search, status: statusFilter, warehouse: warehouseFilter, page, limit: 8 } });
      setOrders(res.data.orders);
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

  useEffect(() => { fetchOrders(); }, [search, statusFilter, warehouseFilter]);
  useEffect(() => { fetchProducts(); }, []);

  const openCreate = () => {
    setEditId(null);
    setForm({ 
      customer_name: '', contact_number: '', delivery_address: '', 
      warehouse: '', delivery_date: new Date().toISOString().slice(0, 10), 
      notes: '', products: [{ ...emptyRow }] 
    });
    setError('');
    setShowModal(true);
  };

  const openEdit = (o) => {
    setEditId(o._id);
    setForm({
      customer_name: o.customer_name, contact_number: o.contact_number || '', 
      delivery_address: o.delivery_address, warehouse: o.warehouse,
      delivery_date: new Date(o.delivery_date).toISOString().slice(0, 10),
      notes: o.notes || '',
      products: o.products.map(p => {
        const prodMatch = productsList.find(x => x._id === p.product_id);
        return { 
          product_id: p.product_id, product_name: p.product_name, 
          quantity: p.quantity, unit: p.unit,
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
    if (field === 'product_id') {
      const p = productsList.find(x => x._id === value);
      if (p) { 
        rows[i].product_name = p.name; 
        rows[i].unit = p.unit; 
        rows[i].available_stock = p.stock_quantity; 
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
    
    // Check stock availability before submitting the form (Draft validation)
    for (const p of formToSubmit.products) {
       if (p.quantity > p.available_stock) {
         return setError(`Insufficient stock for ${p.product_name}. Requested: ${p.quantity}, Available: ${p.available_stock}`);
       }
    }

    try {
      if (editId) await axios.put(`${API}/${editId}`, formToSubmit);
      else await axios.post(API, formToSubmit);
      setShowModal(false);
      fetchOrders(pagination.page);
    } catch (err) { setError(err.response?.data?.error || 'Something went wrong'); }
  };

  const handleValidate = async (id) => {
    setError('');
    try {
      await axios.post(`${API}/${id}/validate`);
      setValidateConfirm(null);
      fetchOrders(pagination.page);
      fetchProducts();
    } catch (err) { 
      alert(err.response?.data?.error || 'Validation failed');
      setValidateConfirm(null);
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API}/${id}`);
      setDeleteConfirm(null);
      fetchOrders(pagination.page);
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
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Delivery Orders (Outgoing)</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{pagination.total} orders total</p>
            </div>
            <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
              <Plus size={16} /> Create Delivery Order
            </button>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-4 mb-6">
            <div className="flex items-center gap-2 bg-white dark:bg-[#1F2937] border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 flex-1 max-w-sm transition-colors duration-200">
              <Search size={16} className="text-gray-400 dark:text-gray-500" />
              <input type="text" placeholder="Search customer or product..." className="bg-transparent border-none outline-none text-sm w-full text-gray-700 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select className="bg-white dark:bg-[#1F2937] border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="All">All Statuses</option>
              {['Draft', 'Waiting', 'Ready', 'Packed', 'Done', 'Cancelled'].map(s => <option key={s} value={s}>{s}</option>)}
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
                    <th className="px-5 py-3">Delivery ID</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Products</th>
                    <th className="px-5 py-3 text-right">Total Qty</th>
                    <th className="px-5 py-3">Warehouse</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="px-5 py-12 text-center bg-white dark:bg-[#111827]">
                        <Truck size={40} className="mx-auto text-gray-300 dark:text-gray-600 mb-3" />
                        <p className="text-sm text-gray-500 dark:text-gray-400">No delivery orders found.</p>
                      </td>
                    </tr>
                  ) : (
                    orders.map((o) => (
                      <tr key={o._id} className="border-b border-gray-50 dark:border-gray-800 hover:bg-gray-50/50 dark:hover:bg-[#1E293B] bg-white dark:bg-[#111827] transition-colors">
                        <td className="px-5 py-3 text-sm font-mono font-medium text-gray-900 dark:text-white">{o.delivery_id}</td>
                        <td className="px-5 py-3 text-sm text-gray-700 dark:text-gray-300">{o.customer_name}</td>
                        <td className="px-5 py-3 text-sm text-gray-600 dark:text-gray-400">
                          {o.products.length} item{o.products.length !== 1 ? 's' : ''}
                          <span className="text-gray-400 dark:text-gray-500 ml-1">({o.products.map(p => p.product_name).join(', ')})</span>
                        </td>
                        <td className="px-5 py-3 text-sm font-semibold text-gray-900 dark:text-white text-right">{o.products.reduce((s, p) => s + p.quantity, 0).toLocaleString()}</td>
                        <td className="px-5 py-3 text-sm text-gray-600 dark:text-gray-400">{o.warehouse}</td>
                        <td className="px-5 py-3">
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[o.status]}`}>{o.status}</span>
                        </td>
                        <td className="px-5 py-3 text-sm text-gray-600 dark:text-gray-400">{new Date(o.delivery_date).toLocaleDateString()}</td>
                        <td className="px-5 py-3">
                          <div className="flex items-center justify-center gap-1">
                            <button onClick={() => setViewOrder(o)} className="p-1.5 rounded-md text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors" title="View"><Eye size={14} /></button>
                            {o.status !== 'Done' && o.status !== 'Cancelled' && (
                              <>
                                <button onClick={() => openEdit(o)} className="p-1.5 rounded-md text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors" title="Edit"><Edit2 size={14} /></button>
                                <button onClick={() => setValidateConfirm(o._id)} className="p-1.5 rounded-md text-gray-400 hover:text-green-600 dark:hover:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/30 transition-colors" title="Validate"><CheckCircle size={14} /></button>
                                {o.status === 'Draft' && (
                                  <button onClick={() => setDeleteConfirm(o._id)} className="p-1.5 rounded-md text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors" title="Delete"><Trash2 size={14} /></button>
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
                  <button onClick={() => fetchOrders(pagination.page - 1)} disabled={pagination.page <= 1} className="p-1.5 rounded-md text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-30 transition-colors"><ChevronLeft size={16} /></button>
                  {Array.from({ length: pagination.totalPages }, (_, i) => (
                    <button key={i} onClick={() => fetchOrders(i + 1)} className={`w-8 h-8 rounded-md text-xs font-medium transition-colors ${pagination.page === i + 1 ? 'bg-blue-600 text-white' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'}`}>{i + 1}</button>
                  ))}
                  <button onClick={() => fetchOrders(pagination.page + 1)} disabled={pagination.page >= pagination.totalPages} className="p-1.5 rounded-md text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-30 transition-colors"><ChevronRight size={16} /></button>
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
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{editId ? 'Edit Delivery Order' : 'Create Delivery Order'}</h3>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"><X size={18} /></button>
            </div>

            {error && <div className="mx-6 mt-4 bg-red-50 dark:bg-red-900/10 border-l-4 border-red-500 p-3 flex items-start gap-2"><AlertTriangle size={18} className="text-red-600 dark:text-red-400 mt-0.5" /><p className="text-sm text-red-700 dark:text-red-400 font-medium">{error}</p></div>}

            <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
              {/* Customer Info */}
              <div>
                <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 border-b border-gray-100 dark:border-gray-800 pb-1">Customer Information</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Customer Name</label>
                    <input type="text" required className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#111827] text-gray-900 dark:text-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} placeholder="Acme Corp" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Contact Number</label>
                    <input type="text" className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#111827] text-gray-900 dark:text-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={form.contact_number} onChange={(e) => setForm({ ...form, contact_number: e.target.value })} placeholder="+1 234 567 890" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Delivery Address</label>
                    <input type="text" required className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#111827] text-gray-900 dark:text-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={form.delivery_address} onChange={(e) => setForm({ ...form, delivery_address: e.target.value })} placeholder="123 Main St, City, Country" />
                  </div>
                </div>
              </div>

              {/* Order Info */}
              <div>
                <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 border-b border-gray-100 dark:border-gray-800 pb-1">Order Information</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Warehouse Location</label>
                    <input type="text" required className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#111827] text-gray-900 dark:text-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={form.warehouse} onChange={(e) => setForm({ ...form, warehouse: e.target.value })} placeholder="Main Store" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Delivery Date</label>
                    <input type="date" required className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-[#111827] text-gray-900 dark:text-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 css-color-scheme"
                      value={form.date} onChange={(e) => setForm({ ...form, delivery_date: e.target.value })} style={{ colorScheme: 'light dark' }}/>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Order Notes</label>
                    <input type="text" className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#111827] text-gray-900 dark:text-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional instructions..." />
                  </div>
                </div>
              </div>

              {/* Product rows */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-white border-b border-transparent pb-1">Products</h4>
                  <button type="button" onClick={addRow} className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 font-medium"><PlusCircle size={14} /> Add Row</button>
                </div>
                <div className="space-y-2">
                  {form.products.map((row, i) => {
                    const parsedQty = parseInt(row.quantity) || 0;
                    const isError = row.product_id && parsedQty > row.available_stock;
                    
                    return (
                      <div key={i} className={`flex items-center gap-2 bg-gray-50 dark:bg-gray-800/50 rounded-lg p-2.5 border ${isError ? 'border-red-300 dark:border-red-800 bg-red-50/50 dark:bg-red-900/10' : 'border-transparent'}`}>
                        <div className="flex-1 flex flex-col">
                          <select required className="w-full px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-[#111827] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            value={row.product_id} onChange={(e) => updateRow(i, 'product_id', e.target.value)}>
                            <option value="">Select product...</option>
                            {productsList.map(p => <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>)}
                          </select>
                          {row.product_id && (
                            <span className="text-[10px] font-medium text-gray-500 dark:text-gray-400 mt-1 pl-1">
                              Available Stock: <span className={isError ? 'text-red-600 dark:text-red-400 font-bold' : 'text-green-600 dark:text-green-400 font-bold'}>{row.available_stock} {row.unit}</span>
                            </span>
                          )}
                        </div>

                        <div className="flex flex-col mb-auto">
                          <div className="flex items-center gap-1.5">
                            <input type="number" min="1" required className={`w-20 px-2 py-1.5 border rounded-md text-sm focus:outline-none focus:ring-2 bg-white dark:bg-[#111827] text-gray-900 dark:text-white ${isError ? 'border-red-400 focus:ring-red-500 text-red-700 dark:text-red-400' : 'border-gray-300 dark:border-gray-600 focus:ring-blue-500'}`}
                              placeholder="Qty" value={row.quantity} onChange={(e) => updateRow(i, 'quantity', e.target.value)} />
                            <span className="text-xs text-gray-500 w-10 truncate" title={row.unit}>{row.unit}</span>
                          </div>
                        </div>

                        {form.products.length > 1 && (
                          <button type="button" onClick={() => removeRow(i)} className="p-1 mb-auto mt-1 text-red-400 hover:text-red-600 dark:hover:text-red-300"><MinusCircle size={16} /></button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">Cancel</button>
                <button type="submit" className="px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">{editId ? 'Update Order' : 'Create Order'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      {viewOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#1F2937] border border-gray-100 dark:border-gray-800 rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden transition-colors duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Delivery {viewOrder.delivery_id}</h3>
              <button onClick={() => setViewOrder(null)} className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"><X size={18} /></button>
            </div>
            <div className="p-6 space-y-5">
              
              <div className="grid grid-cols-2 gap-4 text-sm bg-gray-50 dark:bg-[#111827] p-4 rounded-xl border border-gray-100 dark:border-gray-800">
                <div><span className="text-gray-500 dark:text-gray-400 block text-xs uppercase tracking-wider mb-1">Customer</span> <span className="font-medium text-gray-900 dark:text-white">{viewOrder.customer_name}</span></div>
                <div><span className="text-gray-500 dark:text-gray-400 block text-xs uppercase tracking-wider mb-1">Status</span> <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusColors[viewOrder.status]}`}>{viewOrder.status}</span></div>
                <div><span className="text-gray-500 dark:text-gray-400 block text-xs uppercase tracking-wider mb-1">Address</span> <span className="font-medium text-gray-900 dark:text-white">{viewOrder.delivery_address}</span></div>
                <div><span className="text-gray-500 dark:text-gray-400 block text-xs uppercase tracking-wider mb-1">Date</span> <span className="font-medium text-gray-900 dark:text-white">{new Date(viewOrder.delivery_date).toLocaleDateString()}</span></div>
                {viewOrder.contact_number && <div><span className="text-gray-500 dark:text-gray-400 block text-xs uppercase tracking-wider mb-1">Contact</span> <span className="font-medium text-gray-900 dark:text-white">{viewOrder.contact_number}</span></div>}
                <div><span className="text-gray-500 dark:text-gray-400 block text-xs uppercase tracking-wider mb-1">Warehouse</span> <span className="font-medium text-gray-900 dark:text-white">{viewOrder.warehouse}</span></div>
              </div>

              {viewOrder.notes && (
                <div className="text-sm bg-blue-50 dark:bg-blue-900/10 p-3 rounded-lg border border-blue-100 dark:border-blue-900/30 text-blue-800 dark:text-blue-300">
                  <span className="font-semibold block mb-1">Notes:</span>
                  {viewOrder.notes}
                </div>
              )}

              <div>
                <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 border-b border-gray-100 dark:border-gray-800 pb-2">Products</h4>
                <div className="bg-white dark:bg-[#1F2937] rounded-lg overflow-hidden border border-gray-200 dark:border-gray-800">
                  <table className="w-full text-sm">
                    <thead><tr className="bg-gray-50 dark:bg-[#111827] text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider border-b border-gray-200 dark:border-gray-800"><th className="px-4 py-2 text-left font-medium">Product</th><th className="px-4 py-2 text-right font-medium">Qty</th><th className="px-4 py-2 font-medium">Unit</th></tr></thead>
                    <tbody>
                      {viewOrder.products.map((p, i) => (
                        <tr key={i} className="border-b border-gray-100 dark:border-gray-800 last:border-0 hover:bg-gray-50/50 dark:hover:bg-gray-800/50 transition-colors"><td className="px-4 py-2.5 font-medium text-gray-900 dark:text-white">{p.product_name}</td><td className="px-4 py-2.5 text-right font-semibold text-gray-900 dark:text-white">{p.quantity}</td><td className="px-4 py-2.5 text-gray-500 dark:text-gray-400">{p.unit}</td></tr>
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
            <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center mx-auto mb-4 border border-blue-200 dark:border-blue-900"><CheckCircle size={20} className="text-blue-600 dark:text-blue-400" /></div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Validate Delivery?</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">This will decrease product stock quantities and record movements in the stock ledger. Ensure goods are shipped. This action cannot be undone.</p>
            <div className="flex justify-center gap-3">
              <button onClick={() => setValidateConfirm(null)} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
              <button onClick={() => handleValidate(validateConfirm)} className="px-4 py-2 text-sm font- medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors">Validate</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#1F2937] border border-gray-100 dark:border-gray-800 rounded-xl shadow-2xl w-full max-w-sm mx-4 p-6 text-center transition-colors duration-200">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/20 flex items-center justify-center mx-auto mb-4 border border-red-200 dark:border-red-900"><Trash2 size={20} className="text-red-600 dark:text-red-400" /></div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Delete Draft?</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">This draft delivery order will be permanently removed.</p>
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

export default DeliveryOrders;
