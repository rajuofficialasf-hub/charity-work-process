import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X, Home, Users, FileText, LogOut, Settings } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';

export default function DashboardLayout({ children, title }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { user, role } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  // রোল অনুযায়ী মেনু লিংক জেনারেট করা
  const getNavLinks = () => {
    if (role === 'super_admin') {
      return [
        { name: 'ড্যাশবোর্ড', path: '/super-admin', icon: Home },
        { name: 'প্রজেক্ট ম্যানেজমেন্ট', path: '/super-admin/projects', icon: FileText },
        { name: 'কর্মী ও সেচ্ছাসেবক', path: '/super-admin/users', icon: Users },
      ];
    }
    if (role === 'official') {
      return [
        { name: 'ড্যাশবোর্ড', path: '/official', icon: Home },
        { name: 'স্বেচ্ছাসেবক এসাইন', path: '/official/assign', icon: Users },
        { name: 'আবেদন যাচাই', path: '/official/applications', icon: FileText },
      ];
    }
    if (role === 'volunteer') {
      return [
        { name: 'আমার ড্যাশবোর্ড', path: '/volunteer', icon: Home },
        { name: 'নতুন আবেদন', path: '/volunteer/apply', icon: FileText },
        { name: 'সেটিংস', path: '/volunteer/settings', icon: Settings },
      ];
    }
    return [];
  };

  const navLinks = getNavLinks();

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      
      {/* মোবাইল সাইডবার ওভারলে (Overlay) */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* সাইডবার (Sidebar) - এখানে md:z-0 যুক্ত করা হয়েছে */}
      <aside className={`fixed inset-y-0 left-0 z-50 md:z-0 w-64 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between h-16 px-6 border-b border-gray-100">
          <span className="text-xl font-bold text-indigo-600">M&E পোর্টাল</span>
          <button onClick={() => setIsSidebarOpen(false)} className="md:hidden text-gray-500">
            <X size={24} />
          </button>
        </div>

        <div className="px-4 py-6 space-y-1">
          {navLinks.map((link, index) => {
            const Icon = link.icon;
            return (
              <Link
                key={index}
                to={link.path}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-600 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                onClick={() => setIsSidebarOpen(false)}
              >
                <Icon size={20} />
                <span className="font-medium">{link.name}</span>
              </Link>
            );
          })}
        </div>
      </aside>

      {/* মূল কন্টেন্ট এরিয়া (Main Content) */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        
        {/* টপ নেভিগেশন (Top Navbar) */}
        <header className="flex items-center justify-between h-16 px-4 bg-white border-b border-gray-200 sm:px-6">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)} 
              className="text-gray-500 hover:text-gray-700 md:hidden"
            >
              <Menu size={24} />
            </button>
            <h1 className="text-xl font-semibold text-gray-800">{title}</h1>
          </div>
          
          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-gray-600 md:block">
              {user?.email}
            </span>
            <button 
              onClick={handleLogout}
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-red-600 rounded-lg hover:bg-red-50 transition-colors"
            >
              <LogOut size={18} />
              <span className="hidden md:block">লগআউট</span>
            </button>
          </div>
        </header>

        {/* ডাইনামিক পেজ কন্টেন্ট */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
      
    </div>
  );
}