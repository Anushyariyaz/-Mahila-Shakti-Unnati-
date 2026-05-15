/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { dbService } from '../services/dbService';
import { useAuth } from '../contexts/AuthContext';
import { auth } from '../lib/firebase';
import { PiggyBank, HandCoins, BadgeAlert, TrendingUp, Loader2, LogOut, ArrowRightCircle, Download } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Member, SavingsEntry, Loan } from '../types';

export default function Dashboard() {
  const { profile, currentGroup } = useAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [savings, setSavings] = useState<SavingsEntry[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleLeaveGroup = async () => {
    if (!profile) return;
    try {
      await dbService.leaveGroup(profile.id);
    } catch (err: any) {
      alert("Error leaving group: " + err.message);
    }
  };

  useEffect(() => {
    if (!currentGroup) return;

    setLoading(true);
    const unsubMembers = dbService.subscribeMembers(currentGroup.id, setMembers);
    const unsubSavings = dbService.subscribeSavings(currentGroup.id, setSavings);
    const unsubLoans = dbService.subscribeLoans(currentGroup.id, setLoans);

    setLoading(false);

    return () => {
      unsubMembers();
      unsubSavings();
      unsubLoans();
    };
  }, [currentGroup]);

  const handleExport = async () => {
    if (!currentGroup) return;
    setExporting(true);
    try {
      const report = await dbService.generateExportString(currentGroup.id, currentGroup.name);
      if (navigator.share) {
        await navigator.share({
          title: `${currentGroup.name} Report`,
          text: report
        });
      } else {
        await navigator.clipboard.writeText(report);
        alert('Report copied to clipboard!');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setExporting(false);
    }
  };

  if (loading || !currentGroup) {
    return (
      <div className="flex items-center justify-center min-h-screen pb-20">
        <Loader2 className="animate-spin text-indigo-600" size={32} />
      </div>
    );
  }

  // Derived stats
  const totalSavings = savings.reduce((sum, s) => sum + s.amount, 0);
  const activeLoans = loans.filter(l => l.status === 'active');
  const activeLoansCount = activeLoans.length;
  const loanedAmount = activeLoans.reduce((sum, l) => sum + l.amount, 0);
  
  const now = Date.now();
  const twoWeeks = 1000 * 60 * 60 * 24 * 14;
  const defaultersCount = members.filter(m => {
      const mSavings = savings.filter(s => s.memberId === m.id);
      if (mSavings.length === 0) return true;
      const lastSavingDate = Math.max(...mSavings.map(s => s.datePaid));
      return (now - lastSavingDate) > twoWeeks;
  }).length;

  const eligibleMembersCount = members.length - activeLoansCount;

  const pieData = [
    { name: 'Available', value: Math.max(0, totalSavings - loanedAmount) },
    { name: 'Loaned Out', value: loanedAmount },
  ];

  const COLORS = ['#6366f1', '#f43f5e'];

  return (
    <div className="p-4 bg-slate-50 min-h-screen pb-20">
      <header className="mb-6 flex justify-between items-start">
        <div>
          <h1 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Mahila-Shakti Unnati</h1>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">{currentGroup.name}</h2>
          <p className="text-slate-500 text-xs mt-1">Invite Code: <span className="font-mono font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">{currentGroup.inviteCode}</span></p>
        </div>
        <div className="flex gap-1">
          <button 
            onClick={handleExport}
            className="text-slate-400 p-2 hover:text-indigo-600 transition-colors"
            title="Export Report"
            disabled={exporting}
          >
            {exporting ? <Loader2 size={18} className="animate-spin" /> : <Download size={20} />}
          </button>
          <button 
            onClick={() => setShowLeaveConfirm(true)}
            className="text-slate-400 p-2 hover:text-rose-500 transition-colors"
            title="Leave Group"
          >
            <ArrowRightCircle size={20} />
          </button>
          <button 
            onClick={() => auth.signOut()}
            className="text-slate-400 p-2"
            title="Logout"
          >
            <LogOut size={20} />
          </button>
        </div>
      </header>

      {/* Grid Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6">
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-start"
          >
              <div className="bg-indigo-50 p-2 rounded-lg text-indigo-600 mb-2">
                  <PiggyBank size={20} />
              </div>
              <span className="text-xs text-slate-500 font-medium">Total Savings</span>
              <span className="text-xl font-bold text-slate-800">₹{totalSavings.toLocaleString()}</span>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-start"
          >
              <div className="bg-rose-50 p-2 rounded-lg text-rose-600 mb-2">
                  <HandCoins size={20} />
              </div>
              <span className="text-xs text-slate-500 font-medium">Active Loans</span>
              <span className="text-xl font-bold text-slate-800">{activeLoansCount}</span>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-start"
          >
              <div className="bg-amber-50 p-2 rounded-lg text-amber-600 mb-2">
                  <BadgeAlert size={20} />
              </div>
              <span className="text-xs text-slate-500 font-medium">Defaulters</span>
              <span className="text-xl font-bold text-slate-800">{defaultersCount}</span>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-start"
          >
              <div className="bg-emerald-50 p-2 rounded-lg text-emerald-600 mb-2">
                  <TrendingUp size={20} />
              </div>
              <span className="text-xs text-slate-500 font-medium">Eligible</span>
              <span className="text-xl font-bold text-slate-800">{eligibleMembersCount}</span>
          </motion.div>
      </div>

      {/* Visualization */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 mb-6">
          <h2 className="text-sm font-semibold text-slate-700 mb-4">Capital Allocation</h2>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-6 mt-2">
              <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-indigo-500" />
                  <span className="text-xs text-slate-500">Savings</span>
              </div>
              <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-rose-500" />
                  <span className="text-xs text-slate-500">Active Loans</span>
              </div>
          </div>
      </div>

      {/* Recent Activity Mock (Simplified) */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
          <h2 className="text-sm font-semibold text-slate-700 mb-4">Quick Insights</h2>
          <div className="space-y-4">
              <div className="flex items-start gap-4">
                  <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold shrink-0">1</div>
                  <p className="text-sm text-slate-600">Consider reviewing the repayment schedule for member Anita Devi.</p>
              </div>
              <div className="flex items-start gap-4">
                  <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 font-bold shrink-0">2</div>
                  <p className="text-sm text-slate-600">3 members matched their savings target for 4 consecutive weeks!</p>
              </div>
          </div>
      </div>

      {/* Leave Confirmation Modal */}
      <AnimatePresence>
        {showLeaveConfirm && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl"
            >
              <h2 className="text-xl font-black text-slate-800 mb-2">Leave Group?</h2>
              <p className="text-slate-500 text-sm mb-8">
                You will lose access to Group <b>{currentGroup.name}</b>. Your records will remain but you'll need to join or create another group.
              </p>
              
              <div className="flex flex-col gap-3">
                  <button 
                    onClick={handleLeaveGroup}
                    className="w-full py-4 bg-rose-600 text-white rounded-2xl font-bold uppercase tracking-widest text-[10px] shadow-lg shadow-rose-100 active:scale-95 transition-all"
                  >
                      Yes, Leave Group
                  </button>
                  <button 
                    onClick={() => setShowLeaveConfirm(false)}
                    className="w-full py-4 text-slate-400 font-bold uppercase tracking-widest text-[10px]"
                  >
                      Cancel
                  </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
