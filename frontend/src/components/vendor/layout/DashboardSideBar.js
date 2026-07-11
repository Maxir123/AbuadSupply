import React from "react";
import { AiOutlineGift } from "react-icons/ai";
import { FiPackage, FiShoppingBag, FiBarChart2 } from "react-icons/fi";
import { MdOutlineDashboard, MdGavel, MdVerified } from "react-icons/md";
import { CiBank, CiMoneyBill, CiSettings } from "react-icons/ci";
import { BiMessageSquareDetail } from "react-icons/bi";
import { HiOutlineReceiptRefund } from "react-icons/hi";
import { LuLogOut } from "react-icons/lu";
import { BsAlexa } from "react-icons/bs";
import { IoIosAddCircle, IoMdAdd } from "react-icons/io";
import { FaCrown, FaLock, FaClock, FaTimesCircle } from "react-icons/fa";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { logoutVendor } from "@/redux/slices/vendorSlice";
import { useRouter } from "next/router";
import { toast } from "react-toastify";
import Image from "next/image";

// ─── Nav config ──────────────────────────────────────────────
// requiresActive: true = locked unless approved + active subscription
const NAV_ITEMS = [
  { id: 1,  href: "/vendor/dashboard",        icon: MdOutlineDashboard,    label: "Dashboard",      requiresActive: false },
  { id: 2,  href: "/vendor/orders",           icon: FiShoppingBag,         label: "Orders",         requiresActive: true  },
  { id: 3,  href: "/vendor/products",         icon: FiPackage,             label: "Products",       requiresActive: true  },
  { id: 4,  href: "/vendor/create-product",   icon: IoMdAdd,               label: "Create Product", requiresActive: true  },
  { id: 5,  href: "/vendor/sales",            icon: BsAlexa,               label: "Sales",          requiresActive: true  },
  { id: 6,  href: "/vendor/create-flash-sale",icon: IoIosAddCircle,        label: "Create Sale",    requiresActive: true  },
  { id: 7,  href: "/vendor/withdraw",         icon: CiMoneyBill,           label: "Withdraw Money", requiresActive: true  },
  { id: 8,  href: "/vendor/bank-info",        icon: CiBank,                label: "Bank",           requiresActive: false },
  { id: 9,  href: "/vendor/inbox",            icon: BiMessageSquareDetail, label: "Inbox",          requiresActive: false },
  { id: 10, href: "/vendor/coupons",          icon: AiOutlineGift,         label: "Coupons",        requiresActive: true  },
  { id: 11, href: "/vendor/analytics",        icon: FiBarChart2,           label: "Analytics",      requiresActive: true  },
  { id: 12, href: "/vendor/returns",          icon: HiOutlineReceiptRefund,label: "Returns",        requiresActive: true  },
  { id: 13, href: "/vendor/disputes",         icon: MdGavel,               label: "Disputes",       requiresActive: true  },
  { id: 14, href: "/vendor/settings",         icon: CiSettings,            label: "Settings",       requiresActive: false },
  { id: 15, href: "/vendor/subscription",     icon: FaCrown,               label: "Subscription",   requiresActive: false },
];

// ─── Status pill shown in sidebar header ─────────────────────
const StatusPill = ({ approvalStatus, subStatus }) => {
  if (approvalStatus === "approved" && subStatus === "active") {
    return (
      <span className="flex items-center gap-1 text-[10px] font-semibold text-green-600 bg-green-50 border border-green-100 px-2 py-0.5 rounded-full mt-1">
        <MdVerified size={10} /> Active
      </span>
    );
  }
  if (approvalStatus === "approved" && subStatus !== "active") {
    return (
      <span className="flex items-center gap-1 text-[10px] font-semibold text-yellow-600 bg-yellow-50 border border-yellow-100 px-2 py-0.5 rounded-full mt-1">
        <FaCrown size={9} /> No Subscription
      </span>
    );
  }
  if (approvalStatus === "pending") {
    return (
      <span className="flex items-center gap-1 text-[10px] font-semibold text-yellow-600 bg-yellow-50 border border-yellow-100 px-2 py-0.5 rounded-full mt-1">
        <FaClock size={9} /> Pending Review
      </span>
    );
  }
  if (approvalStatus === "rejected") {
    return (
      <span className="flex items-center gap-1 text-[10px] font-semibold text-red-600 bg-red-50 border border-red-100 px-2 py-0.5 rounded-full mt-1">
        <FaTimesCircle size={9} /> Rejected
      </span>
    );
  }
  return null;
};

const DashboardSideBar = ({ active }) => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { vendorInfo } = useSelector((state) => state.vendors);

  const approvalStatus = vendorInfo?.status || vendorInfo?.isApproved || "pending";
  const subStatus      = vendorInfo?.subscription?.status || "inactive";
  const canSell        = approvalStatus === "approved" && subStatus === "active" && !vendorInfo?.isBlocked;

  const handleVendorLogout = async () => {
    try {
      const result = await dispatch(logoutVendor());
      if (result.type === "vendor/logoutVendor/fulfilled") {
        toast.success("You have logged out successfully!");
        router.push("/vendor/login");
      } else {
        toast.error("Failed to log out. Please try again.");
      }
    } catch (error) {
      toast.error("An unexpected error occurred during logout.");
    }
  };

  return (
    <div className="w-full h-[94vh] bg-white/90 backdrop-blur-md shadow-xl rounded-r-2xl overflow-y-auto sticky top-0 left-0 z-10 flex flex-col border-r border-gray-100/50">

      {/* ── Vendor profile summary ── */}
      <div className="p-5 border-b border-gray-100/80 mb-2">
        <div className="flex items-center gap-3">
          {vendorInfo?.avatar?.url ? (
            <Image
              src={vendorInfo.avatar.url}
              alt="avatar"
              className="w-10 h-10 rounded-full object-cover border-2 border-gray-200"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold text-sm shadow-md flex-shrink-0">
              {vendorInfo?.name?.[0]?.toUpperCase() || "V"}
            </div>
          )}
          <div className="hidden 800px:block min-w-0">
            <h3 className="font-semibold text-gray-800 text-sm truncate">
              {vendorInfo?.name || "Vendor"}
            </h3>
            <StatusPill approvalStatus={approvalStatus} subStatus={subStatus} />
          </div>
        </div>

        {/* Subscription expiry warning */}
        {approvalStatus === "approved" && subStatus === "active" && vendorInfo?.subscription?.expiresAt && (() => {
          const days = Math.ceil((new Date(vendorInfo.subscription.expiresAt) - new Date()) / (1000 * 60 * 60 * 24));
          return days <= 7 ? (
            <div className="hidden 800px:block mt-3 bg-red-50 border border-red-100 rounded-lg px-3 py-2 text-xs text-red-600 font-medium">
              ⚠️ Subscription expires in {days} day{days !== 1 ? "s" : ""}
            </div>
          ) : null;
        })()}
      </div>

      {/* ── Nav items ── */}
      <div className="flex-grow px-3 py-2 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const isActive   = active === item.id;
          const isLocked   = item.requiresActive && !canSell;
          const IconComponent = item.icon;

          if (isLocked) {
            return (
              <div
                key={item.id}
                title={
                  approvalStatus !== "approved"
                    ? "Available after approval"
                    : "Activate subscription to access"
                }
                className="relative flex items-center gap-3 px-4 py-3 rounded-xl text-gray-300 cursor-not-allowed select-none"
              >
                <IconComponent size={20} className="text-gray-300" />
                <span className="text-[14px] font-medium hidden 800px:block text-gray-300">
                  {item.label}
                </span>
                <FaLock size={10} className="ml-auto text-gray-300 hidden 800px:block" />
              </div>
            );
          }

          return (
            <Link
              key={item.id}
              href={item.href}
              className={`
                relative flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group
                ${isActive
                  ? "bg-gradient-to-r from-blue-50 to-white text-blue-600 shadow-sm"
                  : "text-gray-600 hover:bg-gray-50/70 hover:text-gray-900"
                }
              `}
            >
              {isActive && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-gradient-to-b from-blue-500 to-indigo-400 rounded-r-full" />
              )}
              <IconComponent
                size={20}
                className={`transition-colors ${isActive ? "text-blue-500" : "text-gray-500 group-hover:text-gray-700"}`}
              />
              <span className={`
                text-[14px] font-medium tracking-wide hidden 800px:block
                ${isActive ? "text-blue-600" : "text-gray-600 group-hover:text-gray-800"}
              `}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>

      {/* ── Logout ── */}
      <div className="p-4 border-t border-gray-100/80 mt-auto">
        <button
          onClick={handleVendorLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-gray-50/80 hover:bg-red-500 text-gray-700 hover:text-white transition-all duration-200 group"
        >
          <LuLogOut size={20} className="text-gray-500 group-hover:text-white transition-colors" />
          <span className="text-[14px] font-medium hidden 800px:block">Logout</span>
        </button>
      </div>
    </div>
  );
};

export default DashboardSideBar;
