/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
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
  isDatabaseOffline,
  onSnapshot
} from './supabase';
import { UserProfile } from './types';
import CustomerDashboard from './components/CustomerDashboard';
import VendorDashboard from './components/VendorDashboard';
import AdminDashboard from './components/AdminDashboard';
import LandingPage from './components/LandingPage';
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
  RefreshCw,
  ChefHat,
  Mail,
  Phone,
  MapPin,
  Calendar,
  QrCode,
  Award,
  ArrowRight,
  Lock,
  Shield,
  Clock
} from 'lucide-react';

// Authentic SVG Logo representing the user's uploaded MealPass branding
export function MealPassLogo({ className = "w-16 h-16", showText = false }: { className?: string, showText?: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center text-center">
      <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Dome (Cloche) on top (Green: #003E22) */}
        <circle cx="50" cy="18" r="3" fill="#003E22" />
        <path d="M50,21 C37,21 31,31 31,43 L69,43 C69,31 63,21 50,21 Z" fill="#003E22" />
        <rect x="29" y="42" width="42" height="3" rx="1.5" fill="#003E22" />
        
        {/* Ticket Contour with side punches */}
        <path 
          d="M31,49 L31,52 C31,56 36,56 36,60 C36,64 31,64 31,68 L31,71 L50,71" 
          stroke="#003E22" 
          strokeWidth="2.5" 
          strokeLinecap="round" 
          strokeLinejoin="round" 
          fill="none" 
        />
        <path 
          d="M69,49 L69,52 C69,56 64,56 64,60 C64,64 69,64 69,68 L69,71 L50,71" 
          stroke="#E5B539" 
          strokeWidth="2.5" 
          strokeLinecap="round" 
          strokeLinejoin="round" 
          fill="none" 
        />
        
        {/* Fork and Spoon nested in the center */}
        <g stroke="#E5B539" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M43,51 L43,58 M45,51 L45,58 M47,51 L47,58 M43,58 L47,58" />
          <path d="M45,58 L45,65" strokeWidth="1.2" />
        </g>
        <g fill="#E5B539" stroke="#E5B539" strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M55,51 C52,51 51,54 53,57 C54,59 55,59 55,60 C55,58 56,57 57,56 C57,53 56,51 55,51 Z" />
          <path d="M55,59 L55,65" strokeWidth="1.2" />
        </g>
      </svg>
      
      {showText && (
        <div className="mt-4 space-y-1">
          <div className="flex items-center justify-center gap-0.5">
            <span className="font-sans font-black text-3xl tracking-tight text-[#003E22]">Meal</span>
            <span className="font-sans font-black text-3xl tracking-tight text-[#E5B539]">Pass</span>
          </div>
          <div className="flex items-center justify-center gap-2 mt-1">
            <div className="w-6 h-[1px] bg-zinc-300" />
            <span className="text-[9px] text-zinc-500 font-mono tracking-widest block uppercase font-black text-center">
              SUBSCRIBE ONCE. EAT DAILY.
            </span>
            <div className="w-6 h-[1px] bg-zinc-300" />
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [registerRole, setRegisterRole] = useState<'customer' | 'vendor'>('customer');
  const [restaurantNameInput, setRestaurantNameInput] = useState('');
  const [bootstrapping, setBootstrapping] = useState(false);
  const [databaseOffline, setDatabaseOffline] = useState(isDatabaseOffline());

  // Custom organic authentication states
  const [showSplash, setShowSplash] = useState(true);
  const [selectedLanderFood, setSelectedLanderFood] = useState<{name: string, price: number, restaurant: string, image: string} | null>(null);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signup');
  const [signupType, setSignupType] = useState<'customer' | 'vendor'>('customer');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<React.ReactNode>('');
  const [successMsg, setSuccessMsg] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Splash Screen Timeout
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 3200);
    return () => clearTimeout(timer);
  }, []);

  // Monitor connection status
  useEffect(() => {
    return onConnectionStatusChange((isOffline) => {
      setDatabaseOffline(isOffline);
    });
  }, []);

  // Monitor Auth Changes
  useEffect(() => {
    let profileUnsub: (() => void) | null = null;

    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      // Clean up previous profile listener on auth switch
      if (profileUnsub) {
        profileUnsub();
        profileUnsub = null;
      }

      setUser(currentUser);
      if (currentUser) {
        setAuthLoading(true);
        try {
          const userRef = doc(db, 'users', currentUser.uid);
          const snap = await getDoc(userRef);

          if (!snap.exists()) {
            // Check if there is an in-memory/localStorage register payload to synchronize
            const pendingSignupStr = localStorage.getItem('pending_signup_profile');
            const pendingEmail = localStorage.getItem('pending_signup_profile_email');
            let tempProfile: UserProfile;
            let foundPending = false;

            if (pendingSignupStr) {
              try {
                const pending = JSON.parse(pendingSignupStr);
                if (pending.uid === currentUser.uid || pending.email === currentUser.email || pendingEmail === currentUser.email) {
                  tempProfile = { ...pending, uid: currentUser.uid, balance: pending.balance ?? (pending.role === 'vendor' ? 0 : 150.00) };
                  await setDoc(userRef, tempProfile);
                  foundPending = true;
                  localStorage.removeItem('pending_signup_profile');
                  localStorage.removeItem('pending_signup_profile_email');
                }
              } catch (e) {
                console.error("Local sync error matching login schema: ", e);
              }
            }

            if (!foundPending) {
              // New register - default profile with pre-loaded $150.00 wallet!
              tempProfile = {
                uid: currentUser.uid,
                email: currentUser.email || 'guest@foodapplet.com',
                role: 'customer',
                name: currentUser.displayName || currentUser.email?.split('@')[0] || 'Subscriber',
                balance: 150.00,
                createdAt: new Date().toISOString()
              };
              await setDoc(userRef, tempProfile);
            }
          }

          // Install live onSnapshot listener for the user profile document
          profileUnsub = onSnapshot(userRef, (profileSnap) => {
            if (profileSnap.exists()) {
              const profileData = profileSnap.data() as UserProfile;
              // Make sure balance is set
              if (profileData.balance === undefined) {
                profileData.balance = profileData.role === 'vendor' ? 0 : 150.00;
              }
              setProfile(profileData);
            }
            setAuthLoading(false);
          }, (err) => {
            console.warn("Live profile snapshot stream failure, falling back: ", err);
            setAuthLoading(false);
          });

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
              balance: 150.00,
              createdAt: new Date().toISOString()
            };
            setProfile(fallbackProfile);
            setAuthLoading(false);
          }
        } finally {
          bootstrapDemoDatabase();
        }
      } else {
        setProfile(null);
        setAuthLoading(false);
      }
    });

    // Run Initial Seed Bootstrap to ensure the catalog isn't empty of restaurants/foods!
    bootstrapDemoDatabase();

    return () => {
      unsub();
      if (profileUnsub) {
        profileUnsub();
      }
    };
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
        balance: role === 'vendor' ? 160.00 : role === 'admin' ? 0 : 150.00,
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

  const getFriendlyAuthErrorMessage = (err: any, fallbackStr: string): React.ReactNode => {
    const rawMsg = err?.message || String(err);
    if (rawMsg.includes('auth/operation-not-allowed') || rawMsg.includes('operation-not-allowed')) {
      return (
        <div className="space-y-2 text-[#721C24] text-left">
          <p className="font-bold flex items-center gap-1.5 leading-tight">
            <span>⚠️</span> Firebase Provider Access Disabled
          </p>
          <p className="text-[10.5px] leading-relaxed font-sans">
            The <strong>Email/Password</strong> sign-in provider is currently disabled in your Sandbox Firebase Project (<strong>stratflow-5b2ab</strong>).
          </p>
          <ol className="list-decimal pl-4 text-[10px] font-sans space-y-1">
            <li>
              Open the{' '}
              <a 
                href="https://console.firebase.google.com/project/stratflow-5b2ab/authentication/providers" 
                target="_blank" 
                rel="noreferrer" 
                className="underline font-extrabold text-[#003E22] hover:text-[#0B4A2D]"
              >
                Firebase Console Auth Providers Setup Link
              </a>.
            </li>
            <li>Click <strong>Add new provider</strong> (or Edit status) and select <strong>Email/Password</strong>.</li>
            <li>Toggle the <strong>Enable</strong> switch to active and click <strong>Save</strong>.</li>
          </ol>
          <p className="text-[10px] font-sans text-stone-605 italic pt-1 border-t border-red-200/50 mt-1">
            <strong>Or instant bypass:</strong> Click the sandbox presets under <strong>Sandbox Instant Access</strong> below to access the workspace immediately.
          </p>
        </div>
      );
    }
    return rawMsg || fallbackStr;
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
      setErrorMsg(getFriendlyAuthErrorMessage(err, 'Failed to create your account. Please try again.'));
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
      setErrorMsg(getFriendlyAuthErrorMessage(err, 'Sign In failed. Invalid email/password combination.'));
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
    <>
      <AnimatePresence mode="wait">
        {showSplash && (
          <motion.div
            key="splash-screen"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: "easeInOut" }}
            className="fixed inset-0 z-50 bg-[#001D10] text-white flex flex-col items-center justify-center p-6 h-screen w-screen overflow-hidden"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.6 }}
              className="text-center"
            >
              <div className="relative">
                {/* Logo cloche dome lift animation */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: [20, -10, 0] }}
                  transition={{ delay: 0.3, duration: 1.0, ease: "easeOut" }}
                >
                  <MealPassLogo className="w-36 h-36 mx-auto" />
                </motion.div>
                
                {/* Text logo fade */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.0, duration: 0.5 }}
                  className="mt-4 flex items-center justify-center gap-1"
                >
                  <span className="font-sans font-black text-4xl tracking-tight text-white">Meal</span>
                  <span className="font-sans font-black text-4xl tracking-tight text-[#E5B539]">Pass</span>
                </motion.div>

                {/* Tagline expand visual */}
                <motion.div
                  initial={{ opacity: 0, width: "0%" }}
                  animate={{ opacity: 1, width: "100%" }}
                  transition={{ delay: 1.4, duration: 0.8 }}
                  className="flex items-center justify-center gap-3 mt-3.5 mx-auto max-w-sm"
                >
                  <div className="h-[1px] bg-[#E5B539]/30 flex-grow" />
                  <span className="text-[9px] text-zinc-350 font-mono tracking-widest block uppercase font-bold shrink-0">
                    SUBSCRIBE ONCE. EAT DAILY.
                  </span>
                  <div className="h-[1px] bg-[#E5B539]/30 flex-grow" />
                </motion.div>
              </div>

              {/* Secure sandbox simulator loading bar visual */}
              <div className="mt-12 w-44 bg-zinc-800/50 h-1 rounded-full overflow-hidden mx-auto border border-zinc-700/50">
                <motion.div
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ delay: 0.2, duration: 2.2, ease: "easeInOut" }}
                  className="h-full bg-gradient-to-r from-emerald-500 to-[#E5B539]"
                />
              </div>
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 0.5, 1] }}
                transition={{ delay: 0.4, duration: 2.0, repeat: Infinity }}
                className="text-[8px] uppercase font-mono text-emerald-400 block mt-2.5 tracking-wider font-extrabold"
              >
                SECURE PLATFORM SYNCHRONIZING...
              </motion.span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-[#FAFBF9] min-h-screen text-neutral-900 flex flex-col justify-between selection:bg-brand-green selection:text-white font-sans antialiased">
      
      {/* Dynamic Header */}
      {(!profile || profile.role !== 'customer') && (
        <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-light/80 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
            
            {/* Logo Branding */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <MealPassLogo className="w-11 h-11 shrink-0" />
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-sans font-black text-lg tracking-tight text-[#003E22]">MealPass</span>
                    <span className="px-1.5 py-0.5 text-[8px] font-mono rounded bg-amber-500/20 text-emerald-850 font-bold">PRO</span>
                  </div>
                  <span className="text-[8.5px] text-zinc-500 font-mono tracking-widest block uppercase font-extrabold">SUBSCRIBE ONCE. EAT DAILY.</span>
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
      )}

      {/* Main Container */}
      <main className="flex-grow w-full">
        
        {/* Loading overlay spinner */}
        {authLoading ? (
          <div className="min-h-[500px] flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-8 h-8 animate-spin text-brand-green" />
            <p className="text-zinc-500 text-xs font-mono font-medium tracking-wider">Syncing user status...</p>
          </div>
        ) : !user ? (
          <LandingPage 
            onLoginClick={() => { setAuthMode('signin'); setErrorMsg(''); setSuccessMsg(''); setShowAuthModal(true); }}
            onGetStartedClick={(role) => { setAuthMode('signup'); if (role) setSignupType(role); setErrorMsg(''); setSuccessMsg(''); setShowAuthModal(true); }}
            databaseOffline={databaseOffline}
          />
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

      {/* RENDER THE HIGH-FIDELITY POPUP AUTHENTICATION AND SIGNUP MODAL */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-md">
          {/* Main Card Frame */}
          <div className="bg-white rounded-3xl border border-zinc-150 shadow-2xl w-full max-w-md p-6 relative flex flex-col space-y-5 font-sans text-neutral-900">
            {/* Close button top right */}
            <button 
              onClick={() => setShowAuthModal(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full hover:bg-zinc-100 flex items-center justify-center text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer select-none font-bold text-sm"
            >
              ✕
            </button>

            {/* Header */}
            <div className="text-left space-y-1 pr-6">
              <h3 className="text-lg font-black text-[#003E22] tracking-tight">Access Your MealPass Account</h3>
              <p className="text-zinc-500 text-[11px] leading-tight font-medium">
                {authMode === 'signup' 
                  ? 'Join MealPass. Subscribe to culinary masterpieces near you.' 
                  : 'Welcome back! Sign into your active subscriber dashboard.'}
              </p>
            </div>

            {/* Mode selector tab */}
            <div className="grid grid-cols-2 p-1 bg-zinc-100 rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => { setAuthMode('signup'); setErrorMsg(''); setSuccessMsg(''); }}
                className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  authMode === 'signup' 
                    ? 'bg-white text-[#003E22] shadow-xs' 
                    : 'text-zinc-500 hover:text-zinc-800'
                }`}
              >
                Register Account
              </button>
              <button
                type="button"
                onClick={() => { setAuthMode('signin'); setErrorMsg(''); setSuccessMsg(''); }}
                className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  authMode === 'signin' 
                    ? 'bg-white text-[#003E22] shadow-xs' 
                    : 'text-zinc-500 hover:text-zinc-800'
                }`}
              >
                Existing Login
              </button>
            </div>

            {/* Sub-mode for SignUp (Customer vs Vendor) */}
            {authMode === 'signup' && (
              <div className="grid grid-cols-2 gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => { setSignupType('customer'); setErrorMsg(''); }}
                  className={`py-2 px-3 border rounded-xl flex items-center justify-center gap-1.5 transition-all text-[11px] font-semibold cursor-pointer ${
                    signupType === 'customer'
                      ? 'border-[#003E22] bg-emerald-50/40 text-[#003E22] font-black'
                      : 'border-zinc-200 text-zinc-500 hover:border-zinc-300'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  Gourmet Diner
                </button>
                <button
                  type="button"
                  onClick={() => { setSignupType('vendor'); setErrorMsg(''); }}
                  className={`py-2 px-3 border rounded-xl flex items-center justify-center gap-1.5 transition-all text-[11px] font-semibold cursor-pointer ${
                    signupType === 'vendor'
                      ? 'border-[#003E22] bg-emerald-50/40 text-[#003E22] font-black'
                      : 'border-zinc-200 text-zinc-500 hover:border-zinc-300'
                  }`}
                >
                  <Store className="w-3.5 h-3.5" />
                  Kitchen Partner
                </button>
              </div>
            )}

            {/* Error alerts */}
            {errorMsg && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-[11px] rounded-xl text-left leading-normal font-medium max-h-[140px] overflow-y-auto">
                {errorMsg}
              </div>
            )}
            {successMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] rounded-xl text-left font-medium leading-normal">
                {successMsg}
              </div>
            )}

            {/* Email login/signup forms */}
            <form onSubmit={async (e) => {
              e.preventDefault();
              if (authMode === 'signup') {
                await handleEmailSignUp(e);
              } else {
                await handleEmailSignIn(e);
              }
              // Hide modal only if logged in successfully
              if (auth.currentUser) {
                setShowAuthModal(false);
              }
            }} className="space-y-3.5 text-left shrink-0">
              
              {authMode === 'signup' && (
                <div className="space-y-1">
                  <label className="text-[9.5px] uppercase font-mono text-zinc-500 font-extrabold tracking-wider">Full Name</label>
                  <input
                    type="text"
                    required
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="e.g. Jane Doe"
                    className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:border-[#003E22] focus:ring-1 focus:ring-[#003E22] text-neutral-900 bg-white"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[9.5px] uppercase font-mono text-zinc-500 font-extrabold tracking-wider">Email Address</label>
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="e.g. foodlover@example.com"
                  className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:border-[#003E22] focus:ring-1 focus:ring-[#003E22] text-neutral-900 bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9.5px] uppercase font-mono text-zinc-500 font-extrabold tracking-wider">Password</label>
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:border-[#003E22] focus:ring-1 focus:ring-[#003E22] text-neutral-900 bg-white"
                />
              </div>

              {authMode === 'signup' && signupType === 'vendor' && (
                <div className="space-y-1">
                  <label className="text-[9.5px] uppercase font-mono text-zinc-500 font-extrabold tracking-wider">Restaurant Name</label>
                  <input
                    type="text"
                    required
                    value={restaurantNameInput}
                    onChange={(e) => setRestaurantNameInput(e.target.value)}
                    placeholder="e.g. Smoky Jollof Palace"
                    className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:border-[#003E22] focus:ring-1 focus:ring-[#003E22] text-neutral-900 bg-white"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-2.5 bg-[#003E22] text-white hover:bg-[#0B4A2D] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md disabled:opacity-50"
              >
                {authSubmitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                {authMode === 'signup' 
                  ? (signupType === 'vendor' ? 'Register Private Kitchen Partner' : 'Create Subscription Account') 
                  : 'Sign In to Workspace'}
              </button>
            </form>

            {/* Alternating Google connection options */}
            <div className="relative flex py-1 items-center shrink-0 select-none">
              <div className="flex-grow border-t border-zinc-100"></div>
              <span className="flex-shrink mx-3 text-[9px] text-zinc-400 font-sans tracking-wide uppercase font-bold">Or use authentication bypass</span>
              <div className="flex-grow border-t border-zinc-100"></div>
            </div>

            {/* Instant Sandbox developer panel bypass (highly robust visual testing inside preview) */}
            <div className="space-y-2 text-left shrink-0 pb-1">
              <div className="flex items-center gap-1.5 text-[9px] uppercase font-mono tracking-widest text-[#003E22] font-black">
                <Shield className="w-3.5 h-3.5 text-[#E5B539]" />
                Sandbox Instant Access
              </div>
              
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={async () => {
                    await handleSimulatedQuickLogin('customer');
                    setShowAuthModal(false);
                  }}
                  type="button"
                  className="py-2.5 border border-zinc-200 hover:border-[#003E22] hover:bg-zinc-50 rounded-xl text-[9px] font-bold text-center flex flex-col items-center justify-center gap-1 transition-all text-[#003E22] cursor-pointer"
                >
                  <Compass className="w-4 h-4 text-[#003E22]" />
                  Customer
                </button>
                <button
                  onClick={async () => {
                    await handleSimulatedQuickLogin('vendor');
                    setShowAuthModal(false);
                  }}
                  type="button"
                  className="py-2.5 border border-zinc-200 hover:border-[#003E22] hover:bg-zinc-50 rounded-xl text-[9px] font-bold text-center flex flex-col items-center justify-center gap-1 transition-all text-[#003E22] cursor-pointer"
                >
                  <Store className="w-4 h-4 text-[#003E22]" />
                  Partner
                </button>
                <button
                  onClick={async () => {
                    await handleSimulatedQuickLogin('admin');
                    setShowAuthModal(false);
                  }}
                  type="button"
                  className="py-2.5 border border-zinc-200 hover:border-[#003E22] hover:bg-zinc-50 rounded-xl text-[9px] font-bold text-center flex flex-col items-center justify-center gap-1 transition-all text-[#003E22] cursor-pointer"
                >
                  <UserIcon className="w-4 h-4 text-[#003E22]" />
                  Admin
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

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
    </>
  );
}
