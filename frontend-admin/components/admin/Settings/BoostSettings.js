import React, { useEffect, useState } from "react";
import {
  Box,
  TextField,
  Button,
  Typography,
  CircularProgress,
  Paper,
  Grid,
  Divider,
} from "@mui/material";
import { useDispatch, useSelector } from "react-redux";
import { fetchSiteSettings, updateSiteSettings } from "@/redux/siteSettingsSlice";
import { toast } from "react-toastify";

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
    return <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: 300 }}><CircularProgress /></Box>;
  }

  return (
    <Paper elevation={0} sx={{ p: { xs: 2, sm: 3, md: 4 }, borderRadius: 3, border: "1px solid", borderColor: "grey.100" }}>
      <Typography variant="h6" fontWeight="bold" gutterBottom>Product Boost Tiers</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Configure the pricing, duration, and ranking bonus for vendor product boosts.
      </Typography>

      <Divider sx={{ mb: 3 }} />

      {['basic', 'standard', 'premium'].map(tier => (
        <Box key={tier} sx={{ mb: 4 }}>
          <Typography variant="subtitle1" fontWeight="bold" sx={{ textTransform: 'capitalize', mb: 2 }}>{tier} Tier</Typography>
          <Grid container spacing={3}>
            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth label="Price (₦)" type="number"
                value={boostTiers[tier].price}
                onChange={(e) => handleChange(tier, 'price', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth label="Duration (Days)" type="number"
                value={boostTiers[tier].durationDays}
                onChange={(e) => handleChange(tier, 'durationDays', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth label="Ranking Bonus Score" type="number"
                value={boostTiers[tier].rankingBonus}
                onChange={(e) => handleChange(tier, 'rankingBonus', e.target.value)}
                helperText="Added to organic ranking score"
              />
            </Grid>
            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth label="Public Label/Badge"
                value={boostTiers[tier].label}
                onChange={(e) => handleChange(tier, 'label', e.target.value)}
              />
            </Grid>
          </Grid>
        </Box>
      ))}

      <Box sx={{ mt: 4, display: "flex", justifyContent: "flex-end" }}>
        <Button variant="contained" color="primary" onClick={handleUpdate} disabled={saving} size="large">
          {saving ? <CircularProgress size={24} color="inherit" /> : "Save Boost Settings"}
        </Button>
      </Box>
    </Paper>
  );
};

export default BoostSettings;
