import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { logoutAdmin } from "@/redux/adminSlice";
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
  CircleDollarSign,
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
  Truck
} from "lucide-react";

const NavGroup = ({ title, children }) => (
  <div className="mb-6">
    <h4 className="px-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
      {title}
    </h4>
    <div className="space-y-1">{children}</div>
  </div>
);

const NavItem = ({ item, isActive }) => {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className={`
        flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all duration-200 group text-sm font-medium
        ${isActive
          ? "bg-primary/10 text-primary"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
        }
      `}
    >
      <Icon
        size={18}
        className={`transition-colors ${isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"}`}
      />
      <span>{item.label}</span>
    </Link>
  );
};

const DashboardSideBar = ({ active }) => {
  const router = useRouter();
  const dispatch = useDispatch();
  const [collapsedGroups, setCollapsedGroups] = useState({});

  const toggleGroup = (groupName) => {
    setCollapsedGroups(prev => ({
      ...prev,
      [groupName]: !prev[groupName]
    }));
  };

  const handleAdminLogout = async () => {
    try {
      await dispatch(logoutAdmin()).unwrap();
      toast.success("You have logged out successfully!");
      router.push("/auth/login");
    } catch (error) {
      toast.error(error || "Failed to log out.");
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
        { id: 11, href: "/refunds", icon: Undo2, label: "Refunds" },
        { id: 17, href: "/returns", icon: RefreshCcw, label: "Returns" },
        { id: 18, href: "/disputes", icon: Scale, label: "Disputes" },
        { id: 19, href: "/reviews", icon: Star, label: "Reviews" },
        { id: 21, href: "/delivery-personnel", icon: Truck, label: "Delivery Staff" },
      ]
    },
    {
      title: "Finance & Marketing",
      items: [
        { id: 10, href: "/sales", icon: CircleDollarSign, label: "Sales" },
        { id: 9, href: "/coupons", icon: Ticket, label: "Coupons" },
        { id: 13, href: "/bank", icon: Landmark, label: "Bank" },
      ]
    },
    {
      title: "System",
      items: [
        { id: 12, href: "/inbox", icon: MessageSquare, label: "Inbox" },
        { id: 16, href: "/reports", icon: Flag, label: "Reports" },
        { id: 14, href: "/settings", icon: Settings, label: "Settings" },
      ]
    }
  ];

  return (
    <aside className="hidden md:flex flex-col w-64 h-screen bg-card border-r border-border overflow-y-auto">
      <div className="p-6 sticky top-0 bg-card/95 backdrop-blur z-10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-primary-foreground font-bold shadow">
            AS
          </div>
          <div>
            <h3 className="font-semibold text-foreground text-sm tracking-tight">AbuadSupply</h3>
            <p className="text-xs text-muted-foreground">Admin Portal</p>
          </div>
        </div>
      </div>

      <div className="flex-1 px-3 py-2">
        {menuGroups.map((group) => (
          <div key={group.title} className="mb-6">
            <button 
              onClick={() => toggleGroup(group.title)}
              className="w-full flex items-center justify-between px-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 hover:text-foreground transition-colors"
            >
              {group.title}
              {collapsedGroups[group.title] ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
            </button>
            {!collapsedGroups[group.title] && (
              <div className="space-y-1">
                {group.items.map((item) => (
                  <NavItem key={item.id} item={item} isActive={active === item.id} />
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="p-4 border-t border-border mt-auto">
        <button
          onClick={handleAdminLogout}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors group"
        >
          <LogOut size={18} className="group-hover:text-destructive transition-colors" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default DashboardSideBar;
