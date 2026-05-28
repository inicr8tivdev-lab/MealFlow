/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  auth, 
  loginWithGoogle, 
  registerWithEmailAndPassword,
  loginWithEmailAndPassword,
  logoutUser, 
  db, 
  handleFirestoreError, 
  OperationType,
  onAuthStateChanged, 
  User,
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  getDocs,
  query,
  where,
  onConnectionStatusChange,
  isDatabaseOffline
} from './firebase';
import { UserProfile } from './types';
import CustomerDashboard from './components/CustomerDashboard';
import VendorDashboard from './components/VendorDashboard';
import AdminDashboard from './components/AdminDashboard';
import { 
  Sparkles, 
  LogOut, 
  User as UserIcon, 
  UtensilsCrossed, 
  ShieldAlert, 
  ChevronRight, 
  CookingPot,
  Heart,
  Store,
  Compass,
  CheckCircle,
  HelpCircle,
  RefreshCw
} from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [registerRole, setRegisterRole] = useState<'customer' | 'vendor'>('customer');
  const [restaurantNameInput, setRestaurantNameInput] = useState('');
  const [bootstrapping, setBootstrapping] = useState(false);
  const [databaseOffline, setDatabaseOffline] = useState(isDatabaseOffline());

  // Custom organic authentication states
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signup');
  const [signupType, setSignupType] = useState<'customer' | 'vendor'>('customer');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Monitor connection status
  useEffect(() => {
    return onConnectionStatusChange((isOffline) => {
      setDatabaseOffline(isOffline);
    });
  }, []);

  // Monitor Auth Changes
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setAuthLoading(true);
        try {
          // Attempt to load profile
          const userRef = doc(db, 'users', currentUser.uid);
          const snap = await getDoc(userRef);

          if (snap.exists()) {
            setProfile(snap.data() as UserProfile);
          } else {
            // Check if there is an in-memory/localStorage register payload to synchronize
            const pendingSignupStr = localStorage.getItem('pending_signup_profile');
            const pendingEmail = localStorage.getItem('pending_signup_profile_email');
            let tempProfile: UserProfile;
            if (pendingSignupStr) {
              try {
                const pending = JSON.parse(pendingSignupStr);
                if (pending.uid === currentUser.uid || pending.email === currentUser.email || pendingEmail === currentUser.email) {
                  tempProfile = { ...pending, uid: currentUser.uid };
                  await setDoc(userRef, tempProfile);
                  setProfile(tempProfile);
                  localStorage.removeItem('pending_signup_profile');
                  localStorage.removeItem('pending_signup_profile_email');
                  setAuthLoading(false);
                  return;
                }
              } catch (e) {
                console.error("Local sync error matching login schema: ", e);
              }
            }

            // New register - default profile
            tempProfile = {
              uid: currentUser.uid,
              email: currentUser.email || 'guest@foodapplet.com',
              role: 'customer',
              name: currentUser.displayName || currentUser.email?.split('@')[0] || 'Subscriber',
              createdAt: new Date().toISOString()
            };
            await setDoc(userRef, tempProfile);
            setProfile(tempProfile);
          }
        } catch (err: any) {
          // If it is genuinely a permission-denied / validation error, let handleFirestoreError crash it for diagnostics
          const isPerm = err && (
            err.code === 'permission-denied' ||
            err.message?.includes('permission-denied') ||
            err.message?.includes('Permission denied') ||
            err.message?.includes('Missing or insufficient')
          );
          if (isPerm) {
            handleFirestoreError(err, OperationType.GET, `users/${currentUser.uid}`);
          } else {
            console.warn("Could not retrieve user profile from cloud (offline fallback). Loading local profile schema:", err);
            const fallbackProfile: UserProfile = {
              uid: currentUser.uid,
              email: currentUser.email || 'guest@foodapplet.com',
              role: 'customer',
              name: currentUser.displayName || currentUser.email?.split('@')[0] || 'Subscriber',
              createdAt: new Date().toISOString()
            };
            setProfile(fallbackProfile);
          }
        } finally {
          setAuthLoading(false);
          bootstrapDemoDatabase();
        }
      } else {
        setProfile(null);
        setAuthLoading(false);
      }
    });

    // Run Initial Seed Bootstrap to ensure the catalog isn't empty of restaurants/foods!
    bootstrapDemoDatabase();

    return () => unsub();
  }, []);

  // Developer Simulation Quick-Login (Essential for resolving popup/iframe blocks)
  const handleSimulatedQuickLogin = async (role: 'customer' | 'vendor' | 'admin') => {
    setAuthLoading(true);

    const simulationUid = {
      customer: 'cust_sim_101',
      vendor: 'vendor_sim_smoky_jollof',
      admin: 'admin_sim_super_admin'
    }[role];

    const simulationEmail = {
      customer: 'inicr8tivdev@gmail.com', // Active user email from system metadata
      vendor: 'partner@smokyjollof.com',
      admin: 'inicr8tivdev+admin@gmail.com'
    }[role];

    const simulationName = {
      customer: 'David (Customer)',
      vendor: 'Smoky Jollof Hub',
      admin: 'Super Admin Ledger'
    }[role];

    try {
      const userRef = doc(db, 'users', simulationUid);

      const payload: UserProfile = {
        uid: simulationUid,
        email: simulationEmail,
        role: role,
        name: simulationName,
        createdAt: new Date().toISOString()
      };

      if (role === 'vendor') {
        payload.restaurantName = 'Smoky Jollof Hub';
        payload.commissionRate = 0.10;
        payload.balance = 160.00;
        payload.revenue = 450.00;
      }

      await setDoc(userRef, payload);
      
      // Simulate direct state integration
      setUser({
        uid: simulationUid,
        email: simulationEmail,
        displayName: simulationName,
        emailVerified: true
      } as any);
      setProfile(payload);
      
      setAuthLoading(false);
    } catch (err) {
      setAuthLoading(false);
      handleFirestoreError(err, OperationType.WRITE, `users/${simulationUid}`);
    }
  };

  // Onboard new organic authenticated user role selection
  const handleOnboardRoleSelection = async (selectedRole: 'customer' | 'vendor') => {
    if (!user || !profile) return;
    setAuthLoading(true);

    try {
      const userRef = doc(db, 'users', user.uid);
      const updated: UserProfile = {
        ...profile,
        role: selectedRole,
        restaurantName: selectedRole === 'vendor' ? restaurantNameInput || 'The Gourmet Kitchen' : undefined,
        commissionRate: selectedRole === 'vendor' ? 0.10 : undefined,
        balance: selectedRole === 'vendor' ? 0 : undefined,
        revenue: selectedRole === 'vendor' ? 0 : undefined
      };

      await setDoc(userRef, updated);
      setProfile(updated);
      setAuthLoading(false);
    } catch (err) {
      setAuthLoading(false);
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
    }
  };

  // Organic custom Sign Up handler
  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    
    if (!emailInput || !passwordInput || !nameInput) {
      setErrorMsg('Please fill in all standard inputs.');
      return;
    }
    
    if (signupType === 'vendor' && !restaurantNameInput) {
      setErrorMsg('Please specify your Kitchen Restaurant Name.');
      return;
    }

    if (passwordInput.length < 6) {
      setErrorMsg('Password should be at least 6 characters.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const dummyUid = 'pending_' + Math.random().toString(36).substring(2, 11);
      const pendingProfile: UserProfile = {
        uid: dummyUid,
        email: emailInput,
        role: signupType,
        name: nameInput,
        restaurantName: signupType === 'vendor' ? restaurantNameInput : undefined,
        commissionRate: signupType === 'vendor' ? 0.10 : undefined,
        balance: signupType === 'vendor' ? 0 : undefined,
        revenue: signupType === 'vendor' ? 0 : undefined,
        createdAt: new Date().toISOString()
      };
      
      localStorage.setItem('pending_signup_profile_email', emailInput);
      localStorage.setItem('pending_signup_profile', JSON.stringify(pendingProfile));

      const createdUser = await registerWithEmailAndPassword(emailInput, passwordInput, nameInput);
      
      if (createdUser) {
        const userRef = doc(db, 'users', createdUser.uid);
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const realProfile = { ...pendingProfile, uid: createdUser.uid };
          await setDoc(userRef, realProfile);
          setProfile(realProfile);
        } else {
          setProfile(snap.data() as UserProfile);
        }
        localStorage.removeItem('pending_signup_profile');
        localStorage.removeItem('pending_signup_profile_email');
      }
      
      setSuccessMsg('Account created successfully!');
      setEmailInput('');
      setPasswordInput('');
      setNameInput('');
      setRestaurantNameInput('');
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err?.message || 'Failed to create your account. Please try again.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  // Organic custom Sign In handler
  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    
    if (!emailInput || !passwordInput) {
      setErrorMsg('Please input your Email and Password.');
      return;
    }

    setAuthSubmitting(true);
    try {
      await loginWithEmailAndPassword(emailInput, passwordInput);
      setSuccessMsg('Logged in successfully!');
      setEmailInput('');
      setPasswordInput('');
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err?.message || 'Sign In failed. Invalid email/password combination.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  // Seeding the Database with top food dishes & mock partner profiles
  const bootstrapDemoDatabase = async () => {
    try {
      if (!auth.currentUser) {
        console.log("Postponing demo database seeding until user is authenticated.");
        return;
      }
      const foodsSnap = await getDocs(collection(db, 'menu_items'));
      if (!foodsSnap.empty) return; // Seeding unnecessary as catalog is set

      setBootstrapping(true);

      // Seed Vendor 1: Green Garden Kitchen
      const v1Uid = 'vendor_sim_green_garden';
      await setDoc(doc(db, 'users', v1Uid), {
        uid: v1Uid,
        email: 'green@gardenkitchen.com',
        name: 'Chef Green (Partner)',
        role: 'vendor',
        restaurantName: 'Green Garden Kitchen',
        commissionRate: 0.10,
        balance: 45.00,
        revenue: 290.00,
        createdAt: new Date().toISOString()
      });

      // Seed Vendor 2: Midnight Ramen Grill
      const v2Uid = 'vendor_sim_midnight_ramen';
      await setDoc(doc(db, 'users', v2Uid), {
        uid: v2Uid,
        email: 'ramen@midnightgrill.com',
        name: 'Saito Tanaka (Partner)',
        role: 'vendor',
        restaurantName: 'Midnight Ramen Grill',
        commissionRate: 0.10,
        balance: 110.50,
        revenue: 550.00,
        createdAt: new Date().toISOString()
      });

      // Seed Menu Item 1: Breakfast Salad Bowl
      const f1Id = 'seed_dish_green_garden_breakfast';
      await setDoc(doc(db, 'menu_items', f1Id), {
        id: f1Id,
        vendorId: v1Uid,
        vendorName: 'Green Garden Kitchen',
        name: 'Avocado & Egg Power Salad',
        description: 'Organic free-range poached eggs, crushed Haas avocado slices, custom seeds on organic baby spinach with honey lime dressing.',
        price: 11.50,
        category: 'Breakfast',
        imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=400',
        customizationOptions: JSON.stringify([
          {
            id: 'g1',
            title: 'Extra Protein',
            required: false,
            options: [
              { name: 'None', priceModifier: 0 },
              { name: 'Smoked Salmon Slices', priceModifier: 3.50 },
              { name: 'Grilled Chicken Breast', priceModifier: 2.50 }
            ]
          }
        ]),
        createdAt: new Date().toISOString()
      });

      // Seed Menu Item 2: Famous Smoky Jollof Bucket
      const f2Id = 'seed_dish_smoky_jollof_lunch';
      await setDoc(doc(db, 'menu_items', f2Id), {
        id: f2Id,
        vendorId: 'vendor_sim_smoky_jollof', // Linked to the quick-login simulator vendor ID
        vendorName: 'Smoky Jollof Hub',
        name: 'Smoky Jollof Rice Premium Combo',
        description: 'Legendary Nigerian firewood smoky Jollof rice served alongside sweet plantain (keléwelé), peppered chicken wings, and gourmet house coleslaw.',
        price: 16.00,
        category: 'Lunch',
        imageUrl: 'https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?auto=format&fit=crop&q=80&w=400',
        customizationOptions: JSON.stringify([
          {
            id: 'g2_1',
            title: 'Spice Grids',
            required: true,
            options: [
              { name: 'Mild Standard', priceModifier: 0 },
              { name: 'Spicy Firebird', priceModifier: 0.50 }
            ]
          }
        ]),
        createdAt: new Date().toISOString()
      });

      // Seed Menu Item 3: Shoyu Ramen bowl
      const f3Id = 'seed_dish_midnight_ramen_dinner';
      await setDoc(doc(db, 'menu_items', f3Id), {
        id: f3Id,
        vendorId: v2Uid,
        vendorName: 'Midnight Ramen Grill',
        name: 'Midnight Chashu Pork Shoyu Ramen',
        description: 'Slow-brewed 12-hour pork bones tare, handmade springy noodles, soft soy-marinated soft egg (ajitsuke tamago), and custom bamboo shoots.',
        price: 19.50,
        category: 'Dinner',
        imageUrl: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&q=80&w=400',
        customizationOptions: JSON.stringify([
          {
            id: 'g3_1',
            title: 'Noodle Firmness',
            required: true,
            options: [
              { name: 'Regular Soft', priceModifier: 0 },
              { name: 'Al Dente Firm', priceModifier: 0 }
            ]
          },
          {
            id: 'g3_2',
            title: 'Extra toppings',
            required: false,
            options: [
              { name: 'None', priceModifier: 0 },
              { name: 'Double Chashu Pork Pork', priceModifier: 4.50 },
              { name: 'Extra Marinated Egg', priceModifier: 1.50 }
            ]
          }
        ]),
        createdAt: new Date().toISOString()
      });

      setBootstrapping(false);
    } catch (e) {
      setBootstrapping(false);
    }
  };

  return (
    <div className="bg-[#FAFBF9] min-h-screen text-neutral-900 flex flex-col justify-between selection:bg-brand-green selection:text-white font-sans antialiased">
      
      {/* Dynamic Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-light/80 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          
          {/* Logo Branding */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-brand-green text-brand-gold rounded-2xl flex items-center justify-center border border-brand-lightgreen shadow-md">
                <CookingPot className="w-5.5 h-5.5 text-brand-accent rotate-6 animate-pulse" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="font-sans font-extrabold text-lg tracking-tight text-brand-green">MealPass</span>
                  <span className="px-1.5 py-0.5 text-[8px] font-mono rounded bg-brand-accent/20 text-brand-lightgreen font-bold">PRO</span>
                </div>
                <span className="text-[9px] text-zinc-500 font-mono tracking-widest block uppercase font-semibold">SUBSCRIBE ONCE. EAT DAILY.</span>
              </div>
            </div>

            {/* Offline-first Local Storage Syncing Badge */}
            {databaseOffline ? (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg text-[9px] sm:text-[10px] font-mono font-bold bg-amber-50 border border-amber-200/60 text-amber-700 shadow-sm" title="MealPass client has enabled Local Offline Queue caching for sandboxed runtimes.">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                Offline Sandbox
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg text-[9px] sm:text-[10px] font-mono font-bold bg-emerald-50 border border-emerald-200/60 text-emerald-700 shadow-sm" title="Connected to cloud Firebase cluster successfully.">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                Cloud Database
              </span>
            )}
          </div>

          {/* User Section / Log Out */}
          {user && profile && (
            <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                <span className="font-sans font-bold text-xs text-brand-green block">{profile.name}</span>
                <span className="text-[10px] uppercase font-mono tracking-wider font-semibold px-2 py-0.5 bg-brand-light text-brand-lightgreen rounded border border-[#E0E6E0] block mt-0.5">
                  Role: {profile.role}
                </span>
              </div>
              <button
                onClick={logoutUser}
                className="p-2 h-10 border border-neutral-200 hover:border-brand-green rounded-xl hover:bg-brand-light transition-all flex items-center gap-2 text-xs font-sans font-medium text-neutral-600 hover:text-brand-green cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-neutral-400" />
                <span className="hidden sm:inline">Log out</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-grow w-full">
        
        {/* Loading overlay spinner */}
        {authLoading ? (
          <div className="min-h-[500px] flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-8 h-8 animate-spin text-brand-green" />
            <p className="text-zinc-500 text-xs font-mono font-medium tracking-wider">Syncing user status...</p>
          </div>
        ) : !user ? (
          
          /* LANDING AND AUTH PLATFORM SPLIT SCREEN - PREMIUM BG FOREST GRID */
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              
              {/* Left Content Column */}
              <div className="lg:col-span-7 space-y-6">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-brand-accent/20 border border-brand-accent/40 text-brand-green shadow-sm">
                  <Sparkles className="w-3.5 h-3.5 text-brand-gold fill-current" />
                  Premium Theme & Sandbox Active
                </span>
                <h1 className="text-4xl md:text-6xl font-sans font-black tracking-tight leading-none text-brand-green">
                  Your Ultimate <span className="text-brand-gold bg-brand-green px-3 py-1 rounded-2xl block sm:inline-block mt-2 sm:mt-0">MealPass</span> Subscription
                </h1>
                <p className="text-zinc-600 font-sans text-sm md:text-base leading-relaxed max-w-xl">
                  Tired of cooking or ordering catering daily? Subscribe once on recurring 30-day terms, select and customize daily premium recipes, pay via Paystack demo splits, and manage your custom calendar effortlessly.
                </p>

                {/* Seed status flag */}
                {bootstrapping && (
                  <div className="p-3 bg-brand-light text-[11px] text-brand-lightgreen font-mono rounded-lg border border-neutral-200 inline-flex items-center gap-2">
                    <RefreshCw className="w-3 h-3 animate-spin text-brand-lightgreen" />
                    Seeding gourmet dished menu-items to database...
                  </div>
                )}

                {/* Key Features Bullet points */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 text-xs font-sans text-zinc-700">
                  <div className="flex gap-2.5 items-start">
                    <CheckCircle className="w-4 h-4 text-brand-green shrink-0 mt-0.5" />
                    <p><strong>Customizable Dishes</strong>: Pick proteins, spicy details, and side customizations.</p>
                  </div>
                  <div className="flex gap-2.5 items-start">
                    <CheckCircle className="w-4 h-4 text-brand-green shrink-0 mt-0.5" />
                    <p><strong>30-Day Calendar plan</strong>: Pause or shift specific delivery dates anytime.</p>
                  </div>
                  <div className="flex gap-2.5 items-start">
                    <CheckCircle className="w-4 h-4 text-brand-green shrink-0 mt-0.5" />
                    <p><strong>Commission split math</strong>: Paystack split sandbox allocates 10% to Admin, 90% to Partner balance.</p>
                  </div>
                  <div className="flex gap-2.5 items-start">
                    <CheckCircle className="w-4 h-4 text-brand-green shrink-0 mt-0.5" />
                    <p><strong>QR Dispatched Verification</strong>: Customers enjoy instant redemption updates inside their kitchen hub.</p>
                  </div>
                </div>
              </div>

              {/* Right Auth Selector Card */}
              <div className="lg:col-span-5 p-6 bg-white border border-neutral-200 rounded-3xl shadow-xl flex flex-col space-y-5">
                
                {/* Header */}
                <div className="space-y-1">
                  <h3 className="text-xl font-sans font-black text-brand-green tracking-tight">Access Your MealPass</h3>
                  <p className="text-neutral-500 text-[11px] leading-snug">
                    {authMode === 'signup' 
                      ? 'Create a secure subscriber profile or register as food kitchen partner.' 
                      : 'Sign into your customized daily meal management workspace.'}
                  </p>
                </div>

                {/* Main Mode select buttons: Sign Up vs Sign In */}
                <div className="grid grid-cols-2 p-1 bg-zinc-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => { setAuthMode('signup'); setErrorMsg(''); setSuccessMsg(''); }}
                    className={`py-2 rounded-lg text-xs font-sans font-bold transition-all cursor-pointer ${
                      authMode === 'signup' 
                        ? 'bg-white text-brand-green shadow-sm' 
                        : 'text-zinc-500 hover:text-zinc-800'
                    }`}
                  >
                    Register Account
                  </button>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('signin'); setErrorMsg(''); setSuccessMsg(''); }}
                    className={`py-2 rounded-lg text-xs font-sans font-bold transition-all cursor-pointer ${
                      authMode === 'signin' 
                        ? 'bg-white text-brand-green shadow-sm' 
                        : 'text-zinc-500 hover:text-zinc-800'
                    }`}
                  >
                    Existing Login
                  </button>
                </div>

                {/* Sub-mode for SignUp: Customer SignUp vs Partner (Vendor) SignUp */}
                {authMode === 'signup' && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => { setSignupType('customer'); setErrorMsg(''); }}
                      className={`py-2 px-3 border rounded-xl flex items-center justify-center gap-1.5 transition-all text-[11px] font-sans font-semibold cursor-pointer ${
                        signupType === 'customer'
                          ? 'border-brand-green bg-[#F3F6F3] text-brand-green font-bold'
                          : 'border-zinc-200 text-zinc-600 hover:border-zinc-300'
                      }`}
                    >
                      <Compass className="w-3.5 h-3.5 text-brand-green" />
                      Gourmet Diner
                    </button>
                    <button
                      type="button"
                      onClick={() => { setSignupType('vendor'); setErrorMsg(''); }}
                      className={`py-2 px-3 border rounded-xl flex items-center justify-center gap-1.5 transition-all text-[11px] font-sans font-semibold cursor-pointer ${
                        signupType === 'vendor'
                          ? 'border-brand-green bg-[#F3F6F3] text-brand-green font-bold'
                          : 'border-zinc-200 text-zinc-600 hover:border-zinc-300'
                      }`}
                    >
                      <Store className="w-3.5 h-3.5 text-brand-green" />
                      Kitchen Partner
                    </button>
                  </div>
                )}

                {/* Feedback Alerts */}
                {errorMsg && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-[11px] rounded-xl font-sans tracking-wide">
                    {errorMsg}
                  </div>
                )}
                {successMsg && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] rounded-xl font-sans tracking-wide font-medium">
                    {successMsg}
                  </div>
                )}

                {/* Form fields */}
                <form onSubmit={authMode === 'signup' ? handleEmailSignUp : handleEmailSignIn} className="space-y-3.5">
                  
                  {authMode === 'signup' && (
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-mono text-[#5E795E] font-extrabold tracking-wider">Full Name</label>
                      <input
                        type="text"
                        required
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        placeholder="e.g. Jane Doe"
                        className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:border-brand-green focus:ring-1 focus:ring-brand-green font-sans"
                      />
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-mono text-[#5E795E] font-extrabold tracking-wider">Email Address</label>
                    <input
                      type="email"
                      required
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="e.g. foodlover@example.com"
                      className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:border-brand-green focus:ring-1 focus:ring-brand-green font-sans"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-mono text-[#5E795E] font-extrabold tracking-wider">Password</label>
                    <input
                      type="password"
                      required
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:border-brand-green focus:ring-1 focus:ring-brand-green font-sans"
                    />
                  </div>

                  {authMode === 'signup' && signupType === 'vendor' && (
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-mono text-[#5E795E] font-extrabold tracking-wider">Kitchen / Restaurant Name</label>
                      <input
                        type="text"
                        required
                        value={restaurantNameInput}
                        onChange={(e) => setRestaurantNameInput(e.target.value)}
                        placeholder="e.g. Smoky Jollof Palace"
                        className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:border-brand-green focus:ring-1 focus:ring-brand-green font-sans"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="w-full py-2.5 bg-brand-green text-white hover:bg-brand-lightgreen rounded-xl text-xs font-sans font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md disabled:opacity-50"
                  >
                    {authSubmitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                    {authMode === 'signup' 
                      ? (signupType === 'vendor' ? 'Register Private Kitchen Partner' : 'Create Customer Subscription Account') 
                      : 'Sign In to Workspace'}
                  </button>

                </form>

                {/* Google login & Socials option */}
                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-zinc-100"></div>
                  <span className="flex-shrink mx-3 text-[10px] text-zinc-400 font-sans tracking-wide uppercase font-semibold">Or connect via Google</span>
                  <div className="flex-grow border-t border-zinc-100"></div>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await loginWithGoogle();
                      } catch (e) {
                        alert("Google Login popup was blocked. Real Popups are often restricted inside iFrame environments. Please use the 'Developer Quick Logins' below to test immediately!");
                      }
                    }}
                    className="w-full py-2.5 bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50 rounded-xl text-xs font-sans font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path fill="#FBBC05" d="M23.493 12.275c0-.825-.065-1.613-.19-2.375H12v4.513h6.452c-.277 1.488-1.116 2.748-2.375 3.593v2.986h3.844c2.251-2.071 3.572-5.12 3.572-8.717z" />
                      <path fill="#34A853" d="M12 24c3.24 0 5.957-1.077 7.942-2.914l-3.844-2.986c-1.063.714-2.427 1.139-4.098 1.139-3.153 0-5.819-2.13-6.771-5l-3.978 3.079C3.181 21.015 7.234 24 12 24z" />
                      <path fill="#4285F4" d="M5.229 14.153A7.16 7.16 0 0 1 4.75 12c0-.756.128-1.491.359-2.153V6.768L1.131 3.689C.41 5.125 0 6.745 0 8.5c0 1.755.41 3.375 1.131 4.811l4.098-3.158z" />
                      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0 7.234 0 3.181 2.985 1.131 6.772l3.978 3.079c.952-2.87 3.618-5 6.771-5z" />
                    </svg>
                    Continue with Google
                  </button>
                </div>

                {/* Developer Bypass simulation panel (Extremely crucial for workspace testing) */}
                <div className="border-t border-neutral-100 pt-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-[10px] uppercase font-mono tracking-widest text-[#5E795E] font-bold">
                    <ShieldAlert className="w-3.5 h-3.5 text-brand-gold shrink-0" />
                    Sandbox Instant Access
                  </div>
                  
                  <p className="text-[10px] text-zinc-400 leading-normal font-sans">
                    Playground: Bypass Google popups by launching presets immediately:
                  </p>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => handleSimulatedQuickLogin('customer')}
                      className="py-2 border border-neutral-200 hover:border-brand-green hover:bg-[#F3F6F3] rounded-xl text-[9px] font-sans font-bold text-center flex flex-col items-center justify-center gap-1 transition-all text-brand-green"
                    >
                      <Compass className="w-4 h-4 text-brand-green" />
                      Customer
                    </button>
                    <button
                      onClick={() => handleSimulatedQuickLogin('vendor')}
                      className="py-2 border border-neutral-200 hover:border-brand-green hover:bg-[#F3F6F3] rounded-xl text-[9px] font-sans font-bold text-center flex flex-col items-center justify-center gap-1 transition-all text-brand-green"
                    >
                      <Store className="w-4 h-4 text-brand-green" />
                      Kitchen Partner
                    </button>
                    <button
                      onClick={() => handleSimulatedQuickLogin('admin')}
                      className="py-2 border border-neutral-200 hover:border-brand-green hover:bg-[#F3F6F3] rounded-xl text-[9px] font-sans font-bold text-center flex flex-col items-center justify-center gap-1 transition-all text-brand-green"
                    >
                      <UserIcon className="w-4 h-4 text-brand-green" />
                      Super Admin
                    </button>
                  </div>
                </div>

              </div>
            </div>
          </div>
        ) : !profile ? (
          <div className="min-h-[500px] flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-8 h-8 animate-spin text-brand-green" />
            <p className="text-zinc-500 text-xs font-mono font-medium tracking-wider">Syncing user status...</p>
          </div>
        ) : profile.role === undefined ? (
          
          /* SELECTING ROLE FOR NEW ORGANIC LOGINS */
          <div className="max-w-md mx-auto p-8 bg-white border border-neutral-200 rounded-3xl shadow-xl space-y-6 text-center my-12">
            <div className="space-y-2">
              <h3 className="text-xl font-sans font-bold text-brand-green">Define Your Profile Role</h3>
              <p className="text-neutral-500 text-xs text-center">Are you seeking subscriber food meal plans, or registering a professional food merchant?</p>
            </div>

            <div className="grid grid-cols-2 gap-4 w-full">
              <button
                onClick={() => setRegisterRole('customer')}
                className={`p-5 border rounded-2xl flex flex-col items-center justify-center gap-2.5 cursor-pointer transition-all ${
                  registerRole === 'customer'
                    ? 'border-brand-green bg-[#F3F6F3] font-bold text-brand-green'
                    : 'border-neutral-200 hover:border-brand-green/30'
                }`}
              >
                <Compass className="w-7 h-7 text-brand-green" />
                <span className="text-xs font-sans">Seeking Meals</span>
              </button>
              <button
                onClick={() => setRegisterRole('vendor')}
                className={`p-5 border rounded-2xl flex flex-col items-center justify-center gap-2.5 cursor-pointer transition-all ${
                  registerRole === 'vendor'
                    ? 'border-brand-green bg-[#F3F6F3] font-bold text-brand-green'
                    : 'border-neutral-200 hover:border-brand-green/30'
                }`}
              >
                <Store className="w-7 h-7 text-brand-green" />
                <span className="text-xs font-sans">Kitchen Vendor</span>
              </button>
            </div>

            {registerRole === 'vendor' && (
              <div className="text-left space-y-1.5 pt-2 w-full">
                <label className="text-[10px] uppercase font-mono text-[#5E795E] font-bold">Kitchen Restaurant Name</label>
                <input
                  type="text"
                  required
                  value={restaurantNameInput}
                  onChange={(e) => setRestaurantNameInput(e.target.value)}
                  placeholder="e.g. Smoky Jollof Hub"
                  className="w-full px-3 py-2 border border-neutral-200 rounded-lg text-xs focus:outline-none focus:border-brand-green focus:ring-1 focus:ring-brand-green"
                />
              </div>
            )}

            <button
              onClick={() => handleOnboardRoleSelection(registerRole)}
              className="w-full py-3 bg-brand-green hover:bg-brand-lightgreen text-white font-sans font-medium text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              Get Started Onboard
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          
          /* RENDER THE CORRECT DESIGN DASHBOARD FOR ACTIVE LOGGED IN ROLE */
          <div className="w-full">
            {profile.role === 'customer' && <CustomerDashboard userProfile={profile} />}
            {profile.role === 'vendor' && <VendorDashboard userProfile={profile} />}
            {profile.role === 'admin' && <AdminDashboard />}
          </div>
        )}

      </main>

      {/* Persistent Footer */}
      <footer className="bg-brand-green text-zinc-300 py-8 border-t border-brand-lightgreen text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-brand-accent uppercase tracking-widest">&copy; 2026 MealPass Subscription Corp</span>
            <span className="text-brand-lightgreen font-bold font-mono">|</span>
            <div className="flex gap-1 items-center font-sans text-zinc-300">
              Integrated sandbox splits with <Heart className="w-3 h-3 text-brand-gold fill-current" /> for foodies
            </div>
          </div>
          <div className="flex items-center gap-4 text-[10px] font-mono text-zinc-300">
            <a href="#paystack" className="transition-all hover:text-brand-gold hover:underline">Paystack Settlement split</a>
            <a href="#help" className="transition-all hover:text-brand-gold hover:underline">Customer Support</a>
          </div>
        </div>
      </footer>

    </div>
  );
}
