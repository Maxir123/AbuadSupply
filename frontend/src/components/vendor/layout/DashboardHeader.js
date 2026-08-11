import React, { useEffect, useState, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/router";
import Link from "next/link";
import Image from "next/image";
import { toast } from "react-toastify";
import axios from "axios";
import { AiOutlineGift, AiOutlineMenu, AiOutlineClose } from "react-icons/ai";
import { MdOutlineDashboard } from "react-icons/md";
import { FiPackage, FiShoppingBag, FiTrash2, FiBell, FiZap } from "react-icons/fi";
import { BiMessageSquareDetail } from "react-icons/bi";
import { CiBank, CiMoneyBill, CiSettings } from "react-icons/ci";
import { HiOutlineReceiptRefund } from "react-icons/hi";
import { LuLogOut } from "react-icons/lu";
import { BsAlexa } from "react-icons/bs";
import { IoIosAddCircle, IoMdAdd } from "react-icons/io";
import { FaCrown, FaLock, FaExclamationTriangle } from "react-icons/fa";
import { MdVerified } from "react-icons/md";
import { deleteVendorNotification, fetchVendorNotificationCount, fetchVendorNotifications, logoutVendor, markVendorNotificationAsRead } from "@/redux/slices/vendorSlice";

const NAV_ITEMS = [  { path: "/vendor/dashboard", label: "Dashboard", icon: MdOutlineDashboard },
  { path: "/vendor/inbox", label: "Inbox", icon: BiMessageSquareDetail },
  { path: "/vendor/analytics", label: "Analytics", icon: BsAlexa },
  { path: "/vendor/products", label: "Products", icon: FiPackage },
  { path: "/vendor/create-product", label: "Create Product", icon: IoMdAdd },
  { path: "/vendor/orders", label: "Orders", icon: FiShoppingBag },
  { path: "/vendor/sales", label: "Sales", icon: BsAlexa },
  { path: "/vendor/create-flash-sale", label: "Create Sale", icon: IoIosAddCircle },
  { path: "/vendor/coupons", label: "Coupons", icon: AiOutlineGift },
  { path: "/vendor/promotions", label: "Promotions", icon: FiZap },
  { path: "/vendor/withdraw", label: "Withdraw Money", icon: CiMoneyBill },
  { path: "/vendor/bank-info", label: "Bank Info", icon: CiBank },

  { path: "/vendor/disputes", label: "Disputes", icon: FiTrash2 },
  { path: "/vendor/settings", label: "Settings", icon: CiSettings },
  { path: "/vendor/subscription", label: "Subscription", icon: FaCrown },

];

// The 4 always-visible bottom tabs on mobile — everything else lives behind
// "More". requiresActive mirrors the same flag DashboardSideBar.js uses so
// a pending/inactive vendor sees the same locked state in both places.
const PRIMARY_TABS = [
  { path: "/vendor/dashboard", label: "Home", icon: MdOutlineDashboard, requiresActive: false },
  { path: "/vendor/products", label: "Products", icon: FiPackage, requiresActive: true },
  { path: "/vendor/create-product", label: "Add", icon: IoMdAdd, requiresActive: true },
  { path: "/vendor/orders", label: "Orders", icon: FiShoppingBag, requiresActive: true },
];

const DashboardHeader = () => {
  const dispatch = useDispatch();
  const router = useRouter();
  const currentPath = router.pathname;
  const { vendorInfo, notificationCount, notifications } = useSelector((state) => state.vendors);
  const approvalStatus = vendorInfo?.status || vendorInfo?.isApproved || "pending";
  const subStatus = vendorInfo?.subscription?.status || "inactive";
  const canSell = approvalStatus === "approved" && subStatus === "active" && !vendorInfo?.isBlocked;
  const subExpiresAt = vendorInfo?.subscription?.expiresAt;
  const daysLeft = subExpiresAt ? Math.ceil((new Date(subExpiresAt) - new Date()) / (1000 * 60 * 60 * 24)) : null;
  const showExpiryWarning = subStatus === "active" && daysLeft !== null && daysLeft <= 7;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [subLoading, setSubLoading] = useState(false);
  const notificationRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notificationRef.current && !notificationRef.current.contains(e.target)) setShowNotifications(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setShowProfileMenu(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => { dispatch(fetchVendorNotificationCount()); }, [dispatch]);

  const toggleNotifications = async () => {
    const next = !showNotifications;
    setShowNotifications(next);
    if (next) {
      const result = await dispatch(fetchVendorNotifications());
      if (result?.payload?.length > 0) {
        result.payload.filter(n => !n.isRead).forEach(n => dispatch(markVendorNotificationAsRead(n._id)));
      }
    }
  };

  const handleLogout = async () => {
    try {
      await dispatch(logoutVendor());
      if (window.Clerk) {
        await window.Clerk.signOut({ redirectUrl: '/vendor/login' });
      } else {
        router.push("/vendor/login");
      }
      toast.success("Logged out!");
    } catch { toast.error("An error occurred."); }
  };

  const handleSubscribe = () => {
    router.push("/vendor/subscription");
  };

  const isActive = (path) => currentPath === path;

  const SubBadge = () => {
    if (approvalStatus !== "approved") return null;
    if (subStatus === "active") {
      return (
        <div className={`hidden lg:flex items-center gap-1 sm:gap-2 text-[8px] sm:text-[10px] font-semibold px-1.5 sm:px-2.5 py-0.5 rounded-full border ${showExpiryWarning ? "bg-red-50 text-red-600 border-red-200" : "bg-green-50 text-green-700 border-green-200"}`}>
          {showExpiryWarning ? (
            <><FaExclamationTriangle size={8} className="sm:w-3 sm:h-3" />{daysLeft}d <button onClick={handleSubscribe} disabled={subLoading} className="underline hover:no-underline disabled:opacity-50 text-[8px] sm:text-[10px]">Renew</button></>
          ) : (
            <><FaCrown size={8} className="sm:w-3 sm:h-3" /> Active</>
          )}
        </div>
      );
    }
    if (subStatus === "expired" || subStatus === "inactive") {
      return (
        <button onClick={handleSubscribe} disabled={subLoading} className="hidden lg:flex items-center gap-1 sm:gap-1.5 text-[8px] sm:text-[10px] font-semibold px-2 md:px-1.5 sm:px-2.5 py-0.5 rounded-full border bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100 transition disabled:opacity-50">
          <FaCrown size={8} className="sm:w-3 sm:h-3" /> {subLoading ? "..." : subStatus === "expired" ? "Renew" : "Activate"}
        </button>
      );
    }
    return null;
  };

  return (
    <>
      {showExpiryWarning && (
        <div className="w-full bg-red-500 text-white text-[8px] sm:text-xs text-center py-0.5 sm:py-1 px-2 font-medium z-40 sticky top-0">
          ⚠️ Expires in {daysLeft}d. <button onClick={handleSubscribe} disabled={subLoading} className="underline font-bold hover:no-underline disabled:opacity-50">Renew</button>
        </div>
      )}
      <header className="w-full h-[48px] sm:h-[56px] lg:h-[68px] bg-white shadow-sm sticky top-0 left-0 z-30 flex items-center justify-between px-2 sm:px-3 md:px-5">
        <Link href="/vendor/dashboard" className="flex-shrink-0">
          <Image src="/logo.png" alt="Logo" width={80} height={28} className="sm:w-[110px] sm:h-[38px] md:w-[140px] md:h-[48px] object-contain" style={{ width: "auto", height: "auto" }} priority />
        </Link>
        <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1">
          {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
            const active = isActive(path);
            return (
              <Link key={path} href={path} title={label} className={`p-1 sm:p-1.5 rounded-md transition-colors hover:bg-gray-100 ${active ? "text-blue-600 border-b-2 border-blue-500" : "text-gray-500 sm:text-gray-600"}`}>
                <Icon size={14} className="sm:w-[18px] sm:h-[18px] md:w-5 md:h-5" />
              </Link>
            );
          })}
          <SubBadge />
          <div className="relative" ref={notificationRef}>
            <button onClick={toggleNotifications} className="p-1 sm:p-1.5 rounded-md hover:bg-gray-100 transition relative">
              <FiBell size={14} className="sm:w-[18px] sm:h-[18px] md:w-5 md:h-5 text-gray-500 sm:text-gray-600" />
              {notificationCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[6px] sm:text-[8px] w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-4 sm:h-4 flex items-center justify-center rounded-full font-bold">
                  {notificationCount > 99 ? "99+" : notificationCount}
                </span>
              )}
            </button>
            {showNotifications && (
              <div className="absolute right-0 mt-1 sm:mt-2 w-64 sm:w-72 md:w-80 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50">
                <div className="px-2 sm:px-4 py-1.5 md:py-1.5 sm:py-2.5 text-[9px] sm:text-xs font-semibold text-gray-800 border-b bg-gray-50 flex items-center justify-between">
                  <span>Notifications</span>
                  {notificationCount > 0 && <span className="text-[8px] sm:text-[10px] bg-red-100 text-red-600 px-2 md:px-1.5 sm:px-2 py-0.5 rounded-full font-bold">{notificationCount} new</span>}
                </div>
                <div className="max-h-72 sm:max-h-80 overflow-y-auto divide-y divide-gray-50">
                  {notifications?.length > 0 ? (
                    notifications.map((n) => (
                      <div key={n._id} className={`px-2 sm:px-4 py-1.5 sm:py-2.5 flex items-start justify-between gap-2 hover:bg-gray-50 transition ${!n.isRead ? "bg-blue-50/40" : ""}`}>
                        <div className="flex items-start gap-1.5 sm:gap-2 flex-1">
                          {!n.isRead && <span className="w-1 h-1 sm:w-1.5 sm:h-1.5 bg-blue-500 rounded-full flex-shrink-0 mt-1" />}
                          <p className="text-[8px] sm:text-xs text-gray-700">{n.message}</p>
                        </div>
                        <button onClick={() => dispatch(deleteVendorNotification(n._id))} className="text-gray-300 hover:text-red-500 transition"><FiTrash2 size={11} className="sm:w-3.5 sm:h-3.5" /></button>
                      </div>
                    ))
                  ) : (
                    <div className="px-3 sm:px-4 py-4 sm:py-6 text-[8px] sm:text-xs text-gray-400 text-center">
                      <FiBell size={18} className="sm:w-6 sm:h-6 mx-auto mb-1 opacity-30" /> No notifications
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          <button onClick={handleLogout} className="p-1 sm:p-1.5 rounded-md hover:bg-gray-100 transition text-gray-500 sm:text-gray-600">
            <LuLogOut size={14} className="sm:w-[18px] sm:h-[18px] md:w-5 md:h-5" />
          </button>
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          <div className="relative" ref={profileRef}>
            <button onClick={() => setShowProfileMenu(!showProfileMenu)} className="focus:outline-none">
              {vendorInfo?.avatar?.url ? (
                <Image src={vendorInfo.avatar.url} alt="Avatar" width={28} height={28} className="sm:w-[34px] sm:h-[34px] md:w-10 md:h-10 rounded-full object-cover border border-gray-200" />
              ) : (
                <div className="w-[28px] h-[28px] sm:w-[34px] sm:h-[34px] md:w-10 md:h-10 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold text-[10px] sm:text-xs border border-gray-200">
                  {vendorInfo?.name?.[0]?.toUpperCase() || "V"}
                </div>
              )}
            </button>
            {showProfileMenu && (
              <div className="absolute right-0 mt-1.5 sm:mt-2 w-44 sm:w-48 md:w-56 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50">
                <div className="px-2 sm:px-4 py-2 sm:py-2.5 border-b bg-gray-50">
                  <p className="text-[10px] sm:text-xs md:text-sm font-semibold text-gray-800 truncate">{vendorInfo?.name || "Vendor"}</p>
                  <p className="text-[8px] sm:text-[9px] md:text-xs text-gray-500 truncate">{vendorInfo?.email}</p>
                  <div className="mt-1">
                    {canSell ? (
                      <span className="inline-flex items-center gap-0.5 text-[8px] sm:text-[9px] font-semibold text-green-600 bg-green-50 border border-green-100 px-2 md:px-1.5 sm:px-2 py-0.5 rounded-full"><MdVerified size={8} className="sm:w-3 sm:h-3" /> Active</span>
                    ) : approvalStatus === "pending" ? (
                      <span className="inline-flex items-center gap-0.5 text-[8px] sm:text-[9px] font-semibold text-yellow-600 bg-yellow-50 border border-yellow-100 px-2 md:px-1.5 sm:px-2 py-0.5 rounded-full">Pending</span>
                    ) : approvalStatus === "approved" && subStatus !== "active" ? (
                      <button onClick={() => { setShowProfileMenu(false); handleSubscribe(); }} className="inline-flex items-center gap-0.5 text-[8px] sm:text-[9px] font-semibold text-blue-600 bg-blue-50 border border-blue-100 px-2 md:px-1.5 sm:px-2 py-0.5 rounded-full hover:bg-blue-100 transition"><FaCrown size={7} className="sm:w-2 sm:h-2" /> Activate</button>
                    ) : null}
                  </div>
                </div>
                <Link href="/vendor/settings" className="block px-2 sm:px-4 py-1.5 md:py-1.5 sm:py-2 text-[10px] sm:text-xs md:text-sm text-gray-700 hover:bg-gray-50 transition" onClick={() => setShowProfileMenu(false)}>Settings</Link>
                <Link href="/vendor/bank-info" className="block px-2 sm:px-4 py-1.5 md:py-1.5 sm:py-2 text-[10px] sm:text-xs md:text-sm text-gray-700 hover:bg-gray-50 transition" onClick={() => setShowProfileMenu(false)}>Bank Info</Link>
                <div className="border-t" />
                <button onClick={() => { setShowProfileMenu(false); handleLogout(); }} className="block w-full text-left px-2 sm:px-4 py-1.5 md:py-1.5 sm:py-2 text-[10px] sm:text-xs md:text-sm text-red-600 hover:bg-red-50 transition">Logout</button>
              </div>
            )}
          </div>
        </div>
        {mobileMenuOpen && (
          <>
            <div
              className="lg:hidden fixed inset-x-0 top-[48px] sm:top-[56px] bottom-16 bg-black/40 z-30"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="lg:hidden fixed inset-x-0 bottom-16 z-40 bg-white rounded-t-2xl shadow-2xl max-h-[65vh] flex flex-col">
              <div className="p-2 sm:p-3 border-b bg-gray-50 rounded-t-2xl flex-shrink-0">
                <p className="font-semibold text-[10px] sm:text-xs text-gray-800">{vendorInfo?.name}</p>
                <p className="text-[8px] sm:text-[9px] text-gray-500 mb-1">{vendorInfo?.email}</p>
                {canSell ? (
                  <span className="inline-flex items-center gap-0.5 text-[8px] sm:text-[9px] font-semibold text-green-600 bg-green-50 border border-green-100 px-2 md:px-1.5 sm:px-2 py-0.5 rounded-full"><MdVerified size={8} className="sm:w-3 sm:h-3" /> Active</span>
                ) : approvalStatus === "approved" && subStatus !== "active" ? (
                  <button onClick={() => { setMobileMenuOpen(false); handleSubscribe(); }} disabled={subLoading} className="inline-flex items-center gap-0.5 text-[8px] sm:text-[9px] font-semibold text-blue-600 bg-blue-50 border border-blue-100 px-2 md:px-1.5 sm:px-2 py-0.5 rounded-full hover:bg-blue-100"><FaCrown size={8} className="sm:w-3 sm:h-3" /> {subLoading ? "..." : "Activate"}</button>
                ) : (
                  <span className="inline-flex items-center gap-0.5 text-[8px] sm:text-[9px] font-semibold text-yellow-600 bg-yellow-50 border border-yellow-100 px-2 md:px-1.5 sm:px-2 py-0.5 rounded-full">Pending</span>
                )}
              </div>
              <nav className="flex flex-col p-1.5 sm:p-2 space-y-0.5 overflow-y-auto">
                {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
                  const active = isActive(path);
                  return (
                    <Link key={path} href={path} onClick={() => setMobileMenuOpen(false)} className={`flex items-center gap-2 sm:gap-2.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg transition text-[9px] sm:text-xs ${active ? "border-l-2 border-blue-500 text-blue-600 bg-blue-50" : "text-gray-700 hover:bg-gray-100"}`}>
                      <Icon size={14} className="sm:w-4 sm:h-4" />
                      <span className="font-medium">{label}</span>
                    </Link>
                  );
                })}
              </nav>
              <div className="p-1.5 sm:p-2 border-t flex-shrink-0">
                <button onClick={() => { setMobileMenuOpen(false); handleLogout(); }} className="w-full flex items-center gap-2 sm:gap-2.5 px-2 sm:px-3 py-1.5 md:py-1.5 sm:py-2 rounded-lg text-red-600 hover:bg-red-50 transition text-[9px] sm:text-xs">
                  <LuLogOut size={14} className="sm:w-4 sm:h-4" /> <span className="font-medium">Logout</span>
                </button>
              </div>
            </div>
          </>
        )}

        {/* ── Fixed bottom tab bar (mobile/tablet only) ── */}
        <nav
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 flex items-stretch"
          style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        >
          {PRIMARY_TABS.map(({ path, label, icon: Icon, requiresActive }) => {
            const active = isActive(path);
            const locked = requiresActive && !canSell;
            if (locked) {
              return (
                <div key={path} className="flex-1 flex flex-col items-center justify-center gap-0.5 py-2 text-gray-300 select-none">
                  <div className="relative">
                    <Icon size={20} />
                    <FaLock size={7} className="absolute -bottom-0.5 -right-1.5 bg-white rounded-full p-[1px]" />
                  </div>
                  <span className="text-[10px] font-medium">{label}</span>
                </div>
              );
            }
            return (
              <Link
                key={path}
                href={path}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-2 transition ${active ? "text-blue-600" : "text-gray-500"}`}
              >
                <Icon size={20} />
                <span className="text-[10px] font-medium">{label}</span>
              </Link>
            );
          })}
          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-2 transition ${mobileMenuOpen ? "text-blue-600" : "text-gray-500"}`}
          >
            {mobileMenuOpen ? <AiOutlineClose size={20} /> : <AiOutlineMenu size={20} />}
            <span className="text-[10px] font-medium">More</span>
          </button>
        </nav>
      </header>
    </>
  );
};

export default DashboardHeader;