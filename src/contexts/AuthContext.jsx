import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

// Context তৈরি করা হলো
const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // অ্যাপ লোড হওয়ার সাথে সাথে বর্তমান সেশন চেক করবে
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
      
      if (session?.user) {
        await fetchUserRole(session.user.id);
      } else {
        setLoading(false);
      }
    };

    getSession();

    // ইউজার লগইন বা লগআউট করলে এই লিসেনারটি কাজ করবে
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        await fetchUserRole(session.user.id);
      } else {
        setRole(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Supabase-এর profiles টেবিল থেকে ইউজারের রোল (role) নিয়ে আসবে
  const fetchUserRole = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .single();

      if (data && !error) {
        setRole(data.role);
      }
    } catch (error) {
      console.error('Error fetching role:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, role, loading }}>
      {!loading && children} {/* ডেটা লোড না হওয়া পর্যন্ত অ্যাপ রেন্ডার অফ থাকবে */}
    </AuthContext.Provider>
  );
};

// সহজে ব্যবহার করার জন্য কাস্টম হুক
export const useAuth = () => {
  return useContext(AuthContext);
};