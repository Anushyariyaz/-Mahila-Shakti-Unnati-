/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { db, auth } from '../lib/firebase';
import { collection, doc, setDoc, query, where, getDocs, updateDoc } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { motion } from 'motion/react';
import { Plus, Users, ArrowRight, LogOut, Sparkles } from 'lucide-react';
import { Group } from '../types';

export default function GroupSelect() {
  const { user } = useAuth();
  const [groupName, setGroupName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const generateInviteCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim() || !user) return;
    setLoading(true);
    try {
      const groupId = crypto.randomUUID();
      const code = generateInviteCode();
      const newGroup: Group = {
        id: groupId,
        name: groupName,
        adminId: user.uid,
        inviteCode: code,
        createdAt: Date.now(),
      };

      await setDoc(doc(db, 'groups', groupId), newGroup);
      await setDoc(doc(db, 'groups', groupId, 'collaborators', user.uid), {
        role: 'admin',
        joinedAt: Date.now(),
      });
      await updateDoc(doc(db, 'users', user.uid), {
        groupId: groupId,
        role: 'admin'
      });
      
      // Reload page to pick up context changes
      window.location.reload();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinGroup = async () => {
    if (!inviteCode.trim() || !user) return;
    setLoading(true);
    try {
      const q = query(collection(db, 'groups'), where('inviteCode', '==', inviteCode.trim().toUpperCase()));
      const snap = await getDocs(q);
      
      if (snap.empty) {
        throw new Error('Invalid invite code');
      }

      const groupDoc = snap.docs[0];
      const groupData = groupDoc.data() as Group;

      await setDoc(doc(db, 'groups', groupData.id, 'collaborators', user.uid), {
        role: 'member',
        joinedAt: Date.now(),
      });
      await updateDoc(doc(db, 'users', user.uid), {
        groupId: groupData.id,
        role: 'member'
      });

      window.location.reload();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 flex flex-col items-center justify-center">
      <header className="fixed top-0 left-0 right-0 p-6 flex justify-between items-center">
          <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
                  <Plus size={18} />
              </div>
              <span className="font-bold text-slate-800">New Group</span>
          </div>
          <button 
            onClick={() => auth.signOut()}
            className="text-slate-400 hover:text-slate-600 p-2"
          >
              <LogOut size={20} />
          </button>
      </header>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md space-y-6"
      >
        <div className="text-center mb-10">
            <h1 className="text-3xl font-black text-slate-800 mb-3 tracking-tight">Mahila-Shakti Unnati</h1>
            <p className="text-slate-500 font-medium italic">Join a group or start your own journey</p>
        </div>

        {/* Create Group Box */}
        <div className="bg-white p-8 rounded-[2.5rem] shadow-xl shadow-indigo-100/30 border border-slate-50">
            <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Sparkles size={20} />
                </div>
                <h2 className="text-xl font-bold text-slate-800">Start New SHG</h2>
            </div>
            <input 
              type="text"
              placeholder="Your Group Name (e.g. Mahila Shakti)"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none font-semibold mb-4"
            />
            <button 
              onClick={handleCreateGroup}
              disabled={loading || !groupName.trim()}
              className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-100 flex items-center justify-center gap-2 hover:bg-indigo-700 transition-all disabled:opacity-50"
            >
              Create Group <ArrowRight size={18} />
            </button>
        </div>

        <div className="flex items-center gap-4 py-4">
             <div className="h-px bg-slate-200 flex-1" />
             <span className="text-xs font-bold text-slate-400">OR</span>
             <div className="h-px bg-slate-200 flex-1" />
        </div>

        {/* Join Group Box */}
        <div className="bg-white p-8 rounded-[2.5rem] shadow-xl shadow-indigo-100/30 border border-slate-50">
            <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Users size={20} />
                </div>
                <h2 className="text-xl font-bold text-slate-800">Join Existing</h2>
            </div>
            <input 
              type="text"
              placeholder="Enter Invite Code"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-center tracking-widest text-lg mb-4"
            />
            {error && <p className="text-rose-500 text-xs font-bold mb-4 text-center">{error}</p>}
            <button 
              onClick={handleJoinGroup}
              disabled={loading || !inviteCode.trim()}
              className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold shadow-lg shadow-emerald-100 flex items-center justify-center gap-2 hover:bg-emerald-700 transition-all disabled:opacity-50"
            >
              Join Community <ArrowRight size={18} />
            </button>
        </div>
      </motion.div>
    </div>
  );
}
