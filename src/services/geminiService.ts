/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI } from "@google/genai";
import { dbService } from "./dbService";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function getFinancialInsights(groupId: string, memberId?: string) {
  const [members, allSavings, allLoans] = await Promise.all([
    dbService.getMembers(groupId),
    dbService.getAllSavings(groupId),
    dbService.getAllLoans(groupId)
  ]);

  let context = "";
  if (memberId) {
    const member = members.find(m => m.id === memberId);
    const savings = allSavings.filter(s => s.memberId === memberId);
    const loans = allLoans.filter(l => l.memberId === memberId);
    context = `Member: ${member?.name}. Savings: ${savings.length} entries totaling ${savings.reduce((s, e) => s + e.amount, 0)}. Loans: ${loans.length} (${loans.filter(l => l.status === 'active').length} active).`;
  } else {
    context = `Group Stats: ${members.length} members. Total savings: ${allSavings.reduce((s, e) => s + e.amount, 0)}. Active loans: ${allLoans.filter(l => l.status === 'active').length}.`;
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are a financial assistant for a Women's Self-Help Group (SHG) micro-finance app.
      Context: ${context}
      
      Tasks:
      1. Provide 2-3 short, encouraging bullet points about savings consistency or loan eligibility.
      2. Keep it simple and clear for rural users.
      
      Response:`,
    });
    return response.text;
  } catch (error) {
    console.error("AI Insight Error:", error);
    return "Keep up the great work with your weekly savings! Consistent saving builds a strong future.";
  }
}

export async function chatWithAssistant(groupId: string, message: string, memberId?: string) {
  const [members, allSavings, allLoans] = await Promise.all([
    dbService.getMembers(groupId),
    dbService.getAllSavings(groupId),
    dbService.getAllLoans(groupId)
  ]);

  // Prepare context
  const fullStats = members.map(m => {
    const savings = allSavings.filter(s => s.memberId === m.id);
    const loans = allLoans.filter(l => l.memberId === m.id);
    return {
      name: m.name,
      totalSaved: savings.reduce((s, e) => s + e.amount, 0),
      activeLoan: loans.find(l => l.status === 'active')?.amount || 0,
      id: m.id
    };
  });

  const systemInstruction = `You are the "Mahila-Shakti Assistant". You help women in Self-Help Groups understand their finances.
  Data: ${JSON.stringify(fullStats)}
  
  Current User Interest: ${memberId ? `Asking about member with ID ${memberId}` : "General inquiry"}
  
  Guidelines:
  - Answer questions about "How much have I saved?" or "Am I eligible for a loan?".
  - Eligibility: A member is usually eligible if they have consistent savings and no active loan.
  - Be supportive, simple, and professional.
  - Use Indian Rupee (₹) for currency.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: message,
      config: {
        systemInstruction
      }
    });
    return response.text;
  } catch (error) {
    console.error("AI Chat Error:", error);
    return "I'm sorry, I'm having trouble connecting right now. Please try again later.";
  }
}
