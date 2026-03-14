import React, { useState, useEffect, useRef } from 'react';
import { Menu, Search, Bell, User, Edit, Camera, LogOut, ChevronDown, Moon, Sun } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

const TopBar = () => {
  const { theme, toggleTheme } = useTheme();
  const [user, setUser] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [notifications, setNotifications] = useState([
    { id: 1, title: 'Low Stock Alert', message: 'Steel Components are running critically low.', time: '10 mins ago' },
    { id: 2, title: 'System Activity', message: 'New TRF-1004 has arrived.', time: '1 hour ago' },
    { id: 3, title: 'Account Update', message: 'Role explicitly updated to admin.', time: '3 hours ago' }
  ]);
  const dropdownRef = useRef(null);
  const notificationsRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = sessionStorage.getItem('token');
        if (!token) return;
        const res = await axios.get('http://localhost:5000/api/users/me', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setUser(res.data);
      } catch (err) {
        console.error('Error fetching user profile', err);
      }
    };
    fetchUser();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    navigate('/login');
  };

  const handleSearchSubmit = (e) => {
    if (e.key === 'Enter') {
      if (searchTerm.trim()) {
        navigate(`/products?search=${encodeURIComponent(searchTerm.trim())}`);
      } else {
        navigate('/products');
      }
    }
  };

  const API_BASE = 'http://localhost:5000';
  const getAvatarUrl = () => {
    if (user?.profile_picture) {
      return user.profile_picture.startsWith('http') ? user.profile_picture : `${API_BASE}${user.profile_picture}`;
    }
    // Default fallback
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'User')}&background=0D8ABC&color=fff`;
  };

  return (
    <header className="h-14 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between px-6 shrink-0 relative z-50 transition-colors duration-200">
      <button className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 lg:hidden">
        <Menu size={22} />
      </button>
      
      <div className="flex items-center gap-6 ml-auto">
        <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-800 rounded-lg px-3 py-1.5 hidden md:flex transition-colors duration-200">
          <Search size={14} className="text-gray-400 dark:text-gray-500" />
          <input 
            type="text" 
            placeholder="Search products..." 
            className="bg-transparent border-none outline-none text-sm w-48 text-gray-700 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500 focus:ring-0" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={handleSearchSubmit}
          />
        </div>
        
        <button
          onClick={toggleTheme}
          className="relative cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 p-1.5 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
          title="Toggle Theme"
        >
          {theme === 'dark' ? (
            <Sun size={20} className="text-gray-400" />
          ) : (
            <Moon size={20} className="text-gray-500" />
          )}
        </button>

        <div className="relative" ref={notificationsRef}>
          <button 
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            className="relative cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 p-1.5 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label="Notifications"
          >
            <Bell size={20} className="text-gray-500 dark:text-gray-400" />
            {notifications.length > 0 && (
              <span className="absolute top-1 right-1 bg-red-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center ring-2 ring-white dark:ring-gray-900">
                {notifications.length}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-gray-900 rounded-xl shadow-lg border border-gray-100 dark:border-gray-800 py-2 animate-in fade-in slide-in-from-top-2">
              <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center">
                <p className="text-sm font-bold text-gray-900 dark:text-white">Notifications</p>
                {notifications.length > 0 && (
                  <button 
                    onClick={() => setNotifications([])} 
                    className="text-xs text-blue-600 dark:text-blue-400 hover:underline focus:outline-none"
                  >
                    Mark all as read
                  </button>
                )}
              </div>
              <div className="max-h-64 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="px-4 py-6 text-center text-sm text-gray-500 dark:text-gray-400 font-medium">
                    You're all caught up!
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div key={notif.id} className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800 border-b border-gray-50 dark:border-gray-800/50 cursor-pointer transition-colors">
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{notif.title}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{notif.message}</p>
                      <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">{notif.time}</p>
                    </div>
                  ))
                )}
              </div>
              <div className="px-4 py-2 border-t border-gray-100 dark:border-gray-800 text-center bg-gray-50 dark:bg-gray-800/50 rounded-b-xl">
                <button 
                  onClick={() => setNotificationsOpen(false)} 
                  className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 focus:outline-none"
                >
                  View all
                </button>
              </div>
            </div>
          )}
        </div>
        
        {/* Profile Dropdown Trigger */}
        <div className="relative" ref={dropdownRef}>
          <button 
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2.5 hover:bg-gray-50 dark:hover:bg-gray-800 p-1 rounded-lg transition-colors border border-transparent hover:border-gray-200 dark:hover:border-gray-700"
          >
            <img 
              src={getAvatarUrl()} 
              alt="Avatar" 
              className="w-8 h-8 rounded-full object-cover ring-2 ring-gray-100 dark:ring-gray-800" 
            />
            <div className="hidden md:flex items-center gap-1.5">
              <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">{user?.name || 'Loading...'}</span>
              <ChevronDown size={14} className="text-gray-400 dark:text-gray-500" />
            </div>
          </button>

          {/* Dropdown Menu */}
          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-gray-900 rounded-xl shadow-lg border border-gray-100 dark:border-gray-800 py-2 animate-in fade-in slide-in-from-top-2">
              <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800">
                <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{user?.name}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-medium truncate mt-0.5">{user?.email}</p>
                <div className="mt-2 inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 uppercase tracking-wider">
                  {user?.role}
                </div>
              </div>
              
              <div className="py-1">
                <Link to="/profile" onClick={() => setDropdownOpen(false)} className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  <User size={16} /> My Profile
                </Link>
                <Link to="/profile" onClick={() => setDropdownOpen(false)} className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  <Edit size={16} /> Edit Profile
                </Link>
                <Link to="/profile" onClick={() => setDropdownOpen(false)} className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  <Camera size={16} /> Change Picture
                </Link>
              </div>

              <div className="border-t border-gray-100 dark:border-gray-800 py-1 mt-1">
                <button 
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 dark:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                >
                  <LogOut size={16} /> Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default TopBar;
