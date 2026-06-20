// src/pages/OfficialDashboard.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FolderKanban, Users, FileText, Clock, ArrowRight, 
  Activity, CheckCircle2, AlertCircle, LayoutDashboard 
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export default function OfficialDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  
  const [stats, setStats] = useState({
    totalProjects: 0,
    totalVolunteers: 0,
    pendingConcepts: 0,
    pendingApps: 0
  });

  const [urgentTasks, setUrgentTasks] = useState([]);
  const [projectSummary, setProjectSummary] = useState([]);

  useEffect(() => {
    if (user) fetchDashboardData();
  }, [user]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // ১. অফিসিয়ালের অ্যাসাইনমেন্টগুলো আনা
      const { data: assignments } = await supabase
        .from('assignments')
        .select('*, projects(title, project_type, status)')
        .eq('official_id', user.id);

      if (!assignments || assignments.length === 0) {
        setLoading(false);
        return;
      }

      const uniqueProjectIds = [...new Set(assignments.map(a => a.project_id))];
      const uniqueVolunteerIds = [...new Set(assignments.map(a => a.volunteer_id))];

      // ২. স্বেচ্ছাসেবকদের নাম আনা
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', uniqueVolunteerIds);

      // ৩. আবেদনগুলো আনা
      const { data: apps } = await supabase
        .from('applications')
        .select('id, project_id, volunteer_id, status');

      // শুধুমাত্র এই অফিসিয়ালের অধীনস্থ আবেদনগুলো ফিল্টার করা
      const officialApps = (apps || []).filter(app => 
        assignments.some(a => a.project_id === app.project_id && a.volunteer_id === app.volunteer_id)
      );

      // ৪. স্ট্যাট কাউন্ট করা
      const pendingConceptsList = assignments.filter(a => a.concept_note_status === 'pending');
      const pendingAppsList = officialApps.filter(a => a.status === 'pending');

      setStats({
        totalProjects: uniqueProjectIds.length,
        totalVolunteers: uniqueVolunteerIds.length,
        pendingConcepts: pendingConceptsList.length,
        pendingApps: pendingAppsList.length
      });

      // ৫. জরুরি কাজের লিস্ট তৈরি করা (Urgent Tasks)
      const tasks = [];
      pendingConceptsList.forEach(a => {
        const vol = profiles?.find(p => p.id === a.volunteer_id);
        tasks.push({
          id: `concept_${a.id}`,
          type: 'concept',
          title: 'ধারণা পত্র যাচাই বাকি',
          desc: `${vol?.full_name} এর ধারণা পত্র যাচাইয়ের অপেক্ষায় আছে।`,
          time: a.created_at,
          actionLink: '/official/applications'
        });
      });

      // ৬. প্রজেক্ট ভিত্তিক সামারি তৈরি করা
      const summary = uniqueProjectIds.map(projId => {
        const projAssignments = assignments.filter(a => a.project_id === projId);
        const title = projAssignments[0]?.projects?.title;
        const totalQuota = projAssignments.reduce((sum, a) => sum + (a.application_limit || 0), 0);
        const submitted = officialApps.filter(app => app.project_id === projId).length;
        
        return {
          id: projId,
          title,
          totalQuota,
          submitted,
          percent: totalQuota > 0 ? Math.min((submitted / totalQuota) * 100, 100) : 0
        };
      });

      setProjectSummary(summary);
      setUrgentTasks(tasks);

    } catch (error) {
      console.error('Dashboard Error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout title="অফিসিয়াল ড্যাশবোর্ড">
      <div className="space-y-8 animate-in fade-in duration-300">
        
        {/* ওয়েলকাম ব্যানার */}
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-[2rem] p-8 text-white shadow-lg relative overflow-hidden">
          <div className="absolute right-0 top-0 bottom-0 opacity-10 flex items-center pointer-events-none">
            <LayoutDashboard size={200} className="-mr-10" />
          </div>
          <div className="relative z-10">
            <h1 className="text-2xl md:text-3xl font-black mb-2">স্বাগতম, আপনার ড্যাশবোর্ডে!</h1>
            <p className="text-indigo-100 text-sm max-w-xl">
              এখান থেকে আপনার অধীনস্থ স্বেচ্ছাসেবকদের সকল কার্যক্রম মনিটর করুন এবং অপেক্ষমাণ আবেদনগুলো যাচাই করে দ্রুত সিদ্ধান্ত নিন।
            </p>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-10 text-gray-500">ডেটা লোড হচ্ছে...</div>
        ) : (
          <>
            {/* ৪টি মেইন স্ট্যাটিস্টিক্স কার্ড */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4 hover:shadow-md transition-shadow">
                <div className="p-3.5 bg-blue-50 text-blue-600 rounded-xl"><FolderKanban size={24}/></div>
                <div>
                  <div className="text-2xl font-black text-gray-900">{stats.totalProjects}</div>
                  <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mt-0.5">অ্যাসাইন করা প্রজেক্ট</div>
                </div>
              </div>
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4 hover:shadow-md transition-shadow">
                <div className="p-3.5 bg-emerald-50 text-emerald-600 rounded-xl"><Users size={24}/></div>
                <div>
                  <div className="text-2xl font-black text-gray-900">{stats.totalVolunteers}</div>
                  <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mt-0.5">অধীনস্থ স্বেচ্ছাসেবক</div>
                </div>
              </div>
              <div 
                onClick={() => navigate('/official/applications')}
                className="bg-white p-6 rounded-2xl shadow-sm border border-amber-200 cursor-pointer flex items-center gap-4 hover:shadow-md transition-shadow relative overflow-hidden group"
              >
                <div className="absolute top-0 left-0 w-1 h-full bg-amber-400"></div>
                <div className="p-3.5 bg-amber-50 text-amber-600 rounded-xl group-hover:scale-110 transition-transform"><FileText size={24}/></div>
                <div>
                  <div className="text-2xl font-black text-gray-900 flex items-center gap-2">
                    {stats.pendingConcepts} 
                    {stats.pendingConcepts > 0 && <span className="flex h-3 w-3"><span className="animate-ping absolute inline-flex h-3 w-3 rounded-full bg-amber-400 opacity-75"></span><span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span></span>}
                  </div>
                  <div className="text-[11px] font-bold text-amber-600 uppercase tracking-wider mt-0.5">অপেক্ষমাণ ধারণা পত্র</div>
                </div>
              </div>
              <div 
                onClick={() => navigate('/official/applications')}
                className="bg-white p-6 rounded-2xl shadow-sm border border-rose-200 cursor-pointer flex items-center gap-4 hover:shadow-md transition-shadow relative overflow-hidden group"
              >
                <div className="absolute top-0 left-0 w-1 h-full bg-rose-400"></div>
                <div className="p-3.5 bg-rose-50 text-rose-600 rounded-xl group-hover:scale-110 transition-transform"><Clock size={24}/></div>
                <div>
                  <div className="text-2xl font-black text-gray-900 flex items-center gap-2">
                    {stats.pendingApps}
                    {stats.pendingApps > 0 && <span className="flex h-3 w-3"><span className="animate-ping absolute inline-flex h-3 w-3 rounded-full bg-rose-400 opacity-75"></span><span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span></span>}
                  </div>
                  <div className="text-[11px] font-bold text-rose-600 uppercase tracking-wider mt-0.5">অপেক্ষমাণ আবেদন</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* বাম কলাম: প্রজেক্টের সামারি */}
              <div className="lg:col-span-2 space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2"><Activity size={20} className="text-indigo-600"/> আপনার প্রজেক্টসমূহের অগ্রগতি</h2>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {projectSummary.length === 0 ? (
                    <div className="col-span-2 text-center py-10 bg-white rounded-2xl border border-dashed border-gray-200 text-gray-400">কোনো প্রজেক্ট পাওয়া যায়নি</div>
                  ) : (
                    projectSummary.map(proj => (
                      <div key={proj.id} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
                        <h3 className="font-bold text-gray-800 line-clamp-1 mb-3">{proj.title}</h3>
                        <div className="flex justify-between items-end mb-1.5">
                          <span className="text-xs font-bold text-gray-500">জমা হয়েছে: <span className="text-gray-900">{proj.submitted}</span> / {proj.totalQuota}</span>
                          <span className="text-xs font-bold text-indigo-600">{Math.round(proj.percent)}%</span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-2">
                          <div className={`h-2 rounded-full transition-all duration-500 ${proj.percent === 100 ? 'bg-emerald-500' : 'bg-gradient-to-r from-indigo-500 to-purple-500'}`} style={{ width: `${proj.percent}%` }}></div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* ডান কলাম: টু-ডু লিস্ট বা জরুরি কাজ */}
              <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6">
                <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <AlertCircle size={20} className="text-amber-500"/> আপনার জন্য করণীয় কাজ
                </h2>
                
                <div className="space-y-3">
                  {stats.pendingApps > 0 && (
                    <div className="p-4 bg-rose-50/50 border border-rose-100 rounded-2xl">
                      <h4 className="text-sm font-bold text-rose-800 mb-1">নতুন আবেদন যাচাই করুন</h4>
                      <p className="text-xs text-rose-600 mb-3">মাঠপর্যায় থেকে {stats.pendingApps} টি নতুন আবেদন এসেছে।</p>
                      <button onClick={() => navigate('/official/applications')} className="text-xs font-bold bg-white text-rose-600 border border-rose-200 px-3 py-1.5 rounded-lg hover:bg-rose-50 w-full flex justify-center items-center gap-1">যাচাই প্যানেলে যান <ArrowRight size={14}/></button>
                    </div>
                  )}

                  {urgentTasks.length > 0 ? (
                    urgentTasks.map(task => (
                      <div key={task.id} className="p-4 bg-amber-50/50 border border-amber-100 rounded-2xl">
                        <h4 className="text-sm font-bold text-amber-800 mb-1">{task.title}</h4>
                        <p className="text-xs text-amber-600 mb-3">{task.desc}</p>
                        <button onClick={() => navigate(task.actionLink)} className="text-xs font-bold bg-white text-amber-600 border border-amber-200 px-3 py-1.5 rounded-lg hover:bg-amber-50 w-full flex justify-center items-center gap-1">যাচাই করুন <ArrowRight size={14}/></button>
                      </div>
                    ))
                  ) : (
                    stats.pendingApps === 0 && (
                      <div className="text-center py-8 flex flex-col items-center justify-center">
                        <CheckCircle2 size={40} className="text-emerald-400 mb-2 opacity-50"/>
                        <p className="text-sm font-bold text-emerald-700">আপনার কোনো পেন্ডিং কাজ নেই!</p>
                        <p className="text-xs text-emerald-600/70 mt-1">সবকিছু আপ-টু-ডেট আছে।</p>
                      </div>
                    )
                  )}
                </div>
              </div>

            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}