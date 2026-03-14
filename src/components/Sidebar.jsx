import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Home, Package, FileText, Truck, ArrowRightLeft, RotateCcw, Clock, Settings, Warehouse,
  User, LogOut, PackageSearch, BookOpen
} from 'lucide-react';

const navItems = [
  { label: 'Dashboard', icon: Home, path: '/dashboard' },
  { label: 'Products', icon: Package, path: '/products', section: 'Inventory' },
  { label: 'Receipts', icon: FileText, path: '/receipts', section: 'Operations' },
  { label: 'Delivery Orders', icon: Truck, path: '/delivery-orders' },
  { label: 'Internal Transfers', icon: ArrowRightLeft, path: '/transfers' },
  { label: 'Inventory Adjustment', icon: RotateCcw, path: '/adjustments' },
  { label: 'Stock Ledger', icon: BookOpen, path: '/stock-ledger', section: 'Reporting' },
  { label: 'Warehouse', icon: Warehouse, path: '/warehouse' },
];

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const user = JSON.parse(sessionStorage.getItem('user') || '{}');

  const handleLogout = () => {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    navigate('/login');
  };

  let currentSection = null;

  return (
    <aside className="w-60 bg-white dark:bg-[#020617] border-r border-gray-200 dark:border-gray-800 flex flex-col shrink-0 transition-colors duration-200">
      <Link to="/" className="flex items-center gap-2 px-5 py-5 text-lg font-bold text-gray-900 dark:text-white border-b border-gray-100 dark:border-gray-800">
        <PackageSearch className="w-6 h-6 text-blue-600 dark:text-blue-500" />
        Inventra
      </Link>

      <nav className="flex-1 overflow-y-auto py-3 px-3">
        {navItems.map((item, i) => {
          const showSection = item.section && item.section !== currentSection;
          if (item.section) currentSection = item.section;
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <React.Fragment key={i}>
              {showSection && (
                <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mt-5 mb-2 px-3">{item.section}</div>
              )}
              <Link
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors mb-0.5 ${
                  isActive
                    ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/50 hover:text-gray-900 dark:hover:text-gray-200'
                }`}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            </React.Fragment>
          );
        })}
      </nav>

      <div className="border-t border-gray-100 dark:border-gray-800 p-3">
        <Link to="/profile" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/50 hover:text-gray-900 dark:hover:text-gray-200 transition-colors w-full text-left">
          <User size={18} />
          {user.name || 'My Profile'}
        </Link>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors cursor-pointer"
        >
          <LogOut size={18} />
          Logout
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
