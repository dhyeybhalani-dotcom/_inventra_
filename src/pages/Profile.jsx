import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import { Camera, Edit2, Mail, Phone, Briefcase, Shield, Check, X, User as UserIcon } from 'lucide-react';

const API_BASE = 'http://localhost:5000';

const Profile = () => {
  const [user, setUser] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', phone: '', department: '' });
  
  // Avatar Upload State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');

  const fetchProfile = async () => {
    try {
      const token = sessionStorage.getItem('token');
      const res = await axios.get(`${API_BASE}/api/users/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUser(res.data);
      setEditForm({ 
         name: res.data.name || '', 
         phone: res.data.phone || '', 
         department: res.data.department || '' 
      });
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { fetchProfile(); }, []);

  const handleEditSave = async () => {
    try {
      const token = sessionStorage.getItem('token');
      const res = await axios.put(`${API_BASE}/api/users/me`, editForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUser(res.data);
      setIsEditing(false);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update profile');
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 5 * 1024 * 1024) {
        alert('File size too large (Maximum 5MB)');
        return;
      }
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleAvatarUpload = async () => {
    if (!selectedFile) return;
    try {
      const formData = new FormData();
      formData.append('avatar', selectedFile);

      const token = sessionStorage.getItem('token');
      const res = await axios.post(`${API_BASE}/api/users/upload-avatar`, formData, {
        headers: { 
           Authorization: `Bearer ${token}`,
           'Content-Type': 'multipart/form-data'
        }
      });
      
      setUser(res.data.user);
      setShowUploadModal(false);
      setSelectedFile(null);
      setPreviewUrl('');
      // Force reload to update TopBar
      window.location.reload(); 
    } catch (err) {
      alert(err.response?.data?.error || 'Upload failed');
    }
  };

  if (!user) return <div className="min-h-screen bg-gray-50 dark:bg-[#111827] flex items-center justify-center text-gray-800 dark:text-gray-200">Loading...</div>;

  const displayAvatar = user.profile_picture 
     ? (user.profile_picture.startsWith('http') ? user.profile_picture : `${API_BASE}${user.profile_picture}`)
     : `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=0D8ABC&color=fff&size=200`;

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-[#111827] text-gray-800 dark:text-gray-200 font-sans transition-colors duration-200">
      <Sidebar />
      <main className="flex-1 flex flex-col overflow-hidden">
        <TopBar />
        <div className="flex-1 overflow-y-auto p-8">

          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">My Profile</h2>

            <div className="bg-white dark:bg-[#1F2937] rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden relative transition-colors duration-200">
               {/* Cover Image */}
               <div className="h-32 bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-900 dark:to-indigo-900"></div>

               <div className="px-8 pb-8 relative">
                 {/* Avatar */}
                 <div className="absolute -top-16 left-8">
                   <div className="relative group cursor-pointer" onClick={() => setShowUploadModal(true)}>
                     <img src={displayAvatar} alt="Profile" className="w-32 h-32 rounded-full border-4 border-white dark:border-[#1F2937] object-cover shadow-md bg-white dark:bg-[#1F2937] transition-colors duration-200" />
                     <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Camera className="text-white" size={24} />
                     </div>
                   </div>
                 </div>

                 {/* Top Action Buttons */}
                 <div className="flex justify-end pt-4 gap-3">
                    <button onClick={() => setShowUploadModal(true)} className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-gray-700 dark:text-gray-300 bg-white dark:bg-[#111827] border border-gray-300 dark:border-gray-700 rounded-lg shadow-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                      <Camera size={16} /> Change Picture
                    </button>
                    {!isEditing ? (
                      <button onClick={() => setIsEditing(true)} className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg shadow-sm hover:bg-blue-700 transition-colors">
                        <Edit2 size={16} /> Edit Profile
                      </button>
                    ) : (
                      <div className="flex gap-2">
                        <button onClick={() => setIsEditing(false)} className="px-4 py-2 text-sm font-semibold text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">Cancel</button>
                        <button onClick={handleEditSave} className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors">
                           <Check size={16} /> Save Changes
                        </button>
                      </div>
                    )}
                 </div>

                 {/* Profile Details */}
                 <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                    
                    <div className="space-y-6">
                      <div>
                        <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-1 block">Full Name</label>
                        {isEditing ? (
                          <input type="text" className="w-full px-3 py-2 border border-blue-300 dark:border-blue-600 rounded-lg focus:ring-2 focus:ring-blue-500 font-medium text-gray-900 dark:text-white bg-white dark:bg-[#111827] outline-none" value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} />
                        ) : (
                          <div className="flex items-center gap-3 text-lg font-bold text-gray-900 dark:text-white border-b border-gray-100 dark:border-gray-800 pb-2">
                            <UserIcon className="text-blue-500" size={20} />
                            {user.name}
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-1 block">Email Address</label>
                        <div className="flex items-center gap-3 text-sm font-medium text-gray-700 dark:text-gray-300 border-b border-gray-100 dark:border-gray-800 pb-2">
                          <Mail className="text-gray-400 dark:text-gray-500" size={18} />
                          {user.email} <span className="text-[10px] bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-0.5 rounded ml-2 font-bold uppercase">Verified</span>
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-1 block">Phone Number</label>
                        {isEditing ? (
                          <input type="text" className="w-full px-3 py-2 border border-blue-300 dark:border-blue-600 rounded-lg focus:ring-2 focus:ring-blue-500 font-medium text-gray-900 dark:text-white bg-white dark:bg-[#111827] outline-none" value={editForm.phone} onChange={e => setEditForm({...editForm, phone: e.target.value})} />
                        ) : (
                          <div className="flex items-center gap-3 text-sm font-medium text-gray-700 dark:text-gray-300 border-b border-gray-100 dark:border-gray-800 pb-2">
                            <Phone className="text-gray-400 dark:text-gray-500" size={18} />
                            {user.phone || <em className="text-gray-400 dark:text-gray-600 font-normal">Not provided</em>}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-6 bg-gray-50 dark:bg-[#111827] p-6 rounded-xl border border-gray-100 dark:border-gray-800 transition-colors duration-200">
                      <div>
                        <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-1 block">System Role</label>
                        <div className="flex items-center gap-3 text-sm font-bold text-gray-900 dark:text-white">
                          <Shield className="text-indigo-500 dark:text-indigo-400" size={18} />
                          {user.role}
                        </div>
                      </div>

                      <div className="pt-4 border-t border-gray-200 dark:border-gray-800">
                        <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-1 block">Department</label>
                        {isEditing ? (
                          <input type="text" className="w-full px-3 py-2 border border-blue-300 dark:border-blue-600 rounded-lg focus:ring-2 focus:ring-blue-500 font-medium text-gray-900 dark:text-white bg-white dark:bg-[#1F2937] outline-none" value={editForm.department} onChange={e => setEditForm({...editForm, department: e.target.value})} />
                        ) : (
                          <div className="flex items-center gap-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                            <Briefcase className="text-gray-400 dark:text-gray-500" size={18} />
                            {user.department || <em className="text-gray-400 dark:text-gray-600 font-normal">Not assigned</em>}
                          </div>
                        )}
                      </div>
                      
                      <div className="pt-4 border-t border-gray-200 dark:border-gray-800">
                        <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider block">Member Since</label>
                        <span className="text-sm font-mono text-gray-500 dark:text-gray-400 mt-1 block">{new Date(user.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                 </div>
               </div>
            </div>
          </div>

        </div>
      </main>

      {/* Upload Avatar Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 text-left">
          <div className="bg-white dark:bg-[#1F2937] rounded-2xl shadow-2xl w-full max-w-sm mx-auto overflow-hidden animate-in fade-in zoom-in duration-200 text-center transition-colors">
            
            <div className="p-5 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-gray-50 dark:bg-gray-800/50">
               <h3 className="font-bold text-gray-900 dark:text-white">Change Profile Picture</h3>
               <button onClick={() => { setShowUploadModal(false); setPreviewUrl(''); setSelectedFile(null); }} className="p-1 rounded-lg text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"><X size={18} /></button>
            </div>

            <div className="p-6">
               <div className="w-32 h-32 mx-auto rounded-full border-4 border-blue-50 dark:border-blue-900/30 overflow-hidden bg-gray-100 dark:bg-[#111827] mb-4 shadow-inner">
                  <img src={previewUrl || displayAvatar} alt="Preview" className="w-full h-full object-cover" />
               </div>

               <div className="relative">
                 <input type="file" id="avatar-upload" className="hidden" accept=".jpg,.jpeg,.png" onChange={handleFileChange} />
                 <label htmlFor="avatar-upload" className="flex items-center justify-center gap-2 w-full py-2.5 px-4 bg-gray-50 dark:bg-[#111827] hover:bg-gray-100 dark:hover:bg-gray-800 border-2 border-dashed border-gray-300 dark:border-gray-600 hover:border-blue-400 dark:hover:border-blue-500 text-gray-700 dark:text-gray-300 font-medium rounded-xl cursor-pointer transition-colors">
                    <Camera size={18} className="text-blue-500 dark:text-blue-400" />
                    {selectedFile ? selectedFile.name : 'Select Image (Max 5MB)'}
                 </label>
               </div>
            </div>

            <div className="p-4 bg-gray-50 dark:bg-gray-800/30 border-t border-gray-100 dark:border-gray-800 flex gap-3">
               <button onClick={() => { setShowUploadModal(false); setPreviewUrl(''); setSelectedFile(null); }} className="flex-1 py-2 font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors">Cancel</button>
               <button onClick={handleAvatarUpload} disabled={!selectedFile} className="flex-1 py-2 font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 dark:disabled:bg-blue-900 disabled:text-white/50 disabled:cursor-not-allowed rounded-lg transition-colors shadow-md">
                 Upload & Save
               </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
