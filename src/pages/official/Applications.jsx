// src/pages/official/Applications.jsx
import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Clock, Eye, X, Users, ArrowLeft, Image as ImageIcon, Receipt, CheckCircle2, Trash2, Wallet, History, MapPin, CalendarDays, FileText, Star, MessageSquare } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

export default function OfficialApplications() {
  const { user } = useAuth();
  const [currentView, setCurrentView] = useState('volunteers-list');
  const [loading, setLoading] = useState(true);
  const [assignmentsList, setAssignmentsList] = useState([]);
  const [activeAssignment, setActiveAssignment] = useState(null);
  
  const [applications, setApplications] = useState([]);
  const [volunteerExpenses, setVolunteerExpenses] = useState([]);
  const [appsLoading, setAppsLoading] = useState(false);

  const [selectedApp, setSelectedApp] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  // ধারণা পত্র এবং হিস্ট্রি মডালের স্টেট
  const [isConceptModalOpen, setIsConceptModalOpen] = useState(false);
  const [selectedConcept, setSelectedConcept] = useState(null);
  const [volunteerHistory, setVolunteerHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // রেটিং মডালের স্টেট
  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);
  const [ratings, setRatings] = useState({});
  const [ratingComment, setRatingComment] = useState('');
  const [existingRating, setExistingRating] = useState(null);
  const [ratingLoading, setRatingLoading] = useState(false);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // রেটিং স্কিমা (rating_schema) সহ প্রজেক্ট আনা হচ্ছে
      const { data: assignmentsData, error: aError } = await supabase
        .from('assignments')
        .select('*, projects(title, project_type, rating_schema)')
        .eq('official_id', user.id)
        .order('created_at', { ascending: false });
        
      if (aError) throw aError;
      if (!assignmentsData || assignmentsData.length === 0) { setAssignmentsList([]); setLoading(false); return; }

      const volIds = [...new Set(assignmentsData.map(a => a.volunteer_id))];
      const { data: profilesData } = await supabase.from('profiles').select('id, full_name, phone').in('id', volIds);

      const projectIds = [...new Set(assignmentsData.map(a => a.project_id))];
      const { data: appsData } = await supabase.from('applications').select('id, project_id, volunteer_id, status').in('project_id', projectIds).in('volunteer_id', volIds);

      const formatted = assignmentsData.map(assignment => {
        const vol = profilesData?.find(p => p.id === assignment.volunteer_id);
        const relatedApps = appsData?.filter(app => app.project_id === assignment.project_id && app.volunteer_id === assignment.volunteer_id) || [];
        return {
          ...assignment, volunteer: vol || { full_name: 'অজানা', phone: '' },
          submitted_count: relatedApps.length,
          pending_count: relatedApps.filter(a => a.status === 'pending').length
        };
      });

      setAssignmentsList(formatted);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (user) fetchDashboardData(); }, [user]);

  // ধারণা পত্র যাচাই এবং হিস্ট্রি লোড করা
  const handleReviewConceptNote = async (assignment) => {
    setSelectedConcept(assignment);
    setIsConceptModalOpen(true);
    setHistoryLoading(true);

    try {
      const { data, error } = await supabase
        .from('assignments')
        .select('*, projects(title)')
        .eq('volunteer_id', assignment.volunteer_id)
        .neq('id', assignment.id)
        .eq('concept_note_status', 'approved') 
        .order('created_at', { ascending: false });

      if (error) throw error;
      setVolunteerHistory(data || []);
    } catch (error) {
      console.error('Error fetching history:', error);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleConceptStatusChange = async (status) => {
    try {
      setUpdatingId(selectedConcept.id);
      const { error } = await supabase
        .from('assignments')
        .update({ concept_note_status: status })
        .eq('id', selectedConcept.id);
      
      if (error) throw error;
      
      setIsConceptModalOpen(false);
      fetchDashboardData();
    } catch (error) {
      alert('স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে!');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleViewVolunteerApps = async (assignment) => {
    setActiveAssignment(assignment);
    setCurrentView('applications-list');
    setAppsLoading(true);
    try {
      const { data: appsData, error: appsError } = await supabase
        .from('applications')
        .select('*, beneficiary_media(*)')
        .eq('project_id', assignment.project_id)
        .eq('volunteer_id', assignment.volunteer_id)
        .order('created_at', { ascending: false });
      if (appsError) throw appsError;
      setApplications(appsData || []);

      const { data: expData } = await supabase
        .from('volunteer_expenses')
        .select('*')
        .eq('assignment_id', assignment.id)
        .order('created_at', { ascending: false });
      setVolunteerExpenses(expData || []);

    } catch (error) {
      console.error('Error:', error);
    } finally {
      setAppsLoading(false);
    }
  };

  const handleStatusChange = async (appId, newStatus) => {
    setUpdatingId(appId);
    try {
      await supabase.from('applications').update({ status: newStatus }).eq('id', appId);
      setApplications(applications.map(app => app.id === appId ? { ...app, status: newStatus } : app));
      if (selectedApp && selectedApp.id === appId) setSelectedApp({ ...selectedApp, status: newStatus });
      fetchDashboardData();
    } catch (error) {
      alert('সমস্যা হয়েছে: ' + error.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAcceptMedia = async (mediaId) => {
    try {
      await supabase.from('beneficiary_media').update({ status: 'accepted' }).eq('id', mediaId);
      const updatedMedia = selectedApp.beneficiary_media.map(m => m.id === mediaId ? { ...m, status: 'accepted' } : m);
      setSelectedApp({ ...selectedApp, beneficiary_media: updatedMedia });
      setApplications(applications.map(app => app.id === selectedApp.id ? { ...app, beneficiary_media: updatedMedia } : app));
    } catch (error) {
      alert('ছবি গ্রহণ করতে সমস্যা হয়েছে!');
    }
  };

  const handleOfficialDeleteMedia = async (mediaId, mediaUrl) => {
    if (!confirm('আপনি কি নিশ্চিতভাবে এই ছবিটি ডিলিট করতে চান?')) return;
    try {
      const fileName = mediaUrl.split('/').pop();
      await supabase.storage.from('field_media').remove([fileName]);
      await supabase.from('beneficiary_media').delete().eq('id', mediaId);
      const updatedMedia = selectedApp.beneficiary_media.filter(m => m.id !== mediaId);
      setSelectedApp({ ...selectedApp, beneficiary_media: updatedMedia });
      setApplications(applications.map(app => app.id === selectedApp.id ? { ...app, beneficiary_media: updatedMedia } : app));
    } catch (error) {
      alert('সমস্যা হয়েছে: ' + error.message);
    }
  };

  const handleAcceptExpense = async (expId) => {
    try {
      await supabase.from('volunteer_expenses').update({ status: 'accepted' }).eq('id', expId);
      setVolunteerExpenses(volunteerExpenses.map(exp => exp.id === expId ? { ...exp, status: 'accepted' } : exp));
    } catch (error) {
      alert('ভাউচার অনুমোদন করতে সমস্যা হয়েছে!');
    }
  };

  const handleDeleteExpense = async (expId, mediaUrl) => {
    if (!confirm('আপনি কি নিশ্চিতভাবে এই খরচের ভাউচারটি ডিলিট করতে চান?')) return;
    try {
      const fileName = mediaUrl.split('/').pop();
      await supabase.storage.from('field_media').remove([fileName]);
      await supabase.from('volunteer_expenses').delete().eq('id', expId);
      setVolunteerExpenses(volunteerExpenses.filter(exp => exp.id !== expId));
    } catch (error) {
      alert('ডিলিট করতে সমস্যা হয়েছে: ' + error.message);
    }
  };

  // ----------------------------------------------------
  // রেটিং ফিচার লজিক
  // ----------------------------------------------------
  const openRatingModal = async () => {
    setIsRatingModalOpen(true);
    setRatingLoading(true);
    setRatings({});
    setRatingComment('');
    
    try {
      const { data, error } = await supabase
        .from('volunteer_ratings')
        .select('*')
        .eq('assignment_id', activeAssignment.id)
        .maybeSingle();

      if (data) {
        setExistingRating(data);
        setRatings(data.ratings || {});
        setRatingComment(data.comment || '');
      } else {
        setExistingRating(null);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setRatingLoading(false);
    }
  };

  const handleSaveRating = async () => {
    const schema = activeAssignment.projects?.rating_schema || ['যোগাযোগ', 'সময়ানুবর্তিতা', 'আচরণ', 'সঠিক তথ্য সংগ্রহ', 'দায়িত্বশীলতা'];
    
    // সবগুলো রেটিং দেওয়া হয়েছে কিনা যাচাই করা
    let totalScore = 0;
    let count = 0;
    for (const criterion of schema) {
      if (!ratings[criterion]) {
        alert(`অনুগ্রহ করে "${criterion}" এর জন্য রেটিং দিন!`);
        return;
      }
      totalScore += ratings[criterion];
      count++;
    }

    const averageRating = (totalScore / count).toFixed(2);
    setRatingLoading(true);

    try {
      const payload = {
        assignment_id: activeAssignment.id,
        project_id: activeAssignment.project_id,
        volunteer_id: activeAssignment.volunteer_id,
        official_id: user.id,
        ratings,
        average_rating: parseFloat(averageRating),
        comment: ratingComment
      };

      if (existingRating) {
        await supabase.from('volunteer_ratings').update(payload).eq('id', existingRating.id);
      } else {
        await supabase.from('volunteer_ratings').insert([payload]);
      }

      alert('মূল্যায়ন সফলভাবে সেভ হয়েছে!');
      setIsRatingModalOpen(false);
    } catch (error) {
      alert('রেটিং সেভ করতে সমস্যা হয়েছে: ' + error.message);
    } finally {
      setRatingLoading(false);
    }
  };

  const handleStarClick = (criterion, value) => {
    setRatings(prev => ({ ...prev, [criterion]: value }));
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'accepted': return <span className="bg-green-100 text-green-700 text-xs px-2.5 py-1 rounded-full font-medium flex items-center gap-1 w-fit"><CheckCircle size={12}/> অনুমোদিত</span>;
      case 'rejected': return <span className="bg-red-100 text-red-700 text-xs px-2.5 py-1 rounded-full font-medium flex items-center gap-1 w-fit"><XCircle size={12}/> বাতিল</span>;
      case 'hold': return <span className="bg-orange-100 text-orange-700 text-xs px-2.5 py-1 rounded-full font-medium flex items-center gap-1 w-fit"><Clock size={12}/> স্থগিত</span>;
      default: return <span className="bg-blue-100 text-blue-700 text-xs px-2.5 py-1 rounded-full font-medium flex items-center gap-1 w-fit"><Clock size={12}/> অপেক্ষমাণ</span>;
    }
  };

  return (
    <DashboardLayout title="আবেদন ও মিডিয়া যাচাই">
      
      {currentView === 'volunteers-list' && (
        <div className="animate-in fade-in duration-300">
          <div className="mb-6 flex items-center gap-3">
            <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl"><Users size={22} /></div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">আপনার অধীনস্থ স্বেচ্ছাসেবকগণ</h2>
              <p className="text-sm text-gray-500 mt-0.5">কাজের অগ্রগতি দেখুন এবং যাচাই করতে ক্লিক করুন।</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {assignmentsList.map((assignment) => (
              <div key={assignment.id} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200 hover:shadow-md transition-shadow group flex flex-col">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-bold text-gray-900 text-lg group-hover:text-indigo-600 transition-colors">{assignment.volunteer?.full_name}</h3>
                    <p className="text-xs text-gray-500 mt-0.5">{assignment.volunteer?.phone}</p>
                  </div>
                  {assignment.concept_note_status === 'pending' && <span className="bg-amber-100 text-amber-700 border border-amber-200 text-[10px] font-bold px-2 py-1 rounded-full animate-pulse">ধারণা পত্র অপেক্ষমাণ</span>}
                  {assignment.concept_note_status === 'approved' && assignment.pending_count > 0 && <span className="bg-red-50 text-red-600 border border-red-100 text-[10px] font-bold px-2 py-1 rounded-full animate-pulse">{assignment.pending_count} নতুন</span>}
                </div>
                
                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 mb-4 flex-1">
                  <p className="text-sm font-semibold text-gray-800 line-clamp-1">{assignment.projects?.title}</p>
                  <p className="text-[10px] text-gray-500 font-bold uppercase mt-1 flex items-center gap-1"><MapPin size={10}/> {assignment.location || 'লোকেশন অজানা'}</p>
                </div>
                
                <div className="mt-auto">
                  {assignment.concept_note_status === 'approved' ? (
                    <button onClick={() => handleViewVolunteerApps(assignment)} className="w-full bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white px-4 py-2.5 rounded-xl font-bold text-sm transition-colors flex justify-center items-center gap-2">
                      <Eye size={16}/> প্রজেক্টের কাজ দেখুন
                    </button>
                  ) : assignment.concept_note_status === 'pending' ? (
                    <button onClick={() => handleReviewConceptNote(assignment)} className="w-full bg-indigo-600 text-white hover:bg-indigo-700 px-4 py-2.5 rounded-xl font-bold text-sm transition-colors flex justify-center items-center gap-2 shadow-sm">
                      <FileText size={16}/> ধারণা পত্র যাচাই করুন
                    </button>
                  ) : (
                    <div className="w-full bg-gray-100 text-gray-400 px-4 py-2.5 rounded-xl font-bold text-sm text-center border border-gray-200">
                      দায়িত্ব গ্রহণ বাকি
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* মডাল: ধারণা পত্র এবং কাজের হিস্ট্রি */}
      {isConceptModalOpen && selectedConcept && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/70 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl w-full max-w-6xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in duration-200">
            
            <div className="flex items-center justify-between px-6 md:px-8 py-5 border-b border-gray-100 bg-gray-50/50 shrink-0">
              <div>
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <FileText className="text-indigo-600" size={24}/> 
                  {selectedConcept.concept_note_status === 'pending' ? 'ধারণা পত্র যাচাই ও ট্র্যাকিং' : 'প্রস্তাবিত ধারণা পত্র ও ইতিহাস'}
                </h2>
                <p className="text-sm text-gray-500 mt-0.5">স্বেচ্ছাসেবক: <span className="font-semibold text-gray-700">{selectedConcept.volunteer?.full_name}</span></p>
              </div>
              <button onClick={() => setIsConceptModalOpen(false)} className="p-2 rounded-full text-gray-400 hover:text-red-500 bg-white shadow-sm border border-gray-200"><X size={20} /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-gray-50/30">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">
                
                <div className="lg:col-span-7 flex flex-col h-full">
                  <h3 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-indigo-600"></span> বর্তমান প্রকল্পের প্রস্তাবনা
                  </h3>
                  <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm flex-1">
                    <div className="mb-5 pb-5 border-b border-gray-100">
                      <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">প্রকল্পের নাম</div>
                      <div className="text-lg font-bold text-gray-900">{selectedConcept.projects?.title}</div>
                    </div>
                    <div className="mb-5 pb-5 border-b border-gray-100">
                      <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">প্রস্তাবিত এলাকা / লোকেশন</div>
                      <div className="text-base font-bold text-indigo-700 flex items-center gap-1.5"><MapPin size={18}/> {selectedConcept.location}</div>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">ধারণা পত্র (Concept Note)</div>
                      <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100 text-sm text-gray-800 whitespace-pre-wrap leading-relaxed min-h-[150px]">
                        {selectedConcept.concept_note_details || 'কোনো ধারণা পত্র লেখা হয়নি।'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 flex flex-col h-full">
                  <h3 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <History className="text-emerald-600" size={20}/> পূর্ববর্তী কাজের ইতিহাস
                  </h3>
                  <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm flex-1 overflow-y-auto custom-scrollbar">
                    {historyLoading ? (
                      <div className="text-center py-10 text-gray-400 text-sm animate-pulse">ইতিহাস লোড হচ্ছে...</div>
                    ) : volunteerHistory.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full text-center py-10 text-gray-400">
                        <History size={40} className="mb-3 opacity-20"/>
                        <p className="text-sm font-medium">এটিই এই স্বেচ্ছাসেবকের প্রথম প্রজেক্ট।<br/>এর আগে তিনি কোনো কাজ করেননি।</p>
                      </div>
                    ) : (
                      <div className="relative border-l-2 border-indigo-100 ml-3 space-y-6 pb-4">
                        {volunteerHistory.map((history, idx) => {
                          const year = new Date(history.created_at).getFullYear();
                          return (
                            <div key={idx} className="relative pl-6">
                              <div className="absolute -left-[9px] top-1 w-4 h-4 bg-white border-4 border-emerald-500 rounded-full"></div>
                              <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 hover:border-emerald-200 transition-colors">
                                <div className="flex justify-between items-start mb-2">
                                  <div className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded flex items-center gap-1 w-fit">
                                    <CalendarDays size={12}/> {year}
                                  </div>
                                  <div className="text-[10px] font-bold text-gray-500 flex items-center gap-1 bg-white px-2 py-1 rounded border border-gray-200">
                                    <MapPin size={10}/> {history.location}
                                  </div>
                                </div>
                                <h4 className="font-bold text-gray-800 text-sm mb-1.5">{history.projects?.title}</h4>
                                <p className="text-xs text-gray-600 line-clamp-2 italic border-l-2 border-gray-300 pl-2">
                                  "{history.concept_note_details}"
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </div>

            <div className="px-6 md:px-8 py-5 border-t border-gray-100 bg-white shrink-0 flex items-center justify-between">
              <div className="text-sm text-gray-500 font-medium">
                {selectedConcept.concept_note_status === 'pending' ? 'সিদ্ধান্ত নেওয়ার আগে ইতিহাস চেক করুন।' : 'এই প্রজেক্টটি ইতোমধ্যে অনুমোদিত হয়েছে।'}
              </div>
              {selectedConcept.concept_note_status === 'pending' ? (
                <div className="flex gap-3">
                  <button onClick={() => handleConceptStatusChange('rejected')} disabled={updatingId === selectedConcept.id} className="px-6 py-2.5 bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 rounded-xl font-bold text-sm transition-colors">
                    প্রত্যাখ্যান করুন (Reject)
                  </button>
                  <button onClick={() => handleConceptStatusChange('approved')} disabled={updatingId === selectedConcept.id} className="px-8 py-2.5 bg-indigo-600 text-white hover:bg-indigo-700 rounded-xl font-bold text-sm shadow-md transition-colors">
                    অনুমোদন দিন (Approve)
                  </button>
                </div>
              ) : (
                <div className="flex gap-3">
                  <span className="px-5 py-2.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl font-bold text-sm flex items-center gap-2">
                    <CheckCircle2 size={18}/> অনুমোদিত
                  </span>
                  <button onClick={() => setIsConceptModalOpen(false)} className="px-6 py-2.5 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-xl font-bold text-sm transition-colors">
                    বন্ধ করুন
                  </button>
                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* প্রজেক্টের ভেতরের ভিউ */}
      {currentView === 'applications-list' && activeAssignment && (
        <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
          
          <button onClick={() => setCurrentView('volunteers-list')} className="flex items-center gap-2 text-gray-500 hover:text-indigo-600 font-medium bg-white px-5 py-2.5 rounded-xl shadow-sm border border-gray-200 w-fit transition-colors">
            <ArrowLeft size={18} /> ফিরে যান
          </button>

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white p-5 rounded-2xl shadow-sm border border-gray-200">
             <div>
               <h3 className="text-xl font-bold text-gray-900">{activeAssignment.volunteer?.full_name} এর জমাকৃত ডেটা</h3>
               <p className="text-sm text-gray-500 mt-1">প্রকল্প: <span className="font-semibold text-gray-700">{activeAssignment.projects?.title}</span></p>
             </div>
             
             <div className="flex flex-wrap items-center gap-3">
               <button 
                  onClick={() => handleReviewConceptNote(activeAssignment)}
                  className="flex items-center gap-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-4 py-2 rounded-xl text-sm font-bold border border-indigo-100 transition-colors"
                >
                  <FileText size={16}/> ধারণা পত্র 
               </button>

               {/* রেটিং দেওয়ার নতুন বাটন */}
               <button 
                  onClick={openRatingModal}
                  className="flex items-center gap-1.5 bg-amber-50 text-amber-700 hover:bg-amber-100 px-4 py-2 rounded-xl text-sm font-bold border border-amber-200 transition-colors shadow-sm"
                >
                  <Star size={16} className="fill-amber-500 text-amber-500"/> মূল্যায়ন করুন
               </button>

               <span className="px-3 py-2 bg-gray-50 text-gray-700 text-xs font-bold rounded-xl uppercase border border-gray-200">
                 {activeAssignment.projects?.project_type || 'প্রকল্প'}
               </span>
             </div>
          </div>

          {activeAssignment.projects?.project_type === 'humanitarian' && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-amber-50 text-amber-600 rounded-lg"><Wallet size={20} /></div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">স্বেচ্ছাসেবকের পরিচালন খরচ ও যাতায়াত ভাউচার</h3>
                    <p className="text-sm text-gray-500">স্বেচ্ছাসেবকের আপলোড করা ক্যাশমেমোগুলো যাচাই করে অনুমোদন দিন</p>
                  </div>
                </div>
              </div>

              {appsLoading ? (
                <div className="text-center py-6 text-gray-400">লোড হচ্ছে...</div>
              ) : volunteerExpenses.length === 0 ? (
                <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-200 text-gray-400 text-sm">
                  এই প্রকল্পে স্বেচ্ছাসেবক এখনও কোনো খরচের ভাউচার আপলোড করেননি।
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
                  {volunteerExpenses.map(exp => (
                    <div key={exp.id} className="relative group rounded-xl overflow-hidden border border-gray-200 aspect-square shadow-sm bg-gray-100">
                      <img src={exp.media_url} alt="Expense" className="w-full h-full object-cover" />
                      <div className="absolute top-0 left-0 right-0 p-2 bg-gradient-to-b from-black/70 to-transparent">
                        <span className="text-white text-[10px] font-bold">{exp.expense_type}</span>
                      </div>
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        {exp.status !== 'accepted' ? (
                          <>
                            <button onClick={() => handleAcceptExpense(exp.id)} className="p-2 bg-green-500 text-white rounded-full hover:bg-green-600 shadow-lg"><CheckCircle2 size={16}/></button>
                            <button onClick={() => handleDeleteExpense(exp.id, exp.media_url)} className="p-2 bg-red-500 text-white rounded-full hover:bg-red-600 shadow-lg"><Trash2 size={16}/></button>
                          </>
                        ) : (
                          <div className="px-2 py-1 bg-green-500 text-white text-[10px] font-bold rounded-full flex items-center gap-1"><CheckCircle2 size={12}/> গৃহীত</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-5 border-b border-gray-100 bg-gray-50/50">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Users size={20} className="text-indigo-600"/> উপকারভোগীদের আবেদন তালিকা
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-600">
                <thead className="bg-white border-b border-gray-100 font-semibold text-gray-700">
                  <tr>
                    <th className="px-6 py-4">উপকারভোগীর নাম</th>
                    <th className="px-6 py-4">মিডিয়া / ভাউচার</th>
                    <th className="px-6 py-4">বর্তমান অবস্থা</th>
                    <th className="px-6 py-4 text-center">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {appsLoading ? (
                    <tr><td colSpan="4" className="px-6 py-12 text-center">লোড হচ্ছে...</td></tr>
                  ) : applications.length === 0 ? (
                    <tr><td colSpan="4" className="px-6 py-12 text-center text-gray-400">কোনো আবেদন জমা পড়েনি।</td></tr>
                  ) : (
                    applications.map((app) => (
                      <tr key={app.id} className="hover:bg-indigo-50/30">
                        <td className="px-6 py-4 font-bold text-gray-900">{app.beneficiary_name}</td>
                        <td className="px-6 py-4">
                          {app.beneficiary_media?.length > 0 ? (
                            <span className="text-emerald-600 font-medium bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-100">{app.beneficiary_media.length} টি ছবি/ভাউচার</span>
                          ) : <span className="text-gray-400">কোনো ফাইল নেই</span>}
                        </td>
                        <td className="px-6 py-4">{getStatusBadge(app.status)}</td>
                        <td className="px-6 py-4 text-center">
                          <button onClick={() => { setSelectedApp(app); setIsModalOpen(true); }} className="bg-indigo-600 text-white hover:bg-indigo-700 px-4 py-2 rounded-xl font-bold shadow-sm transition-colors"><Eye size={16} className="inline mr-1"/> যাচাই করুন</button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* উপকারভোগী যাচাই মডাল */}
      {isModalOpen && selectedApp && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/70 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in duration-200">
            <div className="flex items-center justify-between px-8 py-5 border-b border-gray-100 bg-gray-50/50 shrink-0">
              <div><h2 className="text-xl font-bold text-gray-900">{selectedApp.beneficiary_name}</h2></div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 rounded-full text-gray-400 hover:text-red-500 bg-white shadow-sm border border-gray-200"><X size={20} /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-8">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div>
                  <h4 className="text-sm font-bold text-indigo-900 mb-4 bg-indigo-50 inline-block px-4 py-1.5 rounded-xl border border-indigo-100">আবেদনের তথ্য</h4>
                  <div className="grid grid-cols-1 gap-4">
                    {Object.entries(selectedApp.form_data || {}).map(([key, value]) => (
                      <div key={key} className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
                        <div className="text-xs font-semibold text-gray-500 mb-1 capitalize">{key.replace(/_/g, ' ')}</div>
                        <div className="text-sm font-bold text-gray-900 whitespace-pre-wrap">{value || '-'}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-bold text-emerald-900 mb-4 bg-emerald-50 inline-block px-4 py-1.5 rounded-xl border border-emerald-100">প্রমাণপত্র (ছবি ও ভাউচার)</h4>
                  {selectedApp.status !== 'accepted' && (
                     <div className="mb-4 text-sm text-amber-700 bg-amber-50 p-3 rounded-xl border border-amber-200 font-medium">
                        প্রথমে নিচে থেকে আবেদনটি "Accept" করুন, এরপর স্বেচ্ছাসেবক এখানে ছবি আপলোড করতে পারবে।
                     </div>
                  )}

                  {selectedApp.beneficiary_media?.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {selectedApp.beneficiary_media.map(media => (
                        <div key={media.id} className="relative rounded-2xl overflow-hidden border border-gray-200 shadow-sm group aspect-square bg-gray-100">
                          <img src={media.media_url} alt="Proof" className="w-full h-full object-cover" />
                          <div className="absolute top-0 left-0 right-0 p-2 bg-gradient-to-b from-black/60 to-transparent flex justify-between">
                            <span className="text-white text-[10px] font-bold capitalize flex items-center gap-1">
                              {media.media_type === 'placard' ? 'প্লেকার্ড ছবি' : 'ভাউচার'}
                            </span>
                          </div>
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                            {media.status !== 'accepted' ? (
                              <>
                                <button onClick={() => handleAcceptMedia(media.id)} className="p-3 bg-green-500 text-white rounded-full hover:bg-green-600 shadow-lg"><CheckCircle2 size={24}/></button>
                                <button onClick={() => handleOfficialDeleteMedia(media.id, media.media_url)} className="p-3 bg-red-500 text-white rounded-full hover:bg-red-600 shadow-lg"><Trash2 size={24}/></button>
                              </>
                            ) : (
                              <div className="px-3 py-1.5 bg-green-500 text-white text-xs font-bold rounded-full flex items-center gap-1"><CheckCircle2 size={14}/> গৃহীত</div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    selectedApp.status === 'accepted' && (
                      <div className="h-48 border-2 border-dashed border-gray-200 rounded-2xl flex flex-col items-center justify-center text-gray-400">
                        <ImageIcon size={32} className="mb-2 opacity-50" />
                        <p className="text-sm">স্বেচ্ছাসেবক এখনও কোনো ছবি আপলোড করেনি</p>
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>

            <div className="px-8 py-5 border-t border-gray-100 bg-white shrink-0 flex items-center justify-between">
              <div className="flex items-center gap-3"><span className="text-sm font-semibold text-gray-600">আবেদনের স্ট্যাটাস:</span>{getStatusBadge(selectedApp.status)}</div>
              <div className="flex gap-3">
                <button onClick={() => handleStatusChange(selectedApp.id, 'rejected')} disabled={updatingId === selectedApp.id || selectedApp.status === 'rejected'} className="px-6 py-2 bg-red-50 text-red-700 border border-red-200 rounded-xl font-bold text-sm">Reject</button>
                <button onClick={() => handleStatusChange(selectedApp.id, 'accepted')} disabled={updatingId === selectedApp.id || selectedApp.status === 'accepted'} className="px-8 py-2 bg-green-600 text-white hover:bg-green-700 rounded-xl font-bold text-sm shadow-md transition-colors">Accept করুন</button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------------- */}
      {/* স্বেচ্ছাসেবকের রেটিং মডাল (Rating Modal) */}
      {/* ------------------------------------------------------------------------- */}
      {isRatingModalOpen && activeAssignment && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/70 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in duration-200">
            
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 bg-amber-50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white rounded-full text-amber-500 shadow-sm"><Star size={24} className="fill-amber-500"/></div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">স্বেচ্ছাসেবক মূল্যায়ন</h2>
                  <p className="text-xs text-amber-700 font-medium">প্রজেক্ট: {activeAssignment.projects?.title}</p>
                </div>
              </div>
              <button onClick={() => setIsRatingModalOpen(false)} className="p-2 rounded-full text-gray-400 hover:text-red-500 bg-white shadow-sm transition-colors"><X size={20} /></button>
            </div>

            <div className="p-6 md:p-8">
              {ratingLoading ? (
                <div className="text-center py-10 text-gray-400">ডেটা লোড হচ্ছে...</div>
              ) : (
                <div className="space-y-6">
                  
                  {/* ডাইনামিক রেটিং স্কিমা লুপ */}
                  <div className="space-y-5">
                    {(activeAssignment.projects?.rating_schema || ['যোগাযোগ', 'সময়ানুবর্তিতা', 'আচরণ', 'সঠিক তথ্য সংগ্রহ', 'দায়িত্বশীলতা']).map((criterion, idx) => (
                      <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <span className="text-sm font-bold text-gray-700">{criterion}</span>
                        <div className="flex gap-1.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              onClick={() => handleStarClick(criterion, star)}
                              className={`p-1.5 rounded-lg transition-all ${
                                ratings[criterion] >= star 
                                  ? 'bg-amber-100 text-amber-500 scale-110' 
                                  : 'bg-gray-50 text-gray-300 hover:bg-gray-100'
                              }`}
                            >
                              <Star size={20} className={ratings[criterion] >= star ? 'fill-amber-500' : ''} />
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* মন্তব্য বক্স */}
                  <div>
                    <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-2">
                      <MessageSquare size={16} className="text-indigo-500"/> আপনার মন্তব্য (ঐচ্ছিক)
                    </label>
                    <textarea
                      rows="3"
                      value={ratingComment}
                      onChange={(e) => setRatingComment(e.target.value)}
                      placeholder="স্বেচ্ছাসেবকের কাজ সম্পর্কে সংক্ষেপে লিখুন..."
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                    ></textarea>
                  </div>

                  <button
                    onClick={handleSaveRating}
                    className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold px-6 py-3.5 rounded-xl hover:from-amber-600 hover:to-orange-600 transition-all shadow-md active:scale-[0.98]"
                  >
                    রেটিং সাবমিট করুন
                  </button>

                </div>
              )}
            </div>

          </div>
        </div>
      )}

    </DashboardLayout>
  );
}