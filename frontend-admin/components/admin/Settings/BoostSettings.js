import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchSiteSettings, updateSiteSettings } from "@/redux/siteSettingsSlice";
import { toast } from "react-toastify";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const BoostSettings = () => {
  const dispatch = useDispatch();
  const { siteSettings, isLoading, successMessage, error } = useSelector((state) => state.settings);
  
  const [boostTiers, setBoostTiers] = useState({
    basic: { price: 1000, durationDays: 7, rankingBonus: 25000, label: "Boosted" },
    standard: { price: 1800, durationDays: 14, rankingBonus: 50000, label: "Popular" },
    premium: { price: 3500, durationDays: 30, rankingBonus: 100000, label: "Featured" }
  });
  
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    dispatch(fetchSiteSettings());
  }, [dispatch]);

  useEffect(() => {
    if (siteSettings && siteSettings.boostTiers) {
      setBoostTiers(siteSettings.boostTiers);
    }
  }, [siteSettings]);

  useEffect(() => {
    if (successMessage) toast.success(successMessage);
    if (error) toast.error(error);
  }, [successMessage, error]);

  const handleChange = (tier, field, value) => {
    setBoostTiers(prev => ({
      ...prev,
      [tier]: {
        ...prev[tier],
        [field]: field === 'label' ? value : Number(value)
      }
    }));
  };

  const handleUpdate = async () => {
    setSaving(true);
    try {
      await dispatch(updateSiteSettings({ boostTiers })).unwrap();
      dispatch(fetchSiteSettings());
    } catch (err) {
      // toast handled in slice
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[300px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 rounded-xl border border-gray-100 bg-white shadow-sm">
      <h2 className="text-xl font-bold mb-2">Product Boost Tiers</h2>
      <p className="text-sm text-gray-500 mb-6">
        Configure the pricing, duration, and ranking bonus for vendor product boosts.
      </p>

      <hr className="mb-6 border-gray-200" />

      {['basic', 'standard', 'premium'].map(tier => (
        <div key={tier} className="mb-8">
          <h3 className="text-lg font-bold capitalize mb-4">{tier} Tier</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            <div className="space-y-2">
              <Label htmlFor={`${tier}-price`}>Price (₦)</Label>
              <Input
                id={`${tier}-price`}
                type="number"
                value={boostTiers[tier].price}
                onChange={(e) => handleChange(tier, 'price', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${tier}-duration`}>Duration (Days)</Label>
              <Input
                id={`${tier}-duration`}
                type="number"
                value={boostTiers[tier].durationDays}
                onChange={(e) => handleChange(tier, 'durationDays', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${tier}-rankingBonus`}>Ranking Bonus Score</Label>
              <Input
                id={`${tier}-rankingBonus`}
                type="number"
                value={boostTiers[tier].rankingBonus}
                onChange={(e) => handleChange(tier, 'rankingBonus', e.target.value)}
              />
              <p className="text-xs text-gray-500">Added to organic ranking score</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${tier}-label`}>Public Label/Badge</Label>
              <Input
                id={`${tier}-label`}
                type="text"
                value={boostTiers[tier].label}
                onChange={(e) => handleChange(tier, 'label', e.target.value)}
              />
            </div>
          </div>
        </div>
      ))}

      <div className="mt-8 flex justify-end">
        <Button onClick={handleUpdate} disabled={saving} size="lg">
          {saving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Boost Settings"
          )}
        </Button>
      </div>
    </div>
  );
};

export default BoostSettings;
