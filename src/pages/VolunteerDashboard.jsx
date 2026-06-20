// src/pages/VolunteerDashboard.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Target, Users, FolderKanban, CheckCircle2, FileText, X, User as UserIcon, Search, Filter, RefreshCcw, Star, MessageSquare } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export default function VolunteerDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [assignments, setAssignments] = useState([]);
  const [ratingsList, setRatingsList] = useState([]);
  const [overallRating, setOverallRating] = useState(0);
  const [stats, setStats] = useState({ totalBeneficiaries: 0, completedProjects: 0 });
  const [loading, setLoading] = useState(true);

  // ফিল্টার স্টেট
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedSupervisor, setSelectedSupervisor] = useState('');
  const [selectedProject, setSelectedProject] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');

  // ধারণা পত্র মডাল স্টেট
  const [isConceptModalOpen, setIsConceptModalOpen] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [conceptNote, setConceptNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // প্রজেক্ট স্পেসিফিক রেটিং দেখার মডাল স্টেট
  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);
  const [selectedRating, setSelectedRating] = useState(null);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const { data: assignmentsData, error: assignError } = await supabase
        .from('assignments')
        .select('*, projects ( title, responsibilities, status )')
        .eq('volunteer_id', user.id)
        .order('created_at', { ascending: false });

      if (assignError) throw assignError;

      const officialIds = [...new Set((assignmentsData || []).map(a => a.official_id))];
      const { data: officialsData } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', officialIds);

      const { data: appsData } = await supabase
        .from('applications')
        .select('project_id')
        .eq('volunteer_id', user.id);

      // রেটিং ডেটা আনা
      const { data: ratingsData } = await supabase
        .from('volunteer_ratings')
        .select('*')
        .eq('volunteer_id', user.id);
        
      setRatingsList(ratingsData || []);

      // ওভারঅল রেটিং হিসাব করা
      if (ratingsData && ratingsData.length > 0) {
        const totalSum = ratingsData.reduce((acc, curr) => acc + Number(curr.average_rating), 0);
        setOverallRating((totalSum / ratingsData.length).toFixed(1));
      } else {
        setOverallRating(0);
      }

      const formattedAssignments = (assignmentsData || []).map(assignment => {
        const supervisor = officialsData?.find(o => o.id === assignment.official_id);
        const submittedCount = (appsData || []).filter(app => app.project_id === assignment.project_id).length;
        
        return {
          ...assignment,
          supervisor_name: supervisor?.full_name || 'অজানা',
          submitted_count: submittedCount,
          year: new Date(assignment.created_at).getFullYear().toString()
        };
      });

      setAssignments(formattedAssignments);

      setStats({
        totalBeneficiaries: appsData?.length || 0,
        completedProjects: formattedAssignments?.filter(a => a.projects?.status === 'completed').length || 0
      });

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchDashboardData();
  }, [user]);

  const handleAcceptProject = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { error } = await supabase.from('assignments').update({
        has_accepted_responsibilities: true,
        concept_note_details: conceptNote,
        concept_note_status: 'pending' 
      }).eq('id', selectedAssignment.id);

      if (error) throw error;
      alert('দায়িত্ব গ্রহণ এবং ধারণা পত্র সফলভাবে সাবমিট হয়েছে!');
      setIsConceptModalOpen(false);
      setConceptNote('');
      fetchDashboardData(); 
    } catch (error) {
      alert('সাবমিট করতে সমস্যা হয়েছে: ' + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openRatingDetails = (assignmentId) => {
    const rating = ratingsList.find(r => r.assignment_id === assignmentId);
    if (rating) {
      setSelectedRating(rating);
      setIsRatingModalOpen(true);
    } else {
      alert('এই প্রজেক্টের জন্য এখনো কোনো রেটিং দেওয়া হয়নি।');
    }
  };

  // ডাইনামিক ফিল্টার অপশনগুলো বের করা
  const uniqueYears = [...new Set(assignments.map(a => a.year))].sort((a, b) => b - a);
  const uniqueSupervisors = [...new Set(assignments.map(a => a.supervisor_name))].sort();
  const uniqueProjects = [...new Set(assignments.map(a => a.projects?.title))].filter(Boolean).sort();
  const uniqueLocations = [...new Set(assignments.map(a => a.location))].sort();

  // ফিল্টার করা ডেটা
  const filteredAssignments = assignments.filter(assignment => {
    const searchString = `${assignment.projects?.title} ${assignment.location} ${assignment.supervisor_name}`.toLowerCase();
    const matchSearch = searchTerm === '' || searchString.includes(searchTerm.toLowerCase());
    const matchYear = selectedYear === '' || assignment.year === selectedYear;
    const matchSupervisor = selectedSupervisor === '' || assignment.supervisor_name === selectedSupervisor;
    const matchProject = selectedProject === '' || assignment.projects?.title === selectedProject;
    const matchLocation = selectedLocation === '' || assignment.location === selectedLocation;

    return matchSearch && matchYear && matchSupervisor && matchProject && matchLocation;
  });

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedYear('');
    setSelectedSupervisor('');
    setSelectedProject('');
    setSelectedLocation('');
  };

  const getStatusBadge = (assignment) => {
    if (!assignment.has_accepted_responsibilities) return <span className="bg-yellow-100 text-yellow-700 text-xs font-bold px-2.5 py-1 rounded-md border border-yellow-200">দায়িত্ব গ্রহণ বাকি</span>;
    if (assignment.concept_note_status === 'pending') return <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2.5 py-1 rounded-md border border-blue-200">ধারণা পত্র অপেক্ষমাণ</span>;
    if (assignment.concept_note_status === 'approved') return <span className="bg-emerald-100 text-emerald-700 text-xs font-bold px-2.5 py-1 rounded-md border border-emerald-200">অনুমোদিত (চলমান)</span>;
    return <span className="bg-red-100 text-red-700 text-xs font-bold px-2.5 py-1 rounded-md border border-red-200">বাতিল</span>;
  };

  return (
    <DashboardLayout title="আমার ড্যাশবোর্ড">
      
      {/* ---------------------------------------------------------------- */}
      {/* টপ স্ট্যাটিস্টিকস কার্ডস (নতুন ওভারঅল রেটিং সহ) */}
      {/* ---------------------------------------------------------------- */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {/* ওভারঅল রেটিং কার্ড (প্রাইমারি ফোকাস) */}
        <div className="col-span-2 lg:col-span-1 bg-gradient-to-br from-amber-500 to-orange-500 p-5 rounded-2xl shadow-lg border border-amber-400 flex flex-col justify-center items-center text-white relative overflow-hidden group">
          <div className="absolute -right-4 -top-4 opacity-20 group-hover:scale-110 transition-transform"><Star size={100}/></div>
          <div className="text-amber-100 mb-1 z-10"><Star size={24} className="fill-amber-100"/></div>
          <div className="text-3xl font-black z-10 flex items-baseline gap-1">
            {overallRating} <span className="text-sm font-medium text-amber-100">/ 5.0</span>
          </div>
          <div className="text-xs font-bold mt-1 z-10 uppercase tracking-wider text-amber-100">ওভারঅল রেটিং</div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-center">
          <div className="text-gray-500 mb-1"><Target size={24} className="text-indigo-500"/></div>
          <div className="text-2xl font-bold text-gray-900">{assignments.length}</div>
          <div className="text-sm text-gray-500 font-medium mt-1">মোট প্রজেক্ট</div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-center">
          <div className="text-gray-500 mb-1"><Users size={24} className="text-emerald-500"/></div>
          <div className="text-2xl font-bold text-gray-900">{stats.totalBeneficiaries}</div>
          <div className="text-sm text-gray-500 font-medium mt-1">উপকারভোগী</div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-center">
          <div className="text-gray-500 mb-1"><FolderKanban size={24} className="text-blue-500"/></div>
          <div className="text-2xl font-bold text-gray-900">{assignments.filter(a => a.has_accepted_responsibilities && a.projects?.status === 'active').length}</div>
          <div className="text-sm text-gray-500 font-medium mt-1">চলমান প্রজেক্ট</div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-center">
          <div className="text-gray-500 mb-1"><CheckCircle2 size={24} className="text-green-500"/></div>
          <div className="text-2xl font-bold text-gray-900">{stats.completedProjects}</div>
          <div className="text-sm text-gray-500 font-medium mt-1">সমাপ্ত প্রজেক্ট</div>
        </div>
      </div>

      <div className="mb-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">আমার এসাইন করা প্রজেক্টসমূহ</h2>
          <p className="text-sm text-gray-500 mt-1">আপনার সমস্ত প্রজেক্টের লিস্ট, অগ্রগতি এবং সুপারভাইজারের তথ্য নিচে দেওয়া হলো।</p>
        </div>
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* ফিল্টার সেকশন */}
      {/* ---------------------------------------------------------------- */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-200 mb-6 animate-in fade-in duration-300">
        <div className="flex items-center gap-2 mb-4 text-gray-700 font-bold text-sm">
          <Filter size={16} className="text-indigo-500"/> ডেটা ফিল্টার করুন
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 xl:grid-cols-6 gap-3">
          <div className="relative md:col-span-2 xl:col-span-2">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search size={16} className="text-gray-400" />
            </div>
            <input
              type="text" placeholder="প্রকল্প, ঠিকানা বা সুপারভাইজার সার্চ করুন..."
              value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-colors"
            />
          </div>

          <select value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)} className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="">সব বছর</option>
            {uniqueYears.map(year => <option key={year} value={year}>{year}</option>)}
          </select>

          <select value={selectedProject} onChange={(e) => setSelectedProject(e.target.value)} className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="">সব প্রকল্প</option>
            {uniqueProjects.map(project => <option key={project} value={project}>{project}</option>)}
          </select>

          <select value={selectedSupervisor} onChange={(e) => setSelectedSupervisor(e.target.value)} className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="">সব সুপারভাইজার</option>
            {uniqueSupervisors.map(sup => <option key={sup} value={sup}>{sup}</option>)}
          </select>

          <div className="flex gap-2 w-full md:col-span-5 xl:col-span-1">
            <select value={selectedLocation} onChange={(e) => setSelectedLocation(e.target.value)} className="flex-1 w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
              <option value="">সব ঠিকানা</option>
              {uniqueLocations.map(loc => <option key={loc} value={loc}>{loc}</option>)}
            </select>
            
            {(searchTerm || selectedYear || selectedProject || selectedSupervisor || selectedLocation) && (
              <button onClick={clearFilters} title="ফিল্টার মুছুন" className="p-2.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-xl border border-red-100 transition-colors shrink-0">
                <RefreshCcw size={18} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* প্রজেক্ট লিস্ট (টেবিল ভিউ) */}
      {/* ---------------------------------------------------------------- */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden animate-in fade-in duration-300">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-gray-50 border-b border-gray-200 font-semibold text-gray-700">
              <tr>
                <th className="px-6 py-4 whitespace-nowrap">প্রকল্পের নাম ও লোকেশন</th>
                <th className="px-6 py-4 whitespace-nowrap text-center">অগ্রগতি</th>
                <th className="px-6 py-4 whitespace-nowrap">সুপারভাইজার</th>
                <th className="px-6 py-4 whitespace-nowrap text-center">রেটিং</th>
                <th className="px-6 py-4 whitespace-nowrap">স্ট্যাটাস</th>
                <th className="px-6 py-4 whitespace-nowrap text-center">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan="6" className="px-6 py-12 text-center text-gray-500">ডেটা লোড হচ্ছে...</td></tr>
              ) : filteredAssignments.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-16 text-center text-gray-500">
                    <FileText className="mx-auto text-gray-300 mb-3" size={40} />
                    <h3 className="font-bold text-gray-700 text-base">কোনো প্রজেক্ট পাওয়া যায়নি</h3>
                    <p className="text-sm mt-1">আপনার ফিল্টার অনুযায়ী কোনো ডেটা নেই।</p>
                  </td>
                </tr>
              ) : (
                filteredAssignments.map((assignment) => {
                  const progressPercentage = Math.min((assignment.submitted_count / assignment.application_limit) * 100, 100);
                  const projectRating = ratingsList.find(r => r.assignment_id === assignment.id);
                  
                  return (
                    <tr key={assignment.id} className="hover:bg-indigo-50/30 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-bold text-gray-900 text-base mb-0.5">{assignment.projects?.title}</div>
                        <div className="text-xs text-gray-500 flex items-center gap-1">
                          লোকেশন: <span className="font-medium text-gray-700">{assignment.location}</span>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-center">
                        <div className="font-bold text-indigo-700 text-base mb-1.5">
                          {assignment.submitted_count} <span className="text-gray-400 font-medium mx-1">/</span> {assignment.application_limit}
                        </div>
                        <div className="w-24 mx-auto bg-gray-100 rounded-full h-1.5 overflow-hidden">
                          <div 
                            className={`h-1.5 rounded-full transition-all duration-500 ${progressPercentage === 100 ? 'bg-green-500' : 'bg-indigo-500'}`}
                            style={{ width: `${progressPercentage}%` }}
                          ></div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600">
                            <UserIcon size={14} />
                          </div>
                          <span className="font-semibold text-gray-800">{assignment.supervisor_name}</span>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-center">
                        {projectRating ? (
                          <button 
                            onClick={() => openRatingDetails(assignment.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg text-xs font-bold hover:bg-amber-100 transition-colors shadow-sm"
                          >
                            <Star size={14} className="fill-amber-500 text-amber-500"/> {projectRating.average_rating} রেটিং দেখুন
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-3 py-1.5 bg-gray-50 text-gray-400 border border-gray-200 rounded-lg text-xs font-medium">
                            রেটিং দেওয়া হয়নি
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(assignment)}
                      </td>

                      <td className="px-6 py-4 text-center">
                        {!assignment.has_accepted_responsibilities ? (
                          <button 
                            onClick={() => { setSelectedAssignment(assignment); setIsConceptModalOpen(true); }}
                            className="bg-indigo-600 text-white px-5 py-2 rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors shadow-sm whitespace-nowrap active:scale-[0.98]"
                          >
                            দায়িত্ব গ্রহণ করুন
                          </button>
                        ) : (
                          <button 
                            disabled={assignment.concept_note_status !== 'approved'}
                            onClick={() => navigate('/volunteer/apply', { state: { assignmentId: assignment.id } })}
                            className={`px-5 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shadow-sm active:scale-[0.98] ${
                              assignment.concept_note_status === 'approved' 
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700' 
                              : 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200'
                            }`}
                          >
                            {assignment.concept_note_status === 'approved' ? 'প্রকল্পে প্রবেশ করুন' : 'অপেক্ষমাণ'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* দায়িত্ব গ্রহণ ও ধারণা পত্র মডাল (Concept Note) */}
      {/* ---------------------------------------------------------------- */}
      {isConceptModalOpen && selectedAssignment && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in duration-200">
            <div className="flex items-center justify-between px-8 py-5 border-b border-gray-100 bg-gray-50/50 shrink-0">
              <div>
                <h2 className="text-xl font-bold text-gray-900">দায়িত্ব গ্রহণ ও ধারণা পত্র</h2>
                <p className="text-sm text-gray-500 mt-0.5">প্রকল্প: {selectedAssignment.projects?.title}</p>
              </div>
              <button onClick={() => setIsConceptModalOpen(false)} className="p-2 rounded-full text-gray-400 hover:text-red-500 bg-white border border-gray-200 shadow-sm"><X size={20} /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
              <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-5">
                <h3 className="text-sm font-bold text-indigo-900 mb-2">প্রকল্পের দায়িত্বসমূহ (Responsibilities):</h3>
                <p className="text-sm text-indigo-800 whitespace-pre-wrap">{selectedAssignment.projects?.responsibilities}</p>
              </div>
              <form id="concept-note-form" onSubmit={handleAcceptProject}>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  ধারণা পত্র (Concept Note) <span className="text-red-500">*</span>
                </label>
                <textarea
                  required rows="6" value={conceptNote} onChange={(e) => setConceptNote(e.target.value)}
                  className="w-full rounded-2xl border border-gray-300 bg-gray-50 px-5 py-4 text-sm outline-none transition-all focus:bg-white focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20"
                  placeholder="আপনার প্রকল্প বাস্তবায়নের বিস্তারিত ঠিকানা ও কেন এই প্রকল্প এই এলাকায় বাস্তবায়ন করতে হবে তা বিস্তারিত লিখুন..."
                ></textarea>
              </form>
            </div>
            
            <div className="px-8 py-5 border-t border-gray-100 bg-white shrink-0 flex justify-end gap-3">
              <button type="button" onClick={() => setIsConceptModalOpen(false)} className="px-6 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-100 border border-gray-200 rounded-xl transition-colors">বাতিল</button>
              <button type="submit" form="concept-note-form" disabled={submitting} className="bg-indigo-600 text-white font-bold px-8 py-2.5 rounded-xl hover:bg-indigo-700 disabled:bg-gray-400 transition-colors shadow-md">
                {submitting ? 'সাবমিট হচ্ছে...' : 'সম্মতি দিন ও সাবমিট করুন'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* প্রজেক্ট স্পেসিফিক রেটিং দেখার মডাল (Rating Detail View) */}
      {/* ---------------------------------------------------------------- */}
      {isRatingModalOpen && selectedRating && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/70 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in duration-200">
            
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 bg-amber-50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white rounded-full text-amber-500 shadow-sm"><Star size={24} className="fill-amber-500"/></div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">অফিসিয়াল মূল্যায়ন</h2>
                  <p className="text-xs text-amber-700 font-medium">আপনার কাজের বিস্তারিত রেটিং</p>
                </div>
              </div>
              <button onClick={() => setIsRatingModalOpen(false)} className="p-2 rounded-full text-gray-400 hover:text-red-500 bg-white shadow-sm transition-colors"><X size={20} /></button>
            </div>

            <div className="p-6 md:p-8">
              <div className="flex flex-col items-center justify-center mb-6">
                <div className="text-4xl font-black text-amber-500 mb-1">{selectedRating.average_rating} <span className="text-lg text-gray-400">/ 5</span></div>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} size={20} className={star <= Math.round(selectedRating.average_rating) ? "fill-amber-500 text-amber-500" : "text-gray-300"} />
                  ))}
                </div>
              </div>

              {/* বিষয়ভিত্তিক রেটিং লিস্ট */}
              <div className="space-y-4 bg-gray-50 p-5 rounded-2xl border border-gray-100">
                {Object.entries(selectedRating.ratings || {}).map(([criterion, score]) => (
                  <div key={criterion} className="flex justify-between items-center text-sm">
                    <span className="font-bold text-gray-700">{criterion}</span>
                    <div className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                         <Star key={star} size={14} className={star <= score ? "fill-amber-500 text-amber-500" : "text-gray-300"} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* অফিসিয়ালের মন্তব্য */}
              {selectedRating.comment && (
                <div className="mt-5">
                  <h4 className="text-xs font-bold text-gray-500 uppercase mb-2 flex items-center gap-1.5"><MessageSquare size={14}/> সুপারভাইজারের মন্তব্য</h4>
                  <p className="text-sm text-gray-800 bg-blue-50/50 p-4 rounded-xl border border-blue-100 italic leading-relaxed">"{selectedRating.comment}"</p>
                </div>
              )}
            </div>

          </div>
        </div>
      )}

    </DashboardLayout>
  );
}