/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  db, 
  handleFirestoreError, 
  OperationType,
  collection, 
  query, 
  onSnapshot, 
  doc, 
  updateDoc 
} from '../supabase';
import { Subscription, UserProfile } from '../types';
import { 
  ShieldAlert, 
  Sparkles, 
  Users, 
  DollarSign, 
  TrendingUp, 
  Percent, 
  HelpCircle, 
  Wallet, 
  RefreshCw,
  Building,
  CheckCircle,
  FileSpreadsheet,
  Bell,
  Sliders,
  Settings
} from 'lucide-react';

export default function AdminDashboard() {
  const [vendors, setVendors] = useState<UserProfile[]>([]);
  const [globalSubscriptions, setGlobalSubscriptions] = useState<Subscription[]>([]);
  const [updatingRateUid, setUpdatingRateUid] = useState<string | null>(null);
  const [newRateValue, setNewRateValue] = useState<string>('');

  // Settle Balance states
  const [settlingUid, setSettlingUid] = useState<string | null>(null);
  const [settledSuccess, setSettledSuccess] = useState<string | null>(null);

  // Active navigation tabs in the Admin Panel
  const [activeTab, setActiveTab] = useState<'dashboard' | 'vendors' | 'subscriptions'>('dashboard');

  // Load Admin System wide indicators
  useEffect(() => {
    const qVendors = query(collection(db, 'users'));
    const unsubVendors = onSnapshot(qVendors, (snapshot) => {
      const list: UserProfile[] = [];
      snapshot.forEach((doc) => {
        const u = doc.data() as UserProfile;
        if (u.role === 'vendor') {
          list.push(u);
        }
      });
      setVendors(list);
    });

    const qSubs = query(collection(db, 'subscriptions'));
    const unsubSubs = onSnapshot(qSubs, (snapshot) => {
      const list: Subscription[] = [];
      snapshot.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() } as Subscription);
      });
      setGlobalSubscriptions(list);
    });

    return () => {
      unsubVendors();
      unsubSubs();
    };
  }, []);

  const handleUpdateCommissionRate = async (uid: string) => {
    const rateVal = parseFloat(newRateValue);
    if (isNaN(rateVal) || rateVal < 0 || rateVal > 0.5) {
      alert("Please enter a valid decimal between 0.01 and 0.50 (1% to 50%).");
      return;
    }

    try {
      const userRef = doc(db, 'users', uid);
      await updateDoc(userRef, {
        commissionRate: rateVal
      });
      setUpdatingRateUid(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const handleSettleVendorPayout = async (vendor: UserProfile) => {
    if (!vendor.balance || vendor.balance <= 0) return;
    setSettlingUid(vendor.uid);

    try {
      await new Promise((resolve) => setTimeout(resolve, 1800));

      const userRef = doc(db, 'users', vendor.uid);
      await updateDoc(userRef, {
        balance: 0
      });

      setSettledSuccess(vendor.uid);
      setSettlingUid(null);

      setTimeout(() => {
        setSettledSuccess(null);
      }, 3000);
    } catch (err) {
      setSettlingUid(null);
      handleFirestoreError(err, OperationType.UPDATE, `users/${vendor.uid}`);
    }
  };

  const totalGrossRevenue = globalSubscriptions.reduce((acc, sub) => acc + (sub.totalPaid || 0), 0);
  const totalCommissionRevenue = globalSubscriptions.reduce((acc, sub) => acc + (sub.commissionAmount || 0), 0);
  const totalOutstandingPayouts = vendors.reduce((acc, v) => acc + (v.balance || 0), 0);

  return (
    <div className="flex bg-[#FAFBF9] min-h-[calc(100vh-4.5rem)] text-neutral-800 font-sans antialiased">
      
      {/* SIDEBAR NAVIGATION - FOREST GREEN (#003E22) */}
      <aside className="w-68 hidden lg:flex flex-col justify-between bg-[#003E22] text-white p-5 select-none shrink-0 border-r border-[#0B4A2D]">
        <div className="space-y-8">
          
          <div className="space-y-1 py-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#E5B539] text-[#003E22] rounded-xl flex items-center justify-center font-black text-xl shadow-md">
                MP
              </div>
              <div>
                <span className="font-sans font-extrabold text-lg tracking-tight block text-[#FAFBF9]">MealPass Admin</span>
                <span className="text-[9px] font-mono tracking-widest text-[#F2C94C] block uppercase font-bold">HQ Ledger</span>
              </div>
            </div>
          </div>

          <nav className="space-y-1.5 text-sm">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
                activeTab === 'dashboard'
                  ? 'bg-white text-[#003E22] font-semibold shadow-sm'
                  : 'text-zinc-300 hover:bg-[#0B4A2D] hover:text-white'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              Financial Audit
            </button>
            <button
              onClick={() => setActiveTab('vendors')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
                activeTab === 'vendors'
                  ? 'bg-white text-[#003E22] font-semibold'
                  : 'text-zinc-300 hover:bg-[#0B4A2D] hover:text-white'
              }`}
            >
              <Building className="w-4 h-4" />
              Partners Directory
            </button>
            <button
              onClick={() => setActiveTab('subscriptions')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
                activeTab === 'subscriptions'
                  ? 'bg-white text-[#003E22] font-semibold shadow-sm'
                  : 'text-zinc-300 hover:bg-[#0B4A2D] hover:text-white'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              Subscription Logs
            </button>
          </nav>
        </div>

        <div className="p-4 bg-[#0B4A2D] border border-[#165D3C] rounded-2xl text-xs relative overflow-hidden mt-6">
          <h4 className="font-bold text-white leading-tight">Master Console</h4>
          <p className="text-[10px] text-zinc-300 leading-normal mt-1">Regulate commission profiles, update vendor SLAs, and authorize bank deposits.</p>
        </div>
      </aside>

      {/* MAIN CONTAINER CONTENT AREA */}
      <section className="flex-grow p-4 sm:p-6 lg:p-8 space-y-8 overflow-y-auto w-full max-w-7xl mx-auto">
        
        {/* Mobile quick tabs */}
        <div className="lg:hidden flex overflow-x-auto gap-2 pb-2 scrollbar-none border-b border-zinc-200">
          {[
            { id: 'dashboard', name: 'HQ Ledger' },
            { id: 'vendors', name: 'Kitchen Partners' },
            { id: 'subscriptions', name: 'Contracts log' }
          ].map(it => (
            <button
              key={it.id}
              onClick={() => setActiveTab(it.id as any)}
              className={`px-4 py-1.5 rounded-full text-xs shrink-0 font-medium ${
                activeTab === it.id 
                  ? 'bg-[#003E22] text-white' 
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
              }`}
            >
              {it.name}
            </button>
          ))}
        </div>

        {/* TOP BAR INFORMATION HEADER GREETINGS */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <span className="text-zinc-400 text-xs font-sans font-medium">Headquarters,</span>
            <h2 className="text-2xl font-sans font-black tracking-tight text-neutral-900">Platform Ledger Desk</h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 border border-zinc-200 rounded-full flex items-center justify-center bg-white cursor-pointer group">
              <Bell className="w-5 h-5 text-zinc-600 group-hover:text-neutral-900" />
              <span className="absolute -top-1 -right-1 bg-amber-500 text-white font-mono text-[9px] w-4.5 h-4.5 rounded-full flex items-center justify-center font-bold border-2 border-white">
                5
              </span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-zinc-200 rounded-full">
              <div className="w-7 h-7 rounded-full bg-brand-accent/25 flex items-center justify-center text-[#003E22] font-mono font-bold text-xs uppercase">
                A
              </div>
              <span className="text-xs text-neutral-800 font-bold hidden md:inline">Platform Administrator</span>
            </div>
          </div>
        </div>

        {/* FINANCIAL STAT MATRIX */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          <div className="p-6 bg-white border border-zinc-200 rounded-2xl shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-zinc-400 block text-[10px] uppercase font-mono tracking-wider font-bold">Gross transaction Volume</span>
              <p className="text-3xl font-mono font-black text-neutral-900">${totalGrossRevenue.toFixed(2)}</p>
              <span className="text-[10px] text-zinc-400 block font-sans">Paystack split transaction aggregate</span>
            </div>
            <div className="w-11 h-11 bg-brand-lightgreen/10 text-brand-green rounded-full flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>

          <div className="p-6 bg-white border border-zinc-200 rounded-2xl shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-zinc-400 block text-[10px] uppercase font-mono tracking-wider font-bold">Super Admin commission (10%)</span>
              <p className="text-3xl font-mono font-black text-[#003E22]">${totalCommissionRevenue.toFixed(2)}</p>
              <span className="text-[10px] text-zinc-400 block font-sans">Gross platform platform commissions</span>
            </div>
            <div className="w-11 h-11 bg-brand-lightgreen/10 text-brand-green rounded-full flex items-center justify-center">
              <Percent className="w-5 h-5" />
            </div>
          </div>

          <div className="p-6 bg-white border border-zinc-200 rounded-2xl shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-zinc-400 block text-[10px] uppercase font-mono tracking-wider font-bold">Outstanding vendor Payouts</span>
              <p className="text-3xl font-mono font-black text-amber-600">${totalOutstandingPayouts.toFixed(2)}</p>
              <span className="text-[10px] text-zinc-400 block font-sans">Net unpaid cooker reserves</span>
            </div>
            <div className="w-11 h-11 bg-[#FAFBF9] text-zinc-800 rounded-full flex items-center justify-center border border-zinc-200">
              <Wallet className="w-5 h-5" />
            </div>
          </div>

        </div>

        {/* TAB 1 & 2: PARTNERS DIRECTORY */}
        {(activeTab === 'dashboard' || activeTab === 'vendors') && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-sans font-black text-neutral-900">Partner Kitchen Master Ledgers</h3>
                <p className="text-xs text-neutral-500">Authorize payouts, adjust merchant commission ratios, and check active metrics.</p>
              </div>
              <span className="font-mono text-zinc-500 text-xs font-semibold px-2 py-1 bg-white border border-zinc-200 rounded">
                Total {vendors.length} vendors
              </span>
            </div>

            <div className="bg-white border border-zinc-200 rounded-3xl shadow-xs overflow-hidden text-xs text-left">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-zinc-50 border-b border-zinc-100 font-mono text-[9px] uppercase tracking-widest text-zinc-400">
                      <th className="p-4">RESTAURANT / ID</th>
                      <th className="p-4">COMMISSION PROFILE</th>
                      <th className="p-4">TOTAL VOLUME</th>
                      <th className="p-4">OUTSTANDING DUE</th>
                      <th className="p-4 text-right">LEDGER ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 font-sans">
                    {vendors.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-zinc-400 font-sans">
                          No restaurant vendors found on database directories.
                        </td>
                      </tr>
                    ) : (
                      vendors.map(vendor => (
                        <tr key={vendor.uid} className="hover:bg-zinc-50/40 transition-all font-medium text-neutral-800">
                          <td className="p-4 space-y-0.5">
                            <div className="flex items-center gap-2">
                              <Building className="w-3.5 h-3.5 text-zinc-400" />
                              <span className="font-bold text-neutral-900">
                                {vendor.restaurantName || 'Unnamed Partner'}
                              </span>
                            </div>
                            <p className="text-[10px] text-zinc-500 font-mono">UID: {vendor.uid}</p>
                          </td>
                          
                          <td className="p-4">
                            {updatingRateUid === vendor.uid ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  step="0.01"
                                  value={newRateValue}
                                  onChange={(e) => setNewRateValue(e.target.value)}
                                  placeholder="0.10"
                                  className="w-16 px-1.5 py-1 border border-zinc-300 rounded font-mono text-center focus:outline-none"
                                />
                                <button
                                  onClick={() => handleUpdateCommissionRate(vendor.uid)}
                                  className="px-2.5 py-1 bg-[#003E22] text-white rounded text-[10px] font-sans font-bold"
                                >
                                  Save
                                </button>
                                <button
                                  onClick={() => setUpdatingRateUid(null)}
                                  className="px-2 py-1 text-zinc-400 font-bold"
                                >
                                  x
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 font-mono text-xs font-bold text-[#003E22]">
                                <span>{((vendor.commissionRate || 0.10) * 100).toFixed(0)}%</span>
                                <button
                                  onClick={() => {
                                    setUpdatingRateUid(vendor.uid);
                                    setNewRateValue((vendor.commissionRate || 0.10).toString());
                                  }}
                                  className="text-indigo-600 hover:underline text-[9px] font-sans font-medium"
                                >
                                  Edit Rules
                                </button>
                              </div>
                            )}
                          </td>

                          <td className="p-4 font-mono text-zinc-600">
                            ${(vendor.revenue || 0).toFixed(2)}
                          </td>

                          <td className="p-4 font-mono font-black text-neutral-950">
                            ${(vendor.balance || 0).toFixed(2)}
                          </td>

                          <td className="p-4 text-right">
                            {settledSuccess === vendor.uid ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-sans font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded border border-emerald-200 ml-auto">
                                <CheckCircle className="w-3.5 h-3.5" />
                                Settlement Transmitted
                              </span>
                            ) : settlingUid === vendor.uid ? (
                              <button
                                disabled
                                className="px-3 py-1.5 bg-zinc-50 border border-zinc-100 text-zinc-400 text-[10px] font-sans flex items-center gap-1 font-bold ml-auto"
                              >
                                <RefreshCw className="w-3 h-3 animate-spin" />
                                Processing transfer...
                              </button>
                            ) : (
                              <button
                                disabled={!vendor.balance || vendor.balance <= 0}
                                onClick={() => handleSettleVendorPayout(vendor)}
                                className="px-3.5 py-1.5 bg-[#003E22] text-white rounded-lg hover:bg-[#0B4A2D] text-[10px] font-sans font-bold disabled:opacity-30 ml-auto cursor-pointer transition-all"
                              >
                                Dispatch Settlement
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: SUBSCRIPTIONS CONTRACT LOG */}
        {(activeTab === 'dashboard' || activeTab === 'subscriptions') && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-sans font-black text-neutral-900">System Transaction Log History</h3>
                <p className="text-xs text-neutral-500">Examine Paystack credit flow logs across all subscriptions.</p>
              </div>
              <span className="font-mono text-zinc-400 text-xs font-semibold px-2 py-1">
                Total {globalSubscriptions.length} items
              </span>
            </div>

            <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs max-h-[340px] overflow-y-auto space-y-3.5 text-xs text-left">
              {globalSubscriptions.length === 0 ? (
                <p className="text-center py-10 text-zinc-400 leading-normal">
                  No subscriptions recorded yet. Perform a checkout inside standard customer tab to trigger first logs.
                </p>
              ) : (
                globalSubscriptions.map(s => (
                  <div key={s.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-[#FAFBF9] border border-zinc-100 rounded-2xl gap-4 font-sans hover:border-[#003E22] transition-all">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-[#003E22]">{s.id.toUpperCase()}</span>
                        <span className="px-2 py-0.5 rounded-full text-[8px] font-mono font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200 uppercase tracking-widest">{s.status}</span>
                      </div>
                      <p className="text-zinc-600 font-medium">Customer: <strong>{s.customerName}</strong> ({s.customerEmail})</p>
                      <p className="text-zinc-500 font-medium">Kitchen Partner: <strong>{s.vendorName}</strong> &bull; Item: {s.menuItemName}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-left font-mono">
                      <div className="space-y-0.5">
                        <span className="text-[8px] uppercase tracking-wider text-zinc-400 block font-sans">Payment via Paystack</span>
                        <span className="font-bold text-neutral-900">${s.totalPaid.toFixed(2)}</span>
                      </div>
                      <div className="space-y-0.5">
                        <span className="text-[8px] uppercase tracking-wider text-zinc-400 block font-sans">Admin split fee (10%)</span>
                        <span className="font-bold text-brand-green">${s.commissionAmount.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

      </section>

    </div>
  );
}
