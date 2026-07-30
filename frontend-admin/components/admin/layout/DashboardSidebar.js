import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useDispatch, useSelector } from "react-redux";
import InlineAlert from "@/components/common/InlineAlert";
import { clearAdminUser } from "@/redux/adminSlice";
import {
  LayoutDashboard,
  Users,
  Store,
  Crown,
  Package,
  Layers,
  ShoppingBag,
  Undo2,
  RefreshCcw,
  Scale,
  Star,
  Ticket,
  CircleDollarSign, BarChart,
  Landmark,
  MessageSquare,
  Settings,
  Flag,
  LogOut,
  ChevronDown,
  ChevronRight,
  PackageSearch,
  Box,
  Briefcase,
  Truck,
  UserCog,
  Building2
} from "lucide-react";


// ─── NavItem upgraded to handle mobile touch-target sizes ───
const NavItem = ({ item, isActive, isMobile }) => {
  const Icon = item.icon;
  
  return (
    <Link
      href={item.href}
      className={`
        flex items-center transition-all duration-200 rounded font-medium
        ${isMobile 
          ? "gap-2.5 px-3 py-2 text-xs sm:text-sm" // Larger touch targets for mobile screens
          : "gap-1.5 md:gap-2 lg:gap-2.5 px-1.5 md:px-2.5 lg:px-3 py-1 md:py-1.5 lg:py-2 text-[9px] md:text-xs lg:text-sm"
        }
        ${isActive
          ? "bg-primary/10 text-primary font-semibold"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
        }
      `}
    >
      <Icon 
        size={isMobile ? 16 : 12} 
        className={`shrink-0 transition-colors ${isMobile ? "w-4 h-4" : "md:w-4 md:h-4 lg:w-4.5 lg:h-4.5"} ${isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"}`} 
      />
      <span className="truncate">{item.label}</span>
    </Link>
  );
};

// ─── Added optional isMobile prop (defaults to false for desktop) ───
const DashboardSideBar = ({ active, isMobile = false }) => {
  const router = useRouter();
  const dispatch = useDispatch();
  const adminInfo = useSelector((state) => state.admin.adminInfo);
  const isSuperAdmin = adminInfo?.role === "superadmin";
  const [collapsedGroups, setCollapsedGroups] = useState({});
  const [alert, setAlert] = useState(null);


  const toggleGroup = (groupName) => {
    setCollapsedGroups(prev => ({
      ...prev,
      [groupName]: !prev[groupName]
    }));
  };

  const handleAdminLogout = async () => {
    try {
      dispatch(clearAdminUser());
      if (typeof window !== "undefined" && window.Clerk) {
        await window.Clerk.signOut({ redirectUrl: '/auth/login' });
      } else {
        router.push('/auth/login');
      }
      setAlert({ type: "success", message: "You have logged out successfully!" });
    } catch (error) {
      setAlert({ type: "error", message: error || "Failed to log out." });
      console.error("Logout Error:", error);
    }
  };

  const menuGroups = [
    {
      title: "Overview",
      items: [
        { id: 1, href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
      ]
    },
    {
      title: "Marketplace",
      items: [
        { id: 2, href: "/customers", icon: Users, label: "Customers" },
        { id: 3, href: "/vendors", icon: Store, label: "Vendors" },
        { id: 15, href: "/subscriptions", icon: Crown, label: "Subscriptions" },
        { id: 20, href: "/jobs", icon: Briefcase, label: "Job Board" },
        { id: 22, href: "/services", icon: Briefcase, label: "Campus Services" },
      ]
    },
    {
      title: "Catalog",
      items: [
        { id: 5, href: "/products", icon: Package, label: "Products" },
        { id: 6, href: "/categories", icon: Layers, label: "Categories" },
        { id: 7, href: "/subcategories", icon: PackageSearch, label: "Subcategories" },
        { id: 8, href: "/sub-subcategories", icon: Box, label: "Sub-subcategories" },
      ]
    },
    {
      title: "Operations",
      items: [
        { id: 4, href: "/orders", icon: ShoppingBag, label: "Orders" },

        { id: 18, href: "/disputes", icon: Scale, label: "Disputes" },
        { id: 19, href: "/reviews", icon: Star, label: "Reviews" },
        { id: 21, href: "/delivery-personnel", icon: Truck, label: "Delivery Staff" },
      ]
    },
    {
      title: "Finance & Marketing",
      items: [
        { id: 10, href: "/sales", icon: CircleDollarSign, BarChart, label: "Sales" },
        { id: 23, href: "/analytics", icon: CircleDollarSign, BarChart, label: "Analytics" },
        { id: 9, href: "/coupons", icon: Ticket, label: "Promotions" },
        { id: 13, href: "/bank", icon: Landmark, label: "Bank" },
      ]
    },
    {
      title: "System",
      items: [
        { id: 12, href: "/inbox", icon: MessageSquare, label: "Inbox" },
        { id: 16, href: "/reports", icon: Flag, label: "User Reports" },
        { id: 14, href: "/settings", icon: Settings, label: "Settings" },
      ]
    }
  ];

  return (
    <aside 
      className={`flex flex-col bg-card overflow-y-auto select-none ${
        isMobile 
          ? "w-full h-full border-none" // When in mobile drawer: take 100% width/height and NEVER hide!
          : "hidden md:flex w-48 md:w-56 lg:w-64 h-screen border-r border-border" // Desktop: fixed width & hide on mobile
      }`}
    >
      <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />
      {/* ── Brand Area ── */}
      <div className={`sticky top-0 bg-card/95 backdrop-blur z-10 border-b border-border ${isMobile ? "p-3 sm:p-4" : "p-2 md:p-2.5 lg:p-3"}`}>
        <div className="flex items-center gap-2 md:gap-2.5">
          <div className={`rounded bg-primary flex items-center justify-center text-primary-foreground font-bold shadow ${isMobile ? "w-7 h-7 text-xs" : "w-5 h-5 md:w-6 md:h-6 lg:w-7 lg:h-7 text-[8px] md:text-[10px] lg:text-xs"}`}>
            AS
          </div>
          <div>
            <h3 className={`font-semibold text-foreground tracking-tight leading-none ${isMobile ? "text-sm sm:text-base" : "text-[9px] md:text-sm lg:text-base"}`}>
              AbuadSupply
            </h3>
            <p className={`text-muted-foreground leading-none mt-0.5 ${isMobile ? "text-xs" : "text-[7px] md:text-[10px] lg:text-xs"}`}>
              Admin
            </p>
          </div>
        </div>
      </div>

      {/* ── Navigation ── */}
      <div className={`flex-1 overflow-y-auto ${isMobile ? "px-3 py-3 space-y-3" : "px-1.5 md:px-2.5 lg:px-3 py-2 md:py-3 lg:py-4"}`}>
        {menuGroups.map((group) => (
          <div key={group.title} className={isMobile ? "mb-3" : "mb-2 md:mb-2.5 lg:mb-3"}>
            <button
              onClick={() => toggleGroup(group.title)}
              className={`w-full flex items-center justify-between font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors ${
                isMobile ? "px-2 py-1.5 text-xs" : "px-1 md:px-2 py-0.5 md:py-1 text-[8px] md:text-[10px] lg:text-xs"
              }`}
            >
              <span>{group.title}</span>
              {collapsedGroups[group.title] ? (
                <ChevronRight size={isMobile ? 14 : 10} className={isMobile ? "w-3.5 h-3.5" : "md:w-3.5 md:h-3.5 lg:w-4 lg:h-4"} />
              ) : (
                <ChevronDown size={isMobile ? 14 : 10} className={isMobile ? "w-3.5 h-3.5" : "md:w-3.5 md:h-3.5 lg:w-4 lg:h-4"} />
              )}
            </button>
            
            {!collapsedGroups[group.title] && (
              <div className={isMobile ? "mt-1 space-y-1" : "mt-0.5 md:mt-1 lg:mt-1.5 space-y-0.5 md:space-y-1 lg:space-y-1.5"}>
                {group.items.map((item) => (
                  <NavItem 
                    key={item.id} 
                    item={item} 
                    isActive={active === item.id} 
                    isMobile={isMobile} 
                  />
                ))}
              </div>
            )}
          </div>
        ))}

        {/* ── Superadmin-only navigation group (invisible to role: "admin") ── */}
        {isSuperAdmin && (
          <div className={isMobile ? "mb-3" : "mb-2 md:mb-2.5 lg:mb-3"}>
            <button
              onClick={() => setCollapsedGroups(prev => ({ ...prev, Superadmin: !prev.Superadmin }))}
              className={`w-full flex items-center justify-between font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors ${
                isMobile ? "px-2 py-1.5 text-xs" : "px-1 md:px-2 py-0.5 md:py-1 text-[8px] md:text-[10px] lg:text-xs"
              }`}
            >
              <span>Superadmin</span>
              {collapsedGroups.Superadmin ? (
                <ChevronRight size={isMobile ? 14 : 10} className={isMobile ? "w-3.5 h-3.5" : "md:w-3.5 md:h-3.5 lg:w-4 lg:h-4"} />
              ) : (
                <ChevronDown size={isMobile ? 14 : 10} className={isMobile ? "w-3.5 h-3.5" : "md:w-3.5 md:h-3.5 lg:w-4 lg:h-4"} />
              )}
            </button>
            {!collapsedGroups.Superadmin && (
              <div className={isMobile ? "mt-1 space-y-1" : "mt-0.5 md:mt-1 lg:mt-1.5 space-y-0.5 md:space-y-1 lg:space-y-1.5"}>
                <NavItem
                  item={{ id: 30, href: "/manage-admins", icon: UserCog, label: "Manage Admins" }}
                  isActive={active === 30}
                  isMobile={isMobile}
                />
                <NavItem
                  item={{ id: 31, href: "/platform-banking", icon: Building2, label: "Platform Banking" }}
                  isActive={active === 31}
                  isMobile={isMobile}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Logout ── */}
      <div className={`border-t border-border mt-auto ${isMobile ? "p-3 sm:p-4" : "p-1.5 md:p-2.5 lg:p-3"}`}>
        <button
          onClick={handleAdminLogout}
          className={`w-full flex items-center rounded font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors group ${
            isMobile ? "gap-2.5 px-3 py-2.5 text-xs sm:text-sm" : "gap-1.5 md:gap-2 lg:gap-2.5 px-1.5 md:px-2.5 lg:px-3 py-1 md:py-1.5 lg:py-2 text-[9px] md:text-xs lg:text-sm"
          }`}
        >
          <LogOut size={isMobile ? 16 : 12} className={`group-hover:text-destructive transition-colors shrink-0 ${isMobile ? "w-4 h-4" : "md:w-4 md:h-4 lg:w-4.5 lg:h-4.5"}`} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default DashboardSideBar;