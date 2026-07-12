import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, Typography, Box, Grid, Card, CardContent,
  CardActionArea, CircularProgress, Chip, Divider
} from '@mui/material';
import axios from 'axios';
import { toast } from 'react-toastify';
import { useSelector } from 'react-redux';

const ProductBoostModal = ({ open, onClose, product, onBoostSuccess }) => {
  const { vendorToken, vendor } = useSelector((state) => state.vendor);
  const [boostTiers, setBoostTiers] = useState(null);
  const [selectedTier, setSelectedTier] = useState('basic');
  const [loading, setLoading] = useState(false);
  const [fetchingTiers, setFetchingTiers] = useState(false);

  useEffect(() => {
    const fetchTiers = async () => {
      try {
        setFetchingTiers(true);
        const { data } = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/settings/public`);
        if (data.settings?.boostTiers) {
          setBoostTiers(data.settings.boostTiers);
        }
      } catch (err) {
        toast.error('Failed to load boost tiers');
      } finally {
        setFetchingTiers(false);
      }
    };
    if (open) fetchTiers();
  }, [open]);

  const handlePaystackPayment = async () => {
    try {
      setLoading(true);
      const config = { headers: { Authorization: `Bearer ${vendorToken}` } };
      const { data } = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/api/boosts/initiate`,
        { productId: product._id, tier: selectedTier },
        config
      );
      if (data.authorizationUrl) {
        window.location.href = data.authorizationUrl; // Redirect to Paystack
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to initiate payment');
      setLoading(false);
    }
  };

  const handleCreditPayment = async () => {
    try {
      setLoading(true);
      const config = { headers: { Authorization: `Bearer ${vendorToken}` } };
      await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/api/boosts/credit`,
        { productId: product._id },
        config
      );
      toast.success('Boost activated successfully using Promo Credit!');
      onBoostSuccess();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to use promo credit');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={!loading ? onClose : null} maxWidth="md" fullWidth>
      <DialogTitle>Boost Product: {product?.name}</DialogTitle>
      <DialogContent>
        {fetchingTiers ? (
          <Box display="flex" justifyContent="center" p={4}><CircularProgress /></Box>
        ) : !boostTiers ? (
          <Typography color="error">Boost tiers configuration not found.</Typography>
        ) : (
          <Box>
            <Typography variant="body1" mb={3}>
              Choose a boost tier to increase your product&apos;s ranking and get more sales.
            </Typography>
            <Grid container spacing={2}>
              {Object.entries(boostTiers).map(([key, tier]) => (
                <Grid item xs={12} sm={4} key={key}>
                  <Card 
                    sx={{ 
                      border: selectedTier === key ? '2px solid #1976d2' : '1px solid #e0e0e0',
                      bgcolor: selectedTier === key ? '#f5f9ff' : '#fff'
                    }}
                  >
                    <CardActionArea onClick={() => setSelectedTier(key)} sx={{ height: '100%' }}>
                      <CardContent>
                        <Typography variant="h6" align="center" textTransform="capitalize" gutterBottom>
                          {key}
                        </Typography>
                        <Box display="flex" justifyContent="center" mb={2}>
                          <Chip label={tier.label} color="primary" size="small" />
                        </Box>
                        <Typography variant="h5" align="center" fontWeight="bold" color="primary" gutterBottom>
                          ₦{tier.price.toLocaleString()}
                        </Typography>
                        <Typography variant="body2" align="center" color="text.secondary">
                          Duration: {tier.durationDays} Days
                        </Typography>
                      </CardContent>
                    </CardActionArea>
                  </Card>
                </Grid>
              ))}
            </Grid>

            <Divider sx={{ my: 4 }} />
            
            <Typography variant="h6" gutterBottom>Payment Method</Typography>
            <Box display="flex" gap={2} alignItems="center">
              <Button 
                variant="contained" 
                color="success" 
                size="large"
                onClick={handlePaystackPayment}
                disabled={loading}
              >
                {loading ? <CircularProgress size={24} /> : `Pay ₦${boostTiers[selectedTier].price.toLocaleString()} with Paystack`}
              </Button>

              <Typography variant="body2" color="text.secondary">OR</Typography>

              <Box>
                <Button 
                  variant="outlined" 
                  color="primary" 
                  size="large"
                  onClick={handleCreditPayment}
                  disabled={loading || selectedTier !== 'basic' || (vendor?.promoCredits || 0) < 1}
                >
                  Use Promo Credit ({(vendor?.promoCredits || 0)} available)
                </Button>
                {selectedTier !== 'basic' && (
                  <Typography variant="caption" display="block" color="error" mt={1}>
                    Promo credits can only be used for the Basic tier.
                  </Typography>
                )}
              </Box>
            </Box>
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>Cancel</Button>
      </DialogActions>
    </Dialog>
  );
};

export default ProductBoostModal;
