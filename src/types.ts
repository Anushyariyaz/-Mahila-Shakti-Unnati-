/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface UserProfile {
  id: string; // Auth UID
  name: string;
  email: string;
  groupId?: string;
  role?: 'admin' | 'member';
}

export interface Group {
  id: string;
  name: string;
  adminId: string;
  inviteCode: string;
  createdAt: number;
}

export interface Member {
  id: string;
  groupId: string;
  name: string;
  phone: string;
  photo?: string;
  createdAt: number;
}

export interface SavingsEntry {
  id: string;
  groupId: string;
  memberId: string;
  amount: number;
  weekStarting: string; // ISO string for the Monday of the week
  datePaid: number;
}

export type LoanStatus = 'active' | 'paid';

export interface Loan {
  id: string;
  groupId: string;
  memberId: string;
  amount: number;
  interestRate: number; // Annual rate in percentage
  status: LoanStatus;
  dateDisbursed: number;
  description: string;
  repayments: Repayment[];
}

export interface Repayment {
  id: string;
  amount: number;
  date: number;
}

export interface DashboardStats {
  totalSavings: number;
  activeLoans: number;
  defaultersCount: number;
  eligibleMembersCount: number;
  monthlyTrend: { month: string; savings: number }[];
}
