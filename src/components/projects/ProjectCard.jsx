// src/components/projects/ProjectCard.jsx
import { Calendar, CheckCircle2, Tag, Edit3, Trash2 } from 'lucide-react';

export default function ProjectCard({ project, onEdit, onDelete }) {
  
  // প্রজেক্টের ধরন অনুযায়ী লেবেল সেট করা
  const getProjectTypeLabel = (type) => {
    switch (type) {
      case 'self_reliance': return 'স্বাবলম্বী প্রকল্প';
      case 'housing': return 'ঘর নির্মাণ প্রকল্প';
      default: return 'হিউম্যানিটেরিয়াল প্রকল্প';
    }
  };

  // প্রজেক্টের ধরন অনুযায়ী আলাদা রঙ সেট করা
  const getProjectTypeStyles = (type) => {
    switch (type) {
      case 'self_reliance': return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'housing': return 'bg-blue-50 text-blue-700 border-blue-200';
      default: return 'bg-amber-50 text-amber-700 border-amber-200';
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition-shadow flex flex-col h-full relative group">
      
      {/* ---------------------------------------------------- */}
      {/* এডিট এবং ডিলিট বাটন (মাউস হোভার করলে দেখাবে) */}
      {/* ---------------------------------------------------- */}
      {(onEdit || onDelete) && (
        <div className="absolute top-4 right-4 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity z-10 bg-white/80 backdrop-blur-sm p-1 rounded-lg">
          {onEdit && (
            <button 
              onClick={() => onEdit(project)} 
              className="p-1.5 bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white rounded-md transition-colors shadow-sm"
              title="এডিট করুন"
            >
              <Edit3 size={16} />
            </button>
          )}
          {onDelete && (
            <button 
              onClick={() => onDelete(project.id, project.title)} 
              className="p-1.5 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white rounded-md transition-colors shadow-sm"
              title="ডিলিট করুন"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      )}

      <div className="flex items-start justify-between mb-2 gap-4 pr-16">
        <h3 className="text-lg font-bold text-gray-900 line-clamp-1">{project.title}</h3>
      </div>
      
      {/* প্রজেক্ট টাইপ ও স্ট্যাটাস ব্যাজ */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
          project.status === 'active' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-gray-50 text-gray-500 border border-gray-200'
        }`}>
          <CheckCircle2 size={12} />
          {project.status === 'active' ? 'চলমান' : 'সমাপ্ত'}
        </span>

        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${getProjectTypeStyles(project.project_type)}`}>
          <Tag size={12}/> {getProjectTypeLabel(project.project_type)}
        </span>
      </div>
      
      <p className="text-sm text-gray-600 line-clamp-2 mb-4 flex-1">
        {project.description || 'কোনো বিবরণ দেওয়া হয়নি।'}
      </p>
      
      <div className="border-t border-gray-100 pt-4 flex items-center justify-between text-xs text-gray-500 mt-auto">
        <div className="flex items-center gap-1 font-medium">
          <Calendar size={14} />
          <span>{new Date(project.created_at).toLocaleDateString('bn-BD')}</span>
        </div>
        <button className="font-bold text-indigo-600 hover:text-indigo-800 transition-colors">
          বিস্তারিত দেখুন →
        </button>
      </div>

    </div>
  );
}