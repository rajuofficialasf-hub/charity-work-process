// src/pages/volunteer/Apply.jsx
import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Send, Plus, FileText, CheckCircle2, Clock, Eye, AlertCircle, X, MapPin, LayoutTemplate, Receipt, Loader2, Trash2, Search, Filter, RefreshCcw, Layers } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

export default function VolunteerApply() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [assignments, setAssignments] = useState([]);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // ভলান্টিয়ার খরচ স্টেট
  const [volunteerExpenses, setVolunteerExpenses] = useState([]);
  const [uploadingExpense, setUploadingExpense] = useState(false);

  // ফর্ম মডাল স্টেট
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // নতুন ফিল্টার ও সার্চ স্টেট (১০০+ আবেদন সহজে খোঁজার জন্য)
  const [appSearchTerm, setAppSearchTerm] = useState('');
  const [appStatusFilter, setAppStatusFilter] = useState('all');

  useEffect(() => {
    if (user) fetchAssignments();
  }, [user]);

  const fetchAssignments = async () => {
    setLoading(true);
    try {
      const { data: assignData, error } = await supabase
        .from('assignments')
        .select('*, projects(id, title, form_schema, project_type)')
        .eq('volunteer_id', user.id)
        .eq('concept_note_status', 'approved');

      if (error) throw error;
      setAssignments(assignData || []);

      if (assignData && assignData.length > 0) {
        const passedId = location.state?.assignmentId;
        const targetAssignment = assignData.find(a => a.id === passedId) || assignData[0];
        handleSelectAssignment(targetAssignment);
      } else {
        setLoading(false);
      }
    } catch (error) {
      console.error(error);
      setLoading(false);
    }
  };

  const handleSelectAssignment = async (assignment) => {
    setSelectedAssignment(assignment);
    try {
      // ১. উপকারভোগীদের আবেদন আনা
      const { data: appsData } = await supabase
        .from('applications')
        .select('id, beneficiary_name, status, created_at, beneficiary_media(id)')
        .eq('volunteer_id', user.id)
        .eq('project_id', assignment.project_id)
        .order('created_at', { ascending: false });
      setApplications(appsData || []);

      // ২. ভলান্টিয়ারের নিজস্ব খরচের ভাউচার আনা
      const { data: expensesData } = await supabase
        .from('volunteer_expenses')
        .select('*')
        .eq('assignment_id', assignment.id)
        .order('created_at', { ascending: false });
      setVolunteerExpenses(expensesData || []);

    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // ভলান্টিয়ার খরচের ভাউচার আপলোড லজিক
  const handleExpenseUpload = async (event, expenseType) => {
    const file = event.target.files[0];
    if (!file) return;
    setUploadingExpense(true);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `expense_${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage.from('field_media').upload(fileName, file);
      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage.from('field_media').getPublicUrl(fileName);

      const { error: dbError } = await supabase.from('volunteer_expenses').insert([
        {
          assignment_id: selectedAssignment.id,
          project_id: selectedAssignment.project_id,
          volunteer_id: user.id,
          media_url: publicUrlData.publicUrl,
          expense_type: expenseType,
          status: 'pending'
        }
      ]);

      if (dbError) throw dbError;
      handleSelectAssignment(selectedAssignment);
    } catch (error) {
      alert('ভাউচার আপলোড ব্যর্থ হয়েছে: ' + error.message);
    } finally {
      setUploadingExpense(false);
    }
  };

  // ভলান্টিয়ার খরচের ভাউচার ডিলিট লজিক
  const handleDeleteExpense = async (expenseId, mediaUrl, currentStatus) => {
    if (currentStatus === 'accepted') {
      alert('অফিসিয়াল কর্মী এটি গ্রহণ করেছেন, তাই ডিলিট করা সম্ভব নয়!'); return;
    }
    if (!confirm('আপনি কি এই খরচের ভাউচারটি ডিলিট করতে চান?')) return;

    try {
      const fileName = mediaUrl.split('/').pop();
      await supabase.storage.from('field_media').remove([fileName]);
      await supabase.from('volunteer_expenses').delete().eq('id', expenseId);
      handleSelectAssignment(selectedAssignment);
    } catch (error) {
      alert(error.message);
    }
  };

  const handleInputChange = (fieldId, value) => {
    setFormData(prev => ({ ...prev, [fieldId]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (applications.length >= selectedAssignment.application_limit) {
      alert('আপনার আবেদনের লিমিট শেষ হয়ে গেছে!'); return;
    }

    setSubmitting(true);
    try {
      const beneficiaryName = formData['beneficiary_name'] || 'অজানা নাম';
      const { error } = await supabase.from('applications').insert([
        {
          project_id: selectedAssignment.project_id,
          volunteer_id: user.id,
          beneficiary_name: beneficiaryName,
          form_data: formData,
          status: 'pending'
        }
      ]);

      if (error) throw error;
      alert('আবেদন সফলভাবে জমা হয়েছে!');
      setFormData({});
      setIsModalOpen(false);
      handleSelectAssignment(selectedAssignment);
    } catch (error) {
      alert(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  // ১০০+ আবেদনের জন্য ক্লায়েন্ট-সাইড লাইভ সার্চ ও ফিল্টারিং লজিক
  const filteredApplications = applications.filter(app => {
    const matchesSearch = app.beneficiary_name.toLowerCase().includes(appSearchTerm.toLowerCase());
    const matchesStatus = appStatusFilter === 'all' || app.status === appStatusFilter;
    return matchesSearch && matchesStatus;
  });

  // স্ট্যাটাস ভিত্তিক কাউন্টার বের করা (স্বেচ্ছাসেবকের নিজের ট্র্যাকিংয়ের জন্য)
  const countByStatus = (status) => applications.filter(a => a.status === status).length;

  const getStatusBadge = (status) => {
    switch (status) {
      case 'accepted': return <span className="bg-green-100 text-green-700 text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1 w-fit"><CheckCircle2 size={12}/> অনুমোদিত</span>;
      case 'rejected': return <span className="bg-red-100 text-red-700 text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1 w-fit"><AlertCircle size={12}/> বাতিল</span>;
      case 'hold': return <span className="bg-orange-100 text-orange-700 text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1 w-fit"><Clock size={12}/> স্থগিত</span>;
      default: return <span className="bg-blue-100 text-blue-700 text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1 w-fit"><Clock size={12}/> অপেক্ষমাণ</span>;
    }
  };

  if (loading && !selectedAssignment) return <DashboardLayout title="লোড হচ্ছে..."><div className="text-center py-10">ডেটা লোড হচ্ছে...</div></DashboardLayout>;

  const isQuotaFull = selectedAssignment && applications.length >= selectedAssignment.application_limit;
  const progressPercentage = selectedAssignment ? Math.min((applications.length / selectedAssignment.application_limit) * 100, 100) : 0;
  const isHumanitarian = selectedAssignment?.projects?.project_type === 'humanitarian';

  return (
    <DashboardLayout title="প্রকল্পের আবেদনসমূহ">
      <div className="space-y-6 animate-in fade-in duration-300">
        
        {/* প্রজেক্ট হেডার এবং কোটা কার্ড */}
        {selectedAssignment && (
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex-1 w-full">
              <h2 className="text-xl font-bold text-gray-900 mb-1">{selectedAssignment.projects?.title}</h2>
              <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
                <span className="flex items-center gap-1"><MapPin size={16} className="text-indigo-500"/> {selectedAssignment.location}</span>
                <span className="bg-indigo-50 text-indigo-700 text-xs font-bold px-2.5 py-1 rounded-md uppercase">{selectedAssignment.projects?.project_type}</span>
              </div>
              <div className="max-w-md">
                <div className="flex justify-between items-center text-sm font-bold text-gray-700 mb-1.5">
                  <span>আবেদনের অগ্রগতি</span>
                  <span className={isQuotaFull ? 'text-red-600' : 'text-indigo-600'}>{applications.length} / {selectedAssignment.application_limit}</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                  <div className={`h-2 rounded-full transition-all duration-500 ${isQuotaFull ? 'bg-red-500' : 'bg-gradient-to-r from-indigo-500 to-purple-500'}`} style={{ width: `${progressPercentage}%` }}></div>
                </div>
              </div>
            </div>

            <div className="shrink-0 w-full md:w-auto">
              <button onClick={() => setIsModalOpen(true)} disabled={isQuotaFull} className={`w-full md:w-auto flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold transition-all shadow-sm ${isQuotaFull ? 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}>
                <Plus size={20} /> {isQuotaFull ? 'কোটা পূরণ হয়েছে' : 'নতুন আবেদন করুন'}
              </button>
            </div>
          </div>
        )}

        {/* ---------------------------------------------------------------- */}
        {/* নতুন ডিজাইন: ১০০+ আবেদন ট্র্যাক করার জন্য ফিল্টারিং ও মনিটরিং বোর্ড */}
        {/* ---------------------------------------------------------------- */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden">
          
          {/* পার্ট ১: স্ট্যাটাস মিনি কাউন্টার বাটনসমূহ */}
          <div className="p-5 border-b border-gray-100 bg-gray-50/40 grid grid-cols-2 sm:grid-cols-5 gap-3">
            <button onClick={() => setAppStatusFilter('all')} className={`p-3 rounded-xl text-center border font-bold transition-all flex flex-col items-center justify-center ${appStatusFilter === 'all' ? 'bg-indigo-600 text-white border-indigo-600 shadow-md' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'}`}>
              <span className="text-xl">{applications.length}</span>
              <span className="text-[10px] uppercase tracking-wider mt-0.5 opacity-80">সর্বমোট আবেদন</span>
            </button>
            <button onClick={() => setAppStatusFilter('pending')} className={`p-3 rounded-xl text-center border font-bold transition-all flex flex-col items-center justify-center ${appStatusFilter === 'pending' ? 'bg-blue-600 text-white border-blue-600 shadow-md' : 'bg-white text-blue-600 border-gray-200 hover:bg-blue-50/50'}`}>
              <span className="text-xl">{countByStatus('pending')}</span>
              <span className="text-[10px] uppercase tracking-wider mt-0.5 opacity-80">অপেক্ষমাণ</span>
            </button>
            <button onClick={() => setAppStatusFilter('accepted')} className={`p-3 rounded-xl text-center border font-bold transition-all flex flex-col items-center justify-center ${appStatusFilter === 'accepted' ? 'bg-emerald-600 text-white border-emerald-600 shadow-md' : 'bg-white text-emerald-600 border-gray-200 hover:bg-emerald-50/50'}`}>
              <span className="text-xl">{countByStatus('accepted')}</span>
              <span className="text-[10px] uppercase tracking-wider mt-0.5 opacity-80">অনুমোদিত</span>
            </button>
            <button onClick={() => setAppStatusFilter('hold')} className={`p-3 rounded-xl text-center border font-bold transition-all flex flex-col items-center justify-center ${appStatusFilter === 'hold' ? 'bg-orange-600 text-white border-orange-600 shadow-md' : 'bg-white text-orange-600 border-gray-200 hover:bg-orange-50/50'}`}>
              <span className="text-xl">{countByStatus('hold')}</span>
              <span className="text-[10px] uppercase tracking-wider mt-0.5 opacity-80">স্থগিত</span>
            </button>
            <button onClick={() => setAppStatusFilter('rejected')} className={`p-3 rounded-xl text-center border font-bold transition-all flex flex-col items-center justify-center ${appStatusFilter === 'rejected' ? 'bg-red-600 text-white border-red-600 shadow-md' : 'bg-white text-red-600 border-gray-200 hover:bg-red-50/50'}`}>
              <span className="text-xl">{countByStatus('rejected')}</span>
              <span className="text-[10px] uppercase tracking-wider mt-0.5 opacity-80">বাতিল</span>
            </button>
          </div>

          {/* পার্ট ২: লাইভ সার্চ বার */}
          <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row items-center gap-3 bg-white">
            <div className="relative w-full flex-1">
              <Search size={18} className="absolute left-3.5 top-3 text-gray-400" />
              <input
                type="text"
                placeholder="উপকারভোগীর নাম দিয়ে লাইভ সার্চ করুন..."
                value={appSearchTerm}
                onChange={(e) => setAppSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
              />
            </div>
            {(appSearchTerm || appStatusFilter !== 'all') && (
              <button onClick={() => { setAppSearchTerm(''); setAppStatusFilter('all'); }} className="text-xs font-bold text-red-600 bg-red-50 px-4 py-2.5 rounded-xl border border-red-100 hover:bg-red-100 transition-colors flex items-center gap-1 shrink-0 w-full sm:w-auto justify-center">
                <RefreshCcw size={14}/> ফিল্টার মুছুন
              </button>
            )}
          </div>

          {/* পার্ট ৩: সার্চ ও ফিল্টারকৃত কন্টেন্ট টেবিল */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-600">
              <thead className="bg-gray-50 border-b border-gray-100 font-semibold text-gray-700">
                <tr>
                  <th className="px-6 py-4">উপকারভোগীর নাম</th>
                  <th className="px-6 py-4">জমাদানের তারিখ</th>
                  <th className="px-6 py-4">মিডিয়া / প্রমাণপত্র</th>
                  <th className="px-6 py-4">আবেদনের অবস্থা</th>
                  <th className="px-6 py-4 text-center">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredApplications.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-16 text-center text-gray-400 font-medium">
                      <Layers size={36} className="mx-auto text-gray-300 mb-2" />
                      কোনো আবেদনের রেকর্ড পাওয়া যায়নি।
                    </td>
                  </tr>
                ) : (
                  filteredApplications.map((app) => (
                    <tr key={app.id} className="hover:bg-indigo-50/20 transition-colors">
                      <td className="px-6 py-4 font-bold text-gray-900 text-base">{app.beneficiary_name}</td>
                      <td className="px-6 py-4 text-gray-500 font-medium">{new Date(app.created_at).toLocaleDateString('bn-BD')}</td>
                      <td className="px-6 py-4">
                        {app.beneficiary_media?.length > 0 ? (
                          <span className="text-emerald-600 font-bold bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100 text-xs">
                            {app.beneficiary_media.length} টি ফাইল
                          </span>
                        ) : <span className="text-xs text-gray-400 font-medium">ফাইল নেই</span>}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge(app.status)}</td>
                      <td className="px-6 py-4 text-center">
                        <button onClick={() => navigate(`/volunteer/application/${app.id}`)} className="bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white px-4 py-2 rounded-xl font-bold text-xs transition-all shadow-sm">
                          <Eye size={14} className="inline mr-1 -mt-0.5"/> ডিটেলস
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ভলান্টিয়ারের নিজস্ব খরচ (শুধু Humanitarian প্রকল্পের জন্য) */}
        {isHumanitarian && selectedAssignment && (
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 md:p-8">
            <div className="mb-6 pb-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2"><Receipt size={22} className="text-amber-500"/> পরিচালন খরচ ও যাতায়াত ভাউচার</h3>
                <p className="text-sm text-gray-500 mt-0.5">এই প্রজেক্টে আপনার যাতায়াত, খাওয়া-দাওয়া বা আনুষঙ্গিক খরচের ক্যাশমেমো আপলোড করুন।</p>
              </div>
              
              <div className="flex flex-wrap gap-2">
                <label className="bg-amber-50 text-amber-700 border border-amber-200 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer hover:bg-amber-100 flex items-center gap-1">
                  <Plus size={14}/> যাতায়াত বিল
                  <input type="file" accept="image/*" className="hidden" disabled={uploadingExpense} onChange={(e) => handleExpenseUpload(e, 'যাতায়াত')} />
                </label>
                <label className="bg-blue-50 text-blue-700 border border-blue-200 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer hover:bg-blue-100 flex items-center gap-1">
                  <Plus size={14}/> খাওয়া-দাওয়া বিল
                  <input type="file" accept="image/*" className="hidden" disabled={uploadingExpense} onChange={(e) => handleExpenseUpload(e, 'খাবার')} />
                </label>
              </div>
            </div>

            {uploadingExpense && <div className="text-sm text-gray-500 mb-4 flex items-center gap-2"><Loader2 className="animate-spin text-amber-500" size={16}/> ভাউচার আপলোড হচ্ছে...</div>}

            {volunteerExpenses.length === 0 ? (
              <div className="text-center py-6 text-gray-400 text-sm border border-dashed border-gray-200 rounded-2xl">এখনও কোনো খরচ আপলোড করা হয়নি।</div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4">
                {volunteerExpenses.map(exp => (
                  <div key={exp.id} className="relative group rounded-xl overflow-hidden border border-gray-200 aspect-square shadow-sm bg-gray-50">
                    <img src={exp.media_url} alt="Expense" className="w-full h-full object-cover" />
                    <div className="absolute inset-x-0 bottom-0 bg-black/70 text-white text-[10px] p-1.5 font-bold flex justify-between items-center">
                      <span>{exp.expense_type}</span>
                      {exp.status === 'accepted' ? <span className="text-green-400">গৃহীত</span> : <span className="text-amber-400">পেন্ডিং</span>}
                    </div>
                    {exp.status !== 'accepted' && (
                      <button onClick={() => handleDeleteExpense(exp.id, exp.media_url, exp.status)} className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600">
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>

      {/* মডাল ফর্ম */}
      {isModalOpen && selectedAssignment && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in duration-200">
            <div className="flex items-center justify-between px-8 py-5 border-b border-gray-100 bg-gray-50/50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-100 rounded-lg text-indigo-600"><LayoutTemplate size={20} /></div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">নতুন উপকারভোগীর তথ্য দিন</h2>
                  <p className="text-xs text-gray-500">ফর্মটি সঠিকভাবে পূরণ করুন</p>
                </div>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 rounded-full text-gray-400 hover:text-red-500 bg-white shadow-sm border border-gray-200"><X size={20} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-8">
              <form id="dynamic-application-form" onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {selectedAssignment.projects?.form_schema?.map((field) => (
                    <div key={field.id} className={field.type === 'textarea' ? 'md:col-span-2' : ''}>
                      <label className="block text-sm font-bold text-gray-700 mb-1.5">{field.label} {field.required && <span className="text-red-500">*</span>}</label>
                      {field.type === 'textarea' ? (
                        <textarea required={field.required} rows="3" value={formData[field.id] || ''} onChange={(e) => handleInputChange(field.id, e.target.value)} className="w-full rounded-2xl border border-gray-300 bg-gray-50 px-5 py-3 text-sm outline-none focus:bg-white focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20" />
                      ) : (
                        <input type={field.type === 'number' ? 'number' : 'text'} required={field.required} value={formData[field.id] || ''} onChange={(e) => handleInputChange(field.id, e.target.value)} className="w-full rounded-2xl border border-gray-300 bg-gray-50 px-5 py-3 text-sm outline-none focus:bg-white focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20" />
                      )}
                    </div>
                  ))}
                </div>
              </form>
            </div>
            <div className="px-8 py-5 border-t border-gray-100 bg-white shrink-0 flex justify-end gap-3">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-100 border border-gray-200 rounded-xl">বাতিল</button>
              <button type="submit" form="dynamic-application-form" disabled={submitting} className="bg-indigo-600 text-white font-bold px-8 py-2.5 rounded-xl hover:bg-indigo-700 flex items-center gap-2 shadow-md">
                {submitting ? 'জমা হচ্ছে...' : <><Send size={18} /> আবেদন জমা দিন</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}