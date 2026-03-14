import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PackageSearch, Package, FileText, Truck, ArrowRightLeft, RotateCcw, Bell, ArrowRight, ChevronDown, ExternalLink, Eye, LogOut } from 'lucide-react';

const Landing = () => {
  const navigate = useNavigate();
  const isLoggedIn = !!sessionStorage.getItem('token');

  const scrollToFeatures = () => {
    document.getElementById('features-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleLogout = () => {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    navigate('/');
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#020617] flex flex-col transition-colors duration-200">
      {/* Navbar */}
      <header className="flex justify-between items-center px-8 py-4 bg-white/90 dark:bg-[#020617]/90 border-b border-gray-100 dark:border-gray-800 sticky top-0 z-50 backdrop-blur-sm transition-colors duration-200">
        <Link to="/" className="flex items-center gap-2 text-xl font-bold text-gray-900 dark:text-white">
          <PackageSearch className="w-7 h-7 text-blue-600 dark:text-blue-500" />
          Inventra
        </Link>
        <nav className="hidden md:flex gap-8 text-sm font-medium text-gray-600 dark:text-gray-300">
          <a href="#features-section" className="hover:text-gray-900 dark:hover:text-white transition-colors">Features</a>
          <a href="#" className="hover:text-gray-900 dark:hover:text-white transition-colors">Pricing</a>
          <a href="#" className="hover:text-gray-900 dark:hover:text-white transition-colors">Resources</a>
          <a href="#" className="hover:text-gray-900 dark:hover:text-white transition-colors">Contact</a>
        </nav>
        <div className="flex gap-3 items-center">
          {isLoggedIn ? (
            <>
              <Link to="/dashboard" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors">
                Dashboard
              </Link>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
              >
                <LogOut size={15} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login?redirect=/" className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                Log In
              </Link>
              <Link to="/signup?redirect=/" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors">
                Sign Up Free
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative flex flex-col items-center justify-center text-center px-4 py-32 lg:py-40 overflow-hidden">
        {/* Subtle Background Decorations */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-20 left-10 w-72 h-72 bg-blue-100 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-pulse" style={{animationDuration:'7s'}}></div>
          <div className="absolute top-40 right-10 w-72 h-72 bg-indigo-100 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-pulse" style={{animationDuration:'5s'}}></div>
          <div className="absolute -bottom-20 left-1/2 -translate-x-1/2 w-96 h-96 bg-sky-100 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" style={{animationDuration:'9s'}}></div>
        </div>

        <div className="relative z-10 max-w-3xl mx-auto">
          <h1 className="text-5xl lg:text-6xl font-extrabold text-gray-900 dark:text-white leading-tight tracking-tight">
            Control Your Inventory <br className="hidden sm:block" />
            <span className="text-blue-600 dark:text-blue-400">with Inventra</span>
          </h1>
          <p className="mt-6 text-lg lg:text-xl text-gray-500 dark:text-gray-400 max-w-2xl mx-auto leading-relaxed">
            The simple, real-time solution for businesses to optimize stock, streamline operations, and drive growth.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link to={isLoggedIn ? "/dashboard" : "/login?redirect=/dashboard"} className="inline-flex items-center gap-2 px-6 py-3 text-white bg-blue-600 rounded-xl font-semibold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30 hover:-translate-y-0.5">
              Launch Dashboard
              <ExternalLink size={16} />
            </Link>
            <button
              onClick={scrollToFeatures}
              className="inline-flex items-center gap-2 px-6 py-3 text-blue-600 border-2 border-blue-200 rounded-xl font-semibold hover:bg-blue-50 transition-all hover:-translate-y-0.5"
            >
              <Eye size={18} />
              Explore Features
            </button>
          </div>
        </div>

        <button onClick={scrollToFeatures} className="absolute bottom-8 left-1/2 -translate-x-1/2 text-blue-400 animate-bounce cursor-pointer">
          <ChevronDown size={32} />
        </button>
      </section>

      {/* Features Section */}
      <section id="features-section" className="bg-gray-50 dark:bg-[#111827] py-20 px-4 transition-colors duration-200">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-extrabold text-gray-900 dark:text-white">Inventra Features</h2>
            <p className="mt-4 text-lg text-gray-500 dark:text-gray-400 max-w-xl mx-auto">A modular system to replace manual registers and scattered tracking methods.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: <Package size={24} />, title: 'Product Management', desc: 'Create and update products with SKU, category, Unit of Measure, and initial stock quantities.' },
              { icon: <FileText size={24} />, title: 'Receipts (Incoming Goods)', desc: 'Process items arriving from vendors. Validate receipts to automatically increase your stock levels.' },
              { icon: <Truck size={24} />, title: 'Delivery Orders (Outgoing)', desc: 'Manage stock leaving the warehouse for customer shipments. Pick, pack, and validate to decrease stock.' },
              { icon: <ArrowRightLeft size={24} />, title: 'Internal Transfers', desc: 'Move stock inside the company seamlessly, whether it\'s from warehouse to production floor or rack to rack.' },
              { icon: <RotateCcw size={24} />, title: 'Stock Adjustments', desc: 'Fix mismatches between recorded stock and physical counts. System auto-updates and logs the adjustment.' },
              { icon: <Bell size={24} />, title: 'Smart Alerts & Tracking', desc: 'Get instant alerts for low stock, utilize multi-warehouse support, and find items instantly with SKU search.' },
            ].map((f, i) => (
              <div key={i} className="bg-white dark:bg-[#1F2937] rounded-xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 group">
                <div className="w-12 h-12 flex items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 mb-5 group-hover:bg-blue-600 group-hover:text-white dark:group-hover:bg-blue-500 transition-colors duration-300">
                  {f.icon}
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{f.title}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-white dark:bg-[#020617] border-t border-gray-100 dark:border-gray-800 py-8 px-4 transition-colors duration-200">
        <div className="max-w-6xl mx-auto flex flex-col items-center gap-4">
          <div className="flex gap-6 text-sm text-gray-500 dark:text-gray-400">
            <a href="#" className="hover:text-gray-900 dark:hover:text-white transition-colors">Features</a>
            <a href="#" className="hover:text-gray-900 dark:hover:text-white transition-colors">Pricing</a>
            <a href="#" className="hover:text-gray-900 dark:hover:text-white transition-colors">Resources</a>
            <a href="#" className="hover:text-gray-900 dark:hover:text-white transition-colors">Contact</a>
          </div>
          <p className="text-sm text-gray-400 dark:text-gray-500">© 2024 Inventra Solutions — All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
