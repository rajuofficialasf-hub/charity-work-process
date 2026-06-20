// src/pages/super-admin/Assignments.jsx
import { useState, useEffect } from 'react';
import { Plus, Users, FolderKanban, MapPin, SlidersHorizontal, X, Send, Loader2, ClipboardList, Trash2, CheckCircle2, Clock } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { supabase } from '../../lib/supabase';

export default function SuperAdminAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [officials, setOfficials] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);

  // মডাল ও ফর্ম স্টেটস
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    project_id: '',
    official_id: '',
    volunteer_id: '',
    location: '',
    application_limit: 10
  });

  useEffect(() => {
    fetchInitialData();
  }, []);

  // সব প্রয়োজনীয় ডেটা একসাথে ডাটাবেস থেকে আনা
  const fetchInitialData = async () => {
    setLoading(true);
    try {
      // ১. অ্যাসাইনমেন্ট লিস্ট আনা (প্রজেক্টের নাম সহ)
      const { data: assignData, error: assignErr } = await supabase
        .from('assignments')
        .select('*, projects(title)')
        .order('created_at', { ascending: false });
      if (assignErr) throw assignErr;

      // ২. সব প্রোফাইল আনা (অফিসিয়াল ও ভলান্টিয়ারদের নাম দেখানোর জন্য)
      const { data: profilesData, error: profErr } = await supabase
        .from('profiles')
        .select('id, full_name, role, phone');
      if (profErr) throw profErr;

      // ৩. সব অ্যাক্টিভ প্রজেক্ট আনা
      const { data: projectsData, error: projErr } = await supabase
        .from('projects')
        .select('id, title')
        .eq('status', 'active');
      if (projErr) throw projErr;

      // ডেটা ফিল্টার ও ফরম্যাট করা
      const officialsList = profilesData?.filter(p => p.role === 'official') || [];
      const volunteersList = profilesData?.filter(p => p.role === 'volunteer') || [];

      setOfficials(officialsList);
      setVolunteers(volunteersList);
      setProjects(projectsData || []);

      const formattedAssignments = (assignData || []).map(assign => {
        const off = officialsList.find(p => p.id === assign.official_id);
        const vol = volunteersList.find(p => p.id === assign.volunteer_id);
        return {
          ...assign,
          project_title: assign.projects?.title || 'অজানা প্রকল্প',
          official_name: off?.full_name || 'অজানা অফিসিয়াল',
          volunteer_name: vol?.full_name || 'অজানা স্বেচ্ছাসেবক',
          volunteer_phone: vol?.phone || '-'
        };
      });

      setAssignments(formattedAssignments);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  // নতুন অ্যাসাইনমেন্ট সাবমিট করার লজিক
  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const { error } = await supabase
        .from('assignments')
        .insert([
          {
            project_id: formData.project_id,
            official_id: formData.official_id,
            volunteer_id: formData.volunteer_id,
            location: formData.location,
            application_limit: parseInt(formData.application_limit),
            concept_note_status: 'pending' // ডিফল্ট স্ট্যাটাস
          }
        ]);

      if (error) throw error;

      alert('নতুন দায়িত্ব সফলভাবে অ্যাসাইন করা হয়েছে!');
      setIsModalOpen(false);
      setFormData({ project_id: '', official_id: '', volunteer_id: '', location: '', application_limit: 10 });
      fetchInitialData(); // লিস্ট রিফ্রেশ
    } catch (error) {
      alert('অ্যাসাইন করতে সমস্যা হয়েছে: ' + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  // অ্যাসাইনমেন্ট ডিলিট করার লজিক
  const handleDeleteAssignment = async (id) => {
    if (!window.confirm('আপনি কি নিশ্চিতভাবে এই অ্যাসাইনমেন্টটি বাতিল/ডিলিট করতে চান?')) return;
    try {
      const { error } = await supabase.from('assignments').delete().eq('id', id);
      if (error) throw error;
      alert('অ্যাসাইনমেন্টটি সফলভাবে মুছে ফেলা হয়েছে!');
      fetchInitialData();
    } catch (error) {
      alert(error.message);
    }
  };

  const getConceptStatusBadge = (status) => {
    switch (status) {
      case 'approved': return <span className="bg-green-100 text-green-800 text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1 w-fit"><CheckCircle2 size={12}/> অনুমোদিত</span>;
      case 'rejected': return <span className="bg-red-100 text-red-800 text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1 w-fit"><X size={12}/> বাতিল</span>;
      default: return <span className="bg-amber-100 text-amber-800 text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1 w-fit"><Clock size={12}/> পেন্ডিং</span>;
    }
  };

  return (
    <DashboardLayout title="প্রজেক্ট অ্যাসাইনমেন্ট কন্ট্রোল">
      <div className="w-full space-y-6 animate-in fade-in duration-300">
        
        {/* টপবার: ফুল স্ক্রিন চওড়া হেডার এবং অ্যাকশন বাটন */}
        <div className="w-full flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
          <div>
            <h2 className="text-xl font-black text-gray-900 flex items-center gap-2">
              <ClipboardList size={24} className="text-indigo-600"/> আমার অ্যাসাইন করা লিস্ট
            </h2>
            <p className="text-sm text-gray-500 mt-1">স্বেচ্ছাসেবকদের প্রজেক্ট, সুপারভাইজার, কাজের এলাকা এবং কোটা সীমানা নির্ধারণ করুন।</p>
          </div>
          
          {/* নতুন অ্যাসাইনমেন্ট বাটন */}
          <button 
            onClick={() => setIsModalOpen(true)}
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-md active:scale-[0.98]"
          >
            <Plus size={18} /> নতুন অ্যাসাইনমেন্ট
          </button>
        </div>

        {/* টেবিল কন্টেইনার: পুরো স্ক্রিন জুড়ে বিস্তৃত (Full Width Layout) */}
        <div className="w-full bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left text-sm text-gray-600 min-w-[1000px]">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-700 font-bold">
                <tr>
                  <th className="px-6 py-4.5">প্রকল্পের নাম</th>
                  <th className="px-6 py-4.5">মাঠ ভলান্টিয়ার</th>
                  <th className="px-6 py-4.5">সুপারভাইজার (অফিসিয়াল)</th>
                  <th className="px-6 py-4.5">কাজের এলাকা</th>
                  <th className="px-6 py-4.5 text-center">আবেদন সীমা (Quota)</th>
                  <th className="px-6 py-4.5">ধারণা পত্র অবস্থা</th>
                  <th className="px-6 py-4.5 text-center">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {loading ? (
                  <tr><td colSpan="7" className="px-6 py-12 text-center text-gray-400">অ্যাসাইনমেন্ট লোড হচ্ছে...</td></tr>
                ) : assignments.length === 0 ? (
                  <tr><td colSpan="7" className="px-6 py-16 text-center text-gray-400 font-medium">কোনো অ্যাসাইনমেন্টের রেকর্ড পাওয়া যায়নি। নতুন অ্যাসাইনমেন্ট বাটনে ক্লিক করে শুরু করুন।</td></tr>
                ) : (
                  assignments.map((assign) => (
                    <tr key={assign.id} className="hover:bg-indigo-50/10 transition-colors">
                      <td className="px-6 py-4 font-bold text-gray-900 max-w-xs truncate">{assign.project_title}</td>
                      <td className="px-6 py-4">
                        <div className="font-semibold text-gray-800">{assign.volunteer_name}</div>
                        <div className="text-xs text-gray-400 mt-0.5">{assign.volunteer_phone}</div>
                      </td>
                      <td className="px-6 py-4 font-medium text-gray-700">{assign.official_name}</td>
                      <td className="px-6 py-4">
                        <span className="flex items-center gap-1 text-xs font-bold text-indigo-600 bg-indigo-50/60 px-2.5 py-1 rounded-lg border border-indigo-100/50 w-fit">
                          <MapPin size={12}/> {assign.location}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center font-bold text-gray-900">{assign.application_limit} টি</td>
                      <td className="px-6 py-4 whitespace-nowrap">{getConceptStatusBadge(assign.concept_note_status)}</td>
                      <td className="px-6 py-4 text-center">
                        <button 
                          onClick={() => handleDeleteAssignment(assign.id)}
                          className="p-2 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white rounded-xl transition-all shadow-sm"
                          title="বাতিল করুন"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* ------------------------------------------------------------------------- */}
      {/* নতুন অ্যাসাইনমেন্ট তৈরি করার পপ-আপ ফর্ম (Modal View) */}
      {/* ------------------------------------------------------------------------- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/50 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in duration-200 max-h-[90vh]">
            
            {/* মডাল হেডার */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 bg-white shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600"><SlidersHorizontal size={20} /></div>
                <h2 className="text-xl font-bold text-gray-900">নতুন দায়িত্ব অর্পণ করুন</h2>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"><X size={20} /></button>
            </div>

            {/* মডাল বডি ফর্ম */}
            <div className="flex-1 overflow-y-auto p-6 md:p-8">
              <form id="assignment-form" onSubmit={handleCreateAssignment} className="space-y-5">
                
                {/* প্রকল্প নির্বাচন */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">প্রকল্প নির্বাচন করুন <span className="text-red-500">*</span></label>
                  <select
                    required value={formData.project_id} onChange={(e) => setFormData({...formData, project_id: e.target.value})}
                    className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20"
                  >
                    <option value="">-- প্রজেক্ট সিলেক্ট করুন --</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* ভলান্টিয়ার নির্বাচন */}
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">মাঠ স্বেচ্ছাসেবক (Volunteer) <span className="text-red-500">*</span></label>
                    <select
                      required value={formData.volunteer_id} onChange={(e) => setFormData({...formData, volunteer_id: e.target.value})}
                      className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20"
                    >
                      <option value="">-- ভলান্টিয়ার সিলেক্ট করুন --</option>
                      {volunteers.map(v => <option key={v.id} value={v.id}>{v.full_name} ({v.phone})</option>)}
                    </select>
                  </div>

                  {/* অফিসিয়াল নির্বাচন */}
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">সুপারভাইজার কর্মী (Official) <span className="text-red-500">*</span></label>
                    <select
                      required value={formData.official_id} onChange={(e) => setFormData({...formData, official_id: e.target.value})}
                      className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20"
                    >
                      <option value="">-- অফিসিয়াল সিলেক্ট করুন --</option>
                      {officials.map(o => <option key={o.id} value={o.id}>{o.full_name}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* কাজের এলাকা */}
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">নির্দিষ্ট কাজের এলাকা / লোকেশন <span className="text-red-500">*</span></label>
                    <input
                      type="text" required value={formData.location} onChange={(e) => setFormData({...formData, location: e.target.value})}
                      placeholder="যেমন: কুড়িগ্রাম সদর, চিলমারী চর"
                      className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20"
                    />
                  </div>

                  {/* আবেদন কোটা লিমিট */}
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">আবেদনের সর্বোচ্চ সীমা (Quota Limit) <span className="text-red-500">*</span></label>
                    <input
                      type="number" required min="1" value={formData.application_limit} onChange={(e) => setFormData({...formData, application_limit: e.target.value})}
                      className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20"
                    />
                  </div>
                </div>

              </form>
            </div>

            {/* ফুটার একশন বাটন */}
            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 shrink-0 flex justify-end gap-3">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-100 rounded-xl transition-colors">বাতিল</button>
              <button
                type="submit" form="assignment-form" disabled={submitting}
                className="bg-indigo-600 text-white font-bold px-6 py-2.5 rounded-xl hover:bg-indigo-700 transition-all active:scale-[0.98] disabled:bg-indigo-400 flex items-center justify-center min-w-[150px] shadow-md"
              >
                {submitting ? <Loader2 className="animate-spin" size={18}/> : <><Send size={16} className="mr-1"/> দায়িত্ব অর্পণ করুন</>}
              </button>
            </div>

          </div>
        </div>
      )}
    </DashboardLayout>
  );
}