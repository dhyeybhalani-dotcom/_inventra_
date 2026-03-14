import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import {
  List, Search, Eye, Download, X, ChevronLeft, ChevronRight,
  ArrowUpRight, ArrowDownRight, ArrowRightLeft, Target, Calendar
} from 'lucide-react';

const API = 'http://localhost:5000/api/stock-ledger';

const typeColors = {
  receipt: 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800',
  delivery: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800',
  transfer: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800',
  adjustment: 'bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400 dark:border-orange-800',
  initial: 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700',
};

const typeIcons = {
  receipt: <ArrowDownRight size={14} className="mr-1 inline" />,
  delivery: <ArrowUpRight size={14} className="mr-1 inline" />,
  transfer: <ArrowRightLeft size={14} className="mr-1 inline" />,
  adjustment: <Target size={14} className="mr-1 inline" />,
  initial: <List size={14} className="mr-1 inline" />,
};

const StockLedger = () => {
  const [entries, setEntries] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [viewEntry, setViewEntry] = useState(null);

  const fetchLedger = async (page = 1) => {
    try {
      const res = await axios.get(API, { 
        params: { search, type: typeFilter, startDate, endDate, page, limit: 12 } 
      });
      setEntries(res.data.entries);
      setPagination(res.data.pagination);
    } catch (err) { console.error(err); }
  };

  useEffect(() => { 
    fetchLedger(); 
  }, [search, typeFilter, startDate, endDate]);

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('All');
    setStartDate('');
    setEndDate('');
  };

  const handleExportCSV = () => {
    if (entries.length === 0) return alert('No data to export.');
    
    const headers = ['Date,Product Name,SKU,Movement Type,Qty Change,From,To,Reference,Notes'];
    const rows = entries.map(e => {
       const date = new Date(e.date).toLocaleString().replace(/,/g, '');
       const product = `"${e.product_id?.name || 'Deleted Product'}"`;
       const sku = e.product_id?.sku || 'N/A';
       const type = e.type.toUpperCase();
       const qty = e.quantity;
       const from = `"${e.from_location || ''}"`;
       const to = `"${e.to_location || ''}"`;
       const ref = `"${e.reference || ''}"`;
       const notes = `"${e.notes || ''}"`;
       return `${date},${product},${sku},${type},${qty},${from},${to},${ref},${notes}`;
    });

    const csvContent = "data:text/csv;charset=utf-8," + headers.concat(rows).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `stock_ledger_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderQtyChange = (qty, type) => {
    if (type === 'receipt' || (type === 'adjustment' && qty > 0) || type === 'initial') {
      return <span className="text-green-600 dark:text-green-400 font-bold flex items-center justify-end gap-1"><ArrowDownRight size={14}/>+{qty}</span>;
    }
    if (type === 'delivery' || (type === 'adjustment' && qty < 0)) {
      return <span className="text-red-600 dark:text-red-400 font-bold flex items-center justify-end gap-1"><ArrowUpRight size={14}/>{qty}</span>;
    }
    // Transfers don't technically change global qty, just location
    return <span className="text-blue-600 dark:text-blue-400 font-bold flex items-center justify-end gap-1"><ArrowRightLeft size={14}/>{Math.abs(qty)}</span>;
  };

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-[#111827] text-gray-800 dark:text-gray-200 font-sans transition-colors duration-200">
      <Sidebar />
      <main className="flex-1 flex flex-col overflow-hidden">
        <TopBar />
        <div className="flex-1 overflow-y-auto p-6">

          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 gap-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white border-b-2 border-indigo-500 pb-1 inline-block">Stock Ledger</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Complete, unalterable history of all inventory movements. ({pagination.total} entries)</p>
            </div>
            <button onClick={handleExportCSV} className="flex items-center justify-center gap-2 px-4 py-2 bg-white dark:bg-[#1F2937] border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg text-sm font-bold shadow-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors shrink-0">
              <Download size={16} /> Export to CSV
            </button>
          </div>

          {/* Advanced Filters */}
          <div className="bg-white dark:bg-[#1F2937] rounded-xl border border-gray-200 dark:border-gray-800 p-4 mb-6 shadow-sm transition-colors duration-200">
            <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-3">
              <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 lg:col-span-2">
                <Search size={16} className="text-gray-400 dark:text-gray-500 shrink-0" />
                <input type="text" placeholder="Search product, SKU, or Reference ID..." className="bg-transparent border-none outline-none text-sm w-full text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 font-medium" value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <select className="bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-700 dark:text-gray-300 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                <option value="All">All Types</option>
                <option value="Initial">Initial Stock</option>
                <option value="Receipt">Receipts</option>
                <option value="Delivery">Deliveries</option>
                <option value="Transfer">Internal Transfers</option>
                <option value="Adjustment">Adjustments</option>
              </select>
              <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2">
                 <Calendar size={14} className="text-gray-400 dark:text-gray-500 shrink-0" />
                 <input type="date" className="bg-transparent w-full border-none outline-none text-xs text-gray-700 dark:text-gray-300 uppercase css-color-scheme" value={startDate} onChange={(e) => setStartDate(e.target.value)} title="Start Date" style={{ colorScheme: 'light dark' }}/>
              </div>
              <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2">
                 <span className="text-gray-400 dark:text-gray-500 text-xs font-bold shrink-0">TO</span>
                 <input type="date" className="bg-transparent w-full border-none outline-none text-xs text-gray-700 dark:text-gray-300 uppercase css-color-scheme" value={endDate} onChange={(e) => setEndDate(e.target.value)} title="End Date" style={{ colorScheme: 'light dark' }}/>
              </div>
            </div>
            {(search || typeFilter !== 'All' || startDate || endDate) && (
              <div className="mt-3 flex justify-end">
                <button onClick={resetFilters} className="text-xs text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 font-bold flex items-center gap-1"><X size={12}/> Clear Filters</button>
              </div>
            )}
          </div>

          {/* Ledger Table */}
          <div className="bg-white dark:bg-[#1F2937] rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden mb-6 shadow-sm transition-colors duration-200">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                   <tr className="text-left text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider border-b border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/30">
                    <th className="px-5 py-3">Date & Time</th>
                    <th className="px-5 py-3">Product Name</th>
                    <th className="px-5 py-3">Movement Type</th>
                    <th className="px-5 py-3">Reference Doc</th>
                    <th className="px-5 py-3">Location Shift</th>
                    <th className="px-5 py-3 text-right">Net Change</th>
                    <th className="px-5 py-3 text-center">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="px-5 py-12 text-center bg-white dark:bg-[#111827]">
                        <List size={40} className="mx-auto text-gray-200 dark:text-gray-700 mb-3" />
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">No ledger entries match your criteria.</p>
                      </td>
                    </tr>
                  ) : (
                    entries.map((entry) => (
                      <tr key={entry._id} className="border-b border-gray-50 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-[#1E293B] bg-white dark:bg-[#111827] transition-colors group">
                        <td className="px-5 py-3 text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">
                           <div className="font-semibold text-gray-800 dark:text-gray-200">{new Date(entry.date).toLocaleDateString()}</div>
                           <div className="text-xs text-gray-400 dark:text-gray-500">{new Date(entry.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                        </td>
                        <td className="px-5 py-3 text-sm">
                           <div className="font-bold text-gray-900 dark:text-white truncate max-w-[200px]" title={entry.product_id?.name}>{entry.product_id?.name || 'Unknown (Deleted)'}</div>
                           <div className="text-xs text-gray-400 dark:text-gray-500 font-mono mt-0.5">{entry.product_id?.sku || 'N/A'}</div>
                        </td>
                        <td className="px-5 py-3">
                          <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border shadow-sm flex items-center w-max ${typeColors[entry.type]}`}>
                            {typeIcons[entry.type]} {entry.type}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-sm font-mono text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer">{entry.reference || '-'}</td>
                        <td className="px-5 py-3 text-xs text-gray-500 dark:text-gray-400">
                          {entry.type === 'transfer' ? (
                             <div className="flex flex-col gap-0.5">
                               <span className="text-gray-400 dark:text-gray-500 truncate max-w-[120px]">{entry.from_location}</span>
                               <span className="text-indigo-600 dark:text-indigo-400 font-semibold truncate max-w-[120px]">➔ {entry.to_location}</span>
                             </div>
                          ) : (
                             <span className="font-medium text-gray-600 dark:text-gray-500">—</span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-right pr-6">{renderQtyChange(entry.quantity, entry.type)}</td>
                        <td className="px-5 py-3 text-center">
                          <button onClick={() => setViewEntry(entry)} className="p-1.5 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-400 dark:text-gray-500 border border-gray-200 dark:border-gray-700 md:opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all shadow-sm mx-auto flex" title="View Details">
                            <Eye size={16} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">Page {pagination.page} of {pagination.totalPages}</p>
                <div className="flex items-center gap-1 shadow-sm rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
                  <button onClick={() => fetchLedger(pagination.page - 1)} disabled={pagination.page <= 1} className="px-2 py-1.5 bg-white dark:bg-[#1F2937] text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:bg-gray-50 transition-colors border-r border-gray-200 dark:border-gray-700"><ChevronLeft size={16} /></button>
                  <div className="px-4 py-1.5 bg-white dark:bg-[#1F2937] text-xs font-bold text-gray-900 dark:text-white">{pagination.page}</div>
                  <button onClick={() => fetchLedger(pagination.page + 1)} disabled={pagination.page >= pagination.totalPages} className="px-2 py-1.5 bg-white dark:bg-[#1F2937] text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:bg-gray-50 transition-colors border-l border-gray-200 dark:border-gray-700"><ChevronRight size={16} /></button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Audit Detail Modal */}
      {viewEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-[#1F2937] rounded-2xl shadow-2xl w-full max-w-lg mx-auto overflow-hidden ring-1 ring-black/5 flex flex-col max-h-[90vh] transition-colors duration-200">
            <div className={`p-5 flex items-start justify-between border-b border-gray-100 dark:border-gray-800 ${typeColors[viewEntry.type].split(' ')[0].replace('100', '50/50').replace('dark:bg-green-900/30', 'dark:bg-green-900/10').replace('dark:bg-red-900/30', 'dark:bg-red-900/10').replace('dark:bg-blue-900/30', 'dark:bg-blue-900/10').replace('dark:bg-orange-900/30', 'dark:bg-orange-900/10').replace('dark:bg-gray-800', 'dark:bg-gray-800/50')}`}>
               <div className="flex items-center gap-3">
                 <div className={`p-2.5 rounded-xl border bg-white dark:bg-[#111827] ${typeColors[viewEntry.type]}`}>
                   {typeIcons[viewEntry.type]}
                 </div>
                 <div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white capitalize leading-tight">{viewEntry.type} Audit Record</h3>
                    <p className="text-xs font-mono font-medium text-gray-500 dark:text-gray-400 mt-1 uppercase">ID: {viewEntry._id}</p>
                 </div>
              </div>
              <button onClick={() => setViewEntry(null)} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-black/5 dark:hover:bg-gray-800 transition-colors"><X size={18} /></button>
            </div>

            <div className="p-6 space-y-6 overflow-y-auto">
              
              <div className="grid grid-cols-2 gap-4">
                 <div><span className="block text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-1">Timestamp</span> <span className="text-sm font-semibold text-gray-900 dark:text-white">{new Date(viewEntry.date).toLocaleString()}</span></div>
                 <div><span className="block text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-1">Reference Engine Doc</span> <span className="text-sm font-mono font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20 px-2 py-0.5 rounded">{viewEntry.reference || 'N/A'}</span></div>
              </div>

              <div className="bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl p-4 shadow-inner">
                <span className="block text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2 border-b border-gray-200 dark:border-gray-700 pb-2">Target Product</span>
                <div className="flex justify-between items-center">
                   <div>
                      <h4 className="font-bold text-gray-900 dark:text-white text-base">{viewEntry.product_id?.name || 'Unknown'}</h4>
                      <p className="text-xs font-mono text-gray-500 dark:text-gray-400 mt-0.5">SKU: {viewEntry.product_id?.sku || 'N/A'} • Unit: {viewEntry.product_id?.unit || '-'}</p>
                   </div>
                   <div className="text-right">
                      <span className="block text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-1">Net Applied</span>
                      <div className="text-2xl font-black bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1 shadow-sm">
                        {renderQtyChange(viewEntry.quantity, viewEntry.type)}
                      </div>
                   </div>
                </div>
              </div>

              {viewEntry.type === 'transfer' && (
                <div>
                   <span className="block text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">Location Shift Mapping</span>
                   <div className="flex items-center gap-0 justify-between">
                     <div className="flex-1 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-l-xl p-3 text-center">
                        <span className="block text-[10px] font-bold text-gray-500 dark:text-gray-400 mb-1">DEPARTED</span>
                        <div className="text-sm font-bold text-gray-900 dark:text-white truncate">{viewEntry.from_location}</div>
                     </div>
                     <div className="bg-indigo-600 text-white w-10 flex shrink-0 items-center justify-center z-10 -mx-2 h-10 rounded-full border-4 border-white dark:border-[#1F2937] shadow-sm ring-1 ring-gray-200 dark:ring-gray-700">
                        <ArrowRightLeft size={16} />
                     </div>
                     <div className="flex-1 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 rounded-r-xl p-3 text-center">
                        <span className="block text-[10px] font-bold text-indigo-400 mb-1">ARRIVED</span>
                        <div className="text-sm font-bold text-indigo-900 dark:text-indigo-300 truncate">{viewEntry.to_location}</div>
                     </div>
                   </div>
                </div>
              )}

            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StockLedger;
