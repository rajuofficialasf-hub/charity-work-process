// src/pages/super-admin/Users.jsx
import { useState, useEffect } from 'react';
import { Users as UsersIcon, Shield, UserCheck, ShieldAlert } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { supabase } from '../../lib/supabase';

export default function SuperAdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  // ডাটাবেস থেকে সব ইউজার (প্রোফাইল) নিয়ে আসা
  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUsers(data || []);
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // ইউজারের রোল আপডেট করার ফাংশন
  const handleRoleChange = async (userId, newRole) => {
    setUpdatingId(userId);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', userId);

      if (error) throw error;
      
      // লোকাল স্টেট আপডেট করা যাতে রিফ্রেশ না করেই পরিবর্তন দেখা যায়
      setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
    } catch (error) {
      alert('রোল আপডেট করতে সমস্যা হয়েছে: ' + error.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const getRoleBadge = (role) => {
    switch (role) {
      case 'super_admin':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-700"><ShieldAlert size={12}/> সুপার এডমিন</span>;
      case 'official':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700"><Shield size={12}/> অফিসিয়াল কর্মী</span>;
      case 'volunteer':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700"><UserCheck size={12}/> স্বেচ্ছাসেবক</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">{role}</span>;
    }
  };

  return (
    <DashboardLayout title="কর্মী ও সেচ্ছাসেবক পরিচালনা">
      
      <div className="mb-6">
        <h2 className="text-lg font-bold text-gray-900">সিস্টেম ইউজার তালিকা</h2>
        <p className="text-sm text-gray-500">এখান থেকে আপনি সিস্টেমের সকল কর্মীদের রোল (Role) পরিবর্তন করতে পারবেন।</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-gray-50/80 text-gray-700 border-b border-gray-200 font-semibold">
              <tr>
                <th className="px-6 py-4">নাম</th>
                <th className="px-6 py-4">মোবাইল নাম্বার</th>
                <th className="px-6 py-4">বর্তমান রোল</th>
                <th className="px-6 py-4">অ্যাকশন (রোল পরিবর্তন)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="4" className="px-6 py-8 text-center text-gray-500">ডেটা লোড হচ্ছে...</td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="4" className="px-6 py-8 text-center text-gray-500">কোনো ইউজার পাওয়া যায়নি</td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4 font-medium text-gray-900">{user.full_name || 'নাম দেওয়া হয়নি'}</td>
                    <td className="px-6 py-4">{user.phone || 'N/A'}</td>
                    <td className="px-6 py-4">{getRoleBadge(user.role)}</td>
                    <td className="px-6 py-4">
                      <select
                        disabled={updatingId === user.id}
                        value={user.role}
                        onChange={(e) => handleRoleChange(user.id, e.target.value)}
                        className="bg-white border border-gray-300 text-gray-700 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block w-full p-2 disabled:opacity-50"
                      >
                        <option value="volunteer">স্বেচ্ছাসেবক</option>
                        <option value="official">অফিসিয়াল কর্মী</option>
                        <option value="super_admin">সুপার এডমিন</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      
      {/* গাইডলাইন বক্স */}
      <div className="mt-6 bg-blue-50 border border-blue-100 rounded-xl p-5 flex items-start gap-3">
        <div className="text-blue-600 mt-0.5"><UsersIcon size={20} /></div>
        <div>
          <h4 className="text-sm font-bold text-blue-900">নতুন ইউজার যোগ করবেন কীভাবে?</h4>
          <p className="text-xs text-blue-800 mt-1">
            নিরাপত্তার স্বার্থে নতুন ইউজারদের একাউন্ট (ইমেইল ও পাসওয়ার্ড) আপনাকে Supabase ড্যাশবোর্ডের <b>Authentication</b> প্যানেল থেকে তৈরি করে দিতে হবে। তৈরি করার পর তারা এই তালিকায় স্বয়ংক্রিয়ভাবে যুক্ত হয়ে যাবে এবং আপনি এখান থেকে তাদের রোল নির্ধারণ করতে পারবেন।
          </p>
        </div>
      </div>

    </DashboardLayout>
  );
}