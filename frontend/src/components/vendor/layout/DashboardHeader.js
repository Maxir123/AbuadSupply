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

// ─── Nav config ───────────────────────────────────────────────
const NAV_ITEMS = [
  { path: "/vendor/dashboard",         label: "Dashboard",      icon: MdOutlineDashboard,     requiresActive: false },
  { path: "/vendor/orders",            label: "Orders",         icon: FiShoppingBag,          requiresActive: true  },
  { path: "/vendor/products",          label: "Products",       icon: FiPackage,              requiresActive: true  },
  { path: "/vendor/create-product",    label: "Add Product",    icon: IoMdAdd,                requiresActive: true  },
  { path: "/vendor/sales",             label: "Sales",          icon: BsAlexa,                requiresActive: true  },
  { path: "/vendor/create-flash-sale", label: "Flash Sale",     icon: IoIosAddCircle,         requiresActive: true  },
  { path: "/vendor/withdraw",          label: "Withdraw",       icon: CiMoneyBill,            requiresActive: true  },
  { path: "/vendor/bank-info",         label: "Bank Info",      icon: CiBank,                 requiresActive: false },
  { path: "/vendor/inbox",             label: "Inbox",          icon: BiMessageSquareDetail,  requiresActive: false },
  { path: "/vendor/coupons",           label: "Coupons",        icon: AiOutlineGift,          requiresActive: true  },
  { path: "/vendor/refunds",           label: "Refunds",        icon: HiOutlineReceiptRefund, requiresActive: true  },
  { path: "/vendor/settings",          label: "Settings",       icon: CiSettings,             requiresActive: false },
];

const DashboardHeader = () => {
  const dispatch    = useDispatch();
  const router      = useRouter();
  const currentPath = router.pathname;

  const { vendorInfo, notificationCount, notifications } = useSelector(
    (state) => state.vendors
  );

  // Derived state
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

  // Close dropdowns on outside click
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
        toast.success("Logged out successfully!");
        router.push("/vendor/login");
      } else {
        toast.error("Logout failed. Please try again.");
      }
    } catch (error) {
      toast.error("An error occurred during logout.");
    }
  };

  // Renew/activate subscription via Paystack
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
      toast.error(err?.response?.data?.error || "Could not initiate payment.");
    } finally {
      setSubLoading(false);
    }
  };

  const isActive = (path) => currentPath === path;

  // ── Subscription status badge (header strip) ──────────────
  const SubBadge = () => {
    if (approvalStatus !== "approved") return null;

    if (subStatus === "active") {
      return (
        <div
          className={`hidden lg:flex items-center gap-2 text-xs font-semibold px-3 py-1 rounded-full border ${
            showExpiryWarning
              ? "bg-red-50 text-red-600 border-red-200"
              : "bg-green-50 text-green-700 border-green-200"
          }`}
        >
          {showExpiryWarning ? (
            <>
              <FaExclamationTriangle size={11} />
              Sub expires in {daysLeft}d
              <button
                onClick={handleSubscribe}
                disabled={subLoading}
                className="ml-1 underline hover:no-underline disabled:opacity-60"
              >
                {subLoading ? "..." : "Renew"}
              </button>
            </>
          ) : (
            <>
              <FaCrown size={11} />
              Subscription Active
            </>
          )}
        </div>
      );
    }

    if (subStatus === "expired" || subStatus === "inactive") {
      return (
        <button
          onClick={handleSubscribe}
          disabled={subLoading}
          className="hidden lg:flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100 transition disabled:opacity-60"
        >
          <FaCrown size={11} />
          {subLoading ? "Redirecting..." : subStatus === "expired" ? "Renew Subscription" : "Activate Subscription"}
        </button>
      );
    }

    return null;
  };

  return (
    <>
      {/* ── Expiry warning strip ── */}
      {showExpiryWarning && (
        <div className="w-full bg-red-500 text-white text-xs text-center py-1.5 px-4 font-medium z-40 sticky top-0">
          ⚠️ Your subscription expires in {daysLeft} day{daysLeft !== 1 ? "s" : ""}.{" "}
          <button
            onClick={handleSubscribe}
            disabled={subLoading}
            className="underline font-bold ml-1 hover:no-underline disabled:opacity-60"
          >
            {subLoading ? "Redirecting..." : "Renew now"}
          </button>
        </div>
      )}

      <header className="w-full h-[72px] bg-white shadow-md sticky top-0 left-0 z-30 flex items-center justify-between px-4 md:px-6 lg:px-8">

        {/* Logo */}
        <Link href="/vendor/dashboard" className="flex-shrink-0">
          <Image
            src="/logo.png"
            alt="Store Logo"
            width={140}
            height={48}
            priority
            className="object-contain"
          />
        </Link>

        {/* ── Desktop Nav ── */}
        <nav className="hidden lg:flex items-center gap-1 xl:gap-1.5">
          {NAV_ITEMS.map(({ path, label, icon: Icon, requiresActive }) => {
            const locked = requiresActive && !canSell;
            const active = isActive(path);

            if (locked) {
              return (
                <div
                  key={path}
                  title={
                    approvalStatus !== "approved"
                      ? "Available after approval"
                      : "Activate subscription to access"
                  }
                  className="p-2 rounded-md text-gray-300 cursor-not-allowed relative"
                >
                  <Icon size={22} />
                  <FaLock size={8} className="absolute bottom-1 right-1 text-gray-300" />
                </div>
              );
            }

            return (
              <Link
                key={path}
                href={path}
                title={label}
                className={`p-2 rounded-md transition-colors duration-200 hover:bg-gray-100 ${
                  active
                    ? "border-b-2 border-blue-500 text-blue-600"
                    : "text-gray-600"
                }`}
              >
                <Icon size={22} />
              </Link>
            );
          })}

          {/* Subscription badge */}
          <SubBadge />

          {/* Notification bell */}
          <div className="relative" ref={notificationRef}>
            <button
              onClick={toggleNotifications}
              className="p-2 rounded-md hover:bg-gray-100 transition-colors relative"
              aria-label="Notifications"
            >
              <FiBell size={22} className="text-gray-600" />
              {notificationCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] w-5 h-5 flex items-center justify-center rounded-full shadow-sm font-bold">
                  {notificationCount > 99 ? "99+" : notificationCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50">
                <div className="px-4 py-3 font-semibold text-gray-800 border-b bg-gray-50 flex items-center justify-between">
                  <span>Notifications</span>
                  {notificationCount > 0 && (
                    <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-bold">
                      {notificationCount} new
                    </span>
                  )}
                </div>
                <div className="max-h-96 overflow-y-auto divide-y divide-gray-50">
                  {notifications?.length > 0 ? (
                    notifications.map((n) => (
                      <div
                        key={n._id}
                        className={`px-4 py-3 flex items-start justify-between gap-2 hover:bg-gray-50 transition ${
                          !n.isRead ? "bg-blue-50/40" : ""
                        }`}
                      >
                        <div className="flex items-start gap-2 flex-1">
                          {!n.isRead && (
                            <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1.5" />
                          )}
                          <p className="text-sm text-gray-700">{n.message}</p>
                        </div>
                        <button
                          onClick={() => dispatch(deleteVendorNotification(n._id))}
                          className="text-gray-300 hover:text-red-500 transition flex-shrink-0"
                        >
                          <FiTrash2 size={15} />
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="px-4 py-8 text-sm text-gray-400 text-center">
                      <FiBell size={28} className="mx-auto mb-2 opacity-30" />
                      No notifications yet
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Logout */}
          <button
            onClick={handleLogout}
            className="p-2 rounded-md hover:bg-gray-100 transition-colors text-gray-600"
            aria-label="Logout"
          >
            <LuLogOut size={22} />
          </button>
        </nav>

        {/* ── Avatar + mobile toggle ── */}
        <div className="flex items-center gap-3">
          <div className="relative" ref={profileRef}>
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="focus:outline-none"
            >
              {vendorInfo?.avatar?.url ? (
                <Image
                  src={vendorInfo.avatar.url}
                  alt="Avatar"
                  width={42}
                  height={42}
                  className="rounded-full object-cover border-2 border-gray-200 hover:border-blue-400 transition"
                />
              ) : (
                <div className="w-[42px] h-[42px] rounded-full bg-gradient-to-tr from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold text-base border-2 border-gray-200">
                  {vendorInfo?.name?.[0]?.toUpperCase() || "V"}
                </div>
              )}
            </button>

            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50">
                {/* Vendor info */}
                <div className="px-4 py-3 border-b bg-gray-50">
                  <p className="text-sm font-semibold text-gray-800 truncate">
                    {vendorInfo?.name || "Vendor"}
                  </p>
                  <p className="text-xs text-gray-500 truncate">{vendorInfo?.email}</p>

                  {/* Status in dropdown */}
                  <div className="mt-2">
                    {canSell ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-green-600 bg-green-50 border border-green-100 px-2 py-0.5 rounded-full">
                        <MdVerified size={10} /> Active Seller
                      </span>
                    ) : approvalStatus === "pending" ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-yellow-600 bg-yellow-50 border border-yellow-100 px-2 py-0.5 rounded-full">
                        Pending Review
                      </span>
                    ) : approvalStatus === "approved" && subStatus !== "active" ? (
                      <button
                        onClick={() => { setShowProfileMenu(false); handleSubscribe(); }}
                        className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-600 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full hover:bg-blue-100 transition"
                      >
                        <FaCrown size={9} /> Activate Subscription
                      </button>
                    ) : null}
                  </div>
                </div>

                <Link
                  href="/vendor/settings"
                  className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition"
                  onClick={() => setShowProfileMenu(false)}
                >
                  Profile Settings
                </Link>
                <Link
                  href="/vendor/bank-info"
                  className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition"
                  onClick={() => setShowProfileMenu(false)}
                >
                  Bank Info
                </Link>
                <div className="border-t" />
                <button
                  onClick={() => { setShowProfileMenu(false); handleLogout(); }}
                  className="block w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition"
                >
                  Logout
                </button>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-md hover:bg-gray-100 transition-colors text-gray-600"
          >
            {mobileMenuOpen ? <AiOutlineClose size={24} /> : <AiOutlineMenu size={24} />}
          </button>
        </div>

        {/* ── Mobile drawer ── */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 top-[72px] bg-black/50 z-40">
            <div className="absolute right-0 w-72 h-full bg-white shadow-lg flex flex-col">

              {/* Mobile vendor info */}
              <div className="p-4 border-b bg-gray-50">
                <p className="font-semibold text-gray-800">{vendorInfo?.name}</p>
                <p className="text-xs text-gray-500 mb-2">{vendorInfo?.email}</p>
                {canSell ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-600 bg-green-50 border border-green-100 px-2 py-0.5 rounded-full">
                    <MdVerified size={11} /> Active Seller
                  </span>
                ) : approvalStatus === "approved" && subStatus !== "active" ? (
                  <button
                    onClick={() => { setMobileMenuOpen(false); handleSubscribe(); }}
                    disabled={subLoading}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full hover:bg-blue-100"
                  >
                    <FaCrown size={10} />
                    {subLoading ? "Loading..." : "Activate Subscription"}
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-yellow-600 bg-yellow-50 border border-yellow-100 px-2 py-0.5 rounded-full">
                    Pending Review
                  </span>
                )}
              </div>

              <nav className="flex flex-col p-3 space-y-0.5 flex-grow overflow-y-auto">
                {NAV_ITEMS.map(({ path, label, icon: Icon, requiresActive }) => {
                  const locked = requiresActive && !canSell;
                  const active = isActive(path);

                  if (locked) {
                    return (
                      <div
                        key={path}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-300 cursor-not-allowed"
                      >
                        <Icon size={19} />
                        <span className="text-sm">{label}</span>
                        <FaLock size={10} className="ml-auto text-gray-300" />
                      </div>
                    );
                  }

                  return (
                    <Link
                      key={path}
                      href={path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                        active
                          ? "border-l-4 border-blue-500 text-blue-600 bg-blue-50"
                          : "text-gray-700 hover:bg-gray-100"
                      }`}
                    >
                      <Icon size={19} />
                      <span className="text-sm font-medium">{label}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className="p-3 border-t">
                <button
                  onClick={() => { setMobileMenuOpen(false); handleLogout(); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-red-600 hover:bg-red-50 transition"
                >
                  <LuLogOut size={19} />
                  <span className="text-sm font-medium">Logout</span>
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