// src/pages/volunteer/BeneficiaryDetails.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Image as ImageIcon, Receipt, Plus, ArrowLeft, Loader2, Trash2, CheckCircle2, ShieldAlert, FileText } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { supabase } from '../../lib/supabase';

export default function BeneficiaryDetails() {
  const { id } = useParams(); 
  const navigate = useNavigate();
  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploadingType, setUploadingType] = useState(null);

  useEffect(() => {
    fetchApplicationDetails();
  }, [id]);

  const fetchApplicationDetails = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('applications')
        .select('*, projects(title), beneficiary_media(*)')
        .eq('id', id)
        .single();
      if (error) throw error;
      setApp(data);
    } catch (error) {
      console.error('Error fetching details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMultiUpload = async (event, type) => {
    const files = Array.from(event.target.files);
    if (files.length === 0) return;
    setUploadingType(type);

    try {
      const uploadPromises = files.map(async (file) => {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;

        const { error: uploadError } = await supabase.storage.from('field_media').upload(fileName, file);
        if (uploadError) throw new Error('স্টোরেজ এরর: ' + uploadError.message);

        const { data: publicUrlData } = supabase.storage.from('field_media').getPublicUrl(fileName);
        
        const { error: dbError } = await supabase.from('beneficiary_media').insert([
          { application_id: id, media_url: publicUrlData.publicUrl, media_type: type, status: 'pending' }
        ]);
        
        if (dbError) throw new Error('ডাটাবেস এরর: ' + dbError.message);
        return true;
      });

      await Promise.all(uploadPromises);
      fetchApplicationDetails();
    } catch (error) {
      alert(error.message);
    } finally {
      setUploadingType(null);
    }
  };

  const handleDeleteMedia = async (mediaId, mediaUrl, mediaStatus) => {
    if (mediaStatus === 'accepted') {
      alert('এই ছবিটি ইতিমধ্যে অফিসিয়াল কর্মী কর্তৃক গৃহীত হয়েছে। আপনি এটি আর ডিলিট করতে পারবেন না!');
      return;
    }
    if (!confirm('আপনি কি নিশ্চিতভাবে এই ছবিটি ডিলিট করতে চান?')) return;

    try {
      const fileName = mediaUrl.split('/').pop();
      await supabase.storage.from('field_media').remove([fileName]);
      await supabase.from('beneficiary_media').delete().eq('id', mediaId);
      fetchApplicationDetails();
    } catch (error) {
      alert('ডিলিট করতে সমস্যা হয়েছে: ' + error.message);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="বিস্তারিত লোড হচ্ছে...">
        <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin text-indigo-500" size={32} /></div>
      </DashboardLayout>
    );
  }

  const placardPhotos = app?.beneficiary_media?.filter(m => m.media_type === 'placard') || [];
  const voucherPhotos = app?.beneficiary_media?.filter(m => m.media_type === 'voucher') || [];

  return (
    <DashboardLayout title="আবেদনের বিস্তারিত ও মিডিয়া">
      <div className="max-w-4xl mx-auto animate-in fade-in duration-300 pb-10">
        
        {/* টপবার / ব্যাক বাটন */}
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-600 hover:text-indigo-600 font-semibold bg-white px-5 py-2.5 rounded-xl shadow-sm border border-gray-200 transition-colors">
            <ArrowLeft size={18} /> ফিরে যান
          </button>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-white border border-gray-200 shadow-sm">
            স্ট্যাটাস: {app.status === 'accepted' ? <span className="text-green-600 flex items-center gap-1"><CheckCircle2 size={16}/> অনুমোদিত</span> : <span className="text-blue-600 flex items-center gap-1"><Loader2 size={16} className="animate-spin"/> অপেক্ষমাণ</span>}
          </div>
        </div>

        {/* -------------------------------------------------------- */}
        {/* সেকশন ১: ফর্ম স্টাইলে আবেদনের বিস্তারিত তথ্য */}
        {/* -------------------------------------------------------- */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 md:p-8 mb-8">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
            <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600"><FileText size={24} /></div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">উপকারভোগীর তথ্য</h2>
              <p className="text-sm text-gray-500 mt-0.5">প্রকল্প: {app.projects?.title}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* উপকারভোগীর নাম (ডিফল্ট ফিল্ড) */}
            <div className="bg-gray-50 border border-gray-200 rounded-2xl px-5 py-3">
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">উপকারভোগীর নাম</label>
              <div className="text-sm font-bold text-gray-900">{app.beneficiary_name}</div>
            </div>

            {/* ডাইনামিক ফর্মের বাকি ফিল্ডগুলো */}
            {Object.entries(app.form_data || {}).map(([key, value], index) => {
              // যদি টেক্সট অনেক বড় হয়, তবে সেটি পুরো লাইন (col-span-2) জুড়ে দেখাবে
              const isLongText = value && value.length > 50;
              return (
                <div key={index} className={`bg-gray-50 border border-gray-200 rounded-2xl px-5 py-3 ${isLongText ? 'md:col-span-2' : ''}`}>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">{key.replace(/_/g, ' ')}</label>
                  <div className="text-sm font-semibold text-gray-900 whitespace-pre-wrap leading-relaxed">{value || '-'}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* -------------------------------------------------------- */}
        {/* সেকশন ২: ছবির অপশন (সবার শেষে) */}
        {/* -------------------------------------------------------- */}
        <div className="space-y-8">
          {/* আবেদন পেন্ডিং থাকলে আপলোড লক মেসেজ দেখাবে */}
          {app?.status !== 'accepted' ? (
            <div className="bg-amber-50 border border-amber-200 rounded-3xl p-8 text-center flex flex-col items-center justify-center">
              <ShieldAlert size={48} className="text-amber-400 mb-4" />
              <h3 className="text-lg font-bold text-amber-900 mb-2">আবেদনটি অনুমোদনের অপেক্ষায় আছে</h3>
              <p className="text-sm text-amber-700 max-w-md mx-auto">অফিসিয়াল কর্মী এই আবেদনটি যাচাই করে 'Accept' করার পর, আপনি নিচে ছবি ও বিল-ভাউচার আপলোড করার সুযোগ পাবেন।</p>
            </div>
          ) : (
            // আবেদন Accept হলে আপলোড সেকশন খুলবে
            <>
              {/* প্লেকার্ড সহ ছবি */}
              <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-100">
                <div className="mb-6 pb-4 border-b border-gray-100">
                  <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2 mb-1"><ImageIcon size={22} className="text-blue-500"/> প্লেকার্ড সহ উপকারভোগীর ছবি</h3>
                  <p className="text-sm text-gray-500">মালামাল বা চেক প্রদানের সময় প্লেকার্ড সহ ছবি আপলোড করুন</p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
                  {placardPhotos.map(media => (
                    <div key={media.id} className="relative group rounded-2xl overflow-hidden border border-gray-200 aspect-square shadow-sm bg-gray-50">
                      <img src={media.media_url} alt="Placard" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      
                      {media.status === 'accepted' && (
                        <div className="absolute top-2 left-2 bg-green-500 text-white text-[10px] font-bold px-2 py-1 rounded-lg flex items-center gap-1 shadow-sm">
                          <CheckCircle2 size={12}/> গৃহীত
                        </div>
                      )}

                      {media.status !== 'accepted' && (
                        <button onClick={() => handleDeleteMedia(media.id, media.media_url, media.status)} className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-xl shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 hover:scale-110">
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                  
                  <label className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl aspect-square cursor-pointer transition-all ${uploadingType === 'placard' ? 'border-gray-300 bg-gray-50' : 'border-blue-300 bg-blue-50/30 hover:bg-blue-50'}`}>
                    {uploadingType === 'placard' ? <Loader2 className="animate-spin text-blue-500" size={28} /> : (
                      <><input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleMultiUpload(e, 'placard')} /><div className="p-3 bg-white rounded-full shadow-sm mb-3 text-blue-500"><Plus size={24} /></div><span className="text-sm font-bold text-blue-600">ছবি যুক্ত করুন</span></>
                    )}
                  </label>
                </div>
              </div>

              {/* বিল ও ভাউচার */}
              <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-100">
                <div className="mb-6 pb-4 border-b border-gray-100">
                  <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2 mb-1"><Receipt size={22} className="text-emerald-500"/> বিল ও ভাউচার</h3>
                  <p className="text-sm text-gray-500">এই প্রজেক্টের খরচের সকল ক্যাশমেমো বা ভাউচারের ছবি দিন</p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
                  {voucherPhotos.map(media => (
                    <div key={media.id} className="relative group rounded-2xl overflow-hidden border border-gray-200 aspect-square shadow-sm bg-gray-50">
                      <img src={media.media_url} alt="Voucher" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      
                      {media.status === 'accepted' && (
                        <div className="absolute top-2 left-2 bg-green-500 text-white text-[10px] font-bold px-2 py-1 rounded-lg flex items-center gap-1 shadow-sm">
                          <CheckCircle2 size={12}/> গৃহীত
                        </div>
                      )}

                      {media.status !== 'accepted' && (
                        <button onClick={() => handleDeleteMedia(media.id, media.media_url, media.status)} className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-xl shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 hover:scale-110">
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                  
                  <label className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl aspect-square cursor-pointer transition-all ${uploadingType === 'voucher' ? 'border-gray-300 bg-gray-50' : 'border-emerald-300 bg-emerald-50/30 hover:bg-emerald-50'}`}>
                    {uploadingType === 'voucher' ? <Loader2 className="animate-spin text-emerald-500" size={28} /> : (
                      <><input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleMultiUpload(e, 'voucher')} /><div className="p-3 bg-white rounded-full shadow-sm mb-3 text-emerald-500"><Plus size={24} /></div><span className="text-sm font-bold text-emerald-600">ভাউচার যুক্ত করুন</span></>
                    )}
                  </label>
                </div>
              </div>
            </>
          )}
        </div>

      </div>
    </DashboardLayout>
  );
}