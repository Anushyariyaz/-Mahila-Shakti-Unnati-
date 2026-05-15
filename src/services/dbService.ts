/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Member, SavingsEntry, Loan, Repayment } from '../types';
import { db } from '../lib/firebase';
import { 
  collection, 
  doc, 
  getDocs, 
  setDoc, 
  deleteDoc, 
  query, 
  where, 
  addDoc,
  updateDoc,
  Timestamp,
  orderBy,
  limit,
  onSnapshot
} from 'firebase/firestore';
import { startOfWeek, format } from 'date-fns';

class DBService {
  // Members
  subscribeMembers(groupId: string, callback: (members: Member[]) => void) {
    const q = query(
      collection(db, 'groups', groupId, 'members'),
      orderBy('name', 'asc')
    );
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Member)));
    });
  }

  async getMembers(groupId: string): Promise<Member[]> {
    const q = query(
      collection(db, 'groups', groupId, 'members'),
      orderBy('name', 'asc')
    );
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Member));
  }

  async saveMember(groupId: string, member: Partial<Member>) {
    const id = member.id || crypto.randomUUID();
    const docRef = doc(db, 'groups', groupId, 'members', id);
    await setDoc(docRef, {
      ...member,
      id,
      groupId,
      createdAt: member.createdAt || Date.now()
    }, { merge: true });
  }

  async deleteMember(groupId: string, id: string) {
    await deleteDoc(doc(db, 'groups', groupId, 'members', id));
  }

  // Savings
  subscribeSavings(groupId: string, callback: (savings: SavingsEntry[]) => void) {
    const q = query(collection(db, 'groups', groupId, 'savings'), orderBy('datePaid', 'desc'));
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as SavingsEntry)));
    });
  }

  async getAllSavings(groupId: string): Promise<SavingsEntry[]> {
    const q = query(collection(db, 'groups', groupId, 'savings'));
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as SavingsEntry));
  }

  async addSavings(groupId: string, entry: Omit<SavingsEntry, 'id' | 'weekStarting' | 'groupId'>) {
    const monday = format(startOfWeek(new Date(entry.datePaid), { weekStartsOn: 1 }), 'yyyy-MM-dd');
    
    const q = query(
      collection(db, 'groups', groupId, 'savings'),
      where('memberId', '==', entry.memberId),
      where('weekStarting', '==', monday)
    );
    const existing = await getDocs(q);
    if (!existing.empty) {
      throw new Error('Savings for this week already recorded for this member.');
    }

    const id = crypto.randomUUID();
    const newEntry: SavingsEntry = {
      ...entry,
      id,
      groupId,
      weekStarting: monday,
    };
    await setDoc(doc(db, 'groups', groupId, 'savings', id), newEntry);
    return newEntry;
  }

  // Loans
  subscribeLoans(groupId: string, callback: (loans: Loan[]) => void) {
    const q = query(collection(db, 'groups', groupId, 'loans'), orderBy('dateDisbursed', 'desc'));
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Loan)));
    });
  }

  async getAllLoans(groupId: string): Promise<Loan[]> {
    const q = query(collection(db, 'groups', groupId, 'loans'));
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Loan));
  }

  async addLoan(groupId: string, loanData: Omit<Loan, 'id' | 'status' | 'repayments' | 'groupId'>) {
    // Check for existing unpaid loans
    const loans = await this.getAllLoans(groupId);
    const existingActive = loans.find(l => l.memberId === loanData.memberId && l.status === 'active');
    if (existingActive) {
      throw new Error('Member already has an active unpaid loan.');
    }

    const id = crypto.randomUUID();
    const newLoan: Loan = {
      ...loanData,
      id,
      groupId,
      status: 'active',
      repayments: [],
    };
    await setDoc(doc(db, 'groups', groupId, 'loans', id), newLoan);
    return newLoan;
  }

  async addRepayment(groupId: string, loanId: string, amount: number) {
    const loanRef = doc(db, 'groups', groupId, 'loans', loanId);
    const repayment: Repayment = {
      id: crypto.randomUUID(),
      amount,
      date: Date.now(),
    };
    
    const loans = await this.getAllLoans(groupId);
    const loan = loans.find(l => l.id === loanId);
    if (!loan) throw new Error('Loan not found');
    
    const updatedRepayments = [...(loan.repayments || []), repayment];
    await updateDoc(loanRef, { repayments: updatedRepayments });
  }

  async markLoanAsPaid(groupId: string, loanId: string) {
    const docRef = doc(db, 'groups', groupId, 'loans', loanId);
    await updateDoc(docRef, { status: 'paid' });
  }

  async leaveGroup(userId: string) {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, { groupId: null });
  }

  async generateExportString(groupId: string, groupName: string) {
    const members = await this.getMembers(groupId);
    const savings = await this.getAllSavings(groupId);
    const loans = await this.getAllLoans(groupId);

    let report = `*MAHILA-SHAKTI REPORT: ${groupName}*\n`;
    report += `Date: ${format(new Date(), 'dd MMM yyyy')}\n\n`;

    report += `*MEMBER SUMMARY:*\n`;
    members.forEach(m => {
      const mSavings = savings.filter(s => s.memberId === m.id).reduce((sum, s) => sum + s.amount, 0);
      const mActiveLoans = loans.filter(l => l.memberId === m.id && l.status === 'active');
      report += `- ${m.name}: Savings ₹${mSavings.toLocaleString()}${mActiveLoans.length > 0 ? ' [Active Loan]' : ''}\n`;
    });

    report += `\n*FINANCIAL STATS:*\n`;
    const totalCap = savings.reduce((sum, s) => sum + s.amount, 0);
    const activeCap = loans.filter(l => l.status === 'active').reduce((sum, l) => sum + l.amount, 0);
    report += `- Total Savings: ₹${totalCap.toLocaleString()}\n`;
    report += `- Loaned Out: ₹${activeCap.toLocaleString()}\n`;
    report += `- Cash in Hand: ₹${(totalCap - activeCap).toLocaleString()}\n`;

    return report;
  }
}

export const dbService = new DBService();
