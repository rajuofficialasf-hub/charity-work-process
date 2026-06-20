// src/components/projects/CreateProjectModal.jsx
import { useState } from 'react';
import { X, LayoutTemplate, Plus, Trash2, Star } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function CreateProjectModal({ isOpen, onClose, onProjectCreated }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [responsibilities, setResponsibilities] = useState('');
  const [projectType, setProjectType] = useState('humanitarian');
  const [loading, setLoading] = useState(false);

  // নতুন স্টেট: ডাইনামিক রেটিং বিষয়ের তালিকা (ডিফল্ট ৫টি বিষয়)
  const [ratingCriteria, setRatingCriteria] = useState([
    'যোগাযোগ', 'সময়ানুবর্তিতা', 'আচরণ', 'সঠিক তথ্য সংগ্রহ', 'দায়িত্বশীলতা'
  ]);
  const [newCriterion, setNewCriterion] = useState('');

  // ডাইনামিক ফর্মের জন্য ডিফল্ট কিছু সম্ভাব্য ফিল্ড
  const [formFields] = useState([
    { id: 'beneficiary_name', label: 'উপকারভোগীর নাম', type: 'text', required: true },
    { id: 'phone', label: 'মোবাইল নাম্বার', type: 'text', required: true },
    { id: 'nid', label: 'এনআইডি / জন্ম নিবন্ধন নম্বর', type: 'text', required: false },
    { id: 'address', label: 'বিস্তারিত ঠিকানা', type: 'textarea', required: true },
    { id: 'family_members', label: 'পরিবারের সদস্য সংখ্যা', type: 'number', required: false },
  ]);

  if (!isOpen) return null;

  // নতুন রেটিংয়ের বিষয় তালিকায় যোগ করা
  const handleAddCriterion = () => {
    if (!newCriterion.trim()) return;
    if (ratingCriteria.includes(newCriterion.trim())) {
      alert('এই বিষয়টি ইতোমধ্যে তালিকায় আছে!');
      return;
    }
    setRatingCriteria([...ratingCriteria, newCriterion.trim()]);
    setNewCriterion('');
  };

  // তালিকা থেকে রেটিংয়ের বিষয় মুছে ফেলা
  const handleRemoveCriterion = (index) => {
    if (ratingCriteria.length <= 1) {
      alert('কমপক্ষে একটি রেটিংয়ের বিষয় থাকতে হবে!');
      return;
    }
    setRatingCriteria(ratingCriteria.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.from('projects').insert([
        {
          title,
          description,
          responsibilities,
          project_type: projectType,
          form_schema: formFields, 
          rating_schema: ratingCriteria, // ডাটাবেসে ডাইনামিক রেটিং লিস্ট পাঠানো হচ্ছে
          status: 'active'
        }
      ]);

      if (error) throw error;

      setTitle('');
      setDescription('');
      setResponsibilities('');
      setProjectType('humanitarian');
      setRatingCriteria(['যোগাযোগ', 'সময়ানুবর্তিতা', 'আচরণ', 'সঠিক তথ্য সংগ্রহ', 'দায়িত্বশীলতা']);
      onProjectCreated(); 
      onClose();
    } catch (error) {
      alert('প্রজেক্ট তৈরি করতে সমস্যা হয়েছে: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/50 backdrop-blur-sm p-4 sm:p-6">
      <div 
        className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200"
        style={{ maxHeight: 'calc(100vh - 40px)' }}
      >
        
        {/* মডাল হেডার */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-white z-10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
              <LayoutTemplate size={20} />
            </div>
            <h2 className="text-xl font-bold text-gray-900">নতুন প্রকল্প তৈরি করুন</h2>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* মডাল বডি (স্ক্রোলযোগ্য) */}
        <div className="flex-1 overflow-y-auto p-6">
          <form id="project-form" onSubmit={handleSubmit} className="space-y-5">
            
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">প্রকল্পের নাম <span className="text-red-500">*</span></label>
              <input
                type="text" required value={title} onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none transition-all focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20"
                placeholder="যেমন: শীতবস্ত্র বিতরণ প্রকল্প ২০২৬"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">প্রকল্পের ধরন <span className="text-red-500">*</span></label>
              <select
                value={projectType}
                onChange={(e) => setProjectType(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none transition-all focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20"
              >
                <option value="humanitarian">১. হিউম্যানিটেরিয়াল প্রকল্প (শীতবস্ত্র, ইফতার ইত্যাদি)</option>
                <option value="self_reliance">২. স্বাবলম্বী প্রকল্প</option>
                <option value="housing">৩. ঘর নির্মাণ প্রকল্প (টিনের ঘর, সেমি-পাকা ঘর)</option>
              </select>
            </div>

            {/* ------------------------------------------------------------------------- */}
            {/* নতুন সেকশন: রেটিংয়ের বিষয়সমূহ নির্ধারণ (Dynamic Rating Setup) */}
            {/* ------------------------------------------------------------------------- */}
            <div className="bg-amber-50/60 p-5 rounded-xl border border-amber-200/60">
              <h3 className="text-sm font-bold text-amber-900 mb-1 flex items-center gap-1.5">
                <Star size={16} className="text-amber-500 fill-amber-500"/> মূল্যায়ন রেটিং ক্রাইটেরিয়া নির্ধারণ
              </h3>
              <p className="text-xs text-amber-700/80 mb-4">এই প্রকল্পের শেষে কর্মীরা (Officials) এই বিষয়গুলোর উপর স্বেচ্ছাসেবককে রেটিং দেবেন।</p>
              
              {/* নতুন বিষয় যুক্ত করার ইনপুট */}
              <div className="flex gap-2 mb-4">
                <input
                  type="text" value={newCriterion} onChange={(e) => setNewCriterion(e.target.value)}
                  placeholder="নতুন কোনো মূল্যায়নের বিষয় লিখুন (যেমন: লজিস্টিকস ব্যবস্থাপনা)"
                  className="flex-1 rounded-xl border border-gray-300 bg-white px-4 py-2 text-xs outline-none focus:border-indigo-600"
                />
                <button
                  type="button" onClick={handleAddCriterion}
                  className="bg-amber-500 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-amber-600 transition-colors flex items-center gap-1 shrink-0"
                >
                  <Plus size={14}/> যোগ করুন
                </button>
              </div>

              {/* বর্তমান বিষয়গুলোর ট্যাগ লিস্ট */}
              <div className="flex flex-wrap gap-2">
                {ratingCriteria.map((criterion, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 bg-white border border-amber-200/80 px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-800 shadow-sm">
                    <span>{criterion}</span>
                    <button 
                      type="button" onClick={() => handleRemoveCriterion(idx)}
                      className="text-gray-400 hover:text-red-500 transition-colors"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">প্রকল্পের বিবরণ</label>
              <textarea
                rows="2" value={description} onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none transition-all focus:border-indigo-600"
                placeholder="প্রকল্পের উদ্দেশ্য লিখুন..."
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">স্বেচ্ছাসেবকদের দায়িত্বসমূহ <span className="text-red-500">*</span></label>
              <textarea
                rows="2" required value={responsibilities} onChange={(e) => setResponsibilities(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none transition-all focus:border-indigo-600"
                placeholder="১. সঠিক তথ্য যাচাই করা। ২. বিল ভাউচার আপলোড করা..."
              />
            </div>

            {/* ডাইনামিক ফর্ম স্কিমা প্রিভিউ */}
            <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100/50">
              <h3 className="text-sm font-bold text-indigo-900 mb-1">আবেদন ফর্মের ডাইনামিক ফিল্ডসমূহ:</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                {formFields.map((field, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-indigo-50 text-xs text-gray-700 shadow-sm">
                    <span className="font-medium">{field.label}</span>
                    {field.required && <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>}
                  </div>
                ))}
              </div>
            </div>

          </form>
        </div>

        {/* মডাল ফুটার */}
        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 shrink-0">
          <div className="flex justify-end gap-3">
            <button
              type="button" onClick={onClose}
              className="px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
            >
              বাতিল করুন
            </button>
            <button
              type="submit" form="project-form" disabled={loading}
              className="bg-indigo-600 text-white font-semibold px-6 py-2.5 rounded-xl hover:bg-indigo-700 transition-all disabled:bg-indigo-400 flex items-center justify-center min-w-[140px]"
            >
              {loading ? 'তৈরি হচ্ছে...' : 'প্রকল্প তৈরি করুন'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}