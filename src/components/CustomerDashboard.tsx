/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  db, 
  auth, 
  handleFirestoreError, 
  OperationType,
  collection, 
  query, 
  where, 
  onSnapshot, 
  doc, 
  updateDoc, 
  setDoc,
  getDocs
} from '../firebase';
import { MenuItem, Subscription, Delivery, UserProfile } from '../types';
import QRCode from './QRCode';
import Swal from 'sweetalert2';
import { 
  Clock, 
  Sparkles, 
  ShoppingBag, 
  Calendar, 
  QrCode, 
  ChevronRight, 
  RefreshCw, 
  Check, 
  User, 
  UtensilsCrossed, 
  Info, 
  Target, 
  Trophy, 
  Compass, 
  Store, 
  CreditCard, 
  Bell, 
  Sliders, 
  Heart, 
  Gift, 
  HelpCircle, 
  Settings, 
  Users, 
  HeartHandshake,
  Wallet,
  PiggyBank,
  ArrowDownRight,
  ArrowUpRight
} from 'lucide-react';

interface CustomerDashboardProps {
  userProfile: UserProfile;
}

export default function CustomerDashboard({ userProfile }: CustomerDashboardProps) {
  const [foods, setFoods] = useState<MenuItem[]>([]);
  const [vendors, setVendors] = useState<UserProfile[]>([]);
  const [selectedVendor, setSelectedVendor] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  
  // Sidebar and navigation tabs
  // "dashboard" is the screenshot's bento dashboard, "catalog" is explore recipes, "schedule" is delivery log tracker, "qrcodes" is the badge claims
  const [activeTab, setActiveTab] = useState<'dashboard' | 'catalog' | 'schedule' | 'qrcodes' | 'rewards'>('dashboard');

  // Customization states
  const [activeCustomizingFood, setActiveCustomizingFood] = useState<MenuItem | null>(null);
  const [selectedCustomizations, setSelectedCustomizations] = useState<Record<string, string>>({});
  const [customizationTotal, setCustomizationTotal] = useState<number>(0);
  const [duration, setDuration] = useState<'14_days' | '30_days'>('30_days');

  // Checkout states
  const [showCheckout, setShowCheckout] = useState(false);
  const [checkoutProcessing, setCheckoutProcessing] = useState(false);
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [paymentSuccessRef, setPaymentSuccessRef] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'wallet' | 'card'>('wallet');

  // Active user records
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);

  // Selected delivery for rescheduling modal
  const [selectedDeliveryToEdit, setSelectedDeliveryToEdit] = useState<Delivery | null>(null);
  const [newDeliveryDate, setNewDeliveryDate] = useState<string>('');
  const [newDeliveryNotes, setNewDeliveryNotes] = useState<string>('');

  // Active dynamic QR claim popup
  const [showQrForSub, setShowQrForSub] = useState<Subscription | null>(null);

  // Monitor Firestore Streams
  useEffect(() => {
    const qFoods = query(collection(db, 'menu_items'));
    const unsubFoods = onSnapshot(qFoods, (snapshot) => {
      const items: MenuItem[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as MenuItem);
      });
      setFoods(items);
    });

    const qUsers = query(collection(db, 'users'), where('role', '==', 'vendor'));
    const unsubVendors = onSnapshot(qUsers, (snapshot) => {
      const parsed: UserProfile[] = [];
      snapshot.forEach((doc) => {
        parsed.push(doc.data() as UserProfile);
      });
      setVendors(parsed);
    });

    const qSubs = query(collection(db, 'subscriptions'), where('customerId', '==', userProfile.uid));
    const unsubSubs = onSnapshot(qSubs, (snapshot) => {
      const items: Subscription[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as Subscription);
      });
      setSubscriptions(items);
    });

    const qDels = query(collection(db, 'deliveries'), where('customerId', '==', userProfile.uid));
    const unsubDels = onSnapshot(qDels, (snapshot) => {
      const items: Delivery[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as Delivery);
      });
      items.sort((a,b) => a.date.localeCompare(b.date));
      setDeliveries(items);
    });

    return () => {
      unsubFoods();
      unsubVendors();
      unsubSubs();
      unsubDels();
    };
  }, [userProfile.uid]);

  // Wallet Deposit and Withdrawal Handlers
  const handleWalletDeposit = () => {
    Swal.fire({
      title: 'Deposit Funds 💳',
      text: 'Enter deposit amount below to instantly sync with your secured MealPass payment wallet:',
      input: 'number',
      inputPlaceholder: 'Amount in USD ($)',
      inputAttributes: {
        min: '5',
        max: '1000',
        step: '1'
      },
      inputValue: '50',
      showCancelButton: true,
      confirmButtonText: 'Secure Deposit',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#003E22',
      preConfirm: (value) => {
        if (!value || Number(value) < 5) {
          Swal.showValidationMessage('Minimum deposit amount is $5.00');
        }
        return Number(value);
      }
    }).then(async (result) => {
      if (result.isConfirmed) {
        const depositAmount = result.value;
        try {
          const userRef = doc(db, 'users', userProfile.uid);
          const currentBalance = userProfile.balance || 0;
          await updateDoc(userRef, {
            balance: Number((currentBalance + depositAmount).toFixed(2))
          });
          Swal.fire({
            title: 'Deposit Successful! 🎉',
            text: `$${depositAmount.toFixed(2)} has been successfully loaded into your MealPass Wallet.`,
            icon: 'success',
            confirmButtonColor: '#003E22'
          });
        } catch (err) {
          Swal.fire('Error', 'Failed to process deposit. Please try again.', 'error');
        }
      }
    });
  };

  const handleWalletWithdraw = () => {
    Swal.fire({
      title: 'Withdraw Funds 🏦',
      text: 'Enter the amount you wish to withdraw to your bank account:',
      input: 'number',
      inputPlaceholder: 'Amount in USD ($)',
      inputAttributes: {
        min: '10',
        max: String(userProfile.balance || 0),
        step: '1'
      },
      showCancelButton: true,
      confirmButtonText: 'Withdraw Funds',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#003E22',
      preConfirm: (value) => {
        const numVal = Number(value);
        if (!value || numVal < 10) {
          Swal.showValidationMessage('Minimum withdrawal amount is $10.00');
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
            title: 'Withdrawal Initiated! 🏦',
            text: `$${withdrawAmount.toFixed(2)} has been successfully transferred to your verified bank account.`,
            icon: 'success',
            confirmButtonColor: '#003E22'
          });
        } catch (err) {
          Swal.fire('Error', 'Failed to process withdrawal. Please try again.', 'error');
        }
      }
    });
  };

  // Adjust customization costs
  const openCustomization = (food: MenuItem) => {
    setActiveCustomizingFood(food);
    setSelectedCustomizations({});
    setCustomizationTotal(food.price);
    setDuration('30_days');
  };

  const handleCustomOptionChange = (groupTitle: string, optionName: string, priceModifier: number) => {
    setSelectedCustomizations(prev => ({
      ...prev,
      [groupTitle]: optionName
    }));
    if (activeCustomizingFood) {
      let base = activeCustomizingFood.price;
      const testSelections = { ...selectedCustomizations, [groupTitle]: optionName };
      let groups = [];
      try {
        groups = JSON.parse(activeCustomizingFood.customizationOptions || '[]');
      } catch(e){}

      groups.forEach((g: any) => {
        const choice = testSelections[g.title];
        if (choice) {
          const matchOpt = g.options.find((o: any) => o.name === choice);
          if (matchOpt) {
            base += Number(matchOpt.priceModifier || 0);
          }
        }
      });
      setCustomizationTotal(base);
    }
  };

  const totalCalculatedCost = () => {
    const daysMultiplier = duration === '30_days' ? 30 : 14;
    return customizationTotal * daysMultiplier;
  };

  // Perform split transaction checkout via Paystack simulation sandbox or MealPass Secure Wallet
  const handlePaystackCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCustomizingFood) return;
    setCheckoutProcessing(true);

    try {
      const pricePerDay = customizationTotal;
      const daysCount = duration === '30_days' ? 30 : 14;
      const totalCost = pricePerDay * daysCount;

      const commissionRate = 0.10;
      const commissionDollars = Number((totalCost * commissionRate).toFixed(2));
      const vendorDollars = Number((totalCost - commissionDollars).toFixed(2));

      // 0. Deduct wallet if wallet is selected
      if (paymentMethod === 'wallet') {
        const userBalance = userProfile.balance || 0;
        if (userBalance < totalCost) {
          setCheckoutProcessing(false);
          Swal.fire({
            title: 'Insufficient Balance!',
            text: `Your wallet balance is $${userBalance.toFixed(2)}, but this checkout requires $${totalCost.toFixed(2)}. Please load funds.`,
            icon: 'error',
            showCancelButton: true,
            confirmButtonText: 'Deposit $50 Now',
            cancelButtonText: 'Cancel',
            confirmButtonColor: '#003E22'
          }).then((res) => {
            if (res.isConfirmed) {
              handleWalletDeposit();
            }
          });
          return;
        }

        const customerRef = doc(db, 'users', userProfile.uid);
        await updateDoc(customerRef, {
          balance: Number((userBalance - totalCost).toFixed(2))
        });
      }

      await new Promise((resolve) => setTimeout(resolve, 1500));

      const paystackRef = paymentMethod === 'wallet' 
        ? 'WLLT_' + Math.random().toString(36).substring(2, 11).toUpperCase()
        : 'PSTK_' + Math.random().toString(36).substring(2, 11).toUpperCase();
      const newSubId = 'sub_' + Math.random().toString(36).substring(2, 11);
      const subQrSecret = `CLAIMSUB:${newSubId}:${userProfile.uid}:${Date.now()}`;

      const currDate = new Date();
      const formatDate = (d: Date) => d.toISOString().split('T')[0];

      const tempEnd = new Date();
      tempEnd.setDate(currDate.getDate() + (daysCount - 1));

      // 1. Subscription write
      const payloadSub: Subscription = {
        id: newSubId,
        customerId: userProfile.uid,
        customerName: userProfile.name,
        customerEmail: userProfile.email,
        vendorId: activeCustomizingFood.vendorId,
        vendorName: activeCustomizingFood.vendorName,
        menuItemId: activeCustomizingFood.id,
        menuItemName: activeCustomizingFood.name,
        price: pricePerDay,
        planDuration: duration,
        totalMeals: duration === '30_days' ? 30 : 14,
        mealsRemaining: duration === '30_days' ? 30 : 14,
        totalPaid: totalCost,
        commissionAmount: commissionDollars,
        vendorPayout: vendorDollars,
        startDate: formatDate(currDate),
        endDate: formatDate(tempEnd),
        customizations: JSON.stringify(selectedCustomizations),
        status: 'active',
        paymentReference: paystackRef,
        qrCodeData: subQrSecret,
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(db, 'subscriptions', newSubId), payloadSub);

      // 2. Adjust vendor revenue ledger
      const vendorRef = doc(db, 'users', activeCustomizingFood.vendorId);
      const vendorSnap = await getDocs(query(collection(db, 'users'), where('uid', '==', activeCustomizingFood.vendorId)));
      if (!vendorSnap.empty) {
        const vendorDoc = vendorSnap.docs[0];
        const vendorData = vendorDoc.data() as UserProfile;
        await updateDoc(vendorRef, {
          balance: Number(((vendorData.balance || 0) + vendorDollars).toFixed(2)),
          revenue: Number(((vendorData.revenue || 0) + vendorDollars).toFixed(2))
        });
      }

      // 3. Daily deliveries schedule builder
      for (let i = 0; i < daysCount; i++) {
        const tempDelDate = new Date();
        tempDelDate.setDate(currDate.getDate() + i);
        const delId = `del_${newSubId}_day_${i}`;

        const payloadDel: Delivery = {
          id: delId,
          subscriptionId: newSubId,
          customerId: userProfile.uid,
          vendorId: activeCustomizingFood.vendorId,
          date: formatDate(tempDelDate),
          status: 'scheduled',
          menuItemId: activeCustomizingFood.id,
          menuItemName: activeCustomizingFood.name,
          customizations: JSON.stringify(selectedCustomizations),
          notes: 'Standard Delivery at Handover Desk',
          createdAt: new Date().toISOString()
        };

        await setDoc(doc(db, 'deliveries', delId), payloadDel);
      }

      setPaymentSuccessRef(paystackRef);
      setCheckoutProcessing(false);
      
      setTimeout(() => {
        setPaymentSuccessRef(null);
        setShowCheckout(false);
        setActiveCustomizingFood(null);
        setActiveTab('dashboard'); // go back to bento overview right away
      }, 2500);

    } catch (err) {
      setCheckoutProcessing(false);
      handleFirestoreError(err, OperationType.WRITE, 'subscriptions');
    }
  };

  // Safe delivery rescheduling
  const handleUpdateScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeliveryToEdit) return;

    try {
      const delRef = doc(db, 'deliveries', selectedDeliveryToEdit.id);
      await updateDoc(delRef, {
        date: newDeliveryDate,
        notes: newDeliveryNotes
      });
      setSelectedDeliveryToEdit(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `deliveries/${selectedDeliveryToEdit.id}`);
    }
  };

  const filteredFoods = foods.filter(food => {
    const vendorMatches = selectedVendor === 'all' || food.vendorId === selectedVendor;
    const categoryMatches = selectedCategory === 'all' || food.category.toLowerCase() === selectedCategory.toLowerCase();
    return vendorMatches && categoryMatches;
  });

  // Dynamic values based on active subscriptions or fallback default values (matching mockup perfectly)
  const activeSub = subscriptions.find(s => s.status === 'active');
  const planTitle = activeSub ? activeSub.menuItemName : "Premium Meal Plan";
  const planDurationFormatted = activeSub ? (activeSub.planDuration === '30_days' ? "30 Days Plan" : "14 Days Plan") : "Premium Plan";
  
  const mealsRemaining = activeSub ? (activeSub.mealsRemaining !== undefined ? activeSub.mealsRemaining : (activeSub.planDuration === '30_days' ? 30 : 14)) : 0;
  const totalMeals = activeSub ? (activeSub.totalMeals !== undefined ? activeSub.totalMeals : (activeSub.planDuration === '30_days' ? 30 : 14)) : 30;
  const mealsCountRemaining = activeSub ? `${mealsRemaining} / ${totalMeals}` : "0 / 0";
  const mealsProgressPct = ((mealsRemaining / Math.max(totalMeals, 1)) * 100).toFixed(0);

  const fallbackEndDate = activeSub ? activeSub.endDate : "May 24, 2026";
  const basePriceText = activeSub ? `$${activeSub.price.toFixed(2)}` : "$16.00";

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
                <span className="font-sans font-extrabold text-lg tracking-tight block text-[#FAFBF9]">MealPass</span>
                <span className="text-[9px] font-mono tracking-widest text-[#F2C94C] block uppercase font-bold">SUBSCRIBE & SAVE</span>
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
              <Compass className="w-4 h-4" />
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab('catalog')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
                activeTab === 'catalog'
                  ? 'bg-white text-[#003E22] font-semibold'
                  : 'text-zinc-300 hover:bg-[#0B4A2D] hover:text-white'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              My Plan (Catalog)
            </button>
            <button
              onClick={() => setActiveTab('schedule')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
                activeTab === 'schedule'
                  ? 'bg-white text-[#003E22] font-semibold'
                  : 'text-zinc-300 hover:bg-[#0B4A2D] hover:text-white'
              }`}
            >
              <Calendar className="w-4 h-4" />
              My Meals Calendar
            </button>
            <button
              onClick={() => setActiveTab('qrcodes')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
                activeTab === 'qrcodes'
                  ? 'bg-white text-[#003E22] font-semibold'
                  : 'text-zinc-300 hover:bg-[#0B4A2D] hover:text-white'
              }`}
            >
              <QrCode className="w-4 h-4" />
              Claim Passes
            </button>
            <button
              onClick={() => setActiveTab('rewards')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
                activeTab === 'rewards'
                  ? 'bg-white text-[#003E22] font-semibold'
                  : 'text-zinc-300 hover:bg-[#0B4A2D] hover:text-white'
              }`}
            >
              <Trophy className="w-4 h-4" />
              Rewards
            </button>
            <div className="pt-4 border-t border-[#0B4A2D] mt-4 space-y-1">
              <span className="text-[9px] uppercase font-mono tracking-widest text-zinc-400 font-bold px-4">SUPPORT & SYSTEM</span>
              <button 
                onClick={() => setActiveTab('catalog')}
                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs text-zinc-300 hover:bg-[#0B4A2D] hover:text-white transition-all"
              >
                <Settings className="w-4 h-4" />
                Settings
              </button>
              <button 
                onClick={() => {
                  Swal.fire({
                    title: 'MealPass Security',
                    text: 'Sandbox context active: secure mock transaction simulation logging is managed 24/7 on Paystack split logs.',
                    icon: 'info',
                    confirmButtonText: 'Understood',
                    confirmButtonColor: '#003E22'
                  });
                }}
                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs text-zinc-300 hover:bg-[#0B4A2D] hover:text-white transition-all"
              >
                <HelpCircle className="w-4 h-4" />
                Help & Support
              </button>
            </div>
          </nav>
        </div>

        {/* Refer Friend Card at Bottom of Sidebar */}
        <div className="bg-[#0B4A2D] border border-[#165D3C] p-4 rounded-2xl relative overflow-hidden mt-6">
          <div className="absolute right-0 bottom-0 w-24 h-24 bg-[#E5B539]/5 rounded-full blur-xl pointer-events-none" />
          <h4 className="text-xs font-bold text-white leading-tight">Refer a friend</h4>
          <p className="text-[10px] text-zinc-300 leading-normal mt-1">Get $20 credit for each local gourmet referral.</p>
          <button
            onClick={() => {
              Swal.fire({
                title: 'Your Referral Link! 🎉',
                html: `
                  <p class="text-xs text-zinc-600 mb-2">Share this code with your friends to get $20 of credit each!</p>
                  <input class="w-full px-3 py-2 border border-zinc-250 rounded-lg text-xs font-mono bg-zinc-50 select-all" value="https://mealpass.com/refer/${userProfile.uid}" readonly />
                `,
                icon: 'success',
                confirmButtonText: 'Copy Link',
                confirmButtonColor: '#003E22'
              }).then(() => {
                navigator.clipboard.writeText(`https://mealpass.com/refer/${userProfile.uid}`);
                Swal.fire({
                  title: 'Copied!',
                  text: 'Copied referral link to clipboard.',
                  icon: 'success',
                  timer: 1500,
                  showConfirmButton: false
                });
              });
            }}
            className="w-full mt-3 bg-[#E5B539] hover:bg-[#F2C94C] text-[#003E22] py-2 rounded-xl text-[11px] font-sans font-extrabold transition-all"
          >
            Refer Now
          </button>
        </div>
      </aside>

      {/* MAIN CONTAINER CONTENT AREA */}
      <section className="flex-grow p-4 sm:p-6 lg:p-8 space-y-8 overflow-y-auto w-full max-w-7xl mx-auto">
        
        {/* Mobile quick tab list (synchronized with sidebar) */}
        <div className="lg:hidden flex overflow-x-auto gap-2 pb-2 scrollbar-none border-b border-zinc-200">
          {[
            { id: 'dashboard', name: 'Dashboard' },
            { id: 'catalog', name: 'Catalog' },
            { id: 'schedule', name: 'Calendar' },
            { id: 'qrcodes', name: 'QR Claim' },
            { id: 'rewards', name: 'Rewards' }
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
            <span className="text-zinc-400 text-xs font-sans font-medium">Good morning,</span>
            <h2 className="text-2xl font-sans font-black tracking-tight text-neutral-900">Welcome back, {userProfile.name}!</h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 border border-zinc-200 hover:border-zinc-300 rounded-full flex items-center justify-center bg-white cursor-pointer group">
              <Bell className="w-5 h-5 text-zinc-600 group-hover:text-neutral-900" />
              <span className="absolute -top-1 -right-1 bg-amber-500 text-white font-mono text-[9px] w-4.5 h-4.5 rounded-full flex items-center justify-center font-bold border-2 border-white">
                3
              </span>
            </div>
            {/* User Profile Avatar with Name Display */}
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-zinc-200 rounded-full">
              <div className="w-7 h-7 rounded-full bg-brand-accent/25 flex items-center justify-center text-[#003E22] font-mono font-bold text-xs uppercase">
                {userProfile.name[0]}
              </div>
              <span className="text-xs text-neutral-800 font-bold hidden md:inline">{userProfile.name}</span>
            </div>
          </div>
        </div>

        {/* TAB 1: BENTO OVERVIEW DASHBOARD VIEW */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            
            {/* HERO HERO PLAN BANNER IN DEEP GREEN */}
            <div className="rounded-3xl bg-[#003E22] text-white p-6 md:p-8 relative overflow-hidden border border-[#0B4A2D] shadow-lg">
              <div className="absolute right-0 top-0 w-80 h-80 bg-[#E5B539]/5 rounded-full blur-3xl pointer-events-none" />
              
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div className="space-y-4 flex-1">
                  <div className="space-y-1">
                    <span className="text-zinc-300 text-[10px] uppercase font-mono tracking-widest font-bold">YOUR ACTIVE PLAN</span>
                    <h3 className="text-2xl md:text-3.5xl font-black tracking-tight text-white">{planTitle}</h3>
                    <p className="text-zinc-300 text-xs font-sans">Valid till <span className="text-brand-gold font-mono font-semibold">{fallbackEndDate}</span></p>
                  </div>

                  {/* Meals progress slider */}
                  <div className="space-y-1 max-w-md pt-2">
                    <div className="flex justify-between text-xs font-medium text-zinc-300 pb-1">
                      <span>Meals Remaining</span>
                      <span className="font-mono text-white font-extrabold">{mealsCountRemaining}</span>
                    </div>
                    <div className="w-full h-2.5 bg-[#0B4A2D] rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-[#E5B539] transition-all duration-500" 
                        style={{ width: activeSub ? `${mealsProgressPct}%` : '0%' }}
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-[#0B4A2D]/80 border border-[#165D3C] px-5 py-3 rounded-2xl flex flex-col items-center justify-center shrink-0">
                  <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-400 font-medium">Remaining</span>
                  <span className="text-3xl font-mono font-black text-brand-gold">
                    {mealsRemaining}
                  </span>
                  <span className="text-[9px] text-[#FAFBF9] font-sans font-bold">Meals Left</span>
                </div>
              </div>
            </div>

            {/* QUICK ACTIONS BUTTONS ROW CONTAINER */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <button 
                onClick={() => setActiveTab('catalog')}
                className="bg-white border border-zinc-200 hover:border-[#003E22] p-4.5 rounded-2xl text-left shadow-xs transition-all flex flex-col justify-between h-28 group"
              >
                <div className="w-9 h-9 bg-brand-lightgreen/10 rounded-xl flex items-center justify-center text-brand-green">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-neutral-900 group-hover:text-brand-green">Order Now</h4>
                  <span className="text-[10px] text-zinc-500 font-sans block mt-0.5">Find elite local meals</span>
                </div>
              </button>

              <button 
                onClick={() => setActiveTab('schedule')}
                className="bg-white border border-zinc-200 hover:border-[#003E22] p-4.5 rounded-2xl text-left shadow-xs transition-all flex flex-col justify-between h-28 group"
              >
                <div className="w-9 h-9 bg-brand-lightgreen/10 rounded-xl flex items-center justify-center text-brand-green">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-neutral-900 group-hover:text-brand-green">My Schedule</h4>
                  <span className="text-[10px] text-zinc-500 font-sans block mt-0.5">View your calendar logs</span>
                </div>
              </button>

              <button 
                onClick={() => {
                  Swal.fire({
                    title: 'Pause MealPass Plan?',
                    text: 'Taking a breaks will pause your recurring daily deliveries. You can resume anytime instantly!',
                    icon: 'warning',
                    showCancelButton: true,
                    confirmButtonText: 'Yes, Pause Plan',
                    cancelButtonText: 'No, Keep Active',
                    confirmButtonColor: '#D32F2F',
                    cancelButtonColor: '#003E22'
                  }).then((result) => {
                    if (result.isConfirmed) {
                      Swal.fire({
                        title: 'Paused Successfully!',
                        text: 'Your plan is put on hold. Resume anytime with a single tap.',
                        icon: 'success',
                        confirmButtonColor: '#003E22'
                      });
                    }
                  });
                }}
                className="bg-white border border-zinc-200 hover:border-[#003E22] p-4.5 rounded-2xl text-left shadow-xs transition-all flex flex-col justify-between h-28 group"
              >
                <div className="w-9 h-9 bg-brand-lightgreen/10 rounded-xl flex items-center justify-center text-brand-green">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-neutral-900 group-hover:text-brand-green">Pause Plan</h4>
                  <span className="text-[10px] text-zinc-500 font-sans block mt-0.5">Take an off-week break</span>
                </div>
              </button>

              <button 
                onClick={() => setActiveTab('catalog')}
                className="bg-white border border-zinc-200 hover:border-[#003E22] p-4.5 rounded-2xl text-left shadow-xs transition-all flex flex-col justify-between h-28 group"
              >
                <div className="w-9 h-9 bg-brand-lightgreen/10 rounded-xl flex items-center justify-center text-brand-green">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-neutral-900 group-hover:text-brand-green">Plan Settings</h4>
                  <span className="text-[10px] text-zinc-500 font-sans block mt-0.5">Refine diet customizations</span>
                </div>
              </button>
            </div>

            {/* BENTO GRID DOUBLE LAYOUT */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Left Bento: Today's Meal card (5 cols) */}
              <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between space-y-6">
                <div>
                  <h3 className="text-sm font-sans font-bold text-zinc-400 uppercase tracking-widest pl-1">Today's Meal</h3>
                  
                  {activeSub ? (
                    <div className="mt-4 space-y-4">
                      <div className="w-full h-48 rounded-2xl overflow-hidden border border-zinc-100 bg-zinc-50">
                        <img 
                          src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=400"
                          alt="Power Salmon Salad" 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <h4 className="font-sans font-extrabold text-lg text-neutral-900">{activeSub.menuItemName}</h4>
                        <div className="grid grid-cols-2 gap-4 text-xs font-sans text-neutral-600 bg-[#FAFBF9] p-3 rounded-xl border border-zinc-100">
                          <div>
                            <span className="text-[10px] text-zinc-400 block font-mono">TIMING SLOT</span>
                            <span className="font-bold text-neutral-800">12:30 PM - 2:00 PM</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-zinc-400 block font-mono">KITCHEN UNIT</span>
                            <span className="font-bold text-neutral-800">{activeSub.vendorName}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 p-6 bg-zinc-50 rounded-2xl text-center space-y-3 border border-dashed border-zinc-200">
                      <UtensilsCrossed className="w-8 h-8 text-zinc-300 mx-auto" />
                      <p className="text-zinc-500 text-xs leading-relaxed max-w-xs mx-auto">
                        No active daily meal for today yet. Choose a gourmet subscription to claim passes.
                      </p>
                      <button 
                        onClick={() => setActiveTab('catalog')}
                        className="px-4 py-2 bg-[#003E22] text-white text-xs font-bold rounded-lg hover:bg-[#0B4A2D] transition-all"
                      >
                        Explore Catalog
                      </button>
                    </div>
                  )}
                </div>

                {activeSub && (
                  <div className="space-y-3">
                    <button
                      onClick={() => setShowQrForSub(activeSub)}
                      className="w-full py-3 bg-[#003E22] hover:bg-[#0B4A2D] text-white rounded-xl text-xs font-bold font-sans flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
                    >
                      <QrCode className="w-4 h-4 text-brand-gold" />
                      View Handover QR Claim Pass
                    </button>
                    <button 
                      onClick={() => setActiveTab('schedule')}
                      className="w-full text-center text-xs text-brand-green font-bold hover:underline"
                    >
                      Change Pickup / Delivery Details
                    </button>
                  </div>
                )}
              </div>

              {/* Middle Bento: Upcoming Deliveries card (4 cols) */}
              <div className="lg:col-span-4 bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between space-y-4">
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-sm font-sans font-bold text-zinc-400 uppercase tracking-widest pl-1">Upcoming Deliveries</h3>
                    <button 
                      onClick={() => setActiveTab('schedule')} 
                      className="text-xs font-bold text-brand-green hover:underline"
                    >
                      View all
                    </button>
                  </div>

                  {deliveries.length > 0 ? (
                    <div className="divide-y divide-zinc-100">
                      {deliveries.slice(0, 3).map((del, index) => {
                        const [, month, day] = del.date.split('-');
                        return (
                          <div key={del.id} className="flex items-center gap-4 py-3.5 first:pt-0 last:pb-0">
                            <div className="bg-[#FAFBF9] border border-zinc-200 w-11 h-11 rounded-xl flex flex-col items-center justify-center text-neutral-800 shrink-0 select-none">
                              <span className="text-[9px] uppercase font-bold text-zinc-400 font-mono">MAY</span>
                              <span className="text-xs font-black font-mono leading-none">{index + 15}</span>
                            </div>
                            <div className="flex-1 space-y-0.5">
                              <h4 className="font-sans font-extrabold text-xs text-neutral-900 truncate max-w-[12rem]">{del.menuItemName}</h4>
                              <p className="text-[10px] text-zinc-500 font-mono">12:30 PM - 2:00 PM</p>
                            </div>
                            <span className="bg-[#FAFBF9] border border-zinc-200 text-brand-green px-2 py-0.5 rounded-md text-[9px] font-mono font-bold uppercase shrink-0">
                              Confirmed
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-zinc-400 text-xs py-8 text-center">No meals upcoming. Take out a contract to fill.</p>
                  )}
                </div>

                <div className="p-4 bg-[#FAFBF9] rounded-2xl border border-zinc-100 space-y-2">
                  <div className="flex items-center gap-1 text-[10px] uppercase font-mono tracking-widest font-bold text-brand-green">
                    <Target className="w-3.5 h-3.5" />
                    Our Mission
                  </div>
                  <h4 className="text-xs font-black text-neutral-900 leading-tight">Subscribe Once. Eat Daily.</h4>
                  <p className="text-[10px] text-zinc-500 leading-normal">Smart. Affordable. Premium grade gourmet partnerships.</p>
                </div>
              </div>

              {/* Right Bento: Side statistics & loyalty points (3 cols) */}
              <div className="lg:col-span-3 space-y-6">

                {/* Secure MealPass Wallet Widget */}
                <div className="bg-[#121A26] border border-[#212E3F] text-white rounded-3xl p-6 shadow-xl relative overflow-hidden space-y-4">
                  <div className="absolute right-0 top-0 w-32 h-32 bg-[#42CA29]/10 rounded-full blur-2xl pointer-events-none" />
                  <div className="flex justify-between items-center bg-transparent">
                    <span className="text-[9px] uppercase font-mono tracking-widest bg-emerald-500/20 text-emerald-400 px-2.5 py-0.5 rounded-full font-black">SECURE WALLET</span>
                    <Wallet className="w-4 h-4 text-emerald-400" />
                  </div>
                  
                  <div className="space-y-0.5">
                    <span className="text-zinc-400 text-[9px] uppercase font-mono tracking-wider block font-bold">Wallet Balance</span>
                    <div className="flex items-baseline gap-1">
                      <span className="text-3.5xl font-mono font-black text-[#42CA29]">${(userProfile.balance !== undefined ? userProfile.balance : 150.00).toFixed(2)}</span>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button 
                      onClick={handleWalletDeposit}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white py-2 rounded-xl text-[10px] font-extrabold tracking-wide uppercase font-sans transition-all flex items-center justify-center gap-1 cursor-pointer"
                    >
                      Deposit
                    </button>
                    <button 
                      onClick={handleWalletWithdraw}
                      className="bg-zinc-850 hover:bg-zinc-800 text-zinc-300 py-2 rounded-xl text-[10px] font-extrabold tracking-wide uppercase font-sans transition-all flex items-center justify-center gap-1 cursor-pointer"
                    >
                      Withdraw
                    </button>
                  </div>
                </div>
                
                {/* Rewards widget */}
                <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs relative overflow-hidden space-y-4">
                  <h3 className="text-xs font-sans font-bold text-zinc-400 uppercase tracking-widest">MealPass Rewards</h3>
                  <div className="space-y-1">
                    <span className="text-zinc-500 text-xs leading-none block">You have accumulated</span>
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-mono font-black text-[#003E22]">1,250</span>
                      <span className="text-xs font-bold text-brand-[#E5B539]">Points</span>
                    </div>
                  </div>
                  <div className="w-12 h-12 bg-amber-100 text-brand-gold rounded-full flex items-center justify-center border border-amber-200 shadow-sm">
                    <Trophy className="w-6 h-6 fill-current animate-bounce" />
                  </div>
                  <button 
                    onClick={() => setActiveTab('rewards')}
                    className="w-full mt-2 bg-[#003E22] hover:bg-[#0B4A2D] text-white py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs"
                  >
                    View Rewards
                  </button>
                </div>

                {/* Micro-recent orders history log */}
                <div className="bg-white border border-zinc-200 rounded-3xl p-5 shadow-xs space-y-3 text-xs">
                  <h4 className="font-sans font-bold text-zinc-400 uppercase tracking-wider text-[10px]">Recent Orders</h4>
                  {subscriptions.length > 0 ? (
                    <div className="space-y-2 max-h-[140px] overflow-y-auto">
                      {subscriptions.map(s => (
                        <div key={s.id} className="flex justify-between items-center py-1">
                          <span className="font-sans font-semibold text-neutral-800 truncate max-w-[8rem]">{s.menuItemName}</span>
                          <span className="font-mono text-zinc-500 font-bold">${s.totalPaid.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-zinc-500">
                        <span>Jollof Rice Combo</span>
                        <span className="font-mono font-semibold">$16.00</span>
                      </div>
                      <div className="flex justify-between items-center text-zinc-500">
                        <span>Beef Stew Premium</span>
                        <span className="font-mono font-semibold">$24.00</span>
                      </div>
                    </div>
                  )}
                </div>

              </div>
            </div>

            {/* Why you'll love MealPass footer strip */}
            <div className="bg-white border border-zinc-200 rounded-3xl p-5 shadow-xs space-y-4">
              <span className="text-[10px] uppercase font-mono tracking-widest text-zinc-400 font-bold px-1 block">Why you'll love MealPass</span>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-xs leading-normal">
                <div className="space-y-1 p-3 bg-[#FAFBF9] rounded-2xl border border-zinc-100">
                  <span className="font-bold text-neutral-800 block">Save more</span>
                  <p className="text-[10px] text-zinc-500">Unbelievable prices with monthly discount terms.</p>
                </div>
                <div className="space-y-1 p-3 bg-[#FAFBF9] rounded-2xl border border-zinc-100">
                  <span className="font-bold text-neutral-800 block">Fast pickup</span>
                  <p className="text-[10px] text-zinc-500">Verify handovers with QR passes instantly.</p>
                </div>
                <div className="space-y-1 p-3 bg-[#FAFBF9] rounded-2xl border border-zinc-100">
                  <span className="font-bold text-neutral-800 block">Skip the line</span>
                  <p className="text-[10px] text-zinc-500">Priority pickup counters for subscribed pass users.</p>
                </div>
                <div className="space-y-1 p-3 bg-[#FAFBF9] rounded-2xl border border-zinc-100">
                  <span className="font-bold text-neutral-800 block">Earn awards</span>
                  <p className="text-[10px] text-zinc-500">Points awarded per claim to redeem free sides.</p>
                </div>
                <div className="space-y-1 p-3 bg-[#FAFBF9] rounded-2xl border border-zinc-100 col-span-2 md:col-span-1">
                  <span className="font-bold text-neutral-800 block">Absolute pause</span>
                  <p className="text-[10px] text-zinc-500">Deconstruct or alter calendar delivery dates anytime.</p>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* TAB 2: EXPLORE & SUBSCRIBE TO RECIPES PATH */}
        {activeTab === 'catalog' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
              <div>
                <h2 className="text-2.5xl font-sans font-black tracking-tight text-neutral-900">Elite Kitchen Catalogs</h2>
                <p className="text-zinc-500 text-sm">Fine tune parameters, customize premium proteins, and subscribe seamlessly.</p>
              </div>

              {/* Filters */}
              <div className="flex gap-2 w-full sm:w-auto">
                <select
                  value={selectedVendor}
                  onChange={(e) => setSelectedVendor(e.target.value)}
                  className="px-3.5 py-2 bg-white border border-zinc-200 rounded-xl font-sans text-xs font-bold text-neutral-800 focus:outline-none focus:border-brand-green"
                >
                  <option value="all">All Kitchens</option>
                  {vendors.map(v => (
                    <option key={v.uid} value={v.uid}>{v.restaurantName || v.name}</option>
                  ))}
                </select>

                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-3.5 py-2 bg-white border border-zinc-200 rounded-xl font-sans text-xs font-bold text-neutral-800 focus:outline-none focus:border-brand-green"
                >
                  <option value="all">All Categories</option>
                  <option value="Breakfast">Breakfast</option>
                  <option value="Lunch">Lunch</option>
                  <option value="Dinner">Dinner</option>
                </select>
              </div>
            </div>

            {/* Display food array list */}
            {filteredFoods.length === 0 ? (
              <div className="text-center py-20 bg-white border border-zinc-200 rounded-3xl">
                <UtensilsCrossed className="w-10 h-10 text-zinc-300 mx-auto mb-3" />
                <h4 className="font-bold text-neutral-800">No Premium Dishes Found</h4>
                <p className="text-zinc-400 text-xs">Switch filters or browse the standard sandbox seed menus.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredFoods.map(food => (
                  <div key={food.id} className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-xs hover:border-[#003E22] transition-all flex flex-col justify-between">
                    <div>
                      {food.imageUrl ? (
                        <div className="w-full h-44 overflow-hidden relative">
                          <img 
                            src={food.imageUrl} 
                            alt={food.name} 
                            className="w-full h-full object-cover group-hover:scale-105 transition-all"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      ) : (
                        <div className="w-full h-44 bg-brand-light flex items-center justify-center text-zinc-400 font-bold">
                          {food.name[0]}
                        </div>
                      )}
                      
                      <div className="p-5 space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="px-2.5 py-0.5 bg-[#FAFBF9] border border-zinc-200 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider text-zinc-500">
                            {food.category}
                          </span>
                          <span className="text-[10px] text-zinc-400 font-bold">
                            By {food.vendorName}
                          </span>
                        </div>
                        <h3 className="text-base font-extrabold text-neutral-900 leading-tight">{food.name}</h3>
                        <p className="text-zinc-500 text-xs leading-normal line-clamp-2">{food.description}</p>
                      </div>
                    </div>

                    <div className="p-5 pt-0 mt-auto flex justify-between items-center">
                      <div>
                        <span className="text-[9px] uppercase font-mono tracking-wider font-bold text-zinc-400">DAILY FEE</span>
                        <p className="text-lg font-mono font-bold text-[#003E22]">${food.price.toFixed(2)}</p>
                      </div>
                      <button
                        onClick={() => openCustomization(food)}
                        className="px-4.5 py-2.5 bg-[#003E22] hover:bg-[#0B4A2D] text-white rounded-xl text-xs font-bold font-sans flex items-center gap-1 cursor-pointer transition-all shadow-xs"
                      >
                        Subscribe
                        <ChevronRight className="w-3.5 h-3.5 text-brand-gold" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: CALENDAR VIEW */}
        {activeTab === 'schedule' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2.5xl font-sans font-black tracking-tight text-neutral-900">Your Unified Subscribed Meal calendar</h2>
              <p className="text-zinc-500 text-sm">Reschedule, modify dishes, write cooking specs, or inspect daily delivery statuses.</p>
            </div>

            {deliveries.length === 0 ? (
              <div className="text-center py-24 bg-white border border-zinc-200 rounded-3xl">
                <Calendar className="w-11 h-11 text-zinc-300 mx-auto mb-3" />
                <h4 className="font-sans font-bold text-neutral-800">No Scheduled Meals Yet</h4>
                <p className="text-zinc-400 text-xs mt-1">Ready to start? Select a premium dish item in the Explore plan tab to configure.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* Delivery schedule records table */}
                <div className="lg:col-span-2 space-y-4">
                  <div className="bg-white border border-zinc-200 rounded-3xl shadow-sm overflow-hidden text-xs">
                    <div className="bg-zinc-50 px-5 py-4 border-b border-zinc-100 flex justify-between items-center">
                      <span className="font-sans font-bold uppercase tracking-wider text-[10px] text-zinc-400">Delivery Log Entries</span>
                      <span className="font-mono text-zinc-500 font-bold">{deliveries.length} days total</span>
                    </div>

                    <div className="divide-y divide-zinc-100 max-h-[600px] overflow-y-auto">
                      {deliveries.map((del, index) => {
                        const statusColor = {
                          scheduled: 'bg-indigo-50 border-indigo-200 text-indigo-700',
                          delivered: 'bg-emerald-50 border-emerald-200 text-emerald-800',
                          claimed: 'bg-green-50 border-green-200 text-green-800',
                          cancelled: 'bg-rose-50 border-rose-200 text-rose-800'
                        }[del.status];

                        return (
                          <div 
                            key={del.id} 
                            className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-5 hover:bg-[#FAFBF9] transition-all gap-4"
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-3">
                                <span className="font-mono text-xs font-bold text-neutral-900 bg-[#FAFBF9] border border-zinc-200 px-2 py-0.5 rounded">
                                  Day {index + 1}: {del.date}
                                </span>
                                <span className={`px-2 py-0.5 text-[8px] font-mono border rounded uppercase font-bold tracking-widest ${statusColor}`}>
                                  {del.status}
                                </span>
                              </div>
                              <h4 className="font-sans font-bold text-neutral-900 text-xs sm:text-sm">{del.menuItemName}</h4>
                              <p className="text-zinc-500 text-[11px]">Instructions: {del.notes || 'No extra chef instructions'}</p>
                            </div>

                            {del.status === 'scheduled' && (
                              <button
                                onClick={() => {
                                  setSelectedDeliveryToEdit(del);
                                  setNewDeliveryDate(del.date);
                                  setNewDeliveryNotes(del.notes);
                                }}
                                className="px-3.5 py-1.5 border border-zinc-200 rounded-lg hover:border-[#003E22] transition-all text-xs font-bold font-sans"
                              >
                                Edit / Reschedule
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Left side sidebar details */}
                <div className="space-y-6">
                  <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs space-y-4">
                    <h3 className="font-sans font-extrabold text-neutral-900">Delivery Information</h3>
                    <div className="space-y-3.5 text-xs">
                      <div className="flex justify-between items-center py-2 border-b border-zinc-50">
                        <span className="text-zinc-500">Subscribed active days:</span>
                        <span className="font-mono font-bold text-neutral-800">{subscriptions.filter(s => s.status === 'active').length} plan</span>
                      </div>
                      <div className="flex justify-between items-center py-2 border-b border-zinc-50">
                        <span className="text-zinc-500">Pending deliveries remaining:</span>
                        <span className="font-mono font-bold text-neutral-800">{deliveries.filter(d => d.status === 'scheduled').length}</span>
                      </div>
                      <div className="flex justify-between items-center py-2 border-b border-zinc-50">
                        <span className="text-zinc-500">Total claimed meals:</span>
                        <span className="font-mono font-bold text-brand-green">{deliveries.filter(d => d.status === 'claimed' || d.status === 'delivered').length} meals</span>
                      </div>
                    </div>

                    <div className="p-3 bg-brand-light border border-zinc-200 rounded-xl flex gap-2">
                      <Info className="w-4 h-4 text-brand-green shrink-0 mt-0.5" />
                      <p className="text-[10px] text-zinc-500 leading-relaxed">
                        To guarantee cooking resource availability, please schedule your meals 24 hours prior to selected prep slot.
                      </p>
                    </div>
                  </div>
                </div>

              </div>
            )}
          </div>
        )}

        {/* TAB 4: QR CLAIMS VERIFICATION PASSES */}
        {activeTab === 'qrcodes' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2.5xl font-sans font-black tracking-tight text-neutral-900">Your Subscription QR Passes</h2>
              <p className="text-zinc-500 text-sm">Present code daily to partner kitchens or pickup counter personnel to instantly clear handovers.</p>
            </div>

            {subscriptions.length === 0 ? (
              <div className="text-center py-24 bg-white border border-zinc-200 rounded-3xl">
                <QrCode className="w-11 h-11 text-zinc-300 mx-auto mb-3" />
                <h4 className="font-sans font-bold text-neutral-800">No QR Claim Passes Generated</h4>
                <p className="text-zinc-400 text-xs">Present your passes daily on checkout code configurations.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {subscriptions.map(sub => (
                  <div key={sub.id} className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs flex flex-col sm:flex-row gap-6 items-center">
                    <QRCode value={sub.qrCodeData} size={140} />
                    <div className="flex-1 space-y-4 text-center sm:text-left">
                      <div className="space-y-1">
                        <span className="px-2 py-0.5 bg-[#FAFBF9] border border-zinc-200 rounded-md text-[8px] font-mono font-extrabold uppercase tracking-widest text-[#003E22]">
                          {sub.status}
                        </span>
                        <h3 className="text-base font-black text-neutral-900 pt-1 leading-tight">{sub.menuItemName}</h3>
                        <p className="text-zinc-500 text-xs font-semibold">Kitchen: {sub.vendorName}</p>
                      </div>

                      <div className="bg-[#FAFBF9] border border-zinc-100 p-2.5 rounded-xl text-left grid grid-cols-2 gap-2 text-xs">
                        <div className="space-y-0.5">
                          <span className="text-[9px] uppercase tracking-wider text-zinc-400 block font-mono">Starts</span>
                          <span className="font-mono font-bold text-neutral-800">{sub.startDate}</span>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[9px] uppercase tracking-wider text-zinc-400 block font-mono">Ends</span>
                          <span className="font-mono font-bold text-neutral-800">{sub.endDate}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: REWARDS LOGS DEEP VIEW */}
        {activeTab === 'rewards' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2.5xl font-sans font-black tracking-tight text-neutral-900">MealPass Rewards & Achievements</h2>
              <p className="text-zinc-500 text-sm">Earn 10 points for each checked-in handoff meal. Redeem points for premium appetizers, complimentary drinks, and trial meals.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Point Card */}
              <div className="bg-[#003E22] text-white p-6 rounded-3xl border border-[#0B4A2D] shadow-sm space-y-4">
                <span className="text-[9px] uppercase font-mono tracking-widest text-zinc-300 block font-bold">TOTAL LOYALTY SCALE</span>
                <p className="text-4xl font-mono font-black text-brand-gold">1,250 <span className="text-xs font-sans text-zinc-300">points accrued</span></p>
                <div className="p-3 bg-[#0B4A2D] border border-[#165D3C] rounded-xl text-xs leading-relaxed text-zinc-200">
                  You are only <strong className="text-brand-gold">250 points</strong> away from claiming a free 3-Day lunch upgrade combo voucher!
                </div>
              </div>

              {/* Achievement 1 */}
              <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center text-brand-gold font-bold">
                    🥇
                  </div>
                  <h4 className="font-sans font-extrabold text-neutral-900">Daily Regular Streak</h4>
                  <p className="text-zinc-500 text-xs leading-normal">Claimed meals for 7 consecutive business days.</p>
                </div>
                <span className="text-[9px] uppercase font-mono tracking-wider font-bold text-brand-green mt-4 block">COMPLETED (+200 pts)</span>
              </div>

              {/* Achievement 2 */}
              <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="w-10 h-10 bg-[#FAFBF9] rounded-xl flex items-center justify-center text-neutral-600 font-bold">
                    🥗
                  </div>
                  <h4 className="font-sans font-extrabold text-neutral-900">Organic Salad Enthusiast</h4>
                  <p className="text-zinc-500 text-xs leading-normal">Ordered 3 vegetarian salad bowl configurations across partnered kitchens.</p>
                </div>
                <span className="text-[9px] uppercase font-mono tracking-wider font-bold text-zinc-400 mt-4 block">ACTIVE PATH (1/3)</span>
              </div>

            </div>

            {/* Redeem Rewards Options */}
            <div className="space-y-4">
              <h3 className="text-sm font-sans font-bold text-zinc-400 uppercase tracking-widest pl-1">Redeemable Rewards</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button 
                  onClick={() => {
                    Swal.fire({
                      title: 'Appetizer Booster Claimed! 🥗',
                      html: `
                        <p class="text-xs text-zinc-600">Simulated redemption code compiled successfully.</p>
                        <div class="mt-3 p-3 bg-zinc-50 border border-zinc-100 rounded-xl">
                          <p class="text-[10px] font-mono uppercase text-zinc-400">Claims Code</p>
                          <p class="text-base font-mono font-bold text-[#003E22] tracking-wider">MP-APP-BOOST-89</p>
                        </div>
                        <p class="text-[10px] text-zinc-500 mt-2">Present this code on standard handovers to redeem complementary double appetizers.</p>
                      `,
                      icon: 'success',
                      confirmButtonText: 'Done',
                      confirmButtonColor: '#003E22'
                    });
                  }}
                  className="bg-white border border-zinc-200 p-5 rounded-2xl flex justify-between items-center text-left hover:border-brand-green transition-all group"
                >
                  <div className="space-y-0.5">
                    <span className="font-bold text-neutral-900 text-sm group-hover:text-brand-green block">Complimentary Gourmet Salad Booster</span>
                    <p className="text-[11px] text-zinc-500">Redeem alongside any subscription daily claims.</p>
                  </div>
                  <span className="bg-[#FAFBF9] border border-zinc-200 px-3 py-1.5 rounded-xl font-mono text-xs font-bold text-[#003E22] shrink-0">
                    250 pts
                  </span>
                </button>

                <button 
                  onClick={() => {
                    Swal.fire({
                      title: 'Premium Double Chashu Claimed! 🍜',
                      html: `
                        <p class="text-xs text-zinc-600">Simulated redemption voucher compiled successfully.</p>
                        <div class="mt-3 p-3 bg-zinc-50 border border-zinc-100 rounded-xl">
                          <p class="text-[10px] font-mono uppercase text-zinc-400">Claims Code</p>
                          <p class="text-base font-mono font-bold text-[#003E22] tracking-wider">MP-CHASHU-DOUBLE-33</p>
                        </div>
                        <p class="text-[10px] text-zinc-500 mt-2">Present this voucher to load premium extra thick chashu pork onto Saito Tanaka ramen claims.</p>
                      `,
                      icon: 'success',
                      confirmButtonText: 'Done',
                      confirmButtonColor: '#003E22'
                    });
                  }}
                  className="bg-white border border-zinc-200 p-5 rounded-2xl flex justify-between items-center text-left hover:border-brand-green transition-all group"
                >
                  <div className="space-y-0.5">
                    <span className="font-bold text-neutral-900 text-sm group-hover:text-brand-green block">Chashu Pork double-up</span>
                    <p className="text-[11px] text-zinc-500">Add giant marinated pork slices on ramen days.</p>
                  </div>
                  <span className="bg-[#FAFBF9] border border-zinc-200 px-3 py-1.5 rounded-xl font-mono text-xs font-bold text-[#003E22] shrink-0">
                    400 pts
                  </span>
                </button>
              </div>
            </div>

          </div>
        )}

      </section>

      {/* QUICK FLOATING ACTIVE QR CLAIM PASS TRIGGER AT BOTTOM */}
      {showQrForSub && (
        <div className="fixed inset-0 z-50 bg-neutral-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl border border-zinc-100 flex flex-col items-center justify-center text-center space-y-6">
            <h3 className="font-sans font-black text-brand-green text-lg">Present QR Claim Pass</h3>
            <p className="text-zinc-500 text-xs">Present this QR scan code at the pickup handover counter to claim today's meal instantly.</p>
            
            <div className="p-4 bg-white border border-zinc-200 rounded-2xl shadow-inner">
              <QRCode value={showQrForSub.qrCodeData} size={200} />
            </div>

            <div className="space-y-1">
              <span className="text-[9px] uppercase font-mono tracking-widest text-zinc-400 font-bold block">Meal Selected</span>
              <h4 className="font-sans font-extrabold text-neutral-900 leading-tight">{showQrForSub.menuItemName}</h4>
              <p className="text-zinc-500 text-xs">Prep Unit: {showQrForSub.vendorName}</p>
            </div>

            <button
              onClick={() => setShowQrForSub(null)}
              className="py-3 px-6 bg-[#003E22] hover:bg-[#0B4A2D] text-white rounded-xl text-xs font-bold w-full transition-all"
            >
              Done / Close Claim Pass
            </button>
          </div>
        </div>
      )}

      {/* CUSTOMIZATION DRAWER DETAIL WORK */}
      {activeCustomizingFood && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl overflow-hidden border border-neutral-100">
            
            {/* Modal Header */}
            <div className="p-6 border-b border-zinc-100 flex justify-between items-center text-left">
              <div>
                <span className="text-xs uppercase font-mono text-zinc-400 tracking-widest font-bold">{activeCustomizingFood.category}</span>
                <h3 className="text-lg font-sans font-black text-[#003E22]">{activeCustomizingFood.name}</h3>
              </div>
              <button 
                onClick={() => setActiveCustomizingFood(null)}
                className="text-zinc-400 hover:text-neutral-950 text-xl font-bold cursor-pointer"
              >
                &times;
              </button>
            </div>

            {/* Customizer options body */}
            <div className="p-6 space-y-6 max-h-[380px] overflow-y-auto text-left">
              
              {/* Selection for plan duration */}
              <div className="space-y-3">
                <label className="text-[10px] uppercase font-mono font-bold text-zinc-400 tracking-wider">Plan Duration options</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setDuration('14_days')}
                    className={`p-4.5 border rounded-2xl text-left transition-all flex flex-col justify-between ${
                      duration === '14_days'
                        ? 'border-brand-green bg-[#FAFBF9]'
                        : 'border-zinc-200 hover:border-zinc-300'
                    }`}
                  >
                    <span className="font-sans font-extrabold text-[#003E22] text-xs sm:text-sm">14 Days Trial</span>
                    <span className="text-zinc-500 text-[11px] mt-1">Bi-weekly Sandbox</span>
                  </button>
                  <button
                    onClick={() => setDuration('30_days')}
                    className={`p-4.5 border rounded-2xl text-left transition-all flex flex-col justify-between ${
                      duration === '30_days'
                        ? 'border-brand-green bg-[#FAFBF9]'
                        : 'border-zinc-200 hover:border-zinc-300'
                    }`}
                  >
                    <span className="font-sans font-extrabold text-[#003E22] text-xs sm:text-sm">30 Days Full Plan</span>
                    <span className="text-zinc-500 text-[11px] mt-1">Gourmet monthly terms</span>
                  </button>
                </div>
              </div>

              {/* Extras parse */}
              {(() => {
                let optionsArr = [];
                try {
                  optionsArr = JSON.parse(activeCustomizingFood.customizationOptions || '[]');
                } catch(e){}

                if (optionsArr.length === 0) return null;

                return (
                  <div className="space-y-5 pt-1">
                    {optionsArr.map((group: any) => (
                      <div key={group.id} className="space-y-2">
                        <span className="text-[10px] uppercase font-mono font-bold text-zinc-400 tracking-wider">
                          {group.title} {group.required ? '(Selection required)' : ''}
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {group.options.map((opt: any) => {
                            const isSelected = selectedCustomizations[group.title] === opt.name;
                            return (
                              <button
                                type="button"
                                key={opt.name}
                                onClick={() => handleCustomOptionChange(group.title, opt.name, opt.priceModifier)}
                                className={`px-4.5 py-2.5 border rounded-2xl text-xs font-bold transition-all ${
                                  isSelected
                                    ? 'border-brand-green bg-[#003E22] text-white'
                                    : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                                }`}
                              >
                                {opt.name} {opt.priceModifier > 0 ? `(+$${opt.priceModifier.toFixed(2)})` : ''}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>

            {/* Total checkout calculation stripe */}
            <div className="p-6 border-t border-zinc-100 bg-[#FAFBF9] flex items-center justify-between text-left">
              <div className="space-y-1">
                <span className="text-zinc-400 block text-[9px] uppercase font-mono tracking-widest font-bold">ACCUMULATED VALUE</span>
                <p className="text-2xl font-mono font-extrabold text-[#003E22]">${totalCalculatedCost().toFixed(2)}</p>
                <span className="text-zinc-500 text-[10px] block font-sans">
                  (${customizationTotal.toFixed(2)} x {duration === '30_days' ? 30 : 14} deliveries)
                </span>
              </div>
              <button
                onClick={() => setShowCheckout(true)}
                className="px-6 py-3 bg-[#003E22] hover:bg-[#0B4A2D] text-white font-sans font-extrabold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
              >
                Checkout
              </button>
            </div>

          </div>
        </div>
      )}

      {/* CHECKOUT LIVE DIALOG SUB-ROUTE */}
      {showCheckout && activeCustomizingFood && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-zinc-100 flex flex-col justify-between">
            
            {/* Paystack headers */}
            <div className="bg-[#121A26] p-6 text-white flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-[#1bc6c1] flex items-center justify-center font-black text-white text-xs">PS</div>
                <div>
                  <h4 className="font-sans font-bold text-sm tracking-wide">PAYSTACK SPLIT CHECKOUT</h4>
                  <p className="text-[10px] text-zinc-400 font-mono">Partner: {activeCustomizingFood.vendorName}</p>
                </div>
              </div>
              <button 
                onClick={() => setShowCheckout(false)}
                className="text-zinc-400 hover:text-white"
              >
                &times;
              </button>
            </div>

            {/* Body of checkout dialog */}
            {paymentSuccessRef ? (
              <div className="p-8 text-center space-y-4 flex flex-col items-center justify-center min-h-[300px]">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-2">
                  <Check className="w-8 h-8 font-black" />
                </div>
                <h3 className="text-xl font-sans font-extrabold text-neutral-900">Checkout Complete!</h3>
                <p className="text-zinc-400 text-xs font-mono">Reference: <strong className="text-neutral-800">{paymentSuccessRef}</strong></p>
                <p className="text-[11px] text-zinc-500 leading-normal max-w-xs mx-auto">
                  {paymentMethod === 'wallet'
                    ? "Paid via MealPass Wallet: Dynamic 100% split clearance, super administrator commission and Cook payouts processed."
                    : "10% super administrator commission routed to Platform Ledger. 90% instant pay settlement loaded to Cook balance. deliveries created."
                  }
                </p>
              </div>
            ) : (
              <form onSubmit={handlePaystackCheckoutSubmit} className="p-6 space-y-4 text-left">
                <div className="text-center p-4 bg-zinc-50 border border-zinc-100 rounded-2xl space-y-1">
                  <span className="text-[9px] uppercase font-mono tracking-wider text-zinc-400">Total charge</span>
                  <p className="text-3xl font-mono font-black text-[#003E22]">${totalCalculatedCost().toFixed(2)}</p>
                </div>

                {/* Payment Method Selector */}
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono tracking-wider text-zinc-400 font-bold block">Select Payment Method</label>
                  <div className="grid grid-cols-2 gap-2 bg-zinc-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('wallet')}
                      className={`py-2 rounded-lg text-xs font-bold transition-all text-center cursor-pointer ${
                        paymentMethod === 'wallet'
                          ? 'bg-[#003E22] text-white shadow-xs'
                          : 'bg-transparent text-zinc-500 hover:text-zinc-800'
                      }`}
                    >
                      MealPass Wallet
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('card')}
                      className={`py-2 rounded-lg text-xs font-bold transition-all text-center cursor-pointer ${
                        paymentMethod === 'card'
                          ? 'bg-[#003E22] text-white shadow-xs'
                          : 'bg-transparent text-zinc-500 hover:text-zinc-800'
                      }`}
                    >
                      Credit Card
                    </button>
                  </div>
                </div>

                {paymentMethod === 'wallet' ? (
                  <div className="space-y-3 pt-1">
                    {(userProfile.balance || 0) >= totalCalculatedCost() ? (
                      <div className="p-4 rounded-xl border border-emerald-100 bg-emerald-50/50 space-y-2">
                        <div className="flex items-center justify-center gap-1.5 text-emerald-600 font-extrabold text-xs">
                          <Check className="w-4 h-4" /> Secured Wallet Funds Available
                        </div>
                        <div className="flex justify-between items-center text-xs text-neutral-600">
                          <span>Your Balance:</span>
                          <span className="font-mono font-bold text-neutral-800">${(userProfile.balance || 0).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs text-neutral-600">
                          <span>Total Payment:</span>
                          <span className="font-mono font-bold text-emerald-700">-${totalCalculatedCost().toFixed(2)}</span>
                        </div>
                        <div className="border-t border-emerald-100/50 pt-2 flex justify-between items-center text-xs font-bold text-neutral-800">
                          <span>New Balance:</span>
                          <span className="font-mono">${((userProfile.balance || 0) - totalCalculatedCost()).toFixed(2)}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl border border-rose-100 bg-rose-50/50 space-y-3 text-center">
                        <div className="text-rose-600 font-extrabold text-xs">
                          ⚠️ Insufficient Wallet Funds
                        </div>
                        <p className="text-[10px] text-rose-500 leading-normal">
                          Your current balance is ${(userProfile.balance || 0).toFixed(2)}. You need another $${(totalCalculatedCost() - (userProfile.balance || 0)).toFixed(2)} to complete this checkout.
                        </p>
                        <button
                          type="button"
                          onClick={handleWalletDeposit}
                          className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all inline-flex items-center gap-1 cursor-pointer mx-auto"
                        >
                          <Wallet className="w-3.5 h-3.5" /> Deposit Funds Immediately
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3.5 pt-1">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-mono tracking-wider text-zinc-400 font-bold block">Cardholder Full Name</label>
                      <input
                        type="text"
                        required
                        value={cardName}
                        onChange={(e) => setCardName(e.target.value)}
                        placeholder="Jane Doe"
                        className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:border-brand-green"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-mono tracking-wider text-zinc-400 font-bold block">Card Number</label>
                      <input
                        type="text"
                        required
                        maxLength={19}
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="4000 1234 5678 9010"
                        className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:border-brand-green"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-mono tracking-wider text-zinc-400 font-bold block">Expiry date</label>
                        <input
                          type="text"
                          required
                          maxLength={5}
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          placeholder="MM/YY"
                          className="w-full px-3 py-2 border border-[#222222] rounded-xl text-xs focus:outline-none focus:border-brand-green text-center"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-mono tracking-wider text-zinc-400 font-bold block">CVV Code</label>
                        <input
                          type="password"
                          required
                          maxLength={3}
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value)}
                          placeholder="123"
                          className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:border-brand-green text-center"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={checkoutProcessing || (paymentMethod === 'wallet' && (userProfile.balance || 0) < totalCalculatedCost())}
                  className="w-full mt-6 py-3 bg-[#42CA29] hover:bg-[#38b022] text-white font-sans font-extrabold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:bg-zinc-300 disabled:cursor-not-allowed"
                >
                  {checkoutProcessing ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-white" />
                      {paymentMethod === 'wallet' ? "Verifying and deducting wallet..." : "Authorizing Paystack split SDK..."}
                    </>
                  ) : (
                    paymentMethod === 'wallet' ? `Pay with Wallet ($${totalCalculatedCost().toFixed(2)})` : `Authorize payment reference ($${totalCalculatedCost().toFixed(2)})`
                  )}
                </button>
              </form>
            )}

            <div className="p-4 border-t border-zinc-100 bg-zinc-50 text-center font-mono text-[9px] text-zinc-400 uppercase tracking-widest">
              Paystack demo sandbox active split rules
            </div>
          </div>
        </div>
      )}

      {/* EDIT RESCHEDULE DIALOG */}
      {selectedDeliveryToEdit && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-xl overflow-hidden border border-zinc-100 text-left">
            <div className="p-6 border-b border-zinc-100 flex justify-between items-center">
              <h3 className="text-base font-extrabold text-neutral-900 font-sans">Reschedule Delivery Date</h3>
              <button 
                onClick={() => setSelectedDeliveryToEdit(null)}
                className="text-zinc-400 hover:text-neutral-900 text-xl font-bold"
              >
                &times;
              </button>
            </div>
            
            <form onSubmit={handleUpdateScheduleSubmit} className="p-6 space-y-4">
              <div className="space-y-1">
                <span className="text-[10px] text-zinc-400 uppercase font-mono tracking-wider font-bold">Meal item name</span>
                <p className="font-sans font-extrabold text-neutral-800 text-sm leading-tight">{selectedDeliveryToEdit.menuItemName}</p>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-zinc-400 uppercase font-mono font-bold tracking-wider">New Delivery date</label>
                <input
                  type="date"
                  required
                  value={newDeliveryDate}
                  onChange={(e) => setNewDeliveryDate(e.target.value)}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:border-brand-green"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-zinc-400 uppercase font-mono font-bold tracking-wider">Chef preparation instructions</label>
                <textarea
                  value={newDeliveryNotes}
                  onChange={(e) => setNewDeliveryNotes(e.target.value)}
                  placeholder="e.g. Please deliver to back porch, no salad dressing, extra spice level please."
                  rows={3}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:border-brand-[#003E22]"
                />
              </div>

              <div className="flex gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedDeliveryToEdit(null)}
                  className="flex-1 py-3 text-xs font-bold border border-zinc-200 hover:bg-zinc-50 rounded-xl font-sans"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 text-xs font-bold bg-[#003E22] text-white rounded-xl shadow-md hover:bg-[#0B4A2D] font-sans"
                >
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
