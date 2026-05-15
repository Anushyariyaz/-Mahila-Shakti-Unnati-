/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { dbService } from '../services/dbService';
import { Member, Loan } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { HandCoins, Plus, Calendar, ArrowUpRight, Scale, CheckCircle2, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export default function Loans() {
  const { currentGroup } = useAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [showLoanForm, setShowLoanForm] = useState(false);
  const [showRepayModal, setShowRepayModal] = useState<Loan | null>(null);
  const [repayAmount, setRepayAmount] = useState('');

  useEffect(() => {
    if (!currentGroup) return;

    setLoading(true);
    const unsubLoans = dbService.subscribeLoans(currentGroup.id, setLoans);
    const unsubMembers = dbService.subscribeMembers(currentGroup.id, setMembers);

    setLoading(false);

    return () => {
      unsubLoans();
      unsubMembers();
    };
  }, [currentGroup]);

  const activeLoans = loans.filter(l => l.status === 'active');
  
  const calculateInterest = (p: number, r: number, tDays: number) => {
    // Current requirement: Interest is calculated per month
    const tMonths = tDays / 30; // Approximation of a month
    return (p * r * tMonths) / 100;
  };

  const handleGrantLoan = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!currentGroup) return;
    const formData = new FormData(e.currentTarget);
    try {
      await dbService.addLoan(currentGroup.id, {
        memberId: formData.get('memberId') as string,
        amount: Number(formData.get('amount')),
        interestRate: Number(formData.get('rate')),
        dateDisbursed: Date.now(),
        description: formData.get('purpose') as string,
      });
      setShowLoanForm(false);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleAddRepayment = async () => {
    if (!showRepayModal || !repayAmount || !currentGroup) return;
    try {
      await dbService.addRepayment(currentGroup.id, showRepayModal.id, Number(repayAmount));
      setShowRepayModal(null);
      setRepayAmount('');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCloseLoan = async (loanId: string) => {
    if (!currentGroup) return;
    if (confirm('Verify: Has full principal + monthly interest been recovered?')) {
        try {
            await dbService.markLoanAsPaid(currentGroup.id, loanId);
        } catch (err: any) {
            alert("Error closing loan: " + err.message);
        }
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
    <div className="p-4 bg-slate-50 min-h-screen pb-24">
      <header className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Mahila-Shakti Loans</h1>
          <p className="text-slate-500 text-sm italic">Empowering credit for progress</p>
        </div>
        <button 
          onClick={() => setShowLoanForm(true)}
          className="bg-indigo-600 text-white p-3 rounded-full flex items-center gap-2 shadow-lg hover:bg-indigo-700 transition-colors"
        >
          <Plus size={20} />
          <span className="text-sm font-bold pr-1">Give Loan</span>
        </button>
      </header>

      {/* Stats Section */}
      <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-100">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Active Capital</span>
              <div className="text-2xl font-black text-slate-800">₹{activeLoans.reduce((s,l) => s + l.amount, 0).toLocaleString()}</div>
          </div>
          <div className="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-100 hover:border-emerald-200 transition-colors group">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Interest Accrued</span>
              <div className="text-2xl font-black text-emerald-600 group-hover:scale-105 transition-transform origin-left">₹{Math.round(activeLoans.reduce((s,l) => {
                  const days = Math.max(0, (Date.now() - l.dateDisbursed) / (1000 * 60 * 60 * 24));
                  return s + calculateInterest(l.amount, l.interestRate, days);
              }, 0)).toLocaleString()}</div>
          </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-xs font-bold text-slate-400 uppercase px-1 tracking-widest">Active Credits</h2>
        <AnimatePresence>
          {activeLoans.map((loan) => {
            const member = members.find(m => m.id === loan.memberId);
            const days = Math.floor(Math.max(0, (Date.now() - loan.dateDisbursed) / (1000 * 60 * 60 * 24)));
            const interest = calculateInterest(loan.amount, loan.interestRate, days);
            const totalRepaid = loan.repayments?.reduce((sum, r) => sum + r.amount, 0) || 0;
            const pending = (loan.amount + interest) - totalRepaid;
            
            return (
              <motion.div 
                key={loan.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-[2.2rem] p-6 border border-slate-100 shadow-sm relative overflow-hidden"
              >
                <div className="flex justify-between items-start mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center font-bold text-slate-400">
                            {member?.name.charAt(0)}
                        </div>
                        <div>
                            <h3 className="font-bold text-slate-800 text-lg">{member?.name}</h3>
                            <p className="text-[10px] text-slate-500 flex items-center mt-0.5">
                                <Calendar size={10} className="mr-1" />
                                Issued: {format(loan.dateDisbursed, 'dd MMM yyyy')} ({days}d)
                            </p>
                        </div>
                    </div>
                    <div className="text-right">
                        <div className="text-[10px] font-bold bg-indigo-50 text-indigo-600 px-2 py-1 rounded-lg inline-block uppercase tracking-widest">{loan.interestRate}% Month</div>
                    </div>
                </div>

                <div className="space-y-3 mb-6 bg-slate-50/50 p-5 rounded-[2rem] border border-slate-100 shadow-inner">
                    <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-500">Loan Principal</span>
                        <span className="font-bold text-slate-800">₹{loan.amount.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs bg-emerald-50/50 -mx-2 px-3 py-2 rounded-xl border border-emerald-100/50">
                        <span className="text-emerald-700 font-bold uppercase tracking-tighter text-[10px]">Monthly Interest</span>
                        <span className="font-black text-emerald-600 text-sm animate-pulse">+ ₹{Math.round(interest).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs pt-2 border-t border-dashed border-slate-200">
                        <span className="text-slate-500">Total Repaid</span>
                        <span className="font-bold text-indigo-600">- ₹{totalRepaid.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center pt-1">
                        <span className="text-slate-800 font-bold text-xs uppercase tracking-widest">Pending Due</span>
                        <span className={cn(
                            "text-xl font-black",
                            pending > 0 ? "text-rose-600" : "text-emerald-600"
                        )}>₹{Math.max(0, Math.round(pending)).toLocaleString()}</span>
                    </div>
                </div>

                <div className="flex gap-3">
                    <button 
                      onClick={() => setShowRepayModal(loan)}
                      className="flex-1 bg-slate-900 text-white py-3 rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:bg-slate-800 transition-colors"
                    >
                        Add Repayment
                    </button>
                    <button 
                      onClick={() => handleCloseLoan(loan.id)}
                      className="flex-1 bg-emerald-600 text-white py-3 rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:bg-emerald-700 active:scale-95 transition-all shadow-lg shadow-emerald-100 flex items-center justify-center gap-2"
                    >
                        <CheckCircle2 size={14} />
                        Mark as Paid
                    </button>
                </div>
                
                {loan.description && (
                  <div className="mt-4 pt-3 border-t border-slate-50 text-[10px] italic text-slate-400">
                      Purpose: {loan.description}
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>

        {activeLoans.length === 0 && (
          <div className="text-center py-16 text-slate-400 bg-white rounded-[2rem] border-2 border-dashed border-slate-100 mx-2">
            <Scale size={48} className="mx-auto mb-4 opacity-5" />
            <p className="text-sm font-medium px-8 opacity-40 italic">No active loan records. Loans help members build livelihood.</p>
          </div>
        )}
      </div>

      {/* Grant Loan Modal */}
      <AnimatePresence>
        {showLoanForm && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="bg-indigo-100 text-indigo-600 w-10 h-10 rounded-xl flex items-center justify-center font-bold">
                    <HandCoins size={20} />
                </div>
                <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Issue New Loan</h2>
              </div>
              <form onSubmit={handleGrantLoan} className="space-y-5">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Select Member</label>
                  <select 
                    name="memberId"
                    required
                    className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-slate-700 text-sm"
                  >
                    <option value="">Choose member...</option>
                    {members.map(m => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Amount (₹)</label>
                        <input name="amount" type="number" required placeholder="5000" className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-sm" />
                    </div>
                    <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Interest (% / month)</label>
                        <input name="rate" type="number" step="0.1" required defaultValue="2" className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-sm" />
                    </div>
                </div>
                <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Purpose</label>
                    <input name="purpose" placeholder="E.g. Tailoring machine" className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-sm" />
                </div>
                <div className="pt-4 flex gap-3">
                  <button 
                    type="button"
                    onClick={() => setShowLoanForm(false)}
                    className="flex-1 py-4 bg-slate-100 text-slate-500 rounded-2xl font-bold hover:bg-slate-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700 active:scale-95 transition-all"
                  >
                    Disburse
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Repay Modal */}
      <AnimatePresence>
        {showRepayModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white w-full max-w-md rounded-[3rem] p-8 shadow-2xl"
            >
              <h2 className="text-xl font-black text-slate-800 mb-1">Add Repayment</h2>
              <p className="text-slate-400 text-xs mb-8 uppercase tracking-widest font-bold">Credit Return: {members.find(m => m.id === showRepayModal.memberId)?.name}</p>
              
              <div className="space-y-8">
                <div className="relative">
                   <span className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 font-bold text-2xl">₹</span>
                   <input 
                    type="number"
                    value={repayAmount}
                    onChange={(e) => setRepayAmount(e.target.value)}
                    placeholder="0"
                    className="w-full pl-12 pr-6 py-6 bg-slate-50 border-none rounded-3xl focus:ring-2 focus:ring-indigo-500 outline-none font-black text-4xl text-center text-slate-800 shadow-inner"
                    autoFocus
                  />
                </div>
                
                <div className="flex gap-4">
                    <button 
                      onClick={() => setShowRepayModal(null)}
                      className="flex-1 py-4 text-slate-400 font-bold text-sm tracking-widest uppercase"
                    >
                        Cancel
                    </button>
                    <button 
                      onClick={handleAddRepayment}
                      disabled={!repayAmount}
                      className="flex-1 py-4 bg-slate-900 text-white rounded-3xl font-bold shadow-xl shadow-slate-200 disabled:opacity-50 tracking-widest uppercase text-sm"
                    >
                        Confirm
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
