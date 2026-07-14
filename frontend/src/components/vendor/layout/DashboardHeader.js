import React, { useEffect, useState, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/router";
import Link from "next/link";
import Image from "next/image";
import { toast } from "react-toastify";
import axios from "axios";
import {
  AiOutlineGift, AiOutlineMenu, AiOutlineClose,
} from "react-icons/ai";
import { MdOutlineDashboard } from "react-icons/md";
import { FiPackage, FiShoppingBag, FiTrash2, FiBell } from "react-icons/fi";
import { BiMessageSquareDetail } from "react-icons/bi";
import { CiBank, CiMoneyBill, CiSettings } from "react-icons/ci";
import { HiOutlineReceiptRefund } from "react-icons/hi";
import { LuLogOut } from "react-icons/lu";
import { BsAlexa } from "react-icons/bs";
import { IoIosAddCircle, IoMdAdd } from "react-icons/io";
import { FaCrown, FaLock, FaExclamationTriangle } from "react-icons/fa";
import { MdVerified } from "react-icons/md";

import {
  deleteVendorNotification,
  fetchVendorNotificationCount,
  fetchVendorNotifications,
  logoutVendor,
  markVendorNotificationAsRead,
} from "@/redux/slices/vendorSlice";

// ─── Flattened nav from DashboardSideBar ──────────────────────
const NAV_ITEMS = [
  { path: "/vendor/dashboard",         label: "Dashboard",      icon: MdOutlineDashboard },
  { path: "/vendor/inbox",             label: "Inbox",          icon: BiMessageSquareDetail },
  { path: "/vendor/analytics",         label: "Analytics",      icon: BsAlexa },
  { path: "/vendor/products",          label: "Products",       icon: FiPackage },
  { path: "/vendor/create-product",    label: "Create Product", icon: IoMdAdd },
  { path: "/vendor/orders",            label: "Orders",         icon: FiShoppingBag },
  { path: "/vendor/sales",             label: "Sales",          icon: BsAlexa },
  { path: "/vendor/create-flash-sale", label: "Create Sale",    icon: IoIosAddCircle },
  { path: "/vendor/coupons",           label: "Coupons",        icon: AiOutlineGift },
  { path: "/vendor/withdraw",          label: "Withdraw Money", icon: CiMoneyBill },
  { path: "/vendor/bank-info",         label: "Bank Info",      icon: CiBank },
  { path: "/vendor/returns",           label: "Returns",        icon: HiOutlineReceiptRefund },
  { path: "/vendor/disputes",          label: "Disputes",       icon: FiTrash2 },
  { path: "/vendor/settings",          label: "Settings",       icon: CiSettings },
  { path: "/vendor/subscription",      label: "Subscription",   icon: FaCrown },
];

const DashboardHeader = () => {
  const dispatch    = useDispatch();
  const router      = useRouter();
  const currentPath = router.pathname;

  const { vendorInfo, notificationCount, notifications } = useSelector(
    (state) => state.vendors
  );

  const approvalStatus = vendorInfo?.status || vendorInfo?.isApproved || "pending";
  const subStatus      = vendorInfo?.subscription?.status || "inactive";
  const canSell        = approvalStatus === "approved" && subStatus === "active" && !vendorInfo?.isBlocked;
  const subExpiresAt   = vendorInfo?.subscription?.expiresAt;
  const daysLeft       = subExpiresAt
    ? Math.ceil((new Date(subExpiresAt) - new Date()) / (1000 * 60 * 60 * 24))
    : null;
  const showExpiryWarning = subStatus === "active" && daysLeft !== null && daysLeft <= 7;

  const [mobileMenuOpen,    setMobileMenuOpen]    = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu,   setShowProfileMenu]   = useState(false);
  const [subLoading,        setSubLoading]        = useState(false);

  const notificationRef = useRef(null);
  const profileRef      = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notificationRef.current && !notificationRef.current.contains(e.target))
        setShowNotifications(false);
      if (profileRef.current && !profileRef.current.contains(e.target))
        setShowProfileMenu(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    dispatch(fetchVendorNotificationCount());
  }, [dispatch]);

  const toggleNotifications = async () => {
    const next = !showNotifications;
    setShowNotifications(next);
    if (next) {
      const result = await dispatch(fetchVendorNotifications());
      if (result?.payload?.length > 0) {
        result.payload
          .filter((n) => !n.isRead)
          .forEach((n) => dispatch(markVendorNotificationAsRead(n._id)));
      }
    }
  };

  const handleLogout = async () => {
    try {
      const result = await dispatch(logoutVendor());
      if (result.type === "vendor/logoutVendor/fulfilled") {
        toast.success("Logged out!");
        router.push("/vendor/login");
      } else {
        toast.error("Logout failed.");
      }
    } catch {
      toast.error("Error during logout.");
    }
  };

  const handleSubscribe = async () => {
    if (!vendorInfo?._id) return;
    setSubLoading(true);
    try {
      const { data } = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/api/vendors/${vendorInfo._id}/subscribe`,
        {},
        { withCredentials: true }
      );
      window.location.href = data.paymentUrl;
    } catch (err) {
      toast.error(err?.response?.data?.error || "Payment init failed.");
    } finally {
      setSubLoading(false);
    }
  };

  const isActive = (path) => currentPath === path;

  const SubBadge = () => {
    if (approvalStatus !== "approved") return null;
    if (subStatus === "active") {
      return (
        <div className={`hidden lg:flex items-center gap-1 text-[8px] font-semibold px-1.5 py-0.5 rounded-full border ${showExpiryWarning ? "bg-red-50 text-red-600 border-red-200" : "bg-green-50 text-green-700 border-green-200"}`}>
          {showExpiryWarning ? (
            <><FaExclamationTriangle size={8} />{daysLeft}d <button onClick={handleSubscribe} disabled={subLoading} className="underline hover:no-underline disabled:opacity-50 text-[8px]">Renew</button></>
          ) : (
            <><FaCrown size={8} /> Active</>
          )}
        </div>
      );
    }
    if (subStatus === "expired" || subStatus === "inactive") {
      return (
        <button onClick={handleSubscribe} disabled={subLoading} className="hidden lg:flex items-center gap-1 text-[8px] font-semibold px-1.5 py-0.5 rounded-full border bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100 transition disabled:opacity-50">
          <FaCrown size={8} /> {subLoading ? "..." : subStatus === "expired" ? "Renew" : "Activate"}
        </button>
      );
    }
    return null;
  };

  return (
    <>
      {showExpiryWarning && (
        <div className="w-full bg-red-500 text-white text-[8px] text-center py-0.5 px-2 font-medium z-40 sticky top-0">
          ⚠️ Expires in {daysLeft}d. <button onClick={handleSubscribe} disabled={subLoading} className="underline font-bold hover:no-underline disabled:opacity-50">Renew</button>
        </div>
      )}

      <header className="w-full h-[48px] lg:h-[56px] bg-white shadow-sm sticky top-0 left-0 z-30 flex items-center justify-between px-2 sm:px-3">

        {/* Logo – smaller */}
        <Link href="/vendor/dashboard" className="flex-shrink-0">
          <Image src="/logo.png" alt="Logo" width={80} height={28} priority className="object-contain" />
        </Link>

        {/* ── Desktop Nav – ultra compact ── */}
        <nav className="hidden lg:flex items-center gap-0.5">
          {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
            const active = isActive(path);
            return (
              <Link
                key={path}
                href={path}
                title={label}
                className={`p-1 rounded transition-colors hover:bg-gray-100 ${active ? "text-blue-600 border-b-2 border-blue-500" : "text-gray-500"}`}
              >
                <Icon size={14} />
              </Link>
            );
          })}

          <SubBadge />

          {/* Notification bell – tiny */}
          <div className="relative" ref={notificationRef}>
            <button
              onClick={toggleNotifications}
              className="p-1 rounded hover:bg-gray-100 transition relative"
              aria-label="Notifications"
            >
              <FiBell size={14} className="text-gray-500" />
              {notificationCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[6px] w-3.5 h-3.5 flex items-center justify-center rounded-full font-bold">
                  {notificationCount > 99 ? "99+" : notificationCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-1 w-64 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50">
                <div className="px-3 py-1.5 text-[9px] font-semibold text-gray-800 border-b bg-gray-50 flex items-center justify-between">
                  <span>Notifications</span>
                  {notificationCount > 0 && <span className="text-[8px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full font-bold">{notificationCount} new</span>}
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-gray-50">
                  {notifications?.length > 0 ? (
                    notifications.map((n) => (
                      <div key={n._id} className={`px-3 py-1.5 flex items-start justify-between gap-1.5 hover:bg-gray-50 transition ${!n.isRead ? "bg-blue-50/40" : ""}`}>
                        <div className="flex items-start gap-1.5 flex-1">
                          {!n.isRead && <span className="w-1 h-1 bg-blue-500 rounded-full flex-shrink-0 mt-1" />}
                          <p className="text-[8px] text-gray-700">{n.message}</p>
                        </div>
                        <button onClick={() => dispatch(deleteVendorNotification(n._id))} className="text-gray-300 hover:text-red-500 transition"><FiTrash2 size={11} /></button>
                      </div>
                    ))
                  ) : (
                    <div className="px-3 py-4 text-[8px] text-gray-400 text-center"><FiBell size={18} className="mx-auto mb-0.5 opacity-30" />No notifications</div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Logout */}
          <button onClick={handleLogout} className="p-1 rounded hover:bg-gray-100 transition text-gray-500" aria-label="Logout">
            <LuLogOut size={14} />
          </button>
        </nav>

        {/* ── Avatar + mobile toggle ── */}
        <div className="flex items-center gap-1">
          <div className="relative" ref={profileRef}>
            <button onClick={() => setShowProfileMenu(!showProfileMenu)} className="focus:outline-none">
              {vendorInfo?.avatar?.url ? (
                <Image src={vendorInfo.avatar.url} alt="Avatar" width={28} height={28} className="rounded-full object-cover border border-gray-200" />
              ) : (
                <div className="w-[28px] h-[28px] rounded-full bg-gradient-to-tr from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold text-[10px] border border-gray-200">
                  {vendorInfo?.name?.[0]?.toUpperCase() || "V"}
                </div>
              )}
            </button>

            {showProfileMenu && (
              <div className="absolute right-0 mt-1.5 w-44 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50">
                <div className="px-3 py-2 border-b bg-gray-50">
                  <p className="text-xs font-semibold text-gray-800 truncate">{vendorInfo?.name || "Vendor"}</p>
                  <p className="text-[9px] text-gray-500 truncate">{vendorInfo?.email}</p>
                  <div className="mt-1">
                    {canSell ? (
                      <span className="inline-flex items-center gap-0.5 text-[8px] font-semibold text-green-600 bg-green-50 border border-green-100 px-1.5 py-0.5 rounded-full"><MdVerified size={8} /> Active</span>
                    ) : approvalStatus === "pending" ? (
                      <span className="inline-flex items-center gap-0.5 text-[8px] font-semibold text-yellow-600 bg-yellow-50 border border-yellow-100 px-1.5 py-0.5 rounded-full">Pending</span>
                    ) : approvalStatus === "approved" && subStatus !== "active" ? (
                      <button onClick={() => { setShowProfileMenu(false); handleSubscribe(); }} className="inline-flex items-center gap-0.5 text-[8px] font-semibold text-blue-600 bg-blue-50 border border-blue-100 px-1.5 py-0.5 rounded-full hover:bg-blue-100 transition"><FaCrown size={7} /> Activate</button>
                    ) : null}
                  </div>
                </div>
                <Link href="/vendor/settings" className="block px-3 py-1.5 text-[10px] text-gray-700 hover:bg-gray-50 transition" onClick={() => setShowProfileMenu(false)}>Settings</Link>
                <Link href="/vendor/bank-info" className="block px-3 py-1.5 text-[10px] text-gray-700 hover:bg-gray-50 transition" onClick={() => setShowProfileMenu(false)}>Bank Info</Link>
                <div className="border-t" />
                <button onClick={() => { setShowProfileMenu(false); handleLogout(); }} className="block w-full text-left px-3 py-1.5 text-[10px] text-red-600 hover:bg-red-50 transition">Logout</button>
              </div>
            )}
          </div>

          {/* Mobile menu button – smaller */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-1 rounded hover:bg-gray-100 transition text-gray-600"
          >
            {mobileMenuOpen ? <AiOutlineClose size={16} /> : <AiOutlineMenu size={16} />}
          </button>
        </div>

        {/* ── Mobile drawer ── */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 top-[48px] bg-black/40 z-40">
            <div className="absolute right-0 w-56 h-full bg-white shadow-lg flex flex-col">

              <div className="p-2 border-b bg-gray-50">
                <p className="font-semibold text-xs text-gray-800">{vendorInfo?.name}</p>
                <p className="text-[9px] text-gray-500 mb-1">{vendorInfo?.email}</p>
                {canSell ? (
                  <span className="inline-flex items-center gap-0.5 text-[8px] font-semibold text-green-600 bg-green-50 border border-green-100 px-1.5 py-0.5 rounded-full"><MdVerified size={8} /> Active</span>
                ) : approvalStatus === "approved" && subStatus !== "active" ? (
                  <button onClick={() => { setMobileMenuOpen(false); handleSubscribe(); }} disabled={subLoading} className="inline-flex items-center gap-0.5 text-[8px] font-semibold text-blue-600 bg-blue-50 border border-blue-100 px-1.5 py-0.5 rounded-full hover:bg-blue-100"><FaCrown size={8} /> {subLoading ? "..." : "Activate"}</button>
                ) : (
                  <span className="inline-flex items-center gap-0.5 text-[8px] font-semibold text-yellow-600 bg-yellow-50 border border-yellow-100 px-1.5 py-0.5 rounded-full">Pending</span>
                )}
              </div>

              <nav className="flex flex-col p-1.5 space-y-0.5 flex-grow overflow-y-auto">
                {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
                  const active = isActive(path);
                  return (
                    <Link
                      key={path}
                      href={path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-2 px-2 py-1.5 rounded-lg transition text-[9px] ${active ? "border-l-2 border-blue-500 text-blue-600 bg-blue-50" : "text-gray-700 hover:bg-gray-100"}`}
                    >
                      <Icon size={14} />
                      <span className="font-medium">{label}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className="p-1.5 border-t">
                <button onClick={() => { setMobileMenuOpen(false); handleLogout(); }} className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-red-600 hover:bg-red-50 transition text-[9px]">
                  <LuLogOut size={14} /> <span className="font-medium">Logout</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
};

export default DashboardHeader;