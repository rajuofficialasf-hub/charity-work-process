// src/pages/super-admin/Projects.jsx
import { useState, useEffect } from 'react';
import { Plus, FolderKanban, X, LayoutTemplate, Loader2 } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import ProjectCard from '../../components/projects/ProjectCard';
import CreateProjectModal from '../../components/projects/CreateProjectModal';
import { supabase } from '../../lib/supabase';

export default function SuperAdminProjects() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  // এডিট বা সংশোধন করার জন্য প্রয়োজনীয় স্টেটস
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editResponsibilities, setEditResponsibilities] = useState('');
  const [editProjectType, setEditProjectType] = useState('humanitarian');
  const [editStatus, setEditStatus] = useState('active');
  const [editLoading, setEditLoading] = useState(false);

  // ডাটাবেস থেকে প্রজেক্ট লিস্ট নিয়ে আসা
  const fetchProjects = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProjects(data || []);
    } catch (error) {
      console.error('Error fetching projects:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  // ১. প্রজেক্ট ডিলিট করার লজিক
  const handleDeleteProject = async (projectId, projectTitle) => {
    const confirmDelete = window.confirm(
      `আপনি কি নিশ্চিতভাবে "${projectTitle}" প্রকল্পটি ডিলিট করতে চান?\nসতর্কতা: এই প্রকল্পের অধীনস্থ সকল ভলান্টিয়ার অ্যাসাইনমেন্ট এবং উপকারভোগীদের আবেদন চিরতরে মুছে যাবে!`
    );
    
    if (!confirmDelete) return;

    try {
      const { error } = await supabase
        .from('projects')
        .delete()
        .eq('id', projectId);

      if (error) throw error;
      
      alert('প্রকল্পটি সফলভাবে মুছে ফেলা হয়েছে!');
      fetchProjects(); 
    } catch (error) {
      alert('প্রকল্প ডিলিট করতে সমস্যা হয়েছে: ' + error.message);
    }
  };

  // ২. প্রজেক্ট এডিট মডাল ওপেন করার লজিক
  const openEditModal = (project) => {
    setSelectedProject(project);
    setEditTitle(project.title);
    setEditDescription(project.description || '');
    setEditResponsibilities(project.responsibilities || '');
    setEditProjectType(project.project_type || 'humanitarian');
    setEditStatus(project.status || 'active');
    setIsEditOpen(true);
  };

  // ৩. প্রজেক্ট আপডেট সাবমিট করার লজিক
  const handleUpdateProject = async (e) => {
    e.preventDefault();
    setEditLoading(true);

    try {
      const { error } = await supabase
        .from('projects')
        .update({
          title: editTitle,
          description: editDescription,
          responsibilities: editResponsibilities,
          project_type: editProjectType,
          status: editStatus
        })
        .eq('id', selectedProject.id);

      if (error) throw error;

      alert('প্রকল্পের তথ্য সফলভাবে আপডেট করা হয়েছে!');
      setIsEditOpen(false);
      fetchProjects(); 
    } catch (error) {
      alert('আপডেট করতে সমস্যা হয়েছে: ' + error.message);
    } finally {
      setEditLoading(false);
    }
  };

  return (
    <DashboardLayout title="প্রজেক্ট經理">
      
      {/* টপ সেকশন ও বাটন */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-bold text-gray-900">সকল প্রকল্পসমূহ</h2>
          <p className="text-sm text-gray-500">নতুন প্রকল্প তৈরি করুন এবং চলমান কাজের তালিকা দেখুন।</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 bg-indigo-600 text-white font-medium px-4 py-2.5 rounded-lg hover:bg-indigo-700 transition-colors w-full sm:w-auto"
        >
          <Plus size={18} />
          <span>নতুন প্রজেক্ট তৈরি করুন</span>
        </button>
      </div>

      {/* প্রজেক্ট লিস্ট বা লোডিং স্টেট */}
      {loading ? (
        <div className="text-center py-12 text-gray-500">প্রজেক্ট লোড হচ্ছে...</div>
      ) : projects.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-gray-300 p-12 text-center">
          <FolderKanban className="mx-auto text-gray-400 mb-3" size={40} />
          <h3 className="text-sm font-bold text-gray-700">কোনো প্রজেক্ট পাওয়া যায়নি</h3>
          <p className="text-xs text-gray-500 mt-1">শুরু করতে উপরের বাটনে ক্লিক করে প্রথম প্রজেক্টটি তৈরি করুন।</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((project) => (
            <ProjectCard 
              key={project.id} 
              project={project} 
              onEdit={openEditModal}
              onDelete={handleDeleteProject}
            />
          ))}
        </div>
      )}

      {/* প্রজেক্ট তৈরির মডাল কম্পোনেন্ট */}
      <CreateProjectModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onProjectCreated={fetchProjects}
      />

      {/* প্রকল্প সম্পাদনা করার মডাল (Edit Modal) */}
      {isEditOpen && selectedProject && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/50 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in duration-200 max-h-[90vh]">
            
            {/* মডাল হেডার */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-white shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600"><LayoutTemplate size={20} /></div>
                <h2 className="text-xl font-bold text-gray-900">প্রকল্পের তথ্য সংশোধন করুন</h2>
              </div>
              <button onClick={() => setIsEditOpen(false)} className="p-2 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"><X size={20} /></button>
            </div>

            {/* বডি ফর্ম */}
            <div className="flex-1 overflow-y-auto p-6">
              <form id="edit-project-form" onSubmit={handleUpdateProject} className="space-y-5">
                
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">প্রকল্পের নাম <span className="text-red-500">*</span></label>
                  <input
                    type="text" required value={editTitle} onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">প্রকল্পের ধরন <span className="text-red-500">*</span></label>
                  <select
                    value={editProjectType} onChange={(e) => setEditProjectType(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20"
                  >
                    <option value="humanitarian">১. হিউম্যানিটেরিয়াল প্রকল্প (শীতবস্ত্র, ইফতার ইত্যাদি)</option>
                    <option value="self_reliance">২. স্বাবলম্বী প্রকল্প</option>
                    <option value="housing">৩. ঘর নির্মাণ প্রকল্প (টিনের ঘর, সেমি-পাকা ঘর)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">প্রকল্পের অবস্থা (Status) <span className="text-red-500">*</span></label>
                  <select
                    value={editStatus} onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20"
                  >
                    <option value="active">চলমান (Active)</option>
                    <option value="completed">সমাপ্ত (Completed)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">প্রকল্পের বিবরণ</label>
                  <textarea
                    rows="3" value={editDescription} onChange={(e) => setEditDescription(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">স্বেচ্ছাসেবকদের দায়িত্বসমূহ <span className="text-red-500">*</span></label>
                  <textarea
                    rows="4" required value={editResponsibilities} onChange={(e) => setEditResponsibilities(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20"
                  />
                </div>

              </form>
            </div>

            {/* ফুটার বাটন */}
            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 shrink-0 flex justify-end gap-3">
              <button type="button" onClick={() => setIsEditOpen(false)} className="px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-xl">বাতিল</button>
              <button
                type="submit" form="edit-project-form" disabled={editLoading}
                className="bg-indigo-600 text-white font-semibold px-6 py-2.5 rounded-xl hover:bg-indigo-700 flex items-center justify-center min-w-[140px]"
              >
                {editLoading ? <Loader2 className="animate-spin" size={18}/> : 'আপডেট করুন'}
              </button>
            </div>

          </div>
        </div>
      )}

    </DashboardLayout>
  );
}