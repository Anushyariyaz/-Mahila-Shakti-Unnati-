/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { dbService } from '../services/dbService';
import { Member, SavingsEntry } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { CheckCircle2, AlertCircle, Calendar, Plus, ChevronRight, Share2, PiggyBank, Loader2 } from 'lucide-react';
import { format, startOfWeek } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export default function Savings() {
  const { currentGroup } = useAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [savings, setSavings] = useState<SavingsEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [amount, setAmount] = useState('100'); // Default weekly saving

  useEffect(() => {
    if (!currentGroup) return;

    setLoading(true);
    const unsubSavings = dbService.subscribeSavings(currentGroup.id, setSavings);
    const unsubMembers = dbService.subscribeMembers(currentGroup.id, setMembers);

    setLoading(false);

    return () => {
      unsubSavings();
      unsubMembers();
    };
  }, [currentGroup]);

  const monday = format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd');

  const recordSaving = async () => {
    if (!selectedMember || !currentGroup) return;
    try {
      await dbService.addSavings(currentGroup.id, {
        memberId: selectedMember.id,
        amount: Number(amount),
        datePaid: Date.now(),
      });
      setSelectedMember(null);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const getStatus = (memberId: string) => {
    return savings.find(s => s.memberId === memberId && s.weekStarting === monday);
  };

  const handleShare = () => {
    const summary = `Savings Report (${format(new Date(), 'dd MMM yyyy')}):\n\n` + 
      members.map(m => {
        const s = getStatus(m.id);
        return `${m.name}: ${s ? `₹${s.amount} (Paid)` : 'Pending'}`;
      }).join('\n');
    
    const url = `whatsapp://send?text=${encodeURIComponent(summary)}`;
    window.open(url);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="animate-spin text-indigo-600" size={32} />
      </div>
    );
  }

  return (
    <div className="p-4 bg-slate-50 min-h-screen pb-24">
      <header className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Weekly Savings</h1>
          <p className="text-slate-500 text-sm">Week of {format(new Date(monday), 'MMM dd')}</p>
        </div>
        <button 
          onClick={handleShare}
          className="bg-emerald-100 text-emerald-700 p-3 rounded-full hover:bg-emerald-200 transition-colors"
          title="Share via WhatsApp"
        >
          <Share2 size={22} />
        </button>
      </header>

      <div className="bg-indigo-600 rounded-3xl p-6 mb-6 text-white shadow-lg overflow-hidden relative">
          <div className="relative z-10">
            <h3 className="text-indigo-100 text-xs font-semibold uppercase tracking-wider mb-1">Group Progress</h3>
            <div className="text-3xl font-bold mb-2">
                {savings.filter(s => s.weekStarting === monday).length} / {members.length} Paid
            </div>
            <div className="w-full bg-indigo-400/30 h-2 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${(savings.filter(s => s.weekStarting === monday).length / (members.length || 1)) * 100}%` }}
                  className="bg-white h-full"
                />
            </div>
          </div>
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <PiggyBank size={80} strokeWidth={1} />
          </div>
      </div>

      <div className="space-y-3">
        {members.map(member => {
          const paidEntry = getStatus(member.id);
          return (
            <motion.div 
              key={member.id}
              onClick={() => !paidEntry && setSelectedMember(member)}
              className={cn(
                "p-4 rounded-2xl border flex items-center justify-between transition-all cursor-pointer",
                paidEntry 
                  ? "bg-white border-emerald-100 opacity-80" 
                  : "bg-white border-slate-100 shadow-sm active:scale-[0.98]"
              )}
            >
              <div className="flex items-center gap-4">
                <div className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center font-bold",
                    paidEntry ? "bg-emerald-50 text-emerald-600" : "bg-slate-50 text-slate-500"
                )}>
                  {member.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800">{member.name}</h3>
                  {paidEntry ? (
                    <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-medium">
                      Paid ₹{paidEntry.amount}
                    </span>
                  ) : (
                    <span className="text-[10px] bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full font-medium">
                      Pending
                    </span>
                  )}
                </div>
              </div>

              {paidEntry ? (
                <CheckCircle2 className="text-emerald-500" size={24} />
              ) : (
                <div className="flex items-center text-indigo-600 font-semibold text-sm">
                   Add <Plus size={16} className="ml-1" />
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      <AnimatePresence>
        {selectedMember && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100] flex items-end justify-center p-0">
            <motion.div 
               initial={{ y: "100%" }}
               animate={{ y: 0 }}
               exit={{ y: "100%" }}
               transition={{ type: 'spring', damping: 25, stiffness: 200 }}
               className="bg-white w-full max-w-lg rounded-t-[2.5rem] p-8 shadow-2xl"
            >
              <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-6" />
              <h2 className="text-xl font-bold text-slate-800 mb-2">Record Saving for {selectedMember.name}</h2>
              <p className="text-slate-500 text-sm mb-6">Enter the amount paid for this week.</p>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Amount (₹)</label>
                  <div className="flex gap-2">
                    {[50, 100, 200, 500].map(val => (
                        <button 
                          key={val}
                          onClick={() => setAmount(val.toString())}
                          className={cn(
                              "flex-1 py-3 rounded-xl border font-bold transition-all",
                              amount === val.toString() ? "bg-indigo-600 border-indigo-600 text-white" : "border-slate-200 text-slate-600"
                          )}
                        >
                            ₹{val}
                        </button>
                    ))}
                  </div>
                  <input 
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full mt-3 p-4 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-center text-xl font-bold"
                  />
                </div>

                <div className="flex gap-4">
                    <button 
                      onClick={() => setSelectedMember(null)}
                      className="flex-1 py-4 text-slate-500 font-bold"
                    >
                        Cancel
                    </button>
                    <button 
                      onClick={recordSaving}
                      className="flex-[2] py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-200 active:scale-95 transition-transform"
                    >
                        Confirm Payment
                    </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
