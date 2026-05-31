import React from 'react';
import { 
  Sparkles, 
  UtensilsCrossed, 
  User as UserIcon, 
  Shield, 
  Store, 
  Compass, 
  QrCode, 
  Calendar, 
  Award, 
  ChevronRight, 
  ArrowRight,
  Mail,
  Clock,
  MapPin,
  Phone
} from 'lucide-react';

interface LandingPageProps {
  onLoginClick: () => void;
  onGetStartedClick: (role?: 'customer' | 'vendor') => void;
  databaseOffline: boolean;
}

export default function LandingPage({ onLoginClick, onGetStartedClick, databaseOffline }: LandingPageProps) {
  return (
    <div className="bg-[#FAFBF9] min-h-screen text-neutral-900 flex flex-col justify-between selection:bg-[#003B21] selection:text-white font-sans antialiased">
      
      {/* 1. HERO SECTION */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 md:pt-14 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Column contents */}
          <div className="lg:col-span-6 space-y-7 md:pr-4 text-left">
            <div className="space-y-4">
              <h1 className="text-neutral-900 font-sans tracking-tight leading-none flex flex-col">
                <span className="text-4xl sm:text-5.5xl font-extrabold text-[#003B21] tracking-tight uppercase">
                  MEAL PASS
                </span>
                <span className="text-3xl sm:text-[2.65rem] font-bold text-[#E5B539] tracking-tight mt-1 uppercase">
                  YOUR "ADVERTISE COPY"
                </span>
              </h1>
              <p className="text-zinc-600 font-sans text-sm md:text-base leading-relaxed max-w-xl">
                Affordable daily meals from top restaurants. Subscribe once. Eat daily.
              </p>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-wrap gap-4 pt-2">
              <button 
                onClick={() => onGetStartedClick('customer')}
                className="px-7 py-3.5 bg-[#003B21] hover:bg-[#0B4A2D] text-white text-[13px] font-bold rounded-xl shadow-md transition-all font-sans cursor-pointer"
              >
                Subscribe Now
              </button>
              <button 
                onClick={() => onGetStartedClick('vendor')}
                className="px-7 py-3.5 border border-zinc-300 hover:border-[#003B21] hover:bg-neutral-50 text-[#003B21] text-[13px] font-semibold rounded-xl transition-all font-sans cursor-pointer"
              >
                For Restaurants
              </button>
            </div>

            {/* Stats list with nice circles */}
            <div className="grid grid-cols-3 gap-3 pt-6 border-t border-zinc-200/60 text-xs font-sans text-stone-700">
              <div className="flex flex-col items-start gap-1">
                <div className="w-8 h-8 rounded-full bg-[#E5B539]/10 text-[#003B21] flex items-center justify-center shadow-xs">
                  <UtensilsCrossed className="w-4 h-4 text-[#003B21]" />
                </div>
                <span className="font-extrabold text-[#003B21] text-[14px]">100+</span>
                <span className="text-[10px] text-zinc-500 font-semibold leading-tight">Partner Restaurants</span>
              </div>
              
              <div className="flex flex-col items-start gap-1">
                <div className="w-8 h-8 rounded-full bg-[#E5B539]/10 text-[#003B21] flex items-center justify-center shadow-xs">
                  <UserIcon className="w-4 h-4 text-[#003B21]" />
                </div>
                <span className="font-extrabold text-[#003B21] text-[14px]">5,000+</span>
                <span className="text-[10px] text-zinc-500 font-semibold leading-tight">Happy Subscribers</span>
              </div>

              <div className="flex flex-col items-start gap-1">
                <div className="w-8 h-8 rounded-full bg-[#E5B539]/10 text-[#003B21] flex items-center justify-center shadow-xs">
                  <Shield className="w-4 h-4 text-[#003B21]" />
                </div>
                <span className="font-extrabold text-[#003B21] text-[11px] mt-0.5">Safe. Reliable.</span>
                <span className="text-[9.5px] text-zinc-400 font-bold leading-tight italic">Hassle-free.</span>
              </div>
            </div>
          </div>

          {/* Right Column containing Green backdrop and physical layout */}
          <div className="lg:col-span-6 relative flex justify-center items-center py-6">
            <div className="bg-[#003B21] rounded-[36px] w-full max-w-[440px] h-[480px] p-6 relative overflow-visible shadow-2xl flex flex-col justify-between">
              
              {/* Decorative grid pattern */}
              <div className="absolute top-4 right-4 grid grid-cols-4 gap-1 opacity-25">
                {Array.from({ length: 16 }).map((_, i) => (
                  <div key={i} className="w-1.5 h-1.5 rounded-full bg-[#E5B539]" />
                ))}
              </div>

              {/* Physical mobile phone mockup enclosing active MealPass dashboard screen */}
              <div className="w-[260px] h-[480px] bg-[#0E1513] rounded-[36px] p-3 border-[6px] border-[#222E2A] relative shadow-2xl mx-auto lg:mx-0 flex flex-col justify-between overflow-hidden shrink-0 z-10 self-center translate-y-6 transition-transform hover:scale-105 duration-300">
                
                {/* Speaker pill & Camera */}
                <div className="absolute top-1 left-1/2 -translate-x-1/2 w-16 h-3 bg-[#222E2A] rounded-full flex items-center justify-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-zinc-700" />
                  <div className="w-5 h-0.5 rounded-full bg-zinc-800" />
                </div>

                {/* Simulated Inside Screen */}
                <div className="bg-white flex-grow rounded-[24px] overflow-hidden p-2.5 flex flex-col justify-between text-neutral-850 font-sans max-h-full">
                  <div className="flex items-center justify-between pb-1.5 border-b border-zinc-100">
                    <div className="flex items-center gap-1">
                      <div className="w-4 h-4 bg-[#003B21] rounded-full flex items-center justify-center">
                        <span className="text-[6px] text-[#E5B539] font-black">M</span>
                      </div>
                      <span className="text-[8px] font-black text-[#003B21]">MealPass</span>
                    </div>
                    <div className="w-4 h-4 bg-zinc-100 rounded-full flex items-center justify-center">
                      <span className="text-[6px] text-zinc-500 font-bold">☺</span>
                    </div>
                  </div>

                  <div className="pt-1.5 text-left">
                    <p className="text-[7.5px] text-zinc-400 font-medium">Good morning,</p>
                    <h4 className="text-[9.5px] text-[#003B21] font-extrabold leading-tight">Welcome back!</h4>
                  </div>

                  {/* Active subscription card inside phone */}
                  <div className="bg-[#003B21]/5 border border-[#003B21]/10 rounded-lg p-2 mt-1.5 relative text-left">
                    <span className="absolute top-1.5 right-1.5 text-[5px] font-mono bg-[#003B21] text-white px-1 py-0.5 rounded uppercase font-bold">30 Days</span>
                    <span className="text-[6px] text-zinc-400 font-semibold block uppercase">Your Plan</span>
                    <h5 className="text-[8px] font-extrabold text-[#003B21] leading-none">Premium Plan</h5>
                    <p className="text-[5px] text-zinc-500 font-medium mt-0.5">Valid till May 24, 2025</p>
                  </div>

                  {/* Meals state indicators */}
                  <div className="mt-1.5 text-left">
                    <div className="flex items-center justify-between text-[6px] font-bold text-[#003B21] pb-0.5">
                      <span>Meals Remaining</span>
                      <span>22 / 30</span>
                    </div>
                    <div className="w-full bg-zinc-100 h-1 rounded-full overflow-hidden">
                      <div className="bg-gradient-to-r from-emerald-500 to-[#E5B539] w-[73%] h-full rounded-full" />
                    </div>
                  </div>

                  {/* Miniature Grid buttons */}
                  <div className="grid grid-cols-4 gap-1 mt-2 py-1 text-center bg-zinc-50 rounded-lg border border-zinc-100 shrink-0">
                    <div className="flex flex-col items-center">
                      <div className="w-3.5 h-3.5 bg-[#003B21]/10 text-[#003B21] rounded-full flex items-center justify-center">
                        <UtensilsCrossed className="w-2 h-2 text-[#003B21]" />
                      </div>
                      <span className="text-[4.5px] text-zinc-500 font-bold mt-0.5 leading-none">My Meals</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="w-3.5 h-3.5 bg-[#003B21]/10 text-[#003B21] rounded-full flex items-center justify-center">
                        <QrCode className="w-2 h-2 text-[#003B21]" />
                      </div>
                      <span className="text-[4.5px] text-zinc-500 font-bold mt-0.5 leading-none">QR Code</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="w-3.5 h-3.5 bg-[#003B21]/10 text-[#003B21] rounded-full flex items-center justify-center">
                        <Calendar className="w-2 h-2 text-[#003B21]" />
                      </div>
                      <span className="text-[4.5px] text-zinc-500 font-bold mt-0.5 leading-none">My Plan</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="w-3.5 h-3.5 bg-[#003B21]/10 text-[#003B21] rounded-full flex items-center justify-center">
                        <Award className="w-2 h-2 text-[#003B21]" />
                      </div>
                      <span className="text-[4.5px] text-zinc-500 font-bold mt-0.5 leading-none">Rewards</span>
                    </div>
                  </div>

                  {/* Today's meal section */}
                  <div className="mt-2.5 border-t border-zinc-100 pt-1.5 space-y-1 text-left">
                    <span className="text-[6.5px] uppercase font-mono text-[#E5B539] font-extrabold tracking-wider">Today's Meal</span>
                    <div className="bg-stone-50 border border-neutral-100 rounded-lg p-1 flex items-center justify-between gap-1">
                      <div className="space-y-0.5">
                        <h6 className="text-[7.5px] font-extrabold text-[#003B21] leading-tight max-w-[100px] truncate">Jollof Rice & Chicken</h6>
                        <p className="text-[5px] text-zinc-400 font-semibold leading-none">12:30 PM - 2:00 PM</p>
                        <p className="text-[5px] text-zinc-500 font-black leading-none uppercase">@ FoodHub Restaurant</p>
                      </div>
                      <div className="w-7 h-7 rounded-md overflow-hidden border border-zinc-100 shrink-0">
                        <img 
                          src="https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?auto=format&fit=crop&q=80&w=150" 
                          alt="Smoky Jollof Rice Premium Combo" 
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Inside trigger button */}
                  <button 
                    onClick={onLoginClick}
                    className="w-full mt-2 py-1 bg-[#003B21] text-white text-[6.5px] font-bold rounded-lg flex items-center justify-center gap-0.5 shadow-xs cursor-pointer hover:bg-[#0B4A2D] shrink-0"
                  >
                    <QrCode className="w-2 h-2 text-white" />
                    View QR Code
                  </button>
                </div>
              </div>

              {/* Spectacular floating circular food illustration overlay next to the smartphone mockup */}
              <div className="absolute top-[180px] -right-[64px] w-[230px] h-[230px] rounded-full border-[10px] border-[#0F1D17] shadow-2xl overflow-hidden bg-stone-105 z-20 block transition-all hover:scale-110 hover:rotate-6 duration-300">
                <img 
                  src="https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?auto=format&fit=crop&q=80&w=600" 
                  alt="Vibrant plate of smoky Nigerian Jollof Rice with beautifully seasoned garnished chicken and dodo" 
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>

              {/* Detailed floating mission label */}
              <div className="absolute top-[310px] -left-12 bg-white/95 backdrop-blur-sm p-4 rounded-2xl shadow-2xl border border-[#FAFBF9] max-w-[170px] space-y-1 text-neutral-800 font-sans z-20 text-left transition-all hover:scale-105">
                <span className="text-[7.5px] uppercase font-mono tracking-widest text-[#E5B539] font-black block">Our Mission</span>
                <h4 className="text-[10.5px] font-black text-[#003B21] leading-tight">Subscribe Once. Eat Daily.</h4>
                <p className="text-[8.5px] text-zinc-400 font-semibold leading-relaxed pt-1 border-t border-zinc-100">
                  Smart. Affordable. Reliable.
                </p>
              </div>

            </div>
          </div>

        </div>
      </section>

      {/* 2. HOW MEALPASS WORKS SECTION */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 py-12 border-t border-zinc-150/40">
        <div className="text-center">
          <h2 className="text-[#003B21] font-sans font-black tracking-wider text-[13px] uppercase">
            HOW MEALPASS WORKS
          </h2>
        </div>

        {/* Dynamic linked steps list */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 md:gap-4 items-start relative max-w-5xl mx-auto font-sans">
          
          <div className="flex flex-col items-center text-center space-y-3 p-2 relative">
            <div className="w-14 h-14 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center shadow-xs transition-colors hover:bg-[#E5B539]/10">
              <Calendar className="w-6 h-6 text-[#003B21]" />
            </div>
            <div className="space-y-0.5">
              <h4 className="font-extrabold text-xs text-neutral-950 leading-tight">1. Choose Plan</h4>
              <p className="text-zinc-500 text-[10.5px] leading-relaxed max-w-[130px] mx-auto">Select a plan that fits your needs</p>
            </div>
            <div className="hidden md:block absolute top-[22px] -right-3.5 text-[#E5B539] font-bold text-sm">➔</div>
          </div>

          <div className="flex flex-col items-center text-center space-y-3 p-2 relative">
            <div className="w-14 h-14 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center shadow-xs hover:bg-[#E5B539]/10">
              <Store className="w-6 h-6 text-[#003B21]" />
            </div>
            <div className="space-y-0.5">
              <h4 className="font-extrabold text-xs text-neutral-950 leading-tight">2. Subscribe</h4>
              <p className="text-zinc-500 text-[10.5px] leading-relaxed max-w-[130px] mx-auto">Complete payment and activate</p>
            </div>
            <div className="hidden md:block absolute top-[22px] -right-3.5 text-[#E5B539] font-bold text-sm">➔</div>
          </div>

          <div className="flex flex-col items-center text-center space-y-3 p-2 relative">
            <div className="w-14 h-14 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center shadow-xs hover:bg-[#E5B539]/10">
              <QrCode className="w-6 h-6 text-[#003B21]" />
            </div>
            <div className="space-y-0.5">
              <h4 className="font-extrabold text-xs text-neutral-950 leading-tight">3. Get QR Code</h4>
              <p className="text-zinc-500 text-[10.5px] leading-relaxed max-w-[130px] mx-auto">Use your QR code to order meals</p>
            </div>
            <div className="hidden md:block absolute top-[22px] -right-3.5 text-[#E5B539] font-bold text-sm">➔</div>
          </div>

          <div className="flex flex-col items-center text-center space-y-3 p-2 relative">
            <div className="w-14 h-14 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center shadow-xs hover:bg-[#E5B539]/10">
              <svg className="w-6 h-6 text-[#003B21]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 4c-4.42 0-8 3.58-8 8h16c0-4.42-3.58-8-8-8z" />
                <rect x="2" y="13" width="20" height="2" rx="1" />
              </svg>
            </div>
            <div className="space-y-0.5">
              <h4 className="font-extrabold text-xs text-neutral-950 leading-tight">4. Eat Daily</h4>
              <p className="text-zinc-500 text-[10.5px] leading-relaxed max-w-[130px] mx-auto">Enjoy meals daily from partner restaurants</p>
            </div>
            <div className="hidden md:block absolute top-[22px] -right-3.5 text-[#E5B539] font-bold text-sm">➔</div>
          </div>

          <div className="flex flex-col items-center text-center space-y-3 p-2">
            <div className="w-14 h-14 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center shadow-xs hover:bg-[#E5B539]/10">
              <Award className="w-6 h-6 text-[#003B21]" />
            </div>
            <div className="space-y-0.5">
              <h4 className="font-extrabold text-xs text-neutral-950 leading-tight">5. Earn Rewards</h4>
              <p className="text-zinc-500 text-[10.5px] leading-relaxed max-w-[130px] mx-auto">Earn points and enjoy exclusive benefits</p>
            </div>
          </div>

        </div>
      </section>

      {/* 3. SUBSCRIPTION PLANS & BENTO BLOCK */}
      <section id="subscribe" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 py-12 border-t border-zinc-150/40">
        <div className="text-center">
          <h2 className="text-[#003B21] font-sans font-black tracking-wider text-[13px] uppercase">
            SUBSCRIPTION PLANS
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch font-sans">
          
          {/* Subscription plans list */}
          <div className="lg:col-span-7 flex flex-col md:flex-row md:items-stretch gap-4 justify-between relative">
               {/* Basic Plan */}
            <div className="flex-grow flex-1 bg-white border border-zinc-200 rounded-[24px] p-6 space-y-6 flex flex-col justify-between hover:shadow-xl hover:border-zinc-350 transition-all text-left">
              <div className="space-y-5">
                <div className="space-y-1">
                  <h4 className="font-black text-sm uppercase text-[#003B21] tracking-wide">BASIC PLAN</h4>
                  <p className="text-[#E5B539] text-xl font-black tracking-tight">₦15,000 <span className="text-zinc-400 text-[10px] font-semibold font-sans">/ month</span></p>
                </div>
                <ul className="space-y-2.5 text-[11px] text-zinc-600 font-sans font-medium">
                  <li className="flex items-center gap-1.5"><span className="text-[#E5B539] font-extrabold">✓</span> 1 Meal per day</li>
                  <li className="flex items-center gap-1.5"><span className="text-[#E5B539] font-extrabold">✓</span> Access to basic restaurants</li>
                  <li className="flex items-center gap-1.5"><span className="text-[#E5B539] font-extrabold">✓</span> Earn reward points</li>
                </ul>
              </div>
              <button 
                onClick={() => onGetStartedClick('customer')}
                className="w-full py-2.5 text-center text-xs font-bold text-[#003B21] border border-zinc-200 hover:border-[#003B21] hover:bg-neutral-50 rounded-xl transition-all font-sans cursor-pointer mt-4"
              >
                Choose Plan
              </button>
            </div>

            {/* Premium Plan */}
            <div className="flex-grow flex-1 bg-white border-2 border-[#E5B539] rounded-[24px] p-6 space-y-6 flex flex-col justify-between hover:shadow-2xl relative shadow-md transition-all text-left">
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-[8.5px] font-sans bg-[#E5B539] text-white px-3.5 py-1 rounded-full uppercase font-black tracking-widest shadow-xs">
                Popular
              </span>
              
              <div className="space-y-5">
                <div className="space-y-1 pt-1">
                  <h4 className="font-black text-sm uppercase text-[#003B21] tracking-wide">PREMIUM PLAN</h4>
                  <p className="text-[#E5B539] text-xl font-black tracking-tight">₦25,000 <span className="text-zinc-400 text-[10px] font-semibold font-sans">/ month</span></p>
                </div>
                <ul className="space-y-2.5 text-[11px] text-zinc-650 font-sans font-medium">
                  <li className="flex items-center gap-1.5"><span className="text-[#E5B539] font-extrabold">✓</span> 2 Meals per day</li>
                  <li className="flex items-center gap-1.5"><span className="text-[#E5B539] font-extrabold">✓</span> Access to premium restaurants</li>
                  <li className="flex items-center gap-1.5"><span className="text-[#E5B539] font-extrabold">✓</span> Priority support</li>
                  <li className="flex items-center gap-1.5"><span className="text-[#E5B539] font-extrabold">✓</span> Earn more rewards</li>
                </ul>
              </div>
              <button 
                onClick={() => onGetStartedClick('customer')}
                className="w-full py-2.5 text-center text-xs font-bold text-white bg-[#003B21] hover:bg-[#0B4A2D] rounded-xl shadow-xs transition-all font-sans cursor-pointer mt-4"
              >
                Choose Plan
              </button>
            </div>

            {/* Family Plan */}
            <div className="flex-grow flex-1 bg-white border border-zinc-200 rounded-[24px] p-6 space-y-6 flex flex-col justify-between hover:shadow-xl hover:border-zinc-350 transition-all text-left">
              <div className="space-y-5">
                <div className="space-y-1">
                  <h4 className="font-black text-sm uppercase text-[#003B21] tracking-wide">FAMILY PLAN</h4>
                  <p className="text-[#E5B539] text-xl font-black tracking-tight">₦45,000 <span className="text-zinc-400 text-[10px] font-semibold font-sans">/ month</span></p>
                </div>
                <ul className="space-y-2.5 text-[11px] text-zinc-600 font-sans font-medium">
                  <li className="flex items-center gap-1.5"><span className="text-[#E5B539] font-extrabold">✓</span> Up to 4 Members</li>
                  <li className="flex items-center gap-1.5"><span className="text-[#E5B539] font-extrabold">✓</span> 2 Meals per member</li>
                  <li className="flex items-center gap-1.5"><span className="text-[#E5B539] font-extrabold">✓</span> Family rewards</li>
                  <li className="flex items-center gap-1.5"><span className="text-[#E5B539] font-extrabold">✓</span> Dedicated support</li>
                </ul>
              </div>
              <button 
                onClick={() => onGetStartedClick('customer')}
                className="w-full py-2.5 text-center text-xs font-bold text-[#003B21] border border-zinc-200 hover:border-[#003B21] hover:bg-neutral-50 rounded-xl transition-all font-sans cursor-pointer mt-4"
              >
                Choose Plan
              </button>
            </div>

          </div>

          {/* Right Side Customers Split Cover Container */}
          <div className="lg:col-span-5 h-full">
            <div className="bg-[#003B21] rounded-[28px] overflow-hidden flex flex-col h-full shadow-lg border border-[#0B4A2D]">
              
              {/* Cover Photo */}
              <div className="h-[185px] relative overflow-hidden shrink-0">
                <img 
                  src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=400" 
                  alt="Cheerful African Diner" 
                  className="w-full h-full object-cover object-center"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#003B21] to-transparent" />
              </div>

              {/* Bullet Features (High-fidelity overlay feel) */}
              <div className="p-6 sm:p-7 flex flex-col justify-center space-y-4 text-white text-left">
                <h3 className="text-xs uppercase tracking-widest font-black text-[#E5B539]">FOR CUSTOMERS</h3>
                
                <div className="space-y-3.5 font-sans">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#E5B539]/20 border border-[#E5B539]/40 flex items-center justify-center text-[#E5B539] shrink-0">
                      <UtensilsCrossed className="w-4 h-4 text-[#E5B539]" />
                    </div>
                    <div>
                      <h4 className="font-bold text-xs text-white mt-0.5">Affordable plans</h4>
                      <p className="text-zinc-300 text-[10px] leading-snug">Choose from flexible daily passes to keep meals cheap.</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#E5B539]/20 border border-[#E5B539]/40 flex items-center justify-center text-[#E5B539] shrink-0">
                      <Store className="w-4 h-4 text-[#E5B539]" />
                    </div>
                    <div>
                      <h4 className="font-bold text-xs text-white mt-0.5 font-sans">Multiple restaurants</h4>
                      <p className="text-zinc-300 text-[10px] leading-snug">Redeem credits at dozens of accredited partner kitchens.</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#E5B539]/20 border border-[#E5B539]/40 flex items-center justify-center text-[#E5B539] shrink-0">
                      <Clock className="w-4 h-4 text-[#E5B539]" />
                    </div>
                    <div>
                      <h4 className="font-bold text-xs text-white mt-0.5">Daily convenience</h4>
                      <p className="text-zinc-300 text-[10px] leading-snug font-sans">Scan a simple daily QR code and eat in seconds.</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#E5B539]/20 border border-[#E5B539]/40 flex items-center justify-center text-[#E5B539] shrink-0">
                      <Award className="w-4 h-4 text-[#E5B539]" />
                    </div>
                    <div>
                      <h4 className="font-bold text-xs text-white mt-0.5">Reward system</h4>
                      <p className="text-zinc-300 text-[10px] leading-snug font-sans">Accumulate loyalty points on every single meal.</p>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>

        </div>

        {/* Dynamic bottom link */}
        <div className="pt-2 text-center">
          <button 
            onClick={() => onGetStartedClick()}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#003B21] hover:text-[#E5B539] underline transition-all font-sans cursor-pointer hover:gap-2 leading-none"
          >
            View all plans <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 4. MEALPASS IS BUILT FOR EVERY STAKEHOLDER */}
      <section id="restaurants" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 py-12 border-t border-zinc-150/40">
        <div className="text-center">
          <h2 className="text-[#003B21] font-sans font-black tracking-wider text-[13px] uppercase">
            MEALPASS IS BUILT FOR EVERY STAKEHOLDER
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch font-sans">
          
          {/* Stakeholders list */}
          <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* For Customers */}
            <div className="bg-white border border-zinc-200 rounded-[20px] p-5 space-y-6 flex flex-col justify-between hover:shadow-lg transition-all text-left">
              <div className="space-y-3">
                <div className="w-9 h-9 rounded-full bg-[#003B21]/10 text-[#003B21] flex items-center justify-center shrink-0">
                  <UserIcon className="w-5 h-5 text-[#003B21]" />
                </div>
                <h4 className="font-black text-xs text-[#003B21] uppercase tracking-wider leading-none">FOR CUSTOMERS</h4>
                <p className="text-zinc-500 text-[10.5px] leading-snug font-medium">Convenient. Flexible. Rewarding.</p>
              </div>
              <button 
                onClick={() => onGetStartedClick('customer')}
                className="py-1.5 w-full border border-zinc-200 hover:border-[#003B21] hover:bg-zinc-50 text-center text-[10px] font-bold text-[#003B21] rounded-lg transition-all cursor-pointer font-sans"
              >
                Learn More
              </button>
            </div>

            {/* For Restaurants */}
            <div className="bg-white border border-zinc-200 rounded-[20px] p-5 space-y-6 flex flex-col justify-between hover:shadow-lg transition-all text-left">
              <div className="space-y-3">
                <div className="w-9 h-9 rounded-full bg-[#003B21]/10 text-[#003B21] flex items-center justify-center shrink-0">
                  <Store className="w-5 h-5 text-[#003B21]" />
                </div>
                <h4 className="font-black text-xs text-[#003B21] uppercase tracking-wider leading-none">FOR RESTAURANTS</h4>
                <p className="text-zinc-500 text-[10.5px] leading-snug font-medium">Predictable revenue. Smarter business.</p>
              </div>
              <button 
                onClick={() => onGetStartedClick('vendor')}
                className="py-1.5 w-full border border-zinc-200 hover:border-[#003B21] hover:bg-zinc-50 text-center text-[10px] font-bold text-[#003B21] rounded-lg transition-all cursor-pointer font-sans"
              >
                Learn More
              </button>
            </div>

            {/* For Investors */}
            <div className="bg-white border border-zinc-200 rounded-[20px] p-5 space-y-6 flex flex-col justify-between hover:shadow-lg transition-all text-left">
              <div className="space-y-3">
                <div className="w-9 h-9 rounded-full bg-[#003B21]/10 text-[#003B21] flex items-center justify-center shrink-0">
                  <svg className="w-5 h-5 text-[#003B21]" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                </div>
                <h4 className="font-black text-xs text-[#003B21] uppercase tracking-wider leading-none">FOR INVESTORS</h4>
                <p className="text-zinc-500 text-[10.5px] leading-snug font-medium">High impact. Sustainable growth.</p>
              </div>
              <button 
                onClick={() => onGetStartedClick()}
                className="py-1.5 w-full border border-zinc-200 hover:border-[#003B21] hover:bg-zinc-50 text-center text-[10px] font-bold text-[#003B21] rounded-lg transition-all cursor-pointer font-sans"
              >
                Learn More
              </button>
            </div>

          </div>

          {/* Our Impact Africa Section */}
          <div id="for-investors" className="lg:col-span-5 bg-white border border-zinc-200 rounded-[24px] p-6 flex flex-col sm:flex-row items-center justify-between gap-6 hover:shadow-xl transition-all h-full shadow-xs">
            <div className="space-y-2.5 text-left">
              <h4 className="font-black text-xs text-[#003B21] uppercase tracking-wider select-none leading-none">OUR IMPACT</h4>
              <p className="text-zinc-650 text-[11px] leading-relaxed max-w-[210px] font-medium font-sans">
                Making quality meals accessible while empowering restaurants and creating value for investors.
              </p>
            </div>

            {/* Customized premium Vector Drawing of Africa outlining Nigerian focus center */}
            <div className="relative pointer-events-none shrink-0 border border-zinc-100/50 p-2 rounded-2xl bg-zinc-50 shadow-inner">
              <svg className="w-28 h-28 mx-auto filter drop-shadow-xs" viewBox="0 0 200 220" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path 
                  d="M 60,20 L 100,20 L 120,30 L 140,40 L 155,55 L 160,75 L 150,90 L 120,110 L 110,125 L 105,145 L 95,170 L 85,190 L 80,210 L 75,210 L 70,195 L 68,180 L 60,160 L 52,140 L 48,130 L 35,115 L 25,100 L 22,85 L 25,75 L 35,65 L 42,60 L 45,45 L 50,30 Z" 
                  fill="#0B4A2D" 
                  stroke="#E5B539" 
                  strokeWidth="2.5" 
                  strokeLinejoin="bevel"
                />
                <path 
                  d="M 135,160 L 140,165 L 138,180 L 132,190 L 128,180 Z" 
                  fill="#0B4A2D" 
                  stroke="#E5B539" 
                  strokeWidth="1.5"
                />
                <circle cx="65" cy="110" r="4.5" fill="#E5B539" className="animate-pulse" />
                <circle cx="65" cy="110" r="2" fill="#FAFBF9" />
                <text x="73" y="113" fill="#003B21" className="text-[10px] font-sans font-black tracking-wide leading-none uppercase">Lagos</text>
              </svg>
            </div>
          </div>

        </div>
      </section>

      {/* 5. WHAT OUR USERS SAY TESTIMONIALS (SOLID FOREST GREEN BG) */}
      <section id="blog" className="bg-[#003B21] py-16 text-white border-y border-[#0B4A2D] rounded-[40px] shadow-inner font-sans">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="text-center font-sans">
            <h2 className="text-[#E5B539] font-black tracking-wider text-[13px] uppercase">
              WHAT OUR USERS SAY
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start max-w-6xl mx-auto">
            
            {/* Chidi O. */}
            <div className="flex flex-col items-center text-center space-y-4 p-5 border border-[#0B4A2D]/40 rounded-[24px] bg-[#093D25]/40 backdrop-blur-md">
              <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#E5B539] shadow-md bg-stone-100 shrink-0">
                <img 
                  src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150" 
                  alt="Chidi O." 
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex gap-0.5 text-[#E5B539]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <span key={i} className="text-sm">★</span>
                ))}
              </div>
              <p className="text-zinc-200 text-[11.5px] leading-relaxed italic max-w-xs font-medium font-sans">
                "MealPass has changed the way I eat. I save money and enjoy delicious meals daily."
              </p>
              <span className="text-[11px] font-bold text-[#E5B539] tracking-widest block pt-1 uppercase">- Chidi O.</span>
            </div>

            {/* Amina B. */}
            <div className="flex flex-col items-center text-center space-y-4 p-5 border border-[#0B4A2D]/40 rounded-[24px] bg-[#093D25]/40 backdrop-blur-md">
              <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#E5B539] shadow-md bg-stone-100 shrink-0">
                <img 
                  src="https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&q=80&w=150" 
                  alt="Amina B." 
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex gap-0.5 text-[#E5B539]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <span key={i} className="text-sm">★</span>
                ))}
              </div>
              <p className="text-zinc-200 text-[11.5px] leading-relaxed italic max-w-xs font-medium font-sans">
                "As a restaurant, MealPass helps us reach more customers every single day."
              </p>
              <span className="text-[11px] font-bold text-[#E5B539] tracking-widest block pt-1 uppercase">- Amina B.</span>
            </div>

            {/* Tunde F. */}
            <div className="flex flex-col items-center text-center space-y-4 p-5 border border-[#0B4A2D]/40 rounded-[24px] bg-[#093D25]/40 backdrop-blur-md">
              <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#E5B539] shadow-md bg-stone-100 shrink-0">
                <img 
                  src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150" 
                  alt="Tunde F." 
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex gap-0.5 text-[#E5B539]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <span key={i} className="text-sm">★</span>
                ))}
              </div>
              <p className="text-zinc-200 text-[11.5px] leading-relaxed italic max-w-xs font-medium font-sans">
                "A solid business with a clear vision. Excited to be part of the journey."
              </p>
              <span className="text-[11px] font-bold text-[#E5B539] tracking-widest block pt-1 uppercase">- Tunde F. (Investor)</span>
            </div>

          </div>

        </div>
      </section>

      {/* 6. CALL TO ACTION WHITE BAND */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-4 relative font-sans">
        <div className="bg-white border border-zinc-200 rounded-[32px] p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl max-w-5xl mx-auto relative z-10">
          
          <div className="flex items-center gap-4 text-left">
            <div className="w-11 h-11 rounded-2xl bg-[#003B21]/10 text-[#003B21] flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5 text-[#003B21]" />
            </div>
            <div>
              <h3 className="font-sans font-black text-base sm:text-lg text-[#003B21] leading-tight">Ready to Get Started?</h3>
              <p className="text-zinc-550 text-[11px] sm:text-xs font-medium">Join thousands enjoying meals with MealPass.</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <button 
              onClick={() => onGetStartedClick('customer')}
              className="px-6 py-2.5 bg-[#003B21] hover:bg-[#0B4A2D] text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer font-sans"
            >
              Subscribe Now
            </button>
            <button 
              onClick={() => onGetStartedClick('vendor')}
              className="px-6 py-2.5 border border-zinc-200 hover:border-[#003B21] text-[#003B21] text-xs font-semibold rounded-xl transition-all cursor-pointer font-sans"
            >
              Partner With Us
            </button>
          </div>

        </div>
      </section>

      {/* 7. DETAILED BOTTOM FOOTER DIRECTORY */}
      <footer id="contact" className="bg-[#003B21] text-zinc-300 py-16 px-4 md:px-8 border-t border-[#0B4A2D] rounded-t-[40px] font-sans">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-10 border-b border-[#0B4A2D]/40 pb-12 text-left">
          
          {/* Brand Col */}
          <div className="md:col-span-4 space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 bg-white/10 rounded-full flex items-center justify-center border border-white/20">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                  <path d="M12 4C7.58 4 4 7.58 4 12H20C20 7.58 16.42 4 12 4Z" fill="#E5B539" />
                  <path d="M2 13.5C2 13.22 2.22 13 2.5 13H21.5C21.78 13 22 13.22 22 13.5V14C22 14.55 21.55 15 21 15H3C2.45 15 2 14.55 2 14V13.5Z" fill="#E5B539" />
                </svg>
              </div>
              <div>
                <span className="font-sans font-black text-lg tracking-tight text-white">MealPass</span>
                <span className="text-[7.5px] text-zinc-400 font-mono tracking-widest block uppercase font-extrabold leading-none">SUBSCRIBE ONCE. EAT DAILY.</span>
              </div>
            </div>

            {/* Socials circles representation */}
            <div className="flex items-center gap-2.5 pt-2">
              {['f', 'ig', 'tw', 'in'].map((sc, index) => (
                <span 
                  key={index}
                  onClick={() => onLoginClick()}
                  className="w-7 h-7 bg-white/5 border border-white/10 rounded-full flex items-center justify-center text-xs font-bold text-zinc-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer shrink-0 select-none uppercase"
                >
                  {sc}
                </span>
              ))}
            </div>
          </div>

          {/* Directory menus */}
          <div className="grid grid-cols-3 md:grid-cols-4 md:col-span-8 gap-5 text-xs">
            
            <div className="space-y-3">
              <h5 className="font-bold text-white uppercase tracking-wider text-[10.5px]">COMPANY</h5>
              <ul className="space-y-2 text-zinc-400 font-medium">
                <li><a href="#about" className="hover:text-white">About Us</a></li>
                <li><button onClick={onLoginClick} className="hover:text-white">Careers</button></li>
                <li><a href="#blog" className="hover:text-white">Blog</a></li>
                <li><a href="#contact" className="hover:text-white">Contact Us</a></li>
              </ul>
            </div>

            <div className="space-y-3">
              <h5 className="font-bold text-white uppercase tracking-wider text-[10.5px]">CUSTOMER</h5>
              <ul className="space-y-2 text-zinc-400 font-medium font-sans">
                <li><a href="#how-it-works" className="hover:text-white">How It Works</a></li>
                <li><a href="#subscribe" className="hover:text-white">Plans</a></li>
                <li><button onClick={onLoginClick} className="hover:text-white">FAQs</button></li>
                <li><button onClick={onLoginClick} className="hover:text-white">Support</button></li>
              </ul>
            </div>

            <div className="space-y-3">
              <h5 className="font-bold text-white uppercase tracking-wider text-[10.5px]">RESTAURANTS</h5>
              <ul className="space-y-2 text-zinc-400 font-medium font-sans">
                <li><button onClick={() => onGetStartedClick('vendor')} className="hover:text-white">Partner With Us</button></li>
                <li><button onClick={onLoginClick} className="hover:text-white">Merchant Login</button></li>
                <li><button onClick={onLoginClick} className="hover:text-white">Resources</button></li>
                <li><button onClick={onLoginClick} className="hover:text-white">Help Center</button></li>
              </ul>
            </div>

            <div className="space-y-3">
              <h5 className="font-bold text-white uppercase tracking-wider text-[10.5px]">INVESTORS</h5>
              <ul className="space-y-2 text-zinc-400 font-medium">
                <li><a href="#for-investors" className="hover:text-white">Why Invest</a></li>
                <li><a href="#for-investors" className="hover:text-white">Impact</a></li>
                <li><button onClick={onLoginClick} className="hover:text-white">Financials</button></li>
                <li><a href="#contact" className="hover:text-white">Contact</a></li>
              </ul>
            </div>

          </div>

        </div>

        {/* Real Bottom Info Contacts Row */}
        <div className="max-w-7xl mx-auto pt-10 grid grid-cols-1 md:grid-cols-3 gap-6 text-zinc-400 text-xs border-b border-[#0B4A2D]/40 pb-10 text-left">
          <div className="flex items-center gap-3">
            <Phone className="w-4 h-4 text-[#E5B539] shrink-0" />
            <span>&nbsp;+234 803 000 0000</span>
          </div>
          <div className="flex items-center gap-3">
            <Mail className="w-4 h-4 text-[#E5B539] shrink-0" />
            <span>&nbsp;info@mealpass.com.ng</span>
          </div>
          <div className="flex items-center gap-3">
            <MapPin className="w-4 h-4 text-[#E5B539] shrink-0" />
            <span>&nbsp;Lagos, Nigeria</span>
          </div>
        </div>

        {/* Legal Row */}
        <div className="max-w-7xl mx-auto pt-8 flex flex-col md:flex-row items-center justify-between text-[11px] text-zinc-500 font-medium gap-4">
          <span>© 2025 MealPass. All rights reserved.</span>
          <div className="flex gap-4">
            <button onClick={onLoginClick} className="hover:text-white">Terms & Conditions</button>
            <button onClick={onLoginClick} className="hover:text-white">Privacy Policy</button>
            <button onClick={onLoginClick} className="hover:text-white">Cookie Policy</button>
          </div>
        </div>
      </footer>

    </div>
  );
}
