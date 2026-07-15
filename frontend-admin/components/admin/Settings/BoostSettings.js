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
      [tier]: { ...prev[tier], [field]: field === 'label' ? value : Number(value) }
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
      <div className="flex justify-center items-center h-40">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-1 sm:p-1.5 rounded-lg border border-gray-100 bg-white shadow-sm">
      <h2 className="text-[9px] sm:text-xs font-bold mb-0.5">Product Boost Tiers</h2>
      <p className="text-[7px] sm:text-[8px] text-gray-400 mb-1">Config for vendor product boosts</p>

      <hr className="mb-1.5 border-gray-100" />

      {['basic', 'standard', 'premium'].map(tier => (
        <div key={tier} className="mb-2">
          <h3 className="text-[8px] sm:text-[9px] font-semibold capitalize mb-0.5">{tier}</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-0.5">
            <div className="space-y-0.5">
              <Label htmlFor={`${tier}-price`} className="text-[6px] sm:text-[7px]">Price (₦)</Label>
              <Input
                id={`${tier}-price`}
                type="number"
                value={boostTiers[tier].price}
                onChange={(e) => handleChange(tier, 'price', e.target.value)}
                className="h-6 text-[8px] px-1 rounded"
              />
            </div>
            <div className="space-y-0.5">
              <Label htmlFor={`${tier}-duration`} className="text-[6px] sm:text-[7px]">Days</Label>
              <Input
                id={`${tier}-duration`}
                type="number"
                value={boostTiers[tier].durationDays}
                onChange={(e) => handleChange(tier, 'durationDays', e.target.value)}
                className="h-6 text-[8px] px-1 rounded"
              />
            </div>
            <div className="space-y-0.5">
              <Label htmlFor={`${tier}-rankingBonus`} className="text-[6px] sm:text-[7px]">Bonus</Label>
              <Input
                id={`${tier}-rankingBonus`}
                type="number"
                value={boostTiers[tier].rankingBonus}
                onChange={(e) => handleChange(tier, 'rankingBonus', e.target.value)}
                className="h-6 text-[8px] px-1 rounded"
              />
              <p className="text-[5px] text-gray-400 hidden sm:block">Added to ranking</p>
            </div>
            <div className="space-y-0.5">
              <Label htmlFor={`${tier}-label`} className="text-[6px] sm:text-[7px]">Badge</Label>
              <Input
                id={`${tier}-label`}
                type="text"
                value={boostTiers[tier].label}
                onChange={(e) => handleChange(tier, 'label', e.target.value)}
                className="h-6 text-[8px] px-1 rounded"
              />
            </div>
          </div>
        </div>
      ))}

      <div className="flex justify-end pt-1">
        <Button onClick={handleUpdate} disabled={saving} size="sm" className="h-6 text-[8px] px-2 rounded">
          {saving ? (
            <>
              <Loader2 className="mr-0.5 h-3 w-3 animate-spin" />
              Saving...
            </>
          ) : (
            "Save"
          )}
        </Button>
      </div>
    </div>
  );
};

export default BoostSettings;