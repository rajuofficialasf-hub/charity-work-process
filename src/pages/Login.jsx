import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const navigate = useNavigate();
  const { user, role } = useAuth();

  // যদি ইউজার আগে থেকেই লগইন করা থাকে, তবে তার রোল অনুযায়ী ড্যাশবোর্ডে পাঠিয়ে দেবে
  useEffect(() => {
    if (user && role) {
      if (role === 'super_admin') navigate('/super-admin');
      else if (role === 'official') navigate('/official');
      else if (role === 'volunteer') navigate('/volunteer');
    }
  }, [user, role, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Supabase Auth কল
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError('ইমেইল অথবা পাসওয়ার্ড ভুল হয়েছে।');
      setLoading(false);
    }
    // সফল হলে AuthContext স্বয়ংক্রিয়ভাবে স্টেট আপডেট করবে এবং useEffect আমাদের রিডাইরেক্ট করে দেবে
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm border border-gray-100">
        
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-gray-900">M&E ফিল্ড পোর্টাল</h1>
          <p className="text-sm text-gray-500 mt-2">অফিসিয়াল এবং স্বেচ্ছাসেবক লগইন</p>
        </div>
        
        {error && (
          <div className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-600 text-center border border-red-100">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">ইমেইল ঠিকানা</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              placeholder="আপনার ইমেইল দিন"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">পাসওয়ার্ড</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-indigo-600 px-4 py-3 text-white font-medium transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2 disabled:bg-indigo-400"
          >
            {loading ? 'লগইন হচ্ছে...' : 'লগইন করুন'}
          </button>
        </form>
      </div>
    </div>
  );
}