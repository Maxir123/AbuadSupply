import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchSiteSettings, updateSiteSettings } from "@/redux/siteSettingsSlice";
import InlineAlert from "@/components/common/InlineAlert";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { koboToNaira, nairaToKobo } from "@/utils/format";

const BoostSettings = () => {
  const dispatch = useDispatch();
  const { siteSettings, isLoading, successMessage, error } = useSelector((state) => state.settings);
  
  const [boostTiers, setBoostTiers] = useState({
    basic: { price: 1000, durationDays: 7, rankingBonus: 25000, label: "Boosted" },
    standard: { price: 1800, durationDays: 14, rankingBonus: 50000, label: "Popular" },
    premium: { price: 3500, durationDays: 30, rankingBonus: 100000, label: "Featured" }
  });
  
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    dispatch(fetchSiteSettings());
  }, [dispatch]);

  useEffect(() => {
    if (siteSettings && siteSettings.boostTiers) {
      const converted = {};
      Object.entries(siteSettings.boostTiers).forEach(([key, tier]) => {
        converted[key] = { ...tier, price: koboToNaira(tier?.price || 0) };
      });
      setBoostTiers(converted);
    }
  }, [siteSettings]);

  useEffect(() => {
    if (successMessage) setAlert({ type: "success", message: successMessage });
    if (error) setAlert({ type: "error", message: error });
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
      const koboTiers = {};
      Object.entries(boostTiers).forEach(([key, tier]) => {
        koboTiers[key] = { ...tier, price: nairaToKobo(tier?.price || 0) };
      });
      await dispatch(updateSiteSettings({ boostTiers: koboTiers })).unwrap();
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
        <Loader2 className="h-5 w-5 sm:h-6 sm:w-6 md:h-8 md:w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-1 sm:p-1.5 md:p-3 lg:p-4 rounded-lg border border-gray-100 bg-white shadow-sm">
      <h2 className="text-[9px] sm:text-xs md:text-sm font-bold mb-0.5 sm:mb-1 md:mb-1.5">Product Boost Tiers</h2>
      <p className="text-[7px] sm:text-[8px] md:text-xs text-gray-400 mb-1 sm:mb-1.5 md:mb-2">Config for vendor product boosts</p>
      
      <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />

      <hr className="mb-1.5 sm:mb-2 md:mb-3 border-gray-100" />

      {['basic', 'standard', 'premium'].map((tier, idx) => (
        <div key={tier} className={`${idx < 2 ? 'mb-2 sm:mb-3 md:mb-4' : ''}`}>
          <h3 className="text-[8px] sm:text-[9px] md:text-sm font-semibold capitalize mb-0.5 sm:mb-1 md:mb-1.5">{tier}</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-0.5 sm:gap-1 md:gap-2">
            <div className="space-y-0.5 sm:space-y-1">
              <Label htmlFor={`${tier}-price`} className="text-[6px] sm:text-[7px] md:text-xs">Price (₦)</Label>
              <Input
                id={`${tier}-price`}
                type="number"
                value={boostTiers[tier].price}
                onChange={(e) => handleChange(tier, 'price', e.target.value)}
                className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs px-1 sm:px-1.5 rounded"
              />
            </div>
            <div className="space-y-0.5 sm:space-y-1">
              <Label htmlFor={`${tier}-duration`} className="text-[6px] sm:text-[7px] md:text-xs">Days</Label>
              <Input
                id={`${tier}-duration`}
                type="number"
                value={boostTiers[tier].durationDays}
                onChange={(e) => handleChange(tier, 'durationDays', e.target.value)}
                className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs px-1 sm:px-1.5 rounded"
              />
            </div>
            <div className="space-y-0.5 sm:space-y-1">
              <Label htmlFor={`${tier}-rankingBonus`} className="text-[6px] sm:text-[7px] md:text-xs">Bonus</Label>
              <Input
                id={`${tier}-rankingBonus`}
                type="number"
                value={boostTiers[tier].rankingBonus}
                onChange={(e) => handleChange(tier, 'rankingBonus', e.target.value)}
                className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs px-1 sm:px-1.5 rounded"
              />
              <p className="text-[5px] sm:text-[6px] md:text-[7px] text-gray-400 hidden sm:block">Added to ranking</p>
            </div>
            <div className="space-y-0.5 sm:space-y-1">
              <Label htmlFor={`${tier}-label`} className="text-[6px] sm:text-[7px] md:text-xs">Badge</Label>
              <Input
                id={`${tier}-label`}
                type="text"
                value={boostTiers[tier].label}
                onChange={(e) => handleChange(tier, 'label', e.target.value)}
                className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs px-1 sm:px-1.5 rounded"
              />
            </div>
          </div>
        </div>
      ))}

      <div className="flex justify-end pt-1 sm:pt-1.5 md:pt-2">
        <Button onClick={handleUpdate} disabled={saving} size="sm" className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs px-2 sm:px-3 rounded">
          {saving ? (
            <>
              <Loader2 className="mr-0.5 sm:mr-1 h-3 w-3 sm:h-3.5 sm:w-3.5 animate-spin" />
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