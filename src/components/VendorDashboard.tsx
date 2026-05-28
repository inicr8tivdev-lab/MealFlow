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
  where, 
  onSnapshot, 
  doc, 
  updateDoc, 
  deleteDoc,
  setDoc,
  getDocs
} from '../firebase';
import { MenuItem, Subscription, Delivery, UserProfile } from '../types';
import Swal from 'sweetalert2';
import { 
  Sparkles, 
  Plus, 
  Trash2, 
  Clock, 
  BarChart3, 
  Calendar, 
  QrCode, 
  Check, 
  TrendingUp, 
  DollarSign, 
  Info,
  Utensils, 
  Sliders, 
  Scan,
  AlertTriangle,
  RefreshCw,
  Bell,
  Settings,
  HelpCircle,
  TrendingDown,
  Gift,
  ChefHat,
  Wallet
} from 'lucide-react';

interface VendorDashboardProps {
  userProfile: UserProfile;
}

export default function VendorDashboard({ userProfile }: VendorDashboardProps) {
  const [vendorFoods, setVendorFoods] = useState<MenuItem[]>([]);
  const [vendorSubscriptions, setVendorSubscriptions] = useState<Subscription[]>([]);
  const [vendorDeliveries, setVendorDeliveries] = useState<Delivery[]>([]);

  // Navigation tab
  const [activeTab, setActiveTab] = useState<'dashboard' | 'menu' | 'deliveries' | 'settings'>('dashboard');

  // Add Item States
  const [showAddModal, setShowAddModal] = useState(false);
  const [foodName, setFoodName] = useState('');
  const [foodDesc, setFoodDesc] = useState('');
  const [foodPrice, setFoodPrice] = useState('');
  const [foodCategory, setFoodCategory] = useState<'Breakfast' | 'Lunch' | 'Dinner'>('Lunch');
  const [foodImageUrl, setFoodImageUrl] = useState('');
  const [customGroupsText, setCustomGroupsText] = useState(
    JSON.stringify([
      {
        id: '1',
        title: 'Spice Level',
        required: true,
        options: [
          { name: 'Mild', priceModifier: 0 },
          { name: 'Medium', priceModifier: 0 },
          { name: 'Hot', priceModifier: 0.5 }
        ]
      },
      {
        id: '2',
        title: 'Drink Pair',
        required: false,
        options: [
          { name: 'None', priceModifier: 0 },
          { name: 'Fresh Mango Juice', priceModifier: 2 },
          { name: 'Spiced Zobo Cold', priceModifier: 1.5 }
        ]
      }
    ], null, 2)
  );

  // QR Scanning Simulation States
  const [manualQrCode, setManualQrCode] = useState('');
  const [scanResult, setScanResult] = useState<{ success: boolean; message: string } | null>(null);
  const [scanProcessing, setScanProcessing] = useState(false);

  // Load Vendor Specific States
  useEffect(() => {
    const qFoods = query(collection(db, 'menu_items'), where('vendorId', '==', userProfile.uid));
    const unsubFoods = onSnapshot(qFoods, (snapshot) => {
      const items: MenuItem[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as MenuItem);
      });
      setVendorFoods(items);
    });

    const qSubs = query(collection(db, 'subscriptions'), where('vendorId', '==', userProfile.uid));
    const unsubSubs = onSnapshot(qSubs, (snapshot) => {
      const items: Subscription[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as Subscription);
      });
      setVendorSubscriptions(items);
    });

    const qDels = query(collection(db, 'deliveries'), where('vendorId', '==', userProfile.uid));
    const unsubDels = onSnapshot(qDels, (snapshot) => {
      const items: Delivery[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as Delivery);
      });
      items.sort((a,b) => b.date.localeCompare(a.date));
      setVendorDeliveries(items);
    });

    return () => {
      unsubFoods();
      unsubSubs();
      unsubDels();
    };
  }, [userProfile.uid]);

  // Vendor Payout Withdrawal Handler
  const handleVendorWithdraw = () => {
    Swal.fire({
      title: 'Withdraw Partner Earnings 🏦',
      html: `
        <p class="text-xs text-zinc-650 mb-2 font-sans">Simulate a direct bank deposit payout request from the platform registry.</p>
        <div class="p-3.5 bg-zinc-50 border border-zinc-150 rounded-2xl text-left space-y-1 my-3">
          <p class="text-[9px] uppercase font-mono tracking-wider text-zinc-400 font-bold">Withdrawable Balance</p>
          <p class="text-3xl font-mono font-black text-[#003E22]">$${(userProfile.balance || 0).toFixed(2)}</p>
        </div>
      `,
      input: 'number',
      inputPlaceholder: 'Enter amount to withdraw ($)',
      inputAttributes: {
        min: '10',
        max: String(userProfile.balance || 0),
        step: '1'
      },
      showCancelButton: true,
      confirmButtonText: 'Withdraw Earnings',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#003E22',
      preConfirm: (value) => {
        const numVal = Number(value);
        if (!value || numVal < 10) {
          Swal.showValidationMessage('Minimum withdrawal threshold is $10.00');
        } else if (numVal > (userProfile.balance || 0)) {
          Swal.showValidationMessage(`Insufficient balance. Maximum withdrawable is $${(userProfile.balance || 0).toFixed(2)}`);
        }
        return numVal;
      }
    }).then(async (result) => {
      if (result.isConfirmed) {
        const withdrawAmount = result.value;
        try {
          const userRef = doc(db, 'users', userProfile.uid);
          const currentBalance = userProfile.balance || 0;
          await updateDoc(userRef, {
            balance: Number((currentBalance - withdrawAmount).toFixed(2))
          });
          Swal.fire({
            title: 'Withdrawal Initiated! 🎉',
            text: `$${withdrawAmount.toFixed(2)} has been successfully wired and deposited to your linked merchant settlement account.`,
            icon: 'success',
            confirmButtonColor: '#003E22'
          });
        } catch (err) {
          Swal.fire('Error', 'Failed to submit payout. Please check connection and retry.', 'error');
        }
      }
    });
  };

  // Handle adding catalog food items
  const handleAddNewFood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodName || !foodPrice) return;

    try {
      const randomId = 'food_' + Math.random().toString(36).substring(2, 11);
      
      let parsedOptions = '[]';
      try {
        const obj = JSON.parse(customGroupsText);
        parsedOptions = JSON.stringify(obj);
      } catch (err) {
        Swal.fire({
          title: 'Invalid Options JSON',
          text: 'Warning: Diet customization Options JSON is invalid. Falling back to default empty options.',
          icon: 'warning',
          confirmButtonColor: '#003E22'
        });
      }

      const payload: MenuItem = {
        id: randomId,
        vendorId: userProfile.uid,
        vendorName: userProfile.restaurantName || userProfile.name,
        name: foodName,
        description: foodDesc,
        price: Number(foodPrice),
        category: foodCategory,
        imageUrl: foodImageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=400',
        customizationOptions: parsedOptions,
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(db, 'menu_items', randomId), payload);

      setFoodName('');
      setFoodDesc('');
      setFoodPrice('');
      setFoodImageUrl('');
      setShowAddModal(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'menu_items');
    }
  };

  const handleDeleteFood = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'menu_items', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `menu_items/${id}`);
    }
  };

  // QR Scanning Simulator Handlers
  const handleQrCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualQrCode) return;
    setScanProcessing(true);
    setScanResult(null);

    const segments = manualQrCode.trim().split(':');
    if (segments[0] !== 'CLAIMSUB' || segments.length < 3) {
      setScanResult({
        success: false,
        message: 'Invalid signature. QR claimed code format unrecognized.'
      });
      setScanProcessing(false);
      return;
    }

    const claimSubId = segments[1];

    try {
      const todayString = new Date().toISOString().split('T')[0];
      const matchDelivery = vendorDeliveries.find(
        d => d.subscriptionId === claimSubId && d.date === todayString && d.status === 'scheduled'
      );

      if (!matchDelivery) {
        const fallbackDelivery = vendorDeliveries.find(
          d => d.subscriptionId === claimSubId && d.status === 'scheduled'
        );

        if (fallbackDelivery) {
          const mDelRef = doc(db, 'deliveries', fallbackDelivery.id);
          await updateDoc(mDelRef, {
            status: 'claimed',
            verifiedByVendorAt: new Date().toISOString()
          });

          setScanResult({
            success: true,
            message: `Pass verified! ${fallbackDelivery.date} delivery claimed for customer dish: ${fallbackDelivery.menuItemName}!`
          });
          setManualQrCode('');
        } else {
          setScanResult({
            success: false,
            message: 'No upcoming scheduled meals found in directory for this subscriber pass.'
          });
        }
      } else {
        const mDelRef = doc(db, 'deliveries', matchDelivery.id);
        await updateDoc(mDelRef, {
          status: 'claimed',
          verifiedByVendorAt: new Date().toISOString()
        });

        setScanResult({
          success: true,
          message: `Success! Today's lunch tray claimed successfully on ${todayString} for: ${matchDelivery.menuItemName}!`
        });
        setManualQrCode('');
      }

      setScanProcessing(false);
    } catch (err) {
      setScanProcessing(false);
      setScanResult({
        success: false,
        message: 'Writing validation failed: Access restricted.'
      });
      handleFirestoreError(err, OperationType.UPDATE, `deliveries`);
    }
  };

  const activeSubCount = vendorSubscriptions.filter(s => s.status === 'active').length;
  const standardCommissionRateText = `${((userProfile.commissionRate || 0.10) * 100).toFixed(0)}%`;

  return (
    <div className="flex bg-[#FAFBF9] min-h-[calc(100vh-4.5rem)] text-neutral-800 font-sans antialiased">
      
      {/* SIDEBAR NAVIGATION - FOREST GREEN (#003E22) */}
      <aside className="w-68 hidden lg:flex flex-col justify-between bg-[#003E22] text-white p-5 select-none shrink-0 border-r border-[#0B4A2D]">
        <div className="space-y-8">
          
          {/* Brand Heading */}
          <div className="space-y-1 py-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#E5B539] text-[#003E22] rounded-xl flex items-center justify-center font-black text-xl shadow-md">
                MP
              </div>
              <div>
                <span className="font-sans font-extrabold text-lg tracking-tight block text-[#FAFBF9] truncate max-w-[10rem]">
                  {userProfile.restaurantName || "Kitchen Unit"}
                </span>
                <span className="text-[9px] font-mono tracking-widest text-[#F2C94C] block uppercase font-bold">Chef Console</span>
              </div>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="space-y-1.5 text-sm">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
                activeTab === 'dashboard'
                  ? 'bg-white text-[#003E22] font-semibold shadow-sm'
                  : 'text-zinc-300 hover:bg-[#0B4A2D] hover:text-white'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Kitchen Overview
            </button>
            <button
              onClick={() => setActiveTab('menu')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
                activeTab === 'menu'
                  ? 'bg-white text-[#003E22] font-semibold'
                  : 'text-zinc-300 hover:bg-[#0B4A2D] hover:text-white'
              }`}
            >
              <Utensils className="w-4 h-4" />
              Publish Dishes
            </button>
            <button
              onClick={() => setActiveTab('deliveries')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
                activeTab === 'deliveries'
                  ? 'bg-white text-[#003E22] font-semibold'
                  : 'text-zinc-300 hover:bg-[#0B4A2D] hover:text-white'
              }`}
            >
              <Calendar className="w-4 h-4" />
              Claim Dispatch Logs
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
                activeTab === 'settings'
                  ? 'bg-white text-[#003E22] font-semibold'
                  : 'text-zinc-300 hover:bg-[#0B4A2D] hover:text-white'
              }`}
            >
              <Sliders className="w-4 h-4" />
              Settlement Settings
            </button>
            <button
              onClick={() => setActiveTab('qr_terminal')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
                activeTab === 'qr_terminal'
                  ? 'bg-white text-[#003E22] font-semibold shadow-sm'
                  : 'text-zinc-300 hover:bg-[#0B4A2D] hover:text-white'
              }`}
            >
              <QrCode className="w-4 h-4" />
              QR Ticket Scanner
            </button>
            <div className="pt-4 border-t border-[#0B4A2D] mt-4 space-y-1">
              <span className="text-[9px] uppercase font-mono tracking-widest text-[#FAFBF9]/40 font-bold px-4">SANDBOX DECK</span>
              <button 
                onClick={() => {
                  Swal.fire({
                    title: 'Merchant Sandbox Online',
                    text: 'Platform services sandbox is 100% operational. Transaction split routing rules are verified active.',
                    icon: 'success',
                    confirmButtonText: 'Great',
                    confirmButtonColor: '#003E22'
                  });
                }}
                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs text-zinc-300 hover:bg-[#0B4A2D] hover:text-white transition-all"
              >
                <HelpCircle className="w-4 h-4" />
                Audit Paystack API
              </button>
            </div>
          </nav>
        </div>

        {/* Support notification */}
        <div className="bg-[#0B4A2D] border border-[#165D3C] p-4 rounded-2xl text-xs relative overflow-hidden mt-6">
          <h4 className="font-bold text-white leading-tight">Need assistance?</h4>
          <p className="text-[10px] text-zinc-300 leading-normal mt-1">Get 24/7 dedicated merchant assistance and kitchen setup support.</p>
        </div>
      </aside>

      {/* MAIN CONTAINER CONTENT AREA */}
      <section className="flex-grow p-4 sm:p-6 lg:p-8 space-y-8 overflow-y-auto w-full max-w-7xl mx-auto">
        
        {/* Mobile menu picker */}
        <div className="lg:hidden flex overflow-x-auto gap-2 pb-2 scrollbar-none border-b border-zinc-200">
          {[
            { id: 'dashboard', name: 'Overview' },
            { id: 'qr_terminal', name: 'QR Scanner' },
            { id: 'menu', name: 'Publish Menu' },
            { id: 'deliveries', name: 'Dispatch Logs' },
            { id: 'settings', name: 'Settlement' }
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
            <span className="text-zinc-400 text-xs font-sans font-medium">Chef Console,</span>
            <h2 className="text-2xl font-sans font-black tracking-tight text-neutral-900">
              {userProfile.restaurantName || userProfile.name}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 border border-zinc-200 rounded-full flex items-center justify-center bg-white cursor-pointer group">
              <Bell className="w-5 h-5 text-zinc-600 group-hover:text-neutral-900" />
              <span className="absolute -top-1 -right-1 bg-amber-500 text-white font-mono text-[9px] w-4.5 h-4.5 rounded-full flex items-center justify-center font-bold border-2 border-white">
                1
              </span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-zinc-200 rounded-full">
              <div className="w-7 h-7 rounded-full bg-brand-accent/25 flex items-center justify-center text-[#003E22] font-mono font-bold text-xs uppercase">
                C
              </div>
              <span className="text-xs text-neutral-800 font-bold hidden md:inline">Chef Lounge</span>
            </div>
          </div>
        </div>

        {/* UPPER KPI CARDS MATRIX */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          
          <div className="p-6 bg-white border border-zinc-200 rounded-2xl shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-zinc-400 block text-[10px] uppercase font-mono tracking-wider font-bold">Total Payout Share</span>
              <p className="text-2.5xl font-mono font-black text-neutral-900">${(userProfile.revenue || 0).toFixed(2)}</p>
              <span className="text-[10px] text-zinc-400 block font-sans">90% net Paystack split</span>
            </div>
            <div className="w-11 h-11 bg-brand-lightgreen/10 text-brand-green rounded-full flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>

          <div className="p-6 bg-[#121A26] text-white border border-[#212E3F] rounded-2xl shadow-lg flex flex-col justify-between space-y-3 relative overflow-hidden">
            <div className="absolute right-0 top-0 w-24 h-24 bg-[#42CA29]/5 rounded-full blur-xl pointer-events-none" />
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-zinc-400 block text-[10px] uppercase font-mono tracking-wider font-bold">Ledger Balance</span>
                <p className="text-2.5xl font-mono font-black text-[#42CA29]">${(userProfile.balance || 0).toFixed(2)}</p>
                <span className="text-[10px] text-zinc-400 block font-sans">Available for instant settlement</span>
              </div>
              <div className="w-11 h-11 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center shrink-0">
                <Wallet className="w-5 h-5" />
              </div>
            </div>
            
            <button 
              onClick={handleVendorWithdraw}
              disabled={(userProfile.balance || 0) < 10}
              className="w-full py-2 bg-[#003E22] hover:bg-[#0B4A2D] text-white text-[11px] font-sans font-extrabold tracking-wider uppercase rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed"
            >
              Withdraw Payout
            </button>
          </div>

          <div className="p-6 bg-white border border-zinc-200 rounded-2xl shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-zinc-400 block text-[10px] uppercase font-mono tracking-wider font-bold">Subscribers</span>
              <p className="text-2.5xl font-mono font-black text-neutral-900">{activeSubCount} active</p>
              <span className="text-[10px] text-zinc-400 block font-sans">Recurring monthly clients</span>
            </div>
            <div className="w-11 h-11 bg-[#FAFBF9] text-zinc-800 rounded-full flex items-center justify-center border border-zinc-200">
              <Utensils className="w-5 h-5" />
            </div>
          </div>

          <div className="p-6 bg-white border border-zinc-200 rounded-2xl shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-zinc-400 block text-[10px] uppercase font-mono tracking-wider font-bold">Commission Rate</span>
              <p className="text-2.5xl font-mono font-black text-neutral-900">{standardCommissionRateText}</p>
              <span className="text-[10px] text-zinc-400 block font-sans">10% Platform Super Admin SLA</span>
            </div>
            <div className="w-11 h-11 bg-[#FAFBF9] text-zinc-800 rounded-full flex items-center justify-center border border-zinc-200">
              <Sliders className="w-5 h-5" />
            </div>
          </div>

        </div>

        {/* TAB 1: DASHBOARD & DISPATCH COUNTER */}
        {activeTab === 'dashboard' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left Bento: Live Handover Verification Desk (5 cols) */}
            <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-1.5 text-zinc-400 font-mono text-[10px] font-bold uppercase tracking-widest">
                  <Scan className="w-4 h-4 text-brand-green animate-pulse" />
                  Gourmet Handoff Desk
                </div>
                <h3 className="text-xl font-sans font-black text-[#003E22]">Verify customer claims</h3>
                <p className="text-zinc-500 text-xs leading-relaxed font-sans">
                  Instruct standard patrons to display their MealPass client app QR Claim Pass. Copy the claim pass value or reference key into the field below to verify and logs meal handovers immediately.
                </p>

                <form onSubmit={handleQrCodeSubmit} className="space-y-2.5 pt-2 text-left">
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-mono tracking-widest text-zinc-400 block font-bold">Enter Scan Signature</label>
                    <input
                      type="text"
                      required
                      value={manualQrCode}
                      onChange={(e) => setManualQrCode(e.target.value)}
                      placeholder="e.g. CLAIMSUB:sub_id:cust_id:time"
                      className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:border-brand-green font-mono"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={scanProcessing}
                    className="w-full py-2.5 bg-[#003E22] hover:bg-[#0B4A2D] text-white rounded-xl text-xs font-bold font-sans flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-xs"
                  >
                    {scanProcessing ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        Accessing Firestore...
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5 text-brand-gold font-bold" />
                        Verify Passenger Pass
                      </>
                    )}
                  </button>
                </form>

                {scanResult && (
                  <div className={`p-4 rounded-xl border text-xs leading-normal ${
                    scanResult.success 
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}>
                    {scanResult.message}
                  </div>
                )}
              </div>

              <div className="p-3 bg-brand-light border border-zinc-100 rounded-xl flex gap-2 text-[10px] text-zinc-500">
                <Info className="w-4 h-4 text-brand-green shrink-0 mt-0.5" />
                <p>Verifying a pass changes delivery calendar logs to <strong className="text-brand-green">CLAIMED</strong>. Payout calculations are parsed to Super Admin ledger sheets.</p>
              </div>
            </div>

            {/* Right Bento: Active subscriber feeds list (7 cols) */}
            <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between space-y-4">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-sans font-bold text-zinc-400 uppercase tracking-widest">Active Client Subscriptions</h3>
                  <span className="font-mono text-zinc-500 font-bold text-xs">{activeSubCount} users</span>
                </div>

                {vendorSubscriptions.length === 0 ? (
                  <div className="text-center py-16 text-zinc-400 text-xs">
                    No customers subscribed yet. Menu items will populate client maps automatically.
                  </div>
                ) : (
                  <div className="divide-y divide-zinc-150 max-h-[300px] overflow-y-auto">
                    {vendorSubscriptions.map(sub => (
                      <div key={sub.id} className="flex items-center justify-between py-3">
                        <div className="space-y-1 text-left">
                          <h4 className="font-sans font-bold text-neutral-900 text-xs sm:text-sm">{sub.customerName}</h4>
                          <span className="text-[10px] text-zinc-500 block font-sans">Plan: {sub.menuItemName} • {sub.planDuration === '30_days' ? '30 Days' : '14 Days'}</span>
                        </div>
                        <div className="text-right">
                          <span className="font-mono text-brand-green text-xs font-bold block">${sub.totalPaid.toFixed(2)}</span>
                          <span className="text-[9px] text-zinc-400 uppercase tracking-wider font-semibold font-mono">Paid split</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-[#FAFBF9] border border-zinc-200 p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between text-xs gap-3">
                <div className="flex items-center gap-2">
                  <ChefHat className="w-5 h-5 text-zinc-400" />
                  <span className="text-zinc-600">Want to test client-flows? Add a dish, then use the auth bypass switch.</span>
                </div>
                <button 
                  onClick={() => setActiveTab('menu')}
                  className="px-3.5 py-1.5 bg-[#003E22] hover:bg-[#0B4A2D] text-white font-bold text-xs rounded-lg transition-all"
                >
                  Publish Menu
                </button>
              </div>
            </div>

          </div>
        )}

        {/* TAB 2: MENU PUBLISH LIST MENU */}
        {activeTab === 'menu' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2.5xl font-sans font-black tracking-tight text-neutral-900">Your Menu Catalog Creator</h2>
                <p className="text-zinc-500 text-sm">Add, remove, and update dishes inside the MealPass search engine instantly.</p>
              </div>
              <button
                onClick={() => setShowAddModal(true)}
                className="px-4.5 py-2.5 bg-[#003E22] hover:bg-[#0B4A2D] text-white font-sans font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4 text-brand-gold" />
                Add New Dish
              </button>
            </div>

            {vendorFoods.length === 0 ? (
              <div className="text-center py-24 bg-white border border-zinc-200 rounded-3xl">
                <Utensils className="w-10 h-10 text-zinc-300 mx-auto mb-3" />
                <h4 className="font-bold text-neutral-800">Your kitchen menu is empty</h4>
                <p className="text-zinc-400 text-xs">Publish your first recipe to get premium subscribers on recurring calendars.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {vendorFoods.map(food => (
                  <div key={food.id} className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-xs hover:border-[#003E22] transition-all flex flex-col justify-between">
                    <div>
                      {food.imageUrl ? (
                        <div className="w-full h-40 overflow-hidden relative border-b border-zinc-100">
                          <img src={food.imageUrl} alt={food.name} className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <div className="w-full h-40 bg-zinc-100 text-zinc-300 font-bold flex items-center justify-center">
                          {food.name[0]}
                        </div>
                      )}
                      
                      <div className="p-5 space-y-1.5 text-left">
                        <div className="flex justify-between items-center">
                          <span className="px-2 py-0.5 bg-[#FAFBF9] border border-zinc-200 rounded text-[9px] font-mono font-bold uppercase tracking-wider text-zinc-500">
                            {food.category}
                          </span>
                          <span className="text-xs font-mono font-bold text-[#003E22]">${food.price.toFixed(2)}</span>
                        </div>
                        <h4 className="font-sans font-bold text-neutral-900 leading-tight text-sm sm:text-base">{food.name}</h4>
                        <p className="text-zinc-500 text-xs leading-normal line-clamp-2">{food.description}</p>
                      </div>
                    </div>

                    <div className="p-5 pt-0 mt-auto border-t border-zinc-50 flex justify-end">
                      <button
                        onClick={() => handleDeleteFood(food.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] text-rose-600 hover:bg-rose-50 rounded-lg font-sans font-bold transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete Dish
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: CLAIMS DELIVERIES LOG */}
        {activeTab === 'deliveries' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2.5xl font-sans font-black tracking-tight text-neutral-900">Your Unified Meals Delivery Ledger</h2>
              <p className="text-zinc-500 text-sm">Observe prep schedules, track client modifications, and confirm completed payouts.</p>
            </div>

            {vendorDeliveries.length === 0 ? (
              <div className="text-center py-20 bg-white border border-zinc-200 rounded-3xl">
                <Calendar className="w-10 h-10 text-zinc-300 mx-auto mb-3" />
                <h4 className="font-bold text-neutral-800">No deliveries registered</h4>
                <p className="text-zinc-400 text-xs">A unified list of subscriber meals scheduled for the next 30 days will display here.</p>
              </div>
            ) : (
              <div className="bg-white border border-zinc-200 rounded-3xl overflow-hidden text-xs text-left">
                <div className="bg-zinc-50 border-b border-zinc-100 px-5 py-4 flex justify-between items-center">
                  <span className="font-semibold text-zinc-500 font-mono">CALENDAR SCHEDULE DISPATCH SYSTEM</span>
                  <span className="font-semibold text-zinc-400 font-mono">{vendorDeliveries.length} schedules total</span>
                </div>

                <div className="divide-y divide-zinc-100 max-h-[500px] overflow-y-auto">
                  {vendorDeliveries.map(del => {
                    const isCompleted = del.status === 'claimed' || del.status === 'delivered';
                    return (
                      <div key={del.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-5 hover:bg-[#FAFBF9] transition-all gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-neutral-800 bg-[#FAFBF9] border border-zinc-200 px-2 py-0.5 rounded">
                              {del.date}
                            </span>
                            <span className={`px-2 py-0.5 text-[8px] font-mono border rounded uppercase font-bold tracking-widest ${
                              isCompleted ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-100 text-amber-800 border-amber-200'
                            }`}>
                              {del.status}
                            </span>
                          </div>
                          <h4 className="font-sans font-bold text-neutral-900 text-sm leading-tight">{del.menuItemName}</h4>
                          <p className="text-zinc-500">Preferences: {del.notes || 'None standard'}</p>
                        </div>

                        {!isCompleted && (
                          <button
                            onClick={async () => {
                              try {
                                await updateDoc(doc(db, 'deliveries', del.id), {
                                  status: 'delivered',
                                  verifiedByVendorAt: new Date().toISOString()
                                });
                              } catch (err) {
                                handleFirestoreError(err, OperationType.UPDATE, `deliveries/${del.id}`);
                              }
                            }}
                            className="px-4 py-2 bg-[#003E22] text-white rounded-xl text-xs font-bold transition-all hover:bg-[#0B4A2D]"
                          >
                            Mark Delivered
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SETTINGS LOGS SETTLEMENT */}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2.5xl font-sans font-black tracking-tight text-neutral-900">Settlement & Paystack configurations</h2>
              <p className="text-zinc-500 text-sm">Review split account settlement variables easily. Transactions are automatically processed with Paystack's split payment system.</p>
            </div>

            <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs space-y-6 text-left">
              <h3 className="font-sans font-extrabold text-[#003E22]">Merchant Payout Ledger Contract</h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs max-w-2xl">
                <div className="space-y-1 py-1 border-b border-zinc-100">
                  <span className="text-zinc-400 block font-mono text-[9px] uppercase">Recipient Merchant Name</span>
                  <p className="font-bold text-neutral-800">{userProfile.restaurantName || userProfile.name}</p>
                </div>
                <div className="space-y-1 py-1 border-b border-zinc-100">
                  <span className="text-zinc-400 block font-mono text-[9px] uppercase">Assigned Vendor UID</span>
                  <p className="font-mono font-bold text-neutral-600">{userProfile.uid}</p>
                </div>
                <div className="space-y-1 py-1 border-b border-zinc-100">
                  <span className="text-zinc-400 block font-mono text-[9px] uppercase">Paystack Split Routing SLA</span>
                  <p className="font-bold text-neutral-800">90% Vendor Share, 10% Super Admin Fee</p>
                </div>
                <div className="space-y-1 py-1 border-b border-zinc-100">
                  <span className="text-zinc-400 block font-mono text-[9px] uppercase">Standard Payout Schedule</span>
                  <p className="font-bold text-neutral-800">Instant settlements per daily scan validation</p>
                </div>
              </div>

              <div className="p-4 bg-brand-light border border-zinc-100 rounded-2xl flex gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-[11px] text-zinc-500 leading-normal">
                  Our sandbox payment infrastructure leverages strict dynamic split routing. When standard consumers subscribe on-pwa, payouts are deposited directly to your Vendor Ledger balance instantly!
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: QR TICKET SCANNER & MEAL REDEMPTION TERMINAL */}
        {activeTab === 'qr_terminal' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2.5xl font-sans font-black tracking-tight text-neutral-900 flex items-center gap-2">
                <QrCode className="w-8 h-8 text-[#003E22]" />
                Kitchen Gourmet QR Scan Checkout Terminal
              </h2>
              <p className="text-zinc-500 text-sm">Scan customer ticket barcodes or simulate diner handoffs here. Ticking a meal instantly decreases their MealPass ticket balance and registers a custom delivery claim.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Left Column: QR Lookup Console */}
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs space-y-5 text-left">
                  <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
                    <Scan className="w-4 h-4 text-emerald-600 animate-pulse" />
                    <span className="font-sans font-bold text-neutral-800 text-sm">QR Laser Reader Simulator</span>
                  </div>

                  <p className="text-zinc-500 text-xs leading-relaxed">
                    Paste standard QR payload signature (e.g. <code>CLAIMSUB:sub_id:cust_id:time</code>) to load the subscriber's physical digital ticket in real time.
                  </p>

                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-[9px] uppercase font-mono tracking-widest text-zinc-400 block font-bold">QR Payload String</label>
                      <input
                        type="text"
                        value={manualQrCode}
                        onChange={(e) => setManualQrCode(e.target.value)}
                        placeholder="e.g. CLAIMSUB:sub_1234:cust_5678:now"
                        className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs font-mono focus:outline-none focus:border-brand-green bg-zinc-50"
                      />
                    </div>

                    <button
                      onClick={async () => {
                        if (!manualQrCode.trim()) {
                          Swal.fire({
                            title: 'Input Required',
                            text: 'Please paste a valid QR signature first!',
                            icon: 'warning',
                            confirmButtonColor: '#003E22'
                          });
                          return;
                        }
                        const segs = manualQrCode.trim().split(':');
                        if (segs[0] !== 'CLAIMSUB' || segs.length < 2) {
                          Swal.fire({
                            title: 'Unrecognized Format',
                            text: 'The code scanned is not a valid MealPass ticket signature.',
                            icon: 'error',
                            confirmButtonColor: '#EF4444'
                          });
                          return;
                        }
                        const targetSubId = segs[1];
                        const matchedSub = vendorSubscriptions.find(s => s.id === targetSubId);
                        if (!matchedSub) {
                          Swal.fire({
                            title: 'Ticket Not Found',
                            text: 'This subscription is either invalid or belongs to another Kitchen Partner workspace.',
                            icon: 'error',
                            confirmButtonColor: '#EF4444'
                          });
                          return;
                        }
                        
                        // Set manualQrCode and load detail view
                        Swal.fire({
                          title: 'Ticket Loaded!',
                          text: `Successfully initialized scan for ${matchedSub.customerName}.`,
                          icon: 'success',
                          timer: 1500,
                          showConfirmButton: false
                        });
                      }}
                      className="w-full py-2.5 bg-[#003E22] hover:bg-[#0B4A2D] text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-4 h-4 text-brand-gold" />
                      De-code Scan Signature
                    </button>
                  </div>
                </div>

                {/* Quick Interactive Selector */}
                <div className="bg-[#F8FAF7] border border-zinc-200 rounded-3xl p-6 text-left space-y-3">
                  <h4 className="font-mono text-[10px] uppercase tracking-widest text-[#003E22] font-black">Simulator: Click Active diner to scan</h4>
                  <p className="text-zinc-500 text-xs">Simulate physical diner counter arrivals. Select an active subscriber below to immediately load and scan their ticket QR Code:</p>
                  
                  {vendorSubscriptions.filter(s => s.status === 'active').length === 0 ? (
                    <p className="text-zinc-400 text-xs italic py-2">No active customer subscriptions currently found in this kitchen.</p>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {vendorSubscriptions.filter(s => s.status === 'active').map(sub => (
                        <button
                          key={sub.id}
                          onClick={() => {
                            setManualQrCode(`CLAIMSUB:${sub.id}:${sub.customerId}:${Date.now()}`);
                          }}
                          className="w-full p-2.5 bg-white border border-zinc-200 hover:border-[#003E22] rounded-xl flex items-center justify-between text-left transition-all group"
                        >
                          <div className="space-y-0.5">
                            <span className="text-xs font-bold text-neutral-800 block group-hover:text-[#003E22]">{sub.customerName}</span>
                            <span className="text-[9px] text-zinc-400 font-mono block">{sub.menuItemName}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] font-mono bg-zinc-100 px-2 py-0.5 rounded-full text-zinc-650 font-bold block">
                              {(sub.mealsRemaining !== undefined ? sub.mealsRemaining : (sub.planDuration === '30_days' ? 30 : 14))} Left
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Subscriber Ticket Details and Live Ticker */}
              <div className="lg:col-span-7">
                {(() => {
                  const currentSubId = manualQrCode.trim().split(':')[1];
                  const activeLoadedSub = vendorSubscriptions.find(s => s.id === currentSubId);

                  if (!activeLoadedSub) {
                    return (
                      <div className="bg-white border border-dashed border-zinc-200 rounded-3xl p-12 text-center h-full flex flex-col items-center justify-center space-y-3">
                        <div className="w-16 h-16 bg-[#003E22]/5 rounded-full flex items-center justify-center text-[#003E22]">
                          <QrCode className="w-8 h-8" />
                        </div>
                        <h4 className="font-sans font-bold text-neutral-800">No scanner payload loaded</h4>
                        <p className="text-zinc-455 text-xs max-w-sm">Please insert a signed barcode payload in the reader console, or click on any of the active sandbox diner presets in the simulator panel to the left.</p>
                      </div>
                    );
                  }

                  const subMealsLeft = activeLoadedSub.mealsRemaining !== undefined ? activeLoadedSub.mealsRemaining : (activeLoadedSub.planDuration === '30_days' ? 30 : 14);
                  const subTotalMeals = activeLoadedSub.totalMeals !== undefined ? activeLoadedSub.totalMeals : (activeLoadedSub.planDuration === '30_days' ? 30 : 14);
                  const progressPct = ((subMealsLeft / Math.max(subTotalMeals, 1)) * 100).toFixed(0);

                  return (
                    <div className="bg-white border border-zinc-200 rounded-3xl p-6 md:p-8 text-left space-y-6 shadow-xs">
                      <div className="flex justify-between items-start gap-4 pb-4 border-b border-zinc-100">
                        <div className="space-y-1">
                          <span className="px-2 py-0.5 bg-[#E5B539]/20 text-[#856404] font-mono font-bold rounded-full text-[9px] uppercase tracking-wider">
                            Realtime Active Pass
                          </span>
                          <h3 className="text-2xl font-sans font-black text-neutral-900">{activeLoadedSub.customerName}</h3>
                          <p className="text-zinc-400 text-xs">{activeLoadedSub.customerEmail}</p>
                        </div>
                        
                        <div className="text-right">
                          <span className="text-xs uppercase font-mono tracking-widest text-[#003E22] font-black block">Ticket Pass ID</span>
                          <span className="font-mono text-xs font-bold text-neutral-500">{activeLoadedSub.id}</span>
                        </div>
                      </div>

                      {/* Dish Details */}
                      <div className="bg-[#FAFBF9] border border-zinc-150 rounded-2xl p-4 flex justify-between items-center">
                        <div className="space-y-1">
                          <span className="text-[9px] uppercase font-mono tracking-widest text-zinc-400 font-bold block">Subscriber Selected Recipe</span>
                          <p className="text-sm font-sans font-extrabold text-[#003E22]">{activeLoadedSub.menuItemName}</p>
                          <span className="text-[10px] text-zinc-500 font-sans block mt-1">
                            Chef note: Cook according to customizations. Refer to main logs for custom groups.
                          </span>
                        </div>
                        <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-2.5 py-1 text-center shrink-0">
                          <span className="text-[9px] uppercase font-mono text-emerald-800 font-bold block">Price Rate</span>
                          <span className="text-xs font-mono font-black text-emerald-800">${activeLoadedSub.price.toFixed(2)} / Day</span>
                        </div>
                      </div>

                      {/* Visual Progress Ticket Balance */}
                      <div className="space-y-3 pb-2">
                        <div className="flex justify-between items-baseline">
                          <span className="text-xs font-bold text-neutral-800">Remaining MealPass Balance</span>
                          <div className="space-x-1 font-mono">
                            <span className="text-2.5xl font-black text-[#003E22]">{subMealsLeft}</span>
                            <span className="text-zinc-400 font-bold">/</span>
                            <span className="text-zinc-500">{subTotalMeals}</span>
                            <span className="text-zinc-400 text-[10px] uppercase font-bold ml-1">Meals left</span>
                          </div>
                        </div>

                        {/* Visual Progress Bar */}
                        <div className="w-full h-3 bg-zinc-100 rounded-full overflow-hidden border border-zinc-200">
                          <div 
                            className="h-full bg-emerald-600 transition-all duration-500 rounded-full"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>

                        <div className="flex justify-between text-[10px] text-zinc-400">
                          <span>Empty</span>
                          <span>{progressPct}% meals remaining</span>
                          <span>Full Pass ({subTotalMeals})</span>
                        </div>
                      </div>

                      {/* Tick off section */}
                      <div className="pt-4 border-t border-zinc-100 flex flex-col sm:flex-row items-center justify-between gap-4 bg-[#EDF3ED]/50 p-4 rounded-2xl border border-dashed border-[#CFDFCF]">
                        <div className="text-left space-y-1">
                          <span className="text-xs font-extrabold text-neutral-800 block">Deduct & log 1 meal?</span>
                          <p className="text-[10px] text-zinc-500 leading-normal max-w-sm">Ticking will immediately reduce 1 meal from this ticket, credit balance ledger, and generate a secure delivery handover stamp.</p>
                        </div>

                        <button
                          onClick={async () => {
                            if (subMealsLeft <= 0) {
                              Swal.fire({
                                title: 'Ticket Exhausted!',
                                text: 'This subscriber has utilized 100% of their meal pass limits. No meals left to tick!',
                                icon: 'error',
                                confirmButtonColor: '#EF4444'
                              });
                              return;
                            }

                            const modalConfirm = await Swal.fire({
                              title: 'Tick Daily Meal? 🍽️',
                              text: `Confirm serving 1 fresh daily meal off ${activeLoadedSub.customerName}'s active ticket?`,
                              icon: 'question',
                              showCancelButton: true,
                              confirmButtonColor: '#003E22',
                              cancelButtonColor: '#EF4444',
                              confirmButtonText: 'Yes, Deduct Ticket!'
                            });

                            if (!modalConfirm.isConfirmed) return;

                            try {
                              // 1. Decrement sub meals Remaining
                              const nextMealsRemaining = subMealsLeft - 1;
                              const isCompletedNow = nextMealsRemaining <= 0;
                              const subRef = doc(db, 'subscriptions', activeLoadedSub.id);
                              await updateDoc(subRef, {
                                mealsRemaining: nextMealsRemaining,
                                status: isCompletedNow ? 'completed' : 'active'
                              });

                              // 2. Generate deliveries receipt stamp
                              const newDelId = 'del_' + Math.random().toString(36).substring(2, 11);
                              const payloadDelivery = {
                                id: newDelId,
                                subscriptionId: activeLoadedSub.id,
                                customerId: activeLoadedSub.customerId,
                                customerName: activeLoadedSub.customerName,
                                vendorId: userProfile.uid,
                                vendorName: userProfile.restaurantName || userProfile.name,
                                menuItemName: activeLoadedSub.menuItemName,
                                date: new Date().toISOString().split('T')[0],
                                status: 'delivered',
                                notes: 'Electronically Ticked via Kitchen QR Terminal Scanner',
                                verifiedByVendorAt: new Date().toISOString(),
                                createdAt: new Date().toISOString()
                              };

                              await setDoc(doc(db, 'deliveries', newDelId), payloadDelivery);

                              // Success Swal
                              Swal.fire({
                                title: 'Ticket Meal Checked! 🎉',
                                text: `${activeLoadedSub.customerName}'s ticket successfully updated. Remaining: ${nextMealsRemaining} meals.`,
                                icon: 'success',
                                confirmButtonColor: '#003E22'
                              });

                              // Clean out Scanner if exhausted, or keep loaded
                              if (isCompletedNow) {
                                setManualQrCode('');
                              }

                            } catch (err) {
                              Swal.fire({
                                title: 'Update Failed',
                                text: 'Access restricted or database connection issue.',
                                icon: 'error',
                                confirmButtonColor: '#EF4444'
                              });
                              handleFirestoreError(err, OperationType.UPDATE, `subscriptions/${activeLoadedSub.id}`);
                            }
                          }}
                          className="px-6 py-2.5 bg-[#003E22] hover:bg-[#0B4A2D] text-white rounded-xl text-xs font-black shadow-md shrink-0 transition-all flex items-center justify-center gap-1.5 cursor-pointer font-sans"
                        >
                          <Check className="w-3.5 h-3.5 text-brand-gold font-bold" />
                          Tick Pass Daily Meal
                        </button>
                      </div>

                    </div>
                  );
                })()}
              </div>

            </div>
          </div>
        )}

      </section>

      {/* DISH CREATION DIALOG WINDOW */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-xl overflow-hidden border border-zinc-100 text-left">
            <div className="p-6 border-b border-zinc-100 flex justify-between items-center">
              <h3 className="text-base font-extrabold text-[#003E22] font-sans">Publish Recipe to MealPass</h3>
              <button 
                onClick={() => setShowAddModal(false)} 
                className="text-zinc-400 hover:text-black text-xl font-bold font-sans cursor-pointer"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleAddNewFood} className="p-6 space-y-4 max-h-[440px] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] uppercase font-mono tracking-widest text-zinc-400 font-bold block">Dish Name</label>
                  <input
                    type="text"
                    required
                    value={foodName}
                    onChange={(e) => setFoodName(e.target.value)}
                    placeholder="e.g. Classic Seafood Fried Rice Pack"
                    className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:border-brand-green"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] uppercase font-mono tracking-widest text-zinc-400 font-bold block">Meal Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={foodPrice}
                    onChange={(e) => setFoodPrice(e.target.value)}
                    placeholder="e.g. 15.00"
                    className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:border-brand-green"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] uppercase font-mono tracking-widest text-zinc-400 font-bold block">Category</label>
                <select
                  value={foodCategory}
                  onChange={(e) => setFoodCategory(e.target.value as any)}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs bg-white focus:outline-none focus:border-brand-green"
                >
                  <option value="Breakfast">Breakfast</option>
                  <option value="Lunch">Lunch</option>
                  <option value="Dinner">Dinner</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] uppercase font-mono tracking-widest text-zinc-400 font-bold block">Detailed Description / Ingredients</label>
                <textarea
                  value={foodDesc}
                  onChange={(e) => setFoodDesc(e.target.value)}
                  placeholder="Contains fresh basmati grains, jumbo shrimps, spring onions, eggs, and sweet peppers."
                  rows={2}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:border-brand-green"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] uppercase font-mono tracking-widest text-zinc-400 font-bold block">Display Photo URL</label>
                <input
                  type="text"
                  value={foodImageUrl}
                  onChange={(e) => setFoodImageUrl(e.target.value)}
                  placeholder="e.g. https://images.unsplash.com/..."
                  className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:border-brand-green"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] uppercase font-mono tracking-widest text-zinc-400 font-bold block flex justify-between">
                  <span>Custom Options (JSON Config structure)</span>
                  <span className="text-[8px] text-zinc-400 capitalize">JSON configuration array</span>
                </label>
                <textarea
                  value={customGroupsText}
                  onChange={(e) => setCustomGroupsText(e.target.value)}
                  rows={5}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs font-mono bg-zinc-50 focus:outline-none"
                />
              </div>

              <div className="flex gap-2 pt-4 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-3 text-xs font-bold border border-zinc-200 text-neutral-600 rounded-xl hover:bg-zinc-50 font-sans"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 text-xs font-bold bg-[#003E22] text-white rounded-xl shadow-md hover:bg-[#0B4A2D] font-sans"
                >
                  Publish Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
