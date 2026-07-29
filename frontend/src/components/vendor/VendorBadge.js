import React from 'react';
import { BadgeCheck, Crown } from 'lucide-react';

const TIER_MAP = {
  free: { label: null, style: null, icon: null },
  starter: {
    label: "Starter Vendor",
    style: "bg-gray-50 text-gray-700 border-gray-200",
    icon: null
  },
  growth: {
    label: "Growth Vendor",
    style: "bg-gray-50 text-gray-700 border-gray-200",
    icon: null
  },
  business: {
    label: "Verified Business",
    style: "bg-blue-50 text-blue-700 border-blue-200 font-medium",
    icon: BadgeCheck
  },
  premium: {
    label: "Elite Vendor",
    style: "bg-gradient-to-r from-amber-100 to-yellow-50 text-amber-700 border-yellow-300 font-semibold",
    icon: Crown
  }
};

const VendorBadge = ({ vendor, className = "" }) => {
  if (!vendor || typeof vendor !== 'object') return null;

  // The backend might also return isSystemVendor for official stores like 'abuad_supply'
  // If we want a special badge for those, we could handle it here. 
  // For now, we rely on the subscription tier.
  
  const isActive = vendor.subscription?.status === 'active';
  const rawPlan = vendor.subscription?.plan?.toLowerCase() || 'free';
  const plan = isActive ? rawPlan : 'free';

  const tier = TIER_MAP[plan] || TIER_MAP.free;

  if (!tier.label) return null;

  const Icon = tier.icon;

  return (
    <span 
      className={`shrink-0 flex items-center gap-1 px-1.5 py-[2px] rounded-full text-[8px] sm:text-[9px] border leading-none max-w-fit ${tier.style} ${className}`}
      title={tier.label}
    >
      {Icon && <Icon className="w-2.5 h-2.5 shrink-0" />}
      <span className="truncate">{tier.label}</span>
    </span>
  );
};

export default VendorBadge;
