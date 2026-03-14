import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import { useTheme } from '../contexts/ThemeContext';
import { Package, AlertTriangle, AlertCircle, TrendingDown, ArrowRightLeft, FileText, ArrowDownRight, ArrowUpRight, Activity } from 'lucide-react';

const API_BASE = 'http://localhost:5000/api/dashboard';

const typeIcons = {
  receipt: <ArrowDownRight size={14} className="text-green-500" />,
  delivery: <ArrowUpRight size={14} className="text-red-500" />,
  transfer: <ArrowRightLeft size={14} className="text-blue-500" />,
  adjustment: <Activity size={14} className="text-orange-500" />,
  initial: <Package size={14} className="text-gray-500" />,
};

const Dashboard = () => {
  const { theme } = useTheme();
  const [summary, setSummary] = useState({
    totalProducts: 0, lowStock: 0, outOfStock: 0, pendingReceipts: 0, pendingDeliveries: 0, scheduledTransfers: 0
  });
  const [activity, setActivity] = useState([]);
  const [weeklyTrend, setWeeklyTrend] = useState([]);
  const [categoryDist, setCategoryDist] = useState([]);
  const [lowStockAlerts, setLowStockAlerts] = useState([]);

  // Filters
  const [docTypeFilter, setDocTypeFilter] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState('');

  const fetchDashboardData = async () => {
    try {
      const token = sessionStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const [sumRes, actRes, trendRes, catRes, lowRes] = await Promise.all([
        axios.get(`${API_BASE}/summary`, { headers }),
        axios.get(`${API_BASE}/activity`, { params: { type: docTypeFilter, warehouse: warehouseFilter }, headers }),
        axios.get(`${API_BASE}/weekly-stock-trend`, { headers }),
        axios.get(`${API_BASE}/category-distribution`, { headers }),
        axios.get(`${API_BASE}/low-stock`, { headers })
      ]);

      setSummary(sumRes.data);
      
      // The activity query map requires parsing logic
      const ledgerEntries = actRes.data.map(entry => ({
           _id: entry._id || Math.random(),
           date: entry.date || new Date().toLocaleDateString(),
           document: entry.document || 'SYS-GEN',
           rawType: (entry.type || 'unknown').toLowerCase(),
           type: entry.type || 'Unknown',
           source: entry.source || '-',
           destination: entry.destination || '-',
           quantity: typeof entry.quantity === 'number' ? entry.quantity : 0,
           status: entry.status || 'Done'
      }));

      setActivity(ledgerEntries);
      setWeeklyTrend(trendRes.data);
      setCategoryDist(catRes.data);
      setLowStockAlerts(lowRes.data);
    } catch (err) {
      console.error('Failed fetching dashboard data:', err);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    // Auto Refresh every 30 seconds
    const intervalId = setInterval(fetchDashboardData, 30000);
    return () => clearInterval(intervalId);
  }, [docTypeFilter, warehouseFilter]);

  const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-gray-800 p-3 border border-gray-100 dark:border-gray-700 shadow-xl rounded-lg">
          <p className="font-bold text-gray-900 dark:text-white mb-2">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} className="text-sm font-semibold" style={{ color: entry.color }}>
              {entry.name}: {entry.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-[#111827] text-gray-800 dark:text-gray-200 font-sans transition-colors duration-200">
      <Sidebar />
      <main className="flex-1 flex flex-col overflow-hidden">
        <TopBar />
        
        <div className="flex-1 overflow-y-auto p-6 lg:p-8">
          
          <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
            <div>
              <h2 className="text-2xl font-black text-gray-900 dark:text-white md:text-3xl">Dashboard Overview</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Live metrics and analytical insights automatically syncing in real-time.</p>
            </div>
            
            {/* Low Stock Highlight Alert Box */}
            {lowStockAlerts.length > 0 && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-xl text-sm font-bold shadow-sm animate-pulse">
                 <AlertTriangle size={18} />
                 {lowStockAlerts.length} Products Low on Stock!
              </div>
            )}
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
            <div className="bg-white dark:bg-[#1F2937] p-5 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm transition-colors duration-200">
               <div className="flex items-center gap-3 text-gray-500 dark:text-gray-400 text-sm font-bold mb-3 uppercase tracking-wider"><Package size={16} className="text-indigo-500 dark:text-indigo-400"/> Total Items</div>
               <div className="text-3xl font-black text-gray-900 dark:text-white">{summary.totalProducts.toLocaleString()}</div>
            </div>
            <div className="bg-white dark:bg-[#1F2937] p-5 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm relative overflow-hidden transition-colors duration-200">
               <div className="absolute top-0 right-0 w-16 h-16 bg-orange-100 dark:bg-orange-900/20 rounded-bl-full -mr-8 -mt-8 opacity-50"></div>
               <div className="flex items-center gap-3 text-gray-500 dark:text-gray-400 text-sm font-bold mb-3 uppercase tracking-wider relative z-10"><AlertTriangle size={16} className="text-orange-500 dark:text-orange-400"/> Low Stock</div>
               <div className="text-3xl font-black text-orange-600 dark:text-orange-400 relative z-10">{summary.lowStock}</div>
            </div>
            <div className="bg-white dark:bg-[#1F2937] p-5 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm relative overflow-hidden transition-colors duration-200">
               <div className="absolute top-0 right-0 w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-bl-full -mr-8 -mt-8 opacity-50"></div>
               <div className="flex items-center gap-3 text-gray-500 dark:text-gray-400 text-sm font-bold mb-3 uppercase tracking-wider relative z-10"><AlertCircle size={16} className="text-red-500 dark:text-red-400"/> Out of Stock</div>
               <div className="text-3xl font-black text-red-600 dark:text-red-400 relative z-10">{summary.outOfStock}</div>
            </div>
            
            <div className="bg-white dark:bg-[#1F2937] p-5 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm transition-colors duration-200">
               <div className="flex items-center gap-3 text-gray-500 dark:text-gray-400 text-sm font-bold mb-3 uppercase tracking-wider"><FileText size={16} className="text-green-500 dark:text-green-400"/> Pending Receipts</div>
               <div className="text-3xl font-black text-gray-900 dark:text-white">{summary.pendingReceipts}</div>
            </div>
            <div className="bg-white dark:bg-[#1F2937] p-5 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm transition-colors duration-200">
               <div className="flex items-center gap-3 text-gray-500 dark:text-gray-400 text-sm font-bold mb-3 uppercase tracking-wider"><TrendingDown size={16} className="text-rose-500 dark:text-rose-400"/> Pend. Deliveries</div>
               <div className="text-3xl font-black text-gray-900 dark:text-white">{summary.pendingDeliveries}</div>
            </div>
             <div className="bg-white dark:bg-[#1F2937] p-5 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm transition-colors duration-200">
               <div className="flex items-center gap-3 text-gray-500 dark:text-gray-400 text-sm font-bold mb-3 uppercase tracking-wider"><ArrowRightLeft size={16} className="text-blue-500 dark:text-blue-400"/> Sched. Transfers</div>
               <div className="text-3xl font-black text-gray-900 dark:text-white">{summary.scheduledTransfers}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            {/* Weekly Trend Chart */}
            <div className="lg:col-span-2 bg-white dark:bg-[#1F2937] p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm flex flex-col transition-colors duration-200">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2"><Activity size={18} className="text-indigo-600 dark:text-indigo-400"/> Weekly Stock Movement Trends</h3>
              <div className="flex-1 w-full min-h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weeklyTrend} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme === 'dark' ? '#374151' : '#E5E7EB'} />
                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill: theme === 'dark' ? '#D1D5DB' : '#374151', fontSize: 12, fontWeight: 600}} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: theme === 'dark' ? '#D1D5DB' : '#374151', fontSize: 12, fontWeight: 600}} dx={-10} />
                    <RechartsTooltip content={<CustomTooltip />} cursor={{ stroke: theme === 'dark' ? '#374151' : '#e5e7eb', strokeWidth: 2, fill: 'transparent' }} />
                    <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: '12px', fontWeight: 600, color: theme === 'dark' ? '#D1D5DB' : '#374151' }} />
                    <Line type="monotone" dataKey="receipts" name="Stock In (Receipts)" stroke="#10b981" strokeWidth={3} dot={{r: 4, strokeWidth: 2}} activeDot={{r: 6, strokeWidth: 0}} />
                    <Line type="monotone" dataKey="deliveries" name="Stock Out (Deliveries)" stroke="#ef4444" strokeWidth={3} dot={{r: 4, strokeWidth: 2}} activeDot={{r: 6, strokeWidth: 0}} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Category Pie Chart */}
            <div className="bg-white dark:bg-[#1F2937] p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm flex flex-col transition-colors duration-200">
               <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Stock Distribution</h3>
               <div className="flex-1 w-full min-h-[300px]">
                 {categoryDist.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-sm font-medium text-gray-400">No Category Data</div>
                 ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie 
                          data={categoryDist.slice(0, 8)} // Render top 8 max to avoid crowding
                          cx="50%" cy="50%" innerRadius={60} outerRadius={100} 
                          paddingAngle={5} dataKey="quantity" nameKey="productName"
                        >
                          {categoryDist.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <RechartsTooltip 
                           contentStyle={{ backgroundColor: theme === 'dark' ? '#1F2937' : '#ffffff', borderRadius: '12px', border: theme === 'dark' ? '1px solid #374151' : 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontWeight: 'bold' }} 
                           itemStyle={{ color: theme === 'dark' ? '#F3F4F6' : '#111827' }}
                        />
                        <Legend layout="horizontal" verticalAlign="bottom" align="center" iconType="circle" wrapperStyle={{ fontSize: '12px', fontWeight: 600, color: theme === 'dark' ? '#D1D5DB' : '#374151' }} />
                      </PieChart>
                    </ResponsiveContainer>
                 )}
               </div>
            </div>
          </div>

          {/* Activity Logs & Alerts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
             
             {/* Recent Activity Table */}
             <div className="lg:col-span-2 bg-white dark:bg-[#1F2937] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden flex flex-col transition-colors duration-200">
               <div className="p-5 border-b border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gray-50/50 dark:bg-gray-800/30">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">Recent Activity Log</h3>
                  
                  {/* Local Filters */}
                  <div className="flex gap-2">
                     <select className="px-3 py-1.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-bold text-gray-600 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500" value={docTypeFilter} onChange={(e) => setDocTypeFilter(e.target.value)}>
                        <option value="">All Types</option>
                        <option value="receipt">Receipts</option>
                        <option value="delivery">Deliveries</option>
                        <option value="transfer">Transfers</option>
                        <option value="adjustment">Adjustments</option>
                     </select>
                     <input type="text" placeholder="Filter by location..." className="px-3 py-1.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-bold text-gray-600 dark:text-gray-300 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 w-32" value={warehouseFilter} onChange={(e) => setWarehouseFilter(e.target.value)} />
                  </div>
               </div>
               
               <div className="overflow-x-auto">
                 <table className="w-full text-left">
                   <thead>
                     <tr className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest border-b border-gray-100 dark:border-gray-800">
                       <th className="px-5 py-3">Date</th>
                       <th className="px-5 py-3">Doc ID</th>
                       <th className="px-5 py-3">Type</th>
                       <th className="px-5 py-3">Path (From - To)</th>
                       <th className="px-5 py-3 text-right">Qty</th>
                       <th className="px-5 py-3 text-center">Status</th>
                     </tr>
                   </thead>
                   <tbody>
                     {activity.length === 0 ? (
                        <tr><td colSpan="6" className="px-5 py-10 text-center text-sm font-semibold text-gray-500">No recent activity found.</td></tr>
                     ) : (
                        activity.map((act) => (
                          <tr key={act._id} className="border-b border-gray-50 dark:border-gray-800/50 hover:bg-gray-50 dark:hover:bg-[#1E293B] transition-colors bg-white dark:bg-[#111827]">
                             <td className="px-5 py-3 text-xs font-semibold text-gray-600 dark:text-gray-400">{act.date}</td>
                             <td className="px-5 py-3 text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400 truncate max-w-[120px]">{act.document}</td>
                             <td className="px-5 py-3">
                                <span className="flex items-center gap-1.5 text-xs font-bold text-gray-700 dark:text-gray-300">
                                   {typeIcons[act.rawType && act.rawType.toLowerCase()] || typeIcons.initial} {act.type}
                                </span>
                             </td>
                             <td className="px-5 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 max-w-[200px] truncate">
                                {act.source} <span className="mx-1 text-gray-300 dark:text-gray-600">➔</span> {act.destination}
                             </td>
                             <td className="px-5 py-3 text-xs font-black text-gray-900 dark:text-white text-right">{Math.abs(act.quantity)}</td>
                             <td className="px-5 py-3 text-center">
                               <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider border ${act.status === 'Draft' ? 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-900/50' : 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-900/50'}`}>{act.status === 'Draft' ? 'Pending' : act.status}</span>
                             </td>
                          </tr>
                        ))
                     )}
                   </tbody>
                 </table>
               </div>
             </div>

             {/* Low Stock Watchlist */}
             <div className="bg-white dark:bg-[#1F2937] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm flex flex-col h-full max-h-[400px] transition-colors duration-200">
                <div className="p-5 border-b border-gray-100 dark:border-gray-800 bg-orange-50/30 dark:bg-orange-900/10">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2"><AlertTriangle size={18} className="text-orange-500 dark:text-orange-400" /> Low Stock Watchlist</h3>
                </div>
                <div className="flex-1 overflow-y-auto p-2">
                   {lowStockAlerts.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center p-6">
                         <div className="w-12 h-12 bg-green-50 dark:bg-green-900/20 text-green-500 dark:text-green-400 rounded-full flex items-center justify-center mb-3"><Package size={24} /></div>
                         <p className="text-sm font-bold text-gray-900 dark:text-gray-100">All Stock Optimized</p>
                         <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">No items are currently below their reorder thresholds.</p>
                      </div>
                   ) : (
                      <div className="space-y-2 p-3">
                         {lowStockAlerts.map(item => (
                            <div key={item._id} className="bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 rounded-xl p-3 flex justify-between items-center group hover:bg-red-100 dark:hover:bg-red-900/20 transition-colors">
                               <div>
                                 <p className="text-sm font-bold text-gray-900 dark:text-white truncate max-w-[150px]" title={item.name}>{item.name}</p>
                                 <p className="text-xs font-mono text-gray-500 dark:text-gray-400 mt-0.5">{item.sku}</p>
                               </div>
                               <div className="text-right">
                                 <p className="text-lg font-black text-red-600 dark:text-red-400">{item.stock_quantity}</p>
                                 <p className="text-[10px] font-bold text-red-400 dark:text-red-500 uppercase tracking-widest">Min: {item.reorder_level}</p>
                               </div>
                            </div>
                         ))}
                      </div>
                   )}
                </div>
             </div>

          </div>

        </div>
      </main>
    </div>
  );
};

export default Dashboard;
