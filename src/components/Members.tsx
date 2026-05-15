/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { dbService } from '../services/dbService';
import { Member } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Search, UserPlus, Phone, Trash2, Edit2, Loader2, QrCode, Share2, X, Users } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { QRCodeCanvas } from 'qrcode.react';

export default function Members() {
  const { currentGroup } = useAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showReferral, setShowReferral] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);

  useEffect(() => {
    loadMembers();
  }, [currentGroup]);

  const loadMembers = async () => {
    if (!currentGroup) return;
    setLoading(true);
    try {
      const data = await dbService.getMembers(currentGroup.id);
      setMembers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const inviteText = `Join our Self-Help Group "${currentGroup?.name}" on Mahila-Shakti Unnati! Use invite code: ${currentGroup?.inviteCode}. Let's grow together!`;

  const handleShare = async (platform: 'whatsapp' | 'generic') => {
    if (platform === 'whatsapp') {
      window.open(`https://wa.me/?text=${encodeURIComponent(inviteText)}`);
    } else if (navigator.share && platform === 'generic') {
      try {
        await navigator.share({
          title: 'Mahila-Shakti Unnati Invite',
          text: inviteText,
          url: window.location.origin
        });
      } catch (err) {
        console.log('Share failed', err);
        copyToClipboard();
      }
    } else {
      copyToClipboard();
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(inviteText);
    alert('Invite text copied to clipboard!');
  };

  const filteredMembers = members.filter(m => 
    m.name.toLowerCase().includes(search.toLowerCase()) || 
    m.phone.includes(search)
  );

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!currentGroup) return;
    const formData = new FormData(e.currentTarget);
    const member: Partial<Member> = {
      id: editingMember?.id,
      name: formData.get('name') as string,
      phone: formData.get('phone') as string,
      createdAt: editingMember?.createdAt || Date.now(),
    };
    await dbService.saveMember(currentGroup.id, member);
    await loadMembers();
    setShowForm(false);
    setEditingMember(null);
  };

  const handleDelete = async (id: string) => {
    if (!currentGroup) return;
    if (confirm('Are you sure? This will delete all records for this member.')) {
      await dbService.deleteMember(currentGroup.id, id);
      await loadMembers();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="animate-spin text-indigo-600" size={32} />
      </div>
    );
  }

  return (
    <div className="p-4 bg-slate-50 min-h-screen pb-24 text-slate-800">
      <header className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Group Members</h1>
          <p className="text-slate-500 text-sm italic">{members.length} Active Sisters</p>
        </div>
        <div className="flex gap-2">
            <button 
              onClick={() => setShowReferral(true)}
              className="bg-emerald-50 text-emerald-600 p-3 rounded-full hover:bg-emerald-100 transition-colors"
            >
              <UserPlus size={20} />
            </button>
            <button 
              onClick={() => setShowForm(true)}
              className="bg-indigo-600 text-white p-3 rounded-full shadow-lg hover:bg-indigo-700 transition-colors"
            >
              <Plus size={24} />
            </button>
        </div>
      </header>

      {/* Refer Card */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-indigo-600 rounded-[2rem] p-6 text-white mb-6 shadow-xl relative overflow-hidden"
      >
        <div className="relative z-10">
            <h2 className="text-lg font-bold">Group Referral</h2>
            <p className="text-indigo-200 text-[10px] uppercase font-black tracking-widest mb-4">Empower more sisters to join</p>
            <div className="flex items-center gap-4">
                <div className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-xl border border-white/10">
                    <span className="text-[10px] font-bold text-indigo-200 block">Invite Code</span>
                    <span className="text-xl font-black tracking-widest">{currentGroup?.inviteCode}</span>
                </div>
                <button 
                  onClick={() => setShowReferral(true)}
                  className="bg-white text-indigo-600 px-6 py-3 rounded-2xl font-bold text-xs uppercase tracking-widest shadow-lg active:scale-95 transition-all"
                >
                    Share Code
                </button>
            </div>
        </div>
        <div className="absolute -right-4 -bottom-4 opacity-10 rotate-12">
            <Users size={120} />
        </div>
      </motion.div>

      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input 
          type="text" 
          placeholder="Search by name or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-3xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-sm font-medium shadow-sm"
        />
      </div>

      <div className="space-y-3">
        <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2 mb-2">Member Directory</h2>
        <AnimatePresence>
          {filteredMembers.map((member) => (
            <motion.div
              key={member.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className="bg-white p-4 rounded-3xl border border-slate-100 flex items-center gap-4 shadow-sm"
            >
              <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-indigo-600 shrink-0 capitalize text-lg font-black shadow-inner">
                {member.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-slate-800 truncate">{member.name}</h3>
                <div className="flex items-center text-slate-400 text-xs mt-1 font-medium">
                  <Phone size={10} className="mr-1" />
                  {member.phone}
                </div>
              </div>
              <div className="flex gap-1">
                <button 
                  onClick={() => { setEditingMember(member); setShowForm(true); }}
                  className="p-2 text-slate-300 hover:text-indigo-600 transition-colors"
                >
                  <Edit2 size={16} />
                </button>
                <button 
                  onClick={() => handleDelete(member.id)}
                  className="p-2 text-slate-300 hover:text-rose-600 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        
        {filteredMembers.length === 0 && (
          <div className="text-center py-16 text-slate-400 bg-white rounded-3xl border border-dashed border-slate-200 italic font-medium">
            No sisters found in this group yet.
          </div>
        )}
      </div>

      {/* Referral Modal */}
      <AnimatePresence>
        {showReferral && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[110] flex items-end sm:items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              className="bg-white w-full max-w-md rounded-[3rem] p-8 shadow-2xl relative"
            >
              <button 
                onClick={() => setShowReferral(false)}
                className="absolute right-6 top-6 p-2 bg-slate-50 rounded-full text-slate-300"
              >
                  <X size={20} />
              </button>

              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto mb-4">
                    <QrCode size={32} />
                </div>
                <h2 className="text-2xl font-black text-slate-800 tracking-tight">Refer a Sister</h2>
                <p className="text-slate-500 text-sm italic font-medium">Add members to {currentGroup?.name}</p>
              </div>

              <div className="bg-slate-50 p-6 rounded-[2.5rem] flex flex-col items-center mb-8 border border-slate-100">
                <div className="bg-white p-4 rounded-[2rem] shadow-sm mb-4 border-4 border-indigo-50">
                    <QRCodeCanvas 
                        value={currentGroup?.inviteCode || ''} 
                        size={160}
                        level="H"
                        includeMargin={false}
                    />
                </div>
                <div className="flex flex-col items-center">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Group Invite Code</span>
                    <span className="text-3xl font-black text-indigo-600 tracking-[0.3em]">{currentGroup?.inviteCode}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={() => handleShare('whatsapp')}
                  className="bg-[#25D366] text-white py-4 rounded-3xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-100 active:scale-95 transition-all text-[10px] uppercase tracking-widest"
                >
                    WhatsApp
                </button>
                <button 
                  onClick={() => handleShare('generic')}
                  className="bg-slate-900 text-white py-4 rounded-3xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-slate-200 active:scale-95 transition-all text-[10px] uppercase tracking-widest"
                >
                    <Share2 size={16} /> Share Link
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {showForm && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl"
            >
              <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <UserPlus size={20} />
                </div>
                {editingMember ? 'Edit Profile' : 'New Sister'}
              </h2>
              <form onSubmit={handleSave} className="space-y-5">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Full Name</label>
                  <input 
                    name="name"
                    required
                    defaultValue={editingMember?.name}
                    className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-slate-700"
                    placeholder="Smt. Anita Devi"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Phone Number</label>
                  <input 
                    name="phone"
                    required
                    type="tel"
                    defaultValue={editingMember?.phone}
                    className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-slate-700"
                    placeholder="9988776655"
                  />
                </div>
                <div className="pt-4 flex gap-4">
                  <button 
                    type="button"
                    onClick={() => { setShowForm(false); setEditingMember(null); }}
                    className="flex-1 py-4 text-slate-400 font-bold uppercase tracking-widest text-xs"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-4 bg-indigo-600 text-white rounded-[2rem] font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700 active:scale-95 transition-all text-xs uppercase tracking-widest"
                  >
                    Save Sister
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
