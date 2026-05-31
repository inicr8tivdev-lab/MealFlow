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
  getDocs,
  logoutUser
} from '../supabase';
import { MenuItem, Subscription, Delivery, UserProfile } from '../types';
import QRCode from './QRCode';
import Swal from 'sweetalert2';
import { 
  Clock, 
  MapPin, 
  ShoppingBag, 
  Bell, 
  ChevronRight, 
  Info, 
  HelpCircle,
  QrCode,
  Calendar,
  Trophy,
  Check,
  RefreshCw,
  Search,
  Plus,
  Minus,
  Trash2,
  Lock,
  Sliders,
  Sparkles,
  Users,
  Compass,
  Store,
  Wallet,
  ArrowRight,
  LogOut
} from 'lucide-react';

interface CustomerDashboardProps {
  userProfile: UserProfile;
}

export default function CustomerDashboard({ userProfile }: CustomerDashboardProps) {
  // Navigation tabs from mockup: 'home' | 'subscriptions' | 'browse'
  const [activeNavBarTab, setActiveNavBarTab] = useState<'home' | 'subscriptions' | 'browse'>('home');
  
  // Selected restaurant view for customer home page
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);

  // Menu Category tabs from mockup: 'meals' | 'sides' | 'drinks'
  const [activeMenuTab, setActiveMenuTab] = useState<'meals' | 'sides' | 'drinks'>('meals');

  // Subscription Mode toggle from mockup
  const [subscriptionMode, setSubscriptionMode] = useState<boolean>(false);

  // DB Sync States
  const [dbFoods, setDbFoods] = useState<MenuItem[]>([]);
  const [vendors, setVendors] = useState<UserProfile[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);

  // Selected delivery for rescheduling modal
  const [selectedDeliveryToEdit, setSelectedDeliveryToEdit] = useState<Delivery | null>(null);
  const [newDeliveryDate, setNewDeliveryDate] = useState<string>('');
  const [newDeliveryNotes, setNewDeliveryNotes] = useState<string>('');

  // Active dynamic QR claim popup
  const [showQrForSub, setShowQrForSub] = useState<Subscription | null>(null);

  // Address Location state
  const [locationAddress, setLocationAddress] = useState<string>('Ekiti, Nigeria');

  // Checkout and Paystack States
  const [showCheckoutModal, setShowCheckoutModal] = useState<boolean>(false);
  const [checkoutProcessing, setCheckoutProcessing] = useState<boolean>(false);
  const [paymentSuccessRef, setPaymentSuccessRef] = useState<string | null>(null);
  const [cardNumber, setCardNumber] = useState<string>('');
  const [cardExpiry, setCardExpiry] = useState<string>('');
  const [cardCvv, setCardCvv] = useState<string>('');
  const [cardName, setCardName] = useState<string>('');
  const [paystackEmail, setPaystackEmail] = useState<string>(userProfile.email);

  // Conversions: We simulate ₦1,000 = $1.00 USD for wallet synchronization
  const NAIRA_PER_USD = 1000;
  const userNairaBalance = (userProfile.balance || 0) * NAIRA_PER_USD;

  // INITIAL ORDER STATE - Matches the screenshot's cart PERFECTLY!
  // - 1x Party Jollof Special (₦3,500)
  // - 1x Zobo Special (₦500)
  // Subtotal: ₦4,000
  const [cart, setCart] = useState<Array<{
    id: string;
    name: string;
    price: number;
    quantity: number;
    image: string;
    isSubscription: boolean;
  }>>([
    { 
      id: 'item_jollof_1', 
      name: 'Party Jollof Special', 
      price: 3500, 
      quantity: 1, 
      image: 'https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?auto=format&fit=crop&q=80&w=600',
      isSubscription: true
    },
    { 
      id: 'item_zobo_1', 
      name: 'Zobo Special', 
      price: 500, 
      quantity: 1, 
      image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&q=80&w=600',
      isSubscription: false
    }
  ]);

  // Monitor database streams in background
  useEffect(() => {
    const qFoods = query(collection(db, 'menu_items'));
    const unsubFoods = onSnapshot(qFoods, (snapshot) => {
      const items: MenuItem[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as MenuItem);
      });
      setDbFoods(items);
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

  // Handle Location Change Dialog
  const handleLocationChange = () => {
    Swal.fire({
      title: 'Change Delivery / Location',
      text: 'Enter your city or area address to find partnered home kitchens:',
      input: 'text',
      inputValue: locationAddress,
      showCancelButton: true,
      confirmButtonText: 'Select Area',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#003B21',
      preConfirm: (value) => {
        if (!value || value.trim().length === 0) {
          Swal.showValidationMessage('Area cannot be empty');
        }
        return value;
      }
    }).then((res) => {
      if (res.isConfirmed) {
        setLocationAddress(res.value);
        Swal.fire({
          title: 'Location Updated! 📍',
          text: `Now serving available private kitchens near: ${res.value}`,
          icon: 'success',
          confirmButtonColor: '#003B21'
        });
      }
    });
  };

  // Default menu list to merge with fallback elements to match screenshot
  const mealsDataList = [
    {
      id: 'meal_jollof',
      name: 'Party Jollof Rice Special',
      price: 3500,
      description: 'Smoky firewood Jollof rice served with grilled chicken, fried plantain (dodo), and salad.',
      image: 'https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?auto=format&fit=crop&q=80&w=600',
      badge: 'Spicy 🌶️',
      isSubscription: true
    },
    {
      id: 'meal_egusi',
      name: 'Pounded Yam & Egusi Soup',
      price: 4200,
      description: 'Smooth pounded yam with rich Egusi soup containing assorted meats (shaki, beef, ponmo).',
      image: 'https://images.unsplash.com/photo-1627308595229-7830a5c91f9f?auto=format&fit=crop&q=80&w=600',
      badge: 'Chef Choice',
      isSubscription: true
    },
    {
      id: 'meal_catfish',
      name: 'Grilled Catfish (Full)',
      price: 8500,
      description: 'Freshly caught and grilled catfish seasoned with local Ekiti spices and herbs.',
      image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&q=80&w=600',
      badge: null,
      isSubscription: false
    }
  ];

  const sidesDataList = [
    {
      id: 'side_dodo',
      name: 'Extra Sweet Fried Dodo (Plantain)',
      price: 600,
      description: 'Perfectly ripened, sweet, golden fried plantain cuts.',
      image: 'https://images.unsplash.com/photo-1564951434112-64d74cc2a2d7?auto=format&fit=crop&q=80&w=600',
      badge: 'Popular',
      isSubscription: false
    },
    {
      id: 'side_moimoi',
      name: 'Steamed Honey Beans Moimoi',
      price: 800,
      description: 'Rich leaf-wrapped steamed pure bean pudding with egg and fish slices.',
      image: 'https://images.unsplash.com/photo-1601050690597-df056fb4ce78?auto=format&fit=crop&q=80&w=600',
      badge: null,
      isSubscription: true
    }
  ];

  const drinksDataList = [
    {
      id: 'drink_zobo',
      name: 'Zobo Special',
      price: 500,
      description: 'Traditional hibiscus flower tea spiced with ginger, pineapple extracts, and cloves.',
      image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&q=80&w=600',
      badge: 'Ice Cold ❄️',
      isSubscription: false
    },
    {
      id: 'drink_kunu',
      name: 'Spiced Kunu Ayaya',
      price: 600,
      description: 'Creamy, sweet sorghum and millet millet drink spiced natively.',
      image: 'https://images.unsplash.com/photo-1556881286-fc6915169721?auto=format&fit=crop&q=80&w=600',
      badge: null,
      isSubscription: false
    }
  ];

  const getActiveTabFoods = () => {
    switch(activeMenuTab) {
      case 'sides': return sidesDataList;
      case 'drinks': return drinksDataList;
      default: return mealsDataList;
    }
  };

  // Add Item to Order State
  const handleAddToCart = (item: any) => {
    const existing = cart.find(i => i.id === item.id);
    if (existing) {
      setCart(cart.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i));
    } else {
      setCart([...cart, { 
        id: item.id, 
        name: item.name, 
        price: item.price, 
        quantity: 1, 
        image: item.image,
        isSubscription: item.isSubscription
      }]);
    }

    // Micro Toast styling
    const Toast = Swal.mixin({
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      timer: 1500,
      timerProgressBar: true,
    });
    Toast.fire({
      icon: 'success',
      title: `${item.name} added to order`
    });
  };

  // Decrement item from Cart
  const handleDecrementCart = (id: string) => {
    const item = cart.find(i => i.id === id);
    if (!item) return;
    if (item.quantity > 1) {
      setCart(cart.map(i => i.id === id ? { ...i, quantity: i.quantity - 1 } : i));
    } else {
      setCart(cart.filter(i => i.id !== id));
    }
  };

  // Increment item directly in Cart
  const handleIncrementCart = (id: string) => {
    setCart(cart.map(i => i.id === id ? { ...i, quantity: i.quantity + 1 } : i));
  };

  // Remove completely
  const handleRemoveFromCart = (id: string) => {
    setCart(cart.filter(i => i.id !== id));
  };

  const getCartSubtotal = () => {
    return cart.reduce((overall, current) => overall + (current.price * current.quantity), 0);
  };

  const totalCartItemsCount = () => {
    return cart.reduce((c, current) => c + current.quantity, 0);
  };

  // WALLET HANDLING FOR SECURITY DEPOSIT & WITHDRAWAL
  const handleWalletDeposit = () => {
    Swal.fire({
      title: 'Deposit Funds 💳',
      text: 'Enter deposit amount below to instantly secure in your MealFlow Wallet:',
      input: 'number',
      inputPlaceholder: 'Amount in Naira (₦)',
      inputAttributes: {
        min: '1000',
        max: '500000',
        step: '500'
      },
      inputValue: '50000',
      showCancelButton: true,
      confirmButtonText: 'Secure Deposit',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#003B21',
      preConfirm: (value) => {
        if (!value || Number(value) < 1000) {
          Swal.showValidationMessage('Minimum deposit amount is ₦1,000');
        }
        return Number(value);
      }
    }).then(async (result) => {
      if (result.isConfirmed) {
        const depositNaira = result.value;
        const depositUSD = depositNaira / NAIRA_PER_USD;
        try {
          const userRef = doc(db, 'users', userProfile.uid);
          const currentBalance = userProfile.balance || 0;
          await updateDoc(userRef, {
            balance: Number((currentBalance + depositUSD).toFixed(2))
          });
          Swal.fire({
            title: 'Deposit Successful! 🎉',
            text: `₦${depositNaira.toLocaleString()} (approx. $${depositUSD.toFixed(2)}) has been loaded into your MealFlow Wallet.`,
            icon: 'success',
            confirmButtonColor: '#003B21'
          });
        } catch (err) {
          Swal.fire('Error', 'Failed to process deposit.', 'error');
        }
      }
    });
  };

  const handleWalletWithdraw = () => {
    Swal.fire({
      title: 'Withdraw Funds 🏦',
      text: 'Enter the amount you wish to transfer to your verified Nigerian Bank Account:',
      input: 'number',
      inputPlaceholder: 'Amount in Naira (₦)',
      inputAttributes: {
        min: '2000',
        max: String(userNairaBalance),
        step: '1000'
      },
      showCancelButton: true,
      confirmButtonText: 'Withdraw Funds',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#003B21',
      preConfirm: (value) => {
        const numVal = Number(value);
        if (!value || numVal < 2000) {
          Swal.showValidationMessage('Minimum withdrawal amount is ₦2,000');
        } else if (numVal > userNairaBalance) {
          Swal.showValidationMessage(`Insufficient balance. Maximum withdrawable is ₦${userNairaBalance.toLocaleString()}`);
        }
        return numVal;
      }
    }).then(async (result) => {
      if (result.isConfirmed) {
        const withdrawNaira = result.value;
        const withdrawUSD = withdrawNaira / NAIRA_PER_USD;
        try {
          const userRef = doc(db, 'users', userProfile.uid);
          const currentBalance = userProfile.balance || 0;
          await updateDoc(userRef, {
            balance: Number((currentBalance - withdrawUSD).toFixed(2))
          });
          Swal.fire({
            title: 'Withdrawal Initiated! 🏦',
            text: `₦${withdrawNaira.toLocaleString()} has been safely wired to your registered local bank account.`,
            icon: 'success',
            confirmButtonColor: '#003B21'
          });
        } catch (err) {
          Swal.fire('Error', 'Failed to process withdrawal.', 'error');
        }
      }
    });
  };

  // CHECKOUT PAYSTACK FORM SUBMIT
  const handlePaystackCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setCheckoutProcessing(true);

    try {
      const subtotalNaira = getCartSubtotal();
      const totalCostUSD = subtotalNaira / NAIRA_PER_USD;

      // 0. Verify and deduct simulated wallet
      const userBalanceUSD = userProfile.balance || 0;
      if (userBalanceUSD < totalCostUSD) {
        setCheckoutProcessing(false);
        Swal.fire({
          title: 'Insufficient Balance!',
          text: `Your wallet is ${userNairaBalance.toLocaleString()}, but this checkout requires ₦${subtotalNaira.toLocaleString()}. Please deposit funds first.`,
          icon: 'error',
          showCancelButton: true,
          confirmButtonText: 'Refill Wallet',
          cancelButtonText: 'Cancel',
          confirmButtonColor: '#003B21'
        }).then((res) => {
          if (res.isConfirmed) {
            handleWalletDeposit();
          }
        });
        return;
      }

      // Deduct wallet DB sync
      const customerRef = doc(db, 'users', userProfile.uid);
      await updateDoc(customerRef, {
        balance: Number((userBalanceUSD - totalCostUSD).toFixed(2))
      });

      // Mimic Paystack processing delay
      await new Promise((resolve) => setTimeout(resolve, 1800));

      const paystackRef = 'PSTK_' + Math.random().toString(36).substring(2, 11).toUpperCase();
      const newSubId = 'sub_' + Math.random().toString(36).substring(2, 11);
      const subQrSecret = `CLAIMSUB:${newSubId}:${userProfile.uid}:${Date.now()}`;

      const currDate = new Date();
      const formatDate = (d: Date) => d.toISOString().split('T')[0];
      const tempEnd = new Date();
      tempEnd.setDate(currDate.getDate() + 29); // 30 days contract

      // Compute commission and writer payloads
      const commissionRate = 0.15;
      const commissionDollars = Number((totalCostUSD * commissionRate).toFixed(2));
      const vendorDollars = Number((totalCostUSD - commissionDollars).toFixed(2));

      // 1. Create a Subscription Document trace
      const payloadSub: Subscription = {
        id: newSubId,
        customerId: userProfile.uid,
        customerName: userProfile.name,
        customerEmail: userProfile.email,
        vendorId: 'vendor_ekiti_gourmet_id_1',
        vendorName: 'The Ekiti Gourmet Kitchen',
        menuItemId: cart[0]?.id || 'meal_jollof',
        menuItemName: cart[0]?.name || 'Gourmet Meal Pass Combo',
        price: (cart[0]?.price || 3500) / NAIRA_PER_USD,
        planDuration: '30_days',
        totalMeals: 30,
        mealsRemaining: 30,
        totalPaid: totalCostUSD,
        commissionAmount: commissionDollars,
        vendorPayout: vendorDollars,
        startDate: formatDate(currDate),
        endDate: formatDate(tempEnd),
        customizations: JSON.stringify({ note: "Secured from MealFlow homepage" }),
        status: 'active',
        paymentReference: paystackRef,
        qrCodeData: subQrSecret,
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(db, 'subscriptions', newSubId), payloadSub);

      // 2. Build delivery calendar slots logic
      for (let i = 0; i < 30; i++) {
        const tempDelDate = new Date();
        tempDelDate.setDate(currDate.getDate() + i);
        const delId = `del_${newSubId}_day_${i}`;

        const payloadDel: Delivery = {
          id: delId,
          subscriptionId: newSubId,
          customerId: userProfile.uid,
          vendorId: 'vendor_ekiti_gourmet_id_1',
          date: formatDate(tempDelDate),
          status: 'scheduled',
          menuItemId: cart[0]?.id || 'meal_jollof',
          menuItemName: cart[0]?.name || 'Gourmet meal',
          customizations: JSON.stringify({}),
          notes: 'Standard Daily delivery at Okesha Junction Desk',
          createdAt: new Date().toISOString()
        };

        await setDoc(doc(db, 'deliveries', delId), payloadDel);
      }

      setPaymentSuccessRef(paystackRef);
      setCheckoutProcessing(false);
      setCart([]); // Clear out the cart upon checkout success

      setTimeout(() => {
        setPaymentSuccessRef(null);
        setShowCheckoutModal(false);
        setActiveNavBarTab('subscriptions'); // Automatically route to active calendar
      }, 2500);

    } catch (err) {
      setCheckoutProcessing(false);
      handleFirestoreError(err, OperationType.WRITE, 'subscriptions');
    }
  };

  // Safe reschedule delivery date update submit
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
      Swal.fire({
        title: 'Schedule Updated! 📅',
        text: 'Your daily delivery slot has been updated on the chief log.',
        icon: 'success',
        confirmButtonColor: '#003B21'
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `deliveries/${selectedDeliveryToEdit.id}`);
    }
  };

  // Info details modal for restaurant
  const handleViewDetailedInfo = () => {
    Swal.fire({
      title: 'The Ekiti Gourmet Kitchen',
      html: `
        <div class="text-left space-y-3 font-sans text-xs text-neutral-600 leading-relaxed">
          <p><strong>Chef and Vendor:</strong> Certified Master Chef Abiola Ojo</p>
          <p><strong>Clean Certification:</strong> 100% Halal Certified and Hygienic Woodfire processes.</p>
          <p><strong>Daily Cutoff:</strong> Alterations to subscription deliveries must be captured 12 hours before delivery time.</p>
          <p><strong>Secure Split Ledger:</strong> All payments processed are settled directly via Paystack's Nigeria gateway, routing 15% system commissions and 85% payouts automatically.</p>
        </div>
      `,
      icon: 'info',
      confirmButtonText: 'Close Details',
      confirmButtonColor: '#003B21'
    });
  };

  return (
    <div className="bg-[#FAFBF9] min-h-screen text-neutral-800 font-sans antialiased flex flex-col justify-between selection:bg-[#003B21] selection:text-white">
      
      {/* 🍊 NOW DELIVERING ACROSS EKITI Ticker Ribbon exactly from the Visily mockup */}
      <div className="bg-[#F97316] text-white text-center py-2 px-4 text-[10px] sm:text-xs font-bold font-sans tracking-widest flex items-center justify-center gap-1.5 shadow-xs select-none">
        <span>🍊</span>
        <span>NOW DELIVERING ACROSS EKITI: ADO, IKERE, AND ABUAD ENVIRONS!</span>
      </div>

      {/* ========================================================== */}
      {/* NAVBAR HEADER exactly as styled on the Visily prototype mockup */}
      {/* ========================================================== */}
      <header className="sticky top-0 z-50 bg-white border-b border-zinc-100 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          
          {/* Left Navigation links */}
          <div className="flex items-center gap-8">
            {/* Nav items */}
            <nav className="flex items-center gap-7 text-[13.5px] font-sans font-bold text-neutral-500">
              <button 
                onClick={() => {
                  setActiveNavBarTab('home');
                  setSelectedRestaurantId(null);
                }}
                className={`transition-colors py-2 flex items-center gap-1.5 cursor-pointer ${
                  activeNavBarTab === 'home' && selectedRestaurantId === null ? 'text-zinc-900 border-b-2 border-[#003B21] text-[#003B21] font-black' : 'hover:text-neutral-800'
                }`}
              >
                Home
              </button>
              <button 
                onClick={() => {
                  setActiveNavBarTab('subscriptions');
                }}
                className={`transition-colors py-2 flex items-center gap-1.5 cursor-pointer relative ${
                  activeNavBarTab === 'subscriptions' ? 'text-zinc-900 border-b-2 border-[#003B21] text-[#003B21] font-black' : 'hover:text-neutral-800'
                }`}
              >
                Subscriptions
                {subscriptions.length > 0 && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500 block absolute top-1 -right-2 animate-pulse" />
                )}
              </button>
              <button 
                onClick={() => setActiveNavBarTab('browse')}
                className={`transition-colors py-2 flex items-center gap-1.5 cursor-pointer ${
                  activeNavBarTab === 'browse' ? 'text-zinc-900 border-b-2 border-[#003B21] text-[#003B21] font-black' : 'hover:text-neutral-800'
                }`}
              >
                <Search className="w-3.5 h-3.5 text-zinc-400 stroke-[2.5px]" />
                Browse
              </button>
            </nav>
          </div>

          {/* Center Brand Logo **MealFlow** */}
          <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-1.5 select-none cursor-pointer" onClick={() => {
            setActiveNavBarTab('home');
            setSelectedRestaurantId(null);
          }}>
            {/* Green prong visual logo */}
            <div className="w-8 h-8 rounded-full bg-linear-to-br from-emerald-500 to-[#003B21] flex items-center justify-center shadow-md">
              <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
            </div>
            <span className="text-xl font-black font-sans tracking-tight text-neutral-900 flex items-center">
              Meal<span className="text-emerald-600 font-extrabold">Flow</span>
            </span>
          </div>

          {/* Right Action Picker Cluster */}
          <div className="flex items-center gap-4.5">
            {/* Location Pill */}
            <button 
              onClick={handleLocationChange}
              className="hidden md:flex items-center gap-1.5 px-3.5 py-1.5 bg-zinc-50 border border-zinc-200 hover:border-zinc-300 rounded-full text-xs font-semibold text-neutral-700 transition-colors cursor-pointer text-left"
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              <span>{locationAddress}</span>
              <span className="text-[10px] text-zinc-400 font-mono font-medium underline">Change</span>
            </button>

            {/* Micro Shopping Bag with dynamic item counter */}
            <button 
              onClick={() => {
                const orderCard = document.getElementById('your-order-card');
                if (orderCard) {
                  orderCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  orderCard.classList.add('ring-4', 'ring-emerald-500/20');
                  setTimeout(() => orderCard.classList.remove('ring-4', 'ring-emerald-500/20'), 2000);
                } else {
                  Swal.fire({
                    title: 'Your Order Basket',
                    text: `You have ${totalCartItemsCount()} items in your cart totaling ₦${getCartSubtotal().toLocaleString()}.`,
                    icon: 'info',
                    confirmButtonColor: '#003B21'
                  });
                }
              }}
              className="relative w-11 h-11 border border-zinc-200 hover:border-zinc-300 rounded-full flex items-center justify-center bg-white cursor-pointer transition-colors"
            >
              <ShoppingBag className="w-4.5 h-4.5 text-zinc-700" />
              {totalCartItemsCount() > 0 ? (
                <span className="absolute -top-1 -right-1 bg-emerald-600 text-white font-mono text-[10px] w-5 h-5 rounded-full flex items-center justify-center font-black border-2 border-white leading-none">
                  {totalCartItemsCount()}
                </span>
              ) : (
                <span className="absolute -top-1 -right-1 bg-zinc-400 text-white font-mono text-[10px] w-5 h-5 rounded-full flex items-center justify-center font-bold border-2 border-white leading-none">
                  0
                </span>
              )}
            </button>

            {/* Alert bell notification */}
            <div className="relative w-11 h-11 border border-zinc-200 hover:border-zinc-300 rounded-full flex items-center justify-center bg-white cursor-pointer transition-colors">
              <Bell className="w-4.5 h-4.5 text-zinc-700" />
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-amber-500 rounded-full border-2 border-white animate-pulse" />
            </div>

            {/* User Profile Avatar with dropdown to logout */}
            <div className="flex items-center gap-1 group relative">
              <button 
                onClick={() => {
                  Swal.fire({
                    title: 'Subscriber Wallet & Profile',
                    html: `
                      <div class="space-y-4 text-left text-xs text-zinc-600 font-sans">
                        <div class="p-3 bg-zinc-50 border rounded-xl flex justify-between items-center">
                          <span>Verified Subscriber:</span>
                          <strong class="text-neutral-900">${userProfile.name}</strong>
                        </div>
                        <div class="p-3 bg-[#FAFBF9] border border-emerald-100 rounded-xl flex justify-between items-center text-emerald-800">
                          <span>Wallet Balance:</span>
                          <strong>₦${userNairaBalance.toLocaleString()} (approx. $${(userProfile.balance || 0).toFixed(2)})</strong>
                        </div>
                      </div>
                    `,
                    icon: 'success',
                    showDenyButton: true,
                    denyButtonText: 'Log Out Account',
                    confirmButtonText: 'Great',
                    confirmButtonColor: '#003B21',
                    denyButtonColor: '#d33'
                  }).then((result) => {
                    if (result.isDenied) {
                      logoutUser();
                    }
                  });
                }}
                className="w-11 h-11 rounded-full overflow-hidden border border-zinc-200 cursor-pointer flex items-center justify-center shadow-xs hover:border-[#003B21] transition-transform"
              >
                <img 
                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150" 
                  alt="User Avatar"
                  className="w-full h-full object-cover"
                />
              </button>
            </div>

          </div>
        </div>
      </header>

      {/* ========================================================== */}
      {/* 2. MAIN ACTIVE VIEW RENDERER PANEL */}
      {/* ========================================================== */}
      <main className="flex-grow w-full">
        
        {/* VIEW 1: RESTAURANT HOMEPAGE (default view) */}
        {activeNavBarTab === 'home' && (
          <div className="w-full">
            {/* TEST EDIT WORKED */}
            
            {/* HERO RESTAURANT BANNER BACKGROUND */}
            <section className="relative w-full h-[320px] bg-neutral-950 overflow-hidden select-none">
              {/* Image chef background */}
              <img 
                src="https://images.unsplash.com/photo-1577106263724-2c8e03bfe9cf?auto=format&fit=crop&q=80&w=1500" 
                alt="Smoky kitchen gourmet culinary masterpiece background" 
                className="w-full h-full object-cover opacity-35 object-center scale-105"
              />
              
              {/* Dark subtle radiant gradient screen */}
              <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/80 via-neutral-950/50 to-neutral-900/30" />

              {/* Title Content overlay */}
              <div className="absolute inset-x-0 bottom-0 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 flex flex-col items-start text-left space-y-4 z-10">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-emerald-600 text-white rounded-full px-4 py-1.5 text-[10.5px] font-bold tracking-wide flex items-center gap-1 shadow-md">
                    <span className="w-2.5 h-2.5 bg-white rounded-full flex items-center justify-center text-emerald-600 font-black text-[7px] select-none">✓</span>
                    Subscription Partner
                  </span>
                  <span className="bg-white/10 backdrop-blur-md text-white rounded-full px-4 py-1.5 text-[10.5px] font-bold border border-white/10">
                    Free Delivery (Ekiti Central)
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h1 className="text-white font-sans text-4xl sm:text-5.5xl font-black leading-tight tracking-tight drop-shadow-lg">
                    The Ekiti Gourmet Kitchen
                  </h1>
                  
                  {/* Metadata line */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-[13.5px] font-semibold text-zinc-300">
                    <div className="flex items-center gap-1">
                      <span className="text-amber-400 font-sans fill-current text-sm">★</span>
                      <strong className="text-white">4.8</strong>
                      <span className="text-zinc-400 font-medium">(2.4k+ Reviews)</span>
                    </div>
                    <span className="text-white/20">|</span>
                    <div className="flex items-center gap-1">
                      <span className="inline-block text-zinc-400 text-sm">⏱</span>
                      <span>25 - 35 mins</span>
                    </div>
                    <span className="text-white/20">|</span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-zinc-400 font-mono">🍴</span>
                      <span>African • Continental • Halal</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* CATEGORY SELECTOR AND SUBSCRIPTION MODE FILTER ROW */}
            <div className="border-b border-zinc-200 bg-white sticky top-20 z-30 shadow-xs">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                
                {/* Left side categories: Meals, Sides, Drinks */}
                <div className="flex items-center gap-5 sm:gap-8 text-neutral-500 font-sans font-extrabold text-[14.5px] select-none">
                  <button 
                    onClick={() => setActiveMenuTab('meals')}
                    className={`transition-colors py-4 px-1 flex items-center gap-2 cursor-pointer relative ${
                      activeMenuTab === 'meals' ? 'text-emerald-700 border-b-2 border-emerald-600 font-black' : 'hover:text-zinc-800'
                    }`}
                  >
                    Meals
                  </button>
                  <button 
                    onClick={() => setActiveMenuTab('sides')}
                    className={`transition-colors py-4 px-1 flex items-center gap-2 cursor-pointer relative ${
                      activeMenuTab === 'sides' ? 'text-emerald-700 border-b-2 border-emerald-600 font-black' : 'hover:text-zinc-800'
                    }`}
                  >
                    Sides
                  </button>
                  <button 
                    onClick={() => setActiveMenuTab('drinks')}
                    className={`transition-colors py-4 px-1 flex items-center gap-2 cursor-pointer relative ${
                      activeMenuTab === 'drinks' ? 'text-emerald-700 border-b-2 border-emerald-600 font-black' : 'hover:text-zinc-800'
                    }`}
                  >
                    Drinks
                  </button>
                </div>

                {/* Right side element Toggle layout switch exactly like image */}
                <div className="flex items-center gap-3">
                  <span className="text-xs uppercase font-mono tracking-wider font-extrabold text-zinc-400">
                    ⚡ Subscription Mode
                  </span>
                  <label className="relative inline-flex items-center cursor-pointer select-none">
                    <input 
                      type="checkbox" 
                      checked={subscriptionMode}
                      onChange={() => {
                        setSubscriptionMode(!subscriptionMode);
                        Swal.mixin({
                          toast: true,
                          position: 'top-end',
                          showConfirmButton: false,
                          timer: 2000,
                          timerProgressBar: true
                        }).fire({
                          icon: 'info',
                          title: !subscriptionMode ? 'Subscription Prices Activated' : 'Standard Ordering Active'
                        });
                      }}
                      className="sr-only peer" 
                    />
                    <div className="w-12 h-6.5 bg-zinc-250 hover:bg-zinc-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5.5 after:w-5.5 after:transition-all peer-checked:bg-emerald-600"></div>
                  </label>
                </div>

              </div>
            </div>

            {/* DUAL SCREEN CONTENT COLUMN LAYOUT */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* ========================================================== */}
                {/* LEFT COLUMN: Main List and custom green banner (8 spans) */}
                {/* ========================================================== */}
                <div className="lg:col-span-8 space-y-9">
                  
                  {/* Section Title exactly as photo */}
                  <div className="flex items-center gap-3 border-b border-zinc-100 pb-4">
                    <div className="w-9 h-9 rounded-full bg-emerald-100 text-[#003B21] flex items-center justify-center font-bold">
                      🍽️
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black text-[#003B21] tracking-tight">
                      {activeMenuTab === 'meals' ? 'Main Meals' : activeMenuTab === 'sides' ? 'Delicious Sides' : 'Ice Cold Drinks'}
                    </h2>
                    <span className="px-2.5 py-0.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-500 font-mono text-[10.5px] rounded-full font-bold transition-all block">
                      {getActiveTabFoods().length} items
                    </span>
                  </div>

                  {/* FOOD ITEMS COLUMN CARDS */}
                  <div className="space-y-6">
                    {getActiveTabFoods().map((food) => {
                      const isItemInCart = cart.some(i => i.id === food.id);
                      const amountInCart = cart.find(i => i.id === food.id)?.quantity || 0;

                      return (
                        <div 
                          key={food.id} 
                          className="bg-white border border-zinc-200/90 hover:border-emerald-600/50 rounded-2xl p-5 shadow-xs transition-all hover:shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 text-left"
                        >
                          {/* Image and core text group */}
                          <div className="flex items-start gap-4.5 flex-1">
                            {/* Image container with custom absolute tag (Spicy/Chef Choice) */}
                            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden relative shadow-inner border border-zinc-100 flex-shrink-0 bg-stone-100 select-none">
                              <img 
                                src={food.image} 
                                alt={food.name} 
                                className="w-full h-full object-cover transition-transform hover:scale-105 duration-300"
                                referrerPolicy="no-referrer"
                              />
                              {food.badge && (
                                <span className={`absolute top-1.5 left-1.5 px-2 py-0.5 text-[8.5px] text-white font-extrabold rounded shadow-md uppercase tracking-wide bg-[#E5B539] text-[#003B21]`}>
                                  {food.badge}
                                </span>
                              )}
                            </div>

                            {/* Details section */}
                            <div className="space-y-2">
                              <h3 className="font-sans font-extrabold text-neutral-900 text-[15.5px] sm:text-[17px] leading-snug">
                                {food.name}
                              </h3>
                              <p className="text-zinc-500 text-xs sm:text-[13px] leading-relaxed max-w-lg">
                                {food.description}
                              </p>
                              
                              {/* Subscription Mode Badge */}
                              {(food.isSubscription || subscriptionMode) && (
                                <span className="inline-flex items-center gap-1 bg-[#FAFBF9] border border-emerald-100 rounded-full px-2.5 py-0.5 text-[9.5px] font-bold text-emerald-700 uppercase tracking-wider leading-none select-none">
                                  ⚡ Available for Subscription
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Right pricing & Action Button container */}
                          <div className="sm:text-right flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-3.5 w-full sm:w-auto shrink-0 border-t sm:border-t-0 pt-3 sm:pt-0 border-zinc-100">
                            <div>
                              <span className="text-[10px] uppercase font-mono tracking-widest text-zinc-400 font-semibold block leading-none mb-1">Price</span>
                              <strong className="text-lg sm:text-xl font-mono text-zinc-950 font-black">
                                ₦{food.price.toLocaleString()}
                              </strong>
                            </div>

                            {isItemInCart ? (
                              <div className="flex items-center bg-[#FAFBF9] border border-[#003B21]/30 rounded-xl p-0.5 shadow-sm">
                                <button 
                                  onClick={() => handleDecrementCart(food.id)}
                                  className="w-8 h-8 rounded-lg hover:bg-zinc-150 flex items-center justify-center font-bold text-[#003B21] select-none text-sm transition-colors cursor-pointer"
                                >
                                  -
                                </button>
                                <span className="px-3 font-mono text-sm font-extrabold text-neutral-800">{amountInCart}</span>
                                <button 
                                  onClick={() => handleIncrementCart(food.id)}
                                  className="w-8 h-8 rounded-lg hover:bg-zinc-150 flex items-center justify-center font-bold text-[#003B21] select-none text-sm transition-colors cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => handleAddToCart(food)}
                                className="px-5 py-2.5 border border-[#003B21] hover:bg-[#FAFBF9] text-[#003B21] hover:text-[#0B4A2D] text-xs font-sans font-bold rounded-xl transition-all shadow-xs cursor-pointer select-none shrink-0"
                              >
                                Add to Cart
                              </button>
                            )}
                          </div>

                        </div>
                      );
                    })}
                  </div>

                  {/* PROMOTION GREEN BANNER EXACTLY LIKE SCREENSHOT */}
                  <div className="rounded-3xl bg-[#E2F7ED] border border-emerald-100/60 p-6 sm:p-8 relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-sm select-none text-left">
                    {/* Decorative vector lightning bolt */}
                    <div className="absolute right-6 -bottom-1 w-32 h-32 text-emerald-700/5 opacity-5 pointer-events-none select-none">
                      <svg className="w-full h-full" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M13 2H6v11h3v9l9-12h-5z" />
                      </svg>
                    </div>

                    <div className="space-y-3 flex-1 max-w-xl">
                      <h3 className="text-2xl sm:text-3xl font-sans font-black italic tracking-tight text-emerald-800">
                        GET 15% OFF EVERY ORDER
                      </h3>
                      <p className="text-emerald-700 text-xs sm:text-[13.5px] leading-relaxed font-medium">
                        Lock in your meals for the month and never worry about lunch again. Professional delivery every day at 12 PM sharp.
                      </p>
                    </div>

                    <button 
                      onClick={() => {
                        Swal.fire({
                          title: 'Join MealFlow Prime Program',
                          text: 'Secure a 15% discount on all private culinary checkouts with dynamic subscription passes for just 15,000 NGN monthly.',
                          icon: 'success',
                          showCancelButton: true,
                          confirmButtonText: 'Join Program',
                          confirmButtonColor: '#003B21'
                        }).then((result) => {
                          if (result.isConfirmed) {
                            Swal.fire('Welcome to Prime! 🚀', '15% discount matches fully loaded on database schema.', 'success');
                          }
                        });
                      }}
                      className="bg-emerald-700 hover:bg-emerald-800 text-white font-sans font-bold text-xs. sm:text-xs px-6 py-3.5 rounded-xl transition-all shadow-md shrink-0 cursor-pointer"
                    >
                      Join MealFlow Prime
                    </button>
                  </div>

                </div>

                {/* ========================================================== */}
                {/* RIGHT COLUMN: Stack of 3 customized cards (4 spans) */}
                {/* ========================================================== */}
                <div className="lg:col-span-4 space-y-6">
                  
                  {/* CARD 1: About Restaurant */}
                  <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between space-y-4 text-left">
                    <div className="space-y-4">
                      {/* Title with info icon */}
                      <div className="flex items-center gap-2 border-b border-zinc-100 pb-2.5">
                        <Info className="w-4 h-4 text-emerald-600 stroke-[2.5px]" />
                        <h3 className="font-sans font-extrabold text-[15px] text-zinc-950 uppercase tracking-wide">
                          About Restaurant
                        </h3>
                      </div>

                      {/* Hours block */}
                      <div className="space-y-1">
                        <span className="text-[9.5px] uppercase font-mono tracking-widest text-zinc-400 font-black block">Hours</span>
                        <p className="text-xs sm:text-[13px] font-bold text-zinc-800 leading-normal">
                          Mon - Sat: 08:00 AM - 09:00 PM
                        </p>
                        <p className="text-xs sm:text-[13px] font-bold text-zinc-800 leading-normal">
                          Sun: 12:00 PM - 08:00 PM
                        </p>
                      </div>

                      {/* Location block */}
                      <div className="space-y-1 pt-1">
                        <span className="text-[9.5px] uppercase font-mono tracking-widest text-zinc-400 font-black block">Location</span>
                        <p className="text-xs sm:text-[13px] font-bold text-zinc-700 leading-relaxed">
                          Okesha Junction, Ado-Ekiti, Ekiti State, Nigeria.
                        </p>
                      </div>
                    </div>

                    <button 
                      onClick={handleViewDetailedInfo}
                      className="text-left text-xs text-emerald-600 hover:text-emerald-700 font-extrabold flex items-center gap-1 transition-all pt-2.5 border-t border-zinc-100 cursor-pointer hover:underline"
                    >
                      View detailed info
                      <ChevronRight className="w-3.5 h-3.5 stroke-[2.5px]" />
                    </button>
                  </div>

                  {/* CARD 2: MealFlow Subscription promo */}
                  <div className="bg-[#FAFBF9] border border-emerald-150 rounded-3xl p-6 shadow-xs flex flex-col justify-between space-y-4 text-left relative overflow-hidden">
                    {/* Background accent ring */}
                    <div className="absolute -top-10 -right-10 w-24 h-24 bg-emerald-100/30 rounded-full blur-xl pointer-events-none" />

                    <div className="space-y-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                          ⚡
                        </div>
                        <div>
                          <h4 className="font-sans font-black text-sm text-[#003B21] leading-none">
                            MealFlow Subscription
                          </h4>
                          <span className="text-[10px] text-emerald-700 font-black uppercase tracking-wider block mt-0.5 animate-pulse">Save up to 15% monthly</span>
                        </div>
                      </div>

                      <p className="text-zinc-500 text-[11.5px] sm:text-xs leading-relaxed font-semibold">
                        Add eligible items to your recurring meal plan. We deliver to your doorstep in Ado-Ekiti every weekday.
                      </p>
                    </div>

                    <button
                      onClick={() => {
                        setSubscriptionMode(true);
                        const topSection = document.getElementById('your-order-card');
                        if (topSection) topSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        Swal.fire({
                          title: 'Subscription Engine Active!',
                          text: 'Choose your desired items below first. We will bundle them into a 30-day recurring contract log.',
                          icon: 'info',
                          confirmButtonColor: '#003B21'
                        });
                      }}
                      className="w-full bg-[#10B981] hover:bg-[#059669] text-white py-3.5 rounded-xl text-xs font-black transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer leading-none"
                    >
                      Start Subscription
                    </button>
                  </div>

                  {/* CARD 3: Your Order Cart block exactly like visual image */}
                  <div id="your-order-card" className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-md space-y-4 text-left transition-all">
                    
                    {/* Header with items counter */}
                    <div className="flex justify-between items-center border-b border-zinc-100 pb-3">
                      <h3 className="font-sans font-extrabold text-[15.5px] text-zinc-900">
                        Your Order
                      </h3>
                      <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 font-sans text-[10px] rounded-full font-extrabold">
                        {totalCartItemsCount()} items
                      </span>
                    </div>

                    {/* Cart Items list */}
                    {cart.length === 0 ? (
                      <div className="py-8 text-center text-zinc-400 text-xs">
                        <span className="block text-2.5xl mb-2">🛒</span>
                        Your basket is empty. Add a delicious meal above.
                      </div>
                    ) : (
                      <div className="divide-y divide-zinc-100 max-h-[220px] overflow-y-auto pr-1">
                        {cart.map((item) => (
                          <div key={item.id} className="flex justify-between items-center py-3 first:pt-0 last:pb-0 gap-3 text-xs">
                            <div className="flex items-center gap-2.5 flex-1 min-w-0">
                              <span className="font-sans font-extrabold text-neutral-800 block shrink-0">
                                {item.quantity}x
                              </span>
                              <div className="min-w-0 pr-1">
                                <span className="font-sans font-bold text-neutral-900 truncate block text-[13px]">
                                  {item.name}
                                </span>
                                {item.isSubscription && (
                                  <span className="text-[8.5px] font-mono font-bold text-emerald-600 uppercase block">⚡ Sub contract</span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              <strong className="font-mono text-zinc-500 font-extrabold text-[12.5px]">
                                ₦{(item.price * item.quantity).toLocaleString()}
                              </strong>
                              
                              {/* Remove circle button */}
                              <button 
                                onClick={() => handleRemoveFromCart(item.id)}
                                className="text-zinc-400 hover:text-red-500 font-bold font-mono transition-colors text-sm px-1 cursor-pointer"
                                title="Remove item"
                              >
                                &times;
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Subtotal line */}
                    {cart.length > 0 && (
                      <div className="border-t border-zinc-100 pt-3.5 space-y-4">
                        <div className="flex justify-between items-center text-xs sm:text-[13.5px] font-bold text-zinc-500">
                          <span>Subtotal</span>
                          <strong className="font-mono text-zinc-900 font-black text-sm. sm:text-lg">
                            ₦{getCartSubtotal().toLocaleString()}
                          </strong>
                        </div>

                        {/* Orange Checkout button matching exactly the mockup screen */}
                        <button
                          onClick={() => {
                            setPaystackEmail(userProfile.email);
                            setCardName(userProfile.name);
                            setShowCheckoutModal(true);
                          }}
                          className="w-full bg-[#F27420] hover:bg-[#d95c0d] text-white py-3.5 rounded-xl text-xs sm:text-sm font-black transition-all shadow-lg text-center cursor-pointer tracking-wide flex items-center justify-center gap-1.5"
                        >
                          Go to Checkout
                        </button>

                        <span className="text-[9px] uppercase font-mono tracking-widest text-zinc-400 font-black text-center block select-none">
                          🔑 Pay via Paystack Secure
                        </span>
                      </div>
                    )}

                  </div>

                </div>

              </div>
            </section>

          </div>
        )}

        {/* VIEW 2: ACTIVE SUBSCRIPTIONS & CALENDAR PANEL (fully integrated) */}
        {activeNavBarTab === 'subscriptions' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-left space-y-8">
            
            {/* Calendar overview header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-zinc-200 pb-4.5">
              <div>
                <h2 className="text-2.5xl font-sans font-black tracking-tight text-neutral-900 flex items-center gap-2">
                  <Calendar className="w-6.5 h-6.5 text-[#003B21]" />
                  Your Active Subscription Passes
                </h2>
                <p className="text-zinc-500 text-xs sm:text-sm">
                  Modify prep directions, view daily QR codes, inspect delivery log traces, or deposit wallet funds.
                </p>
              </div>

              {/* Secure simulated wallet widget */}
              <div className="bg-[#121A26] border border-[#212E3F] text-white rounded-2xl p-4.5 shadow-md flex items-center gap-5 w-full md:w-auto shrink-0 relative overflow-hidden">
                <div className="absolute right-0 top-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-xl pointer-events-none" />
                <div className="space-y-0.5">
                  <span className="text-[9px] uppercase font-mono tracking-wider text-emerald-400 font-extrabold block">Secure Balance</span>
                  <strong className="text-xl sm:text-2xl font-mono block text-emerald-400">
                    ₦{userNairaBalance.toLocaleString()}
                  </strong>
                  <span className="text-[9px] text-zinc-400 block font-mono">(${userProfile.balance?.toFixed(2)} USD code)</span>
                </div>
                
                <div className="flex flex-col gap-1.5 shrink-0">
                  <button 
                    onClick={handleWalletDeposit}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-[9.5px] font-bold uppercase transition-all cursor-pointer select-none"
                  >
                    Deposit
                  </button>
                  <button 
                    onClick={handleWalletWithdraw}
                    className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-3 py-1.5 rounded-lg text-[9.5px] font-bold uppercase transition-all cursor-pointer select-none"
                  >
                    Withdraw
                  </button>
                </div>
              </div>
            </div>

            {/* List subscriptions */}
            {subscriptions.length === 0 ? (
              <div className="py-20 text-center bg-white border border-zinc-200 rounded-3xl max-w-2xl mx-auto space-y-4">
                <span className="text-4xl block">⚡</span>
                <h3 className="font-extrabold text-neutral-900 text-base">No Active Meal Contracts</h3>
                <p className="text-zinc-500 text-xs max-w-sm mx-auto leading-relaxed">
                  Start your first gourmet contract on the home kitchen panel. We support multi-day deliveries with instant Paystack checkout split settlement.
                </p>
                <button 
                  onClick={() => setActiveNavBarTab('home')}
                  className="px-6 py-2.5 bg-[#003B21] hover:bg-[#0B4A2D] text-white font-sans text-xs font-bold rounded-xl"
                >
                  Explore Home Kitchen
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Left side Subscriptions table list */}
                <div className="lg:col-span-4 space-y-5">
                  <h3 className="text-xs uppercase font-mono tracking-widest text-zinc-400 font-extrabold pb-1">
                    Contracts Log
                  </h3>
                  
                  {subscriptions.map((sub) => (
                    <div 
                      key={sub.id} 
                      className="bg-white border-2 border-[#003B21]/15 hover:border-[#003B21] transition-all p-5 rounded-2xl space-y-3.5 text-left shadow-sm"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <span className="bg-[#FAFBF9] border rounded-md px-1.5 py-0.5 text-[8.5px] font-mono text-zinc-500 font-bold block uppercase tracking-wider mb-1 w-max">
                            {sub.planDuration === '30_days' ? '30 Days Pass' : '14 Days Pass'}
                          </span>
                          <h4 className="font-sans font-extrabold text-[#003B21] leading-snug">
                            {sub.menuItemName}
                          </h4>
                        </div>
                        <span className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-2 py-0.5 rounded text-[8.5px] font-mono uppercase font-bold">
                          {sub.status}
                        </span>
                      </div>

                      <div className="space-y-1.5 text-xs text-zinc-500 font-sans border-t border-zinc-100 pt-3">
                        <div className="flex justify-between">
                          <span>Meals Claimed:</span>
                          <strong className="text-zinc-800 font-mono">{sub.mealsRemaining !== undefined ? (sub.totalMeals || 30) - sub.mealsRemaining : 0} / {sub.totalMeals || 30}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Paid Reference:</span>
                          <strong className="text-zinc-800 font-mono text-[10px] truncate max-w-[100px]">{sub.paymentReference}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Start Date:</span>
                          <strong className="text-zinc-800 font-mono">{sub.startDate}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>End Date:</span>
                          <strong className="text-zinc-800 font-mono">{sub.endDate}</strong>
                        </div>
                      </div>

                      <button 
                        onClick={() => setShowQrForSub(sub)}
                        className="w-full py-2.5 bg-[#003B21] hover:bg-[#0D4E2F] text-white font-sans text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-sm transition-all"
                      >
                        <QrCode className="w-4 h-4 text-brand-accent animate-pulse" />
                        Show Claim QR Pass
                      </button>
                    </div>
                  ))}
                </div>

                {/* Right side Scheduled Deliveries list */}
                <div className="lg:col-span-8 space-y-5">
                  <h3 className="text-xs uppercase font-mono tracking-widest text-zinc-400 font-extrabold pb-1">
                    Scheduled Daily Deliveries
                  </h3>

                  {deliveries.length === 0 ? (
                    <div className="p-8 text-center bg-zinc-50 rounded-2xl border border-dashed text-zinc-400 text-xs">
                      No deliveries scheduled yet. Click claim pass to activate or generate database mock seeds.
                    </div>
                  ) : (
                    <div className="bg-white border border-zinc-200 rounded-2xl shadow-xs overflow-hidden">
                      <div className="divide-y divide-zinc-100 max-h-[550px] overflow-y-auto">
                        {deliveries.map((del, ind) => {
                          const isClaimed = del.status === 'claimed' || del.status === 'delivered';
                          return (
                            <div key={del.id} className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-left">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-[10px] px-2 py-0.5 bg-zinc-100 rounded text-zinc-600 font-bold">
                                    Day {ind + 1}: {del.date}
                                  </span>
                                  <span className={`px-1.5 py-0.5 text-[8.5px] font-mono uppercase font-bold rounded ${
                                    isClaimed ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-amber-100 text-amber-800'
                                  }`}>
                                    {del.status}
                                  </span>
                                </div>
                                <h4 className="font-sans font-extrabold text-zinc-900 text-sm">
                                  {del.menuItemName}
                                </h4>
                                <p className="text-zinc-500 text-xs leading-normal">
                                  Directions: {del.notes || 'Drop at reception counter'}
                                </p>
                              </div>

                              {!isClaimed && (
                                <button
                                  onClick={() => {
                                    setSelectedDeliveryToEdit(del);
                                    setNewDeliveryDate(del.date);
                                    setNewDeliveryNotes(del.notes);
                                  }}
                                  className="px-4 py-2 border border-zinc-200 hover:border-[#003B21] font-sans text-xs font-bold rounded-xl transition-all"
                                >
                                  Reschedule
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                </div>

              </div>
            )}

          </div>
        )}

        {/* VIEW 3: BROWSE PARTNERS MAP & SEARCH CATALOG */}
        {activeNavBarTab === 'browse' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-left space-y-8">
            <div>
              <h2 className="text-2.5xl font-sans font-black tracking-tight text-neutral-900">
                Gourmet Private Kitchen Partners
              </h2>
              <p className="text-zinc-500 text-xs sm:text-sm">
                Browse all verified chefs in Ekiti State providing secure MealFlow monthly subscriptions.
              </p>
            </div>

            {/* Simulated map & search filter search bar container */}
            <div className="p-6 bg-white border border-zinc-200 rounded-3xl shadow-xs grid grid-cols-1 md:grid-cols-3 gap-4.5">
              <div className="space-y-1 text-xs">
                <label className="font-bold text-zinc-500 uppercase font-mono text-[9.5px]">Search Kitchens</label>
                <input 
                  type="text" 
                  placeholder="e.g. Abiola, Jollof, Egusi..." 
                  className="w-full px-3.5 py-2.5 border border-zinc-200 rounded-xl focus:border-[#003B21]"
                />
              </div>

              <div className="space-y-1 text-xs">
                <label className="font-bold text-zinc-500 uppercase font-mono text-[9.5px]">Distance / Area</label>
                <select className="w-full px-3.5 py-2.5 border border-zinc-200 rounded-xl focus:border-[#003B21]">
                  <option>Within Ado-Ekiti Central</option>
                  <option>Ekiti West Region</option>
                  <option>Ikole Local Sector</option>
                </select>
              </div>

              <div className="space-y-1 text-xs">
                <label className="font-bold text-zinc-500 uppercase font-mono text-[9.5px]">Cuisine Preference</label>
                <select className="w-full px-3.5 py-2.5 border border-zinc-200 rounded-xl focus:border-[#003B21]">
                  <option>Traditional Nigerian Spicy</option>
                  <option>Halal Continental Delicacies</option>
                  <option>Vegan Soup bases</option>
                </select>
              </div>
            </div>

            {/* List mock sellers */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
              {[
                {
                  name: 'The Ekiti Gourmet Kitchen',
                  chef: 'Chef Abiola Ojo',
                  rating: '4.8 ★',
                  dishes: 'Jollof special, Egusi pounded yam, Catfish',
                  distance: '1.2 km away',
                  image: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&q=80&w=400',
                  active: true
                },
                {
                  name: 'Smoky Jollof Firewood Palace',
                  chef: 'Auntie Ronke Hub',
                  rating: '4.5 ★',
                  dishes: 'Asun smoky rice, Suya salad',
                  distance: '3.4 km away',
                  image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80&w=400',
                  active: false
                },
                {
                  name: 'Halal Continental Foods',
                  chef: 'Hassan Bello',
                  rating: '4.7 ★',
                  dishes: 'Curry chicken soup, Fried basmati rice',
                  distance: '4.1 km away',
                  image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&q=80&w=400',
                  active: false
                }
              ].map((seller, ind) => (
                <div key={ind} className="bg-white border border-zinc-200 rounded-2xl overflow-hidden hover:border-[#003B21] transition-all flex flex-col justify-between text-left shadow-xs">
                  <div>
                    <div className="w-full h-40 overflow-hidden relative select-none">
                      <img 
                        src={seller.image} 
                        alt={seller.name} 
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-2.5 right-2.5 bg-black/60 backdrop-blur-md text-white px-2 py-0.5 text-[9.5px] rounded-full font-mono font-bold">
                        {seller.distance}
                      </span>
                    </div>

                    <div className="p-5 space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-zinc-500 font-bold">{seller.chef}</span>
                        <span className="text-emerald-700 font-mono font-bold">{seller.rating}</span>
                      </div>
                      <h4 className="text-[15.5px] font-black leading-tight text-neutral-900">{seller.name}</h4>
                      <p className="text-[12px] text-zinc-500 leading-normal line-clamp-1">Menu: {seller.dishes}</p>
                    </div>
                  </div>

                  <div className="p-5 pt-0 mt-auto">
                    {seller.active ? (
                      <button 
                        onClick={() => {
                          setActiveNavBarTab('home');
                          const Toast = Swal.mixin({
                            toast: true,
                            position: 'top-end',
                            showConfirmButton: false,
                            timer: 2000,
                          });
                          Toast.fire({
                            icon: 'success',
                            title: 'Serving Ekiti Gourmet Kitchen'
                          });
                        }}
                        className="w-full py-2.5 bg-[#003B21] text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer select-none text-center"
                      >
                        Browse Active Menu
                      </button>
                    ) : (
                      <button 
                        onClick={() => {
                          Swal.fire({
                            title: 'Kitchen Coming Soon! ⏱',
                            text: 'This private kitchen has scheduled onboarding next week. Subscribe to notifications!',
                            icon: 'info',
                            confirmButtonColor: '#003B21'
                          });
                        }}
                        className="w-full py-2.5 bg-zinc-100 hover:bg-zinc-205 text-zinc-500 text-xs font-bold rounded-xl cursor-pointer select-none text-center border border-zinc-200"
                      >
                        Notify On Opening
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}

      </main>

      {/* ========================================================== */}
      {/* 4. DIALOG MODAL WIDGET CONTEXTS */}
      {/* ========================================================== */}

      {/* MODEL 1: PAYSTACK SIMULATED SECURED NO-CODE naira checkout GATEWAY */}
      {showCheckoutModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-zinc-150 font-sans text-neutral-900 text-left">
            
            {/* Header */}
            <div className="p-6 border-b border-zinc-100 flex justify-between items-center bg-[#F2FBF6]">
              <div className="flex items-center gap-1.5 min-w-0 pr-4">
                <span className="bg-emerald-600 text-white w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold">🔒</span>
                <div>
                  <h3 className="text-sm font-black text-emerald-800 leading-none">Paystack Checkout</h3>
                  <span className="text-[9px] uppercase font-mono tracking-wider font-bold text-emerald-600 block mt-0.5">Secure Split Settlement Gateway</span>
                </div>
              </div>
              <button 
                onClick={() => setShowCheckoutModal(false)}
                className="text-zinc-400 hover:text-neutral-900 text-xl font-bold select-none cursor-pointer"
              >
                &times;
              </button>
            </div>

            {/* Checkouts flow */}
            {paymentSuccessRef ? (
              <div className="p-8 text-center space-y-4 flex flex-col items-center justify-center min-h-[300px]">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-2">
                  <Check className="w-8 h-8 font-black stroke-[3.5px]" />
                </div>
                <h3 className="text-xl font-extrabold text-neutral-900">Transaction Complete!</h3>
                <p className="text-zinc-500 text-xs font-mono bg-zinc-100 px-3 py-1.5 rounded-lg border">Reference: <strong className="text-neutral-800">{paymentSuccessRef}</strong></p>
                <p className="text-[11px] text-zinc-400 leading-relaxed max-w-xs mx-auto">
                  15% system commission settled directly via split ledger. 30 days of calendar deliveries configured in database logs.
                </p>
              </div>
            ) : (
              <form onSubmit={handlePaystackCheckoutSubmit} className="p-6 space-y-4 text-xs font-sans">
                
                {/* Charge readout */}
                <div className="text-center p-4 bg-zinc-50 border border-zinc-100 rounded-2xl space-y-1">
                  <span className="text-[10px] uppercase font-mono tracking-widest text-zinc-400 font-bold">Total Charge</span>
                  <p className="text-3xl font-mono font-black text-[#003B21]">
                    ₦{getCartSubtotal().toLocaleString()}
                  </p>
                  <p className="text-[10px] text-zinc-400 font-mono">approx. ${(getCartSubtotal() / NAIRA_PER_USD).toFixed(2)} USD code charge</p>
                </div>

                <div className="space-y-3.5 pt-1.5">
                  <div className="space-y-1">
                    <label className="text-[10.5px] uppercase font-mono tracking-wider text-zinc-400 font-extrabold">Paystack Registered Email</label>
                    <input 
                      type="email" 
                      required
                      value={paystackEmail}
                      onChange={(e) => setPaystackEmail(e.target.value)}
                      placeholder="e.g. payer@foodlover.com"
                      className="w-full px-3.5 py-2.5 border border-zinc-200 rounded-xl focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600 bg-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] uppercase font-mono tracking-wider text-zinc-400 font-extrabold">Cardholder Name</label>
                    <input 
                      type="text" 
                      required
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                      placeholder="e.g. Jane Doe"
                      className="w-full px-3.5 py-2.5 border border-zinc-200 rounded-xl focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600 bg-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] uppercase font-mono tracking-wider text-zinc-400 font-extrabold">Card Number</label>
                    <input 
                      type="text" 
                      required
                      maxLength={19}
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim())}
                      placeholder="4000 1234 5678 9010"
                      className="w-full px-3.5 py-2.5 border border-zinc-200 rounded-xl focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600 bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    <div className="space-y-1">
                      <label className="text-[10.5px] uppercase font-mono tracking-wider text-zinc-400 font-extrabold">Expiry</label>
                      <input 
                        type="text" 
                        required
                        maxLength={5}
                        placeholder="MM/YY"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-zinc-200 rounded-xl text-center focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600 bg-white font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10.5px] uppercase font-mono tracking-wider text-zinc-400 font-extrabold">CVV</label>
                      <input 
                        type="password" 
                        required
                        maxLength={3}
                        placeholder="•••"
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-zinc-200 rounded-xl text-center focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600 bg-white font-mono"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-xl text-[11px] leading-relaxed">
                  💡 <strong>Simulated Balance pay:</strong> This prototype is connected to your preloaded <strong>MealFlow Secure Balance</strong>. Placing order will deduct: <strong>${(getCartSubtotal() / NAIRA_PER_USD).toFixed(2)} USD</strong> (equivalent) from your wallet.
                </div>

                <button
                  type="submit"
                  disabled={checkoutProcessing}
                  className="w-full bg-[#10B981] hover:bg-[#059669] text-white py-3.5 rounded-xl font-bold flex items-center justify-center gap-1.5 shadow-md disabled:opacity-50 transition-colors"
                >
                  {checkoutProcessing ? (
                    <>
                      <RefreshCw className="w-4.5 h-4.5 animate-spin" />
                      Connecting Paystack Nigeria API...
                    </>
                  ) : (
                    `Authorize payment of ₦${getCartSubtotal().toLocaleString()}`
                  )}
                </button>

                <p className="text-[9.5px] text-zinc-400 text-center font-mono">
                  DECRYPTION TLS 1.3 SECURED GATEWAY
                </p>
              </form>
            )}

          </div>
        </div>
      )}

      {/* MODEL 2: QR CLAIM PASS POPUP */}
      {showQrForSub && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl border border-zinc-150 p-6 text-center space-y-5">
            <div className="text-left space-y-1 pb-3 border-b">
              <h3 className="text-sm font-black text-[#003B21]">Handover Verification Pass</h3>
              <p className="text-[10px] text-zinc-400">Show this code at the FoodHub Okesha desk to claim today's meal slot.</p>
            </div>

            <div className="flex justify-center py-4 bg-zinc-50 border rounded-2xl">
              {/* Render dynamic generated QR code claim pass */}
              <QRCode value={showQrForSub.qrCodeData} />
            </div>

            <div className="space-y-1 text-xs">
              <span className="text-[10px] text-zinc-400 block font-mono">CLAIM ENCRYPT SECRET CODE</span>
              <p className="font-mono text-[9px] text-[#003B21] bg-[#FAFBF9] border p-2 rounded-lg max-w-xs truncate mx-auto">
                {showQrForSub.qrCodeData}
              </p>
            </div>

            <button 
              onClick={() => setShowQrForSub(null)}
              className="w-full py-2.5 bg-[#003B21] hover:bg-[#0C4A28] text-white font-sans text-xs font-bold rounded-xl"
            >
              Close Verification
            </button>
          </div>
        </div>
      )}

      {/* MODEL 3: RESCHEDULE DELIVERY POPUP */}
      {selectedDeliveryToEdit && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-zinc-100 text-left">
            <div className="p-6 border-b border-zinc-100 flex justify-between items-center bg-zinc-50">
              <h3 className="text-[14.5px] font-black text-neutral-950 font-sans">Reschedule Delivery Date</h3>
              <button 
                onClick={() => setSelectedDeliveryToEdit(null)}
                className="text-zinc-400 hover:text-neutral-900 text-xl font-bold select-none cursor-pointer"
              >
                &times;
              </button>
            </div>
            
            <form onSubmit={handleUpdateScheduleSubmit} className="p-6 space-y-4 font-sans text-xs">
              <div className="space-y-1">
                <span className="text-[10px] text-zinc-405 uppercase font-mono tracking-wider font-extrabold text-zinc-400 block">Dish item</span>
                <p className="font-sans font-black text-neutral-800 text-sm leading-tight">{selectedDeliveryToEdit.menuItemName}</p>
              </div>

              <div className="space-y-1">
                <label className="text-[10.5px] text-zinc-400 uppercase font-mono font-extrabold tracking-wider">New Rescheduled Date</label>
                <input
                  type="date"
                  required
                  value={newDeliveryDate}
                  onChange={(e) => setNewDeliveryDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-zinc-200 rounded-xl focus:border-[#003B21] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10.5px] text-zinc-400 uppercase font-mono font-extrabold tracking-wider font-sans">Preparation Cooking Spikes</label>
                <textarea
                  value={newDeliveryNotes}
                  onChange={(e) => setNewDeliveryNotes(e.target.value)}
                  placeholder="e.g. Please deliver to office desk, no onions, extra chicken spice level."
                  rows={3}
                  className="w-full px-3.5 py-2.5 border border-zinc-200 rounded-xl focus:border-[#003B21] focus:outline-none bg-white"
                />
              </div>

              <div className="flex gap-2.5 pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedDeliveryToEdit(null)}
                  className="flex-1 py-3 border border-zinc-250 hover:bg-zinc-100 rounded-xl font-bold text-center transition-colors font-sans"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-[#003B21] hover:bg-[#0B4A2D] text-white rounded-xl font-bold font-sans shadow-md"
                >
                  Confirm reschedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================== */}
      {/* GLOBAL FOOTER exactly matched to Visily footer specs */}
      {/* ========================================================== */}
      <footer className="bg-white border-t border-zinc-200 py-8 select-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-sans text-zinc-500">
          <p className="flex items-center gap-1.5 font-medium">
            <span>© 2024 MealFlow Nigeria. Secure payments by Paystack.</span>
          </p>

          <div className="flex items-center gap-1.5">
            <span className="font-sans">Made with</span>
            <span className="w-5.5 h-5.5 rounded bg-zinc-900 border border-zinc-200 shadow-sm flex items-center justify-center font-black text-white text-[10px] tracking-tight leading-none">
              V
            </span>
            <span className="font-sans font-bold text-zinc-800">Visily</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
