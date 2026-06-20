// src/pages/SuperAdminDashboard.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FolderKanban, Users, ShieldAlert, FileText, CheckCircle2, Clock, 
  Search, Filter, RefreshCcw, Building, UserCheck, BarChart3, ArrowUpRight, LayoutGrid, ListFilter
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { supabase } from '../lib/supabase';

export default function SuperAdminDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  
  // গ্লোবাল স্টেটস
  const [globalStats, setGlobalStats] = useState({
    totalProjects: 0,
    totalOfficials: 0,
    totalVolunteers: 0,
    totalApplications: 0,
    pendingApps: 0,
    acceptedApps: 0
  });
  
  const [masterApplications, setMasterApplications] = useState([]);
  const [projectProgress, setProjectProgress] = useState([]);
  
  // ফিল্টার স্টেট
  const [searchTerm, setSearchTerm] = useState('');
  const [filterProject, setFilterProject] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  useEffect(() => {
    fetchSuperAdminData();
  }, []);

  const fetchSuperAdminData = async () => {
    setLoading(true);
    try {
      // ১. সব প্রজেক্ট আনা
      const { data: projects } = await supabase.from('projects').select('*');
      
      // ২. সব ইউজার প্রোফাইল আনা (অফিসিয়াল ও ভলান্টিয়ার কাউন্ট করার জন্য)
      const { data: profiles } = await supabase.from('profiles').select('id, full_name, role, phone');
      
      // ৩. সব অ্যাসাইনমেন্ট আনা (সুপারভাইজার ম্যাপিংয়ের জন্য)
      const { data: assignments } = await supabase.from('assignments').select('*');

      // ৪. সব আবেদন আনা (মিডিয়া সহ)
      const { data: apps } = await supabase
        .from('applications')
        .select('*, projects(title), beneficiary_media(id, status)')
        .order('created_at', { ascending: false });

      const officials = profiles?.filter(p => p.role === 'official') || [];
      const volunteers = profiles?.filter(p => p.role === 'volunteer') || [];

      // ৫. গ্লোবাল কাউন্টার সেট করা
      setGlobalStats({
        totalProjects: projects?.length || 0,
        totalOfficials: officials.length,
        totalVolunteers: volunteers.length,
        totalApplications: apps?.length || 0,
        pendingApps: apps?.filter(a => a.status === 'pending').length || 0,
        acceptedApps: apps?.filter(a => a.status === 'accepted').length || 0,
      });

      // ৬. প্রজেক্ট ভিত্তিক লাইভ অগ্রগতি (Quota Progress) হিসাব করা
      const progressData = (projects || []).map(project => {
        // এই প্রজেক্টের মোট বরাদ্দকৃত কোটা (সব ভলান্টিয়ারের লিমিটের যোগফল)
        const projectAssignments = assignments?.filter(a => a.project_id === project.id) || [];
        const totalQuota = projectAssignments.reduce((sum, a) => sum + (a.application_limit || 0), 0);
        const submittedApps = apps?.filter(a => a.project_id === project.id).length || 0;
        
        return {
          id: project.id,
          title: project.title,
          totalQuota,
          submittedApps,
          status: project.status
        };
      });
      setProjectProgress(progressData);

      // ৭. মাস্টার লাইভ মনিটরিং টেবিলের জন্য ডেটা কম্বাইন করা
      const formattedApps = (apps || []).map(app => {
        const volunteer = volunteers.find(v => v.id === app.volunteer_id);
        
        // এই আবেদনের সুপারভাইজার (অফিসিয়াল) কে তা বের করা
        const assignment = assignments?.find(a => a.project_id === app.project_id && a.volunteer_id === app.volunteer_id);
        const supervisor = officials.find(o => o.id === assignment?.official_id);

        return {
          ...app,
          project_title: app.projects?.title || 'অজানা প্রজেক্ট',
          volunteer_name: volunteer?.full_name || 'অজানা ভলান্টিয়ার',
          volunteer_phone: volunteer?.phone || '-',
          supervisor_name: supervisor?.full_name || 'অ্যাসাইন করা হয়নি',
          media_count: app.beneficiary_media?.length || 0,
          pending_media_count: app.beneficiary_media?.filter(m => m.status === 'pending').length || 0
        };
      });

      setMasterApplications(formattedApps);

    } catch (error) {
      console.error('Error fetching super admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  // ফিল্টারিং লজিক
  const filteredApps = masterApplications.filter(app => {
    const searchString = `${app.beneficiary_name} ${app.volunteer_name} ${app.supervisor_name}`.toLowerCase();
    const matchesSearch = searchTerm === '' || searchString.includes(searchTerm.toLowerCase());
    const matchesProject = filterProject === '' || app.project_id === filterProject;
    const matchesStatus = filterStatus === '' || app.status === filterStatus;
    return matchesSearch && matchesProject && matchesStatus;
  });

  const clearFilters = () => {
    setSearchTerm('');
    setFilterProject('');
    setFilterStatus('');
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'accepted': return <span className="bg-emerald-100 text-emerald-800 text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1 w-fit"><CheckCircle2 size={12}/> গৃহীত</span>;
      case 'rejected': return <span className="bg-rose-100 text-rose-800 text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1 w-fit"><ShieldAlert size={12}/> বাতিল</span>;
      case 'hold': return <span className="bg-amber-100 text-amber-800 text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1 w-fit"><Clock size={12}/> স্থগিত</span>;
      default: return <span className="bg-blue-100 text-blue-800 text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1 w-fit"><Clock size={12}/> অপেক্ষমাণ</span>;
    }
  };

  return (
    <DashboardLayout title="সুপার এডমিন কন্ট্রোল প্যানেল">
      <div className="space-y-8 animate-in fade-in duration-300">
        
        {/* হেডার ব্যানার */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-[2rem] p-6 md:p-8 text-white shadow-xl relative overflow-hidden">
          <div className="absolute right-0 top-0 bottom-0 opacity-10 flex items-center pointer-events-none">
            <BarChart3 size={240} />
          </div>
          <div className="relative z-10">
            <h1 className="text-2xl md:text-3xl font-black">ফাউন্ডেশন গ্লোবাল মনিটরিং</h1>
            <p className="text-indigo-200 text-sm mt-1.5 max-w-xl">স্বেচ্ছাসেবক ও অফিসিয়াল কর্মীদের মাঠপর্যায়ের সমস্ত কার্যক্রম, উপকারভোগীদের লাইভ ডেটা এবং আপলোডকৃত ভাউচার এক নজরে নিয়ন্ত্রণ করুন।</p>
          </div>
        </div>

        {/* ১. গ্লোবাল মেটট্রিক্স কাউন্টার্স */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="p-3.5 bg-indigo-50 text-indigo-600 rounded-xl"><FolderKanban size={24}/></div>
            <div>
              <div className="text-2xl font-black text-gray-900">{globalStats.totalProjects}</div>
              <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mt-0.5">মোট প্রকল্প</div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="p-3.5 bg-purple-50 text-purple-600 rounded-xl"><Building size={24}/></div>
            <div>
              <div className="text-2xl font-black text-gray-900">{globalStats.totalOfficials}</div>
              <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mt-0.5">অফিসিয়াল কর্মী</div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="p-3.5 bg-blue-50 text-blue-600 rounded-xl"><UserCheck size={24}/></div>
            <div>
              <div className="text-2xl font-black text-gray-900">{globalStats.totalVolunteers}</div>
              <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mt-0.5">মাঠ ভলান্টিয়ার</div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="p-3.5 bg-emerald-50 text-emerald-600 rounded-xl"><FileText size={24}/></div>
            <div>
              <div className="text-2xl font-black text-gray-900">{globalStats.totalApplications}</div>
              <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mt-0.5">মোট আবেদন প্রাপ্তি</div>
            </div>
          </div>
        </div>

        {/* ২. লাইভ প্রজেক্ট কোটা প্রোগ্রেস ট্র্যাকিং */}
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
          <div className="flex items-center gap-2 mb-6 font-bold text-gray-900 text-lg">
            <LayoutGrid size={20} className="text-indigo-600"/> চলমান প্রকল্পসমূহের কোটা ট্র্যাকিং
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {projectProgress.map(p => {
              const percent = p.totalQuota > 0 ? Math.min((p.submittedApps / p.totalQuota) * 100, 100) : 0;
              return (
                <div key={p.id} className="bg-gray-50 rounded-2xl p-4 border border-gray-200/60 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-gray-800 line-clamp-1 mb-2">{p.title}</h3>
                    <div className="flex justify-between items-center text-xs text-gray-500 font-bold mb-1">
                      <span>বাস্তবায়ন অগ্রগতি</span>
                      <span className="text-indigo-600">{p.submittedApps} / {p.totalQuota || '০'}</span>
                    </div>
                    <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                      <div className="bg-gradient-to-r from-indigo-500 to-purple-500 h-2 rounded-full transition-all duration-500" style={{ width: `${percent}%` }}></div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ৩. মাস্টার লাইভ মনিটরিং ফিল্টার ও টেবিল */}
        <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
          
          {/* ফিল্টার বার */}
          <div className="p-5 bg-gray-50/60 border-b border-gray-200">
            <div className="flex flex-col xl:flex-row gap-4 justify-between xl:items-center">
              <div className="font-bold text-gray-900 flex items-center gap-2 text-base">
                <ListFilter size={18} className="text-indigo-600" /> কেন্দ্রীয় লাইভ মনিটরিং বোর্ড
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 xl:max-w-4xl">
                {/* সার্চ */}
                <div className="relative">
                  <Search size={16} className="absolute left-3 top-3.5 text-gray-400" />
                  <input
                    type="text" placeholder="উপকারভোগী, ভলান্টিয়ার বা অফিসিয়াল..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-white border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                {/* প্রজেক্ট ফিল্টার */}
                <select value={filterProject} onChange={(e) => setFilterProject(e.target.value)} className="bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:ring-2 focus:ring-indigo-500">
                  <option value="">সব প্রকল্প</option>
                  {projectProgress.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
                {/* স্ট্যাটাস ফিল্টার */}
                <div className="flex gap-2">
                  <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="flex-1 bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:ring-2 focus:ring-indigo-500">
                    <option value="">সব স্ট্যাটাস</option>
                    <option value="pending">অপেক্ষমাণ</option>
                    <option value="accepted">গৃহীত</option>
                    <option value="hold">স্থগিত</option>
                    <option value="rejected">বাতিল</option>
                  </select>
                  
                  {(searchTerm || filterProject || filterStatus) && (
                    <button onClick={clearFilters} className="p-2.5 bg-red-50 text-red-600 rounded-xl border border-red-100 hover:bg-red-100 transition-colors">
                      <RefreshCcw size={16}/>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ডেটা টেবিল */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-600">
              <thead className="bg-gray-50/50 border-b border-gray-200 text-gray-700 font-bold">
                <tr>
                  <th className="px-6 py-4">উপকারভোগী ও প্রকল্প</th>
                  <th className="px-6 py-4">মাঠ ভলান্টিয়ার</th>
                  <th className="px-6 py-4">সুপারভাইজার (অফিসিয়াল)</th>
                  <th className="px-6 py-4 text-center">মিডিয়া / ভাউচার</th>
                  <th className="px-6 py-4">আবেদনের অবস্থা</th>
                  <th className="px-6 py-4 text-center">তারিখ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr><td colSpan="6" className="px-6 py-12 text-center text-gray-400">ডেটা লোড হচ্ছে...</td></tr>
                ) : filteredApps.length === 0 ? (
                  <tr><td colSpan="6" className="px-6 py-16 text-center text-gray-400 font-medium">কোনো আবেদনের রেকর্ড পাওয়া যায়নি।</td></tr>
                ) : (
                  filteredApps.map((app) => (
                    <tr key={app.id} className="hover:bg-indigo-50/20 transition-colors">
                      {/* ১. উপকারভোগী ও প্রজেক্ট */}
                      <td className="px-6 py-4">
                        <div className="font-bold text-gray-900 text-base">{app.beneficiary_name}</div>
                        <div className="text-xs text-indigo-600 font-semibold mt-0.5">{app.project_title}</div>
                      </td>
                      {/* ২. ভলান্টিয়ার */}
                      <td className="px-6 py-4">
                        <div className="font-semibold text-gray-800">{app.volunteer_name}</div>
                        <div className="text-xs text-gray-400 mt-0.5">{app.volunteer_phone}</div>
                      </td>
                      {/* ৩. সুপারভাইজার */}
                      <td className="px-6 py-4">
                        <div className="font-semibold text-gray-700">{app.supervisor_name}</div>
                      </td>
                      {/* ৪. ভাউচার কাউন্ট */}
                      <td className="px-6 py-4 text-center">
                        {app.media_count > 0 ? (
                          <div className="inline-flex flex-col items-center">
                            <span className="text-xs font-bold px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-lg border border-emerald-100">
                              {app.media_count} টি ফাইল
                            </span>
                            {app.pending_media_count > 0 && (
                              <span className="text-[10px] text-amber-600 font-bold mt-1 animate-pulse">
                                ({app.pending_media_count} টি নতুন যাচাই বাকি)
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">কোনো ফাইল নেই</span>
                        )}
                      </td>
                      {/* ৫. স্ট্যাটাস */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(app.status)}
                      </td>
                      {/* ৬. তারিখ */}
                      <td className="px-6 py-4 text-center text-xs text-gray-500 font-medium whitespace-nowrap">
                        {new Date(app.created_at).toLocaleDateString('bn-BD')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

        </div>

      </div>
    </DashboardLayout>
  );
}