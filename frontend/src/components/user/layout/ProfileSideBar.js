import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';

// Icon Imports
import { RxPerson, RxChevronDown, RxChevronUp } from 'react-icons/rx';
import { AiOutlineMessage, AiOutlineLogout, AiOutlineSearch, AiOutlineHome } from 'react-icons/ai';
import { MdPayment, MdOutlineTrackChanges, MdOutlineMoreHoriz, MdGavel, MdWallet } from 'react-icons/md';
import { HiOutlineReceiptRefund, HiOutlineShoppingBag as BagIcon } from 'react-icons/hi';
import { TbAddressBook } from 'react-icons/tb';
import { RiLockPasswordLine } from 'react-icons/ri';
import { FiBell, FiStar, FiUsers } from 'react-icons/fi';
import { useAuth } from "@clerk/nextjs";
// Navigation Layout Schema
const menuSections = [
  {
    id: 'profile',
    title: 'My Profile',
    items: [
      { id: 'account', label: 'Account Information', link: '/user/profile', icon: RxPerson, mobileTab: 'Home' },
      { id: 'address', label: 'Delivery Address', link: '/user/address', icon: TbAddressBook, mobileTab: 'More' },
      { id: 'password', label: 'Change Password', link: '/user/change-password', icon: RiLockPasswordLine, mobileTab: 'More' },
    ],
  },
  {
    id: 'orders',
    title: 'My Orders',
    items: [
      { id: 'orders-list', label: 'Orders', link: '/user/orders', icon: BagIcon, mobileTab: 'Orders' },
      { id: 'track', label: 'Track Orders', link: '/user/orders/track-order', icon: MdOutlineTrackChanges, mobileTab: 'Orders' },
    ],
  },
  {
    id: 'reviews',
    title: 'Support & Reviews',
    items: [
      { id: 'reviews-list', label: 'Pending Reviews', link: '/user/reviews', icon: AiOutlineMessage, mobileTab: 'More' },
      { id: 'returns', label: 'Returns', link: '/user/returns', icon: HiOutlineReceiptRefund, mobileTab: 'More' },
      { id: 'disputes', label: 'Disputes', link: '/user/disputes', icon: MdGavel, mobileTab: 'More' },
      { id: 'notifications', label: 'Notifications', link: '/user/notifications', icon: FiBell, mobileTab: 'More' },
    ],
  },
  {
    id: 'rewards',
    title: 'Rewards & Referrals',
    items: [
      { id: 'loyalty', label: 'My Loyalty', link: '/user/loyalty', icon: FiStar, mobileTab: 'More' },
      { id: 'referrals', label: 'Referrals', link: '/user/referrals', icon: FiUsers, mobileTab: 'More' },
    ],
  },
  {
    id: 'wallet',
    title: 'Payments',
    items: [
      { id: 'payment-methods', label: 'Payment Methods', link: '/user/payment-method', icon: MdPayment, mobileTab: 'Wallet' },
      { id: 'wallet', label: 'My Wallet', link: '/user/wallet', icon: MdWallet, mobileTab: 'Wallet' },
    ],
  },
];


const ProfileSideBar = ({ active }) => {
  const dispatch = useDispatch();
  const router = useRouter();
  const { userInfo } = useSelector((state) => state.user);
  const { signOut } = useAuth();

  // States
  const [searchTerm, setSearchTerm] = useState('');
  const [openSections, setOpenSections] = useState({
    profile: true,
    orders: true,
    reviews: true,
    rewards: true,
    wallet: true,
  });
  const [showMobileMore, setShowMobileMore] = useState(false);

  // Auto-expand sections during search
  useEffect(() => {
    if (searchTerm) {
      setOpenSections({ profile: true, orders: true, reviews: true, rewards: true, wallet: true });
    }
  }, [searchTerm]);

  const toggleSection = (sectionId) => {
    setOpenSections((prev) => ({ ...prev, [sectionId]: !prev[sectionId] }));
  };

  const logoutHandler = async () => {
    await signOut();
    toast.success('Logged out successfully');
    router.push('/user/login');
  };

  const userInitial = userInfo?.name?.charAt(0)?.toUpperCase() || userInfo?.email?.charAt(0)?.toUpperCase() || 'U';

  // Filter sections and nested menu items based on Search
  const filteredSections = menuSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) =>
        item.label.toLowerCase().includes(searchTerm.toLowerCase())
      ),
    }))
    .filter((section) => section.items.length > 0);

  // Extract mobile "More" items dynamically from the central config schema
  const mobileMoreItems = menuSections
    .flatMap((section) => section.items)
    .filter((item) => item.mobileTab === 'More');

  // Determine active mobile primary category tab
  const getActiveMobileTab = () => {
    const currentItem = menuSections.flatMap(s => s.items).find(i => i.id === active);
    return currentItem ? currentItem.mobileTab : 'Home';
  };

  const currentMobileTab = getActiveMobileTab();

  return (
    <>
      {/* ========================================================= */}
      {/* 1. DESKTOP SIDEBAR VIEW                                   */}
      {/* ========================================================= */}
      <div className="hidden md:flex flex-col w-72 h-fit bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sticky top-6">
        
        {/* User Persona Header */}
        <div className="mb-6 pb-4 border-b border-gray-100 flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white font-bold text-lg shadow-sm">
            {userInitial}
          </div>
          <div className="truncate">
            <p className="font-semibold text-gray-800 text-sm truncate">{userInfo?.name || 'User Account'}</p>
            <p className="text-xs text-gray-400 truncate">{userInfo?.email || 'account@example.com'}</p>
          </div>
        </div>

        {/* Search Field */}
        <div className="mb-5 relative">
          <AiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Search dashboard..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-gray-50/50 border border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
          />
        </div>

        {/* Grouped Navigation Sections */}
        <div className="flex-1 space-y-4 max-h-[50vh] overflow-y-auto no-scrollbar">
          {filteredSections.length > 0 ? (
            filteredSections.map((section) => (
              <div key={section.id} className="space-y-1">
                {/* Collapsible Section Header */}
                <button
                  onClick={() => toggleSection(section.id)}
                  className="w-full flex items-center justify-between px-2 py-1.5 text-xs font-semibold text-gray-400 uppercase tracking-wider hover:text-gray-600 transition-colors"
                >
                  <span>{section.title}</span>
                  {openSections[section.id] ? <RxChevronUp size={14} /> : <RxChevronDown size={14} />}
                </button>

                {/* Nested Menu Items */}
                {openSections[section.id] && (
                  <div className="space-y-0.5 pl-1 transition-all">
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = active === item.id;
                      return (
                        <Link href={item.link} key={item.id} passHref legacyBehavior>
                          <div
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-150 group cursor-pointer ${
                              isActive
                                ? 'bg-blue-50 text-blue-600 font-medium'
                                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                            }`}
                          >
                            <Icon size={18} className={`flex-shrink-0 ${isActive ? 'text-blue-600' : 'text-gray-400 group-hover:text-gray-600'}`} />
                            <span>{item.label}</span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="text-center py-4 text-xs text-gray-400">No matches found</div>
          )}
        </div>

        {/* Global Action Bottom Logout */}
        <button
          onClick={logoutHandler}
          className="flex items-center gap-3 px-3 py-2.5 mt-6 border-t border-gray-100 pt-4 rounded-xl text-sm text-gray-500 hover:text-red-600 hover:bg-red-50 transition-all group"
        >
          <AiOutlineLogout size={18} className="text-gray-400 group-hover:text-red-500 transition-colors" />
          <span>Logout</span>
        </button>
      </div>

      {/* ========================================================= */}
      {/* 2. MOBILE BOTTOM NAVIGATION SYSTEM                        */}
      {/* ========================================================= */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-gray-100 shadow-[0_-4px_24px_rgba(0,0,0,0.04)] z-50 pb-safe">
        <div className="flex h-16 items-center justify-around px-2">
          
          {/* Tab 1: Home (Points to Account Information Route) */}
          <Link href="/user/profile" onClick={() => setShowMobileMore(false)} className="w-full">
            <div className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 cursor-pointer ${currentMobileTab === 'Home' ? 'text-blue-600' : 'text-gray-400'}`}>
              <AiOutlineHome size={22} />
              <span className="text-[10px] font-medium tracking-wide">Home</span>
            </div>
          </Link>

          {/* Tab 2: Orders (Points to Primary Active Orders List) */}
          <Link href="/user/orders" onClick={() => setShowMobileMore(false)} className="w-full">
            <div className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 cursor-pointer ${currentMobileTab === 'Orders' ? 'text-blue-600' : 'text-gray-400'}`}>
              <BagIcon size={22} />
              <span className="text-[10px] font-medium tracking-wide">Orders</span>
            </div>
          </Link>

          {/* Tab 3: Wallet (Points to Primary Payment / Balance Page) */}
          <Link href="/user/payment-method" onClick={() => setShowMobileMore(false)} className="w-full">
            <div className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 cursor-pointer ${currentMobileTab === 'Wallet' ? 'text-blue-600' : 'text-gray-400'}`}>
              <MdPayment size={22} />
              <span className="text-[10px] font-medium tracking-wide">Payment</span>
            </div>
          </Link>

          {/* Tab 4: More Panel Toggle */}
          <button 
            onClick={() => setShowMobileMore(!showMobileMore)} 
            className="w-full flex flex-col items-center justify-center min-h-[44px] gap-0.5 focus:outline-none"
            aria-label="More options"
          >
            <div className={`flex flex-col items-center gap-0.5 ${currentMobileTab === 'More' || showMobileMore ? 'text-blue-600' : 'text-gray-400'}`}>
              <MdOutlineMoreHoriz size={22} className={`transition-transform duration-200 ${showMobileMore ? 'rotate-90' : ''}`} />
              <span className="text-[10px] font-medium tracking-wide">More</span>
            </div>
          </button>
        </div>

        {/* Dynamic Mobile Slide-Up Submenu Context Tray */}
        {showMobileMore && (
          <>
            {/* Backdrop Dim click dismisser */}
            <div className="fixed inset-0 bg-black/20 -z-10 transition-opacity" onClick={() => setShowMobileMore(false)} />
            
            <div className="bg-white px-4 pt-3 pb-6 border-t border-gray-100 rounded-t-2xl max-h-[70vh] overflow-y-auto animated-slide-up">
              <div className="w-12 h-1 bg-gray-200 rounded-full mx-auto mb-4" />
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-2 mb-2">More Options</p>
              
              <div className="grid grid-cols-2 gap-2">
                {mobileMoreItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = active === item.id;
                  return (
                    <Link href={item.link} key={item.id} onClick={() => setShowMobileMore(false)}>
                      <div className={`flex items-center gap-3 p-3 rounded-xl min-h-[48px] border text-xs transition-all ${
                        isActive 
                          ? 'bg-blue-50 border-blue-100 text-blue-600 font-semibold' 
                          : 'bg-gray-50/50 border-gray-100 text-gray-700 active:bg-gray-100'
                      }`}>
                        <Icon size={18} className={isActive ? 'text-blue-600' : 'text-gray-400'} />
                        <span className="truncate">{item.label}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {/* Mobile Logout option inside More */}
              <button
                onClick={() => { setShowMobileMore(false); logoutHandler(); }}
                className="w-full flex items-center justify-center gap-2 mt-4 p-3 bg-red-50 text-red-600 text-xs font-medium rounded-xl min-h-[44px]"
              >
                <AiOutlineLogout size={16} />
                <span>Log Out Account</span>
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
};

export default ProfileSideBar;