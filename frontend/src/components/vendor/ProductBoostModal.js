import React, { useState, useEffect } from 'react';
import axiosInstance from '@/utils/axiosInstance';
import { toast } from 'react-toastify';
import { useSelector } from 'react-redux';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2 } from 'lucide-react';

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
        const { data } = await axiosInstance.get(`/api/settings/public`);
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
      const { data } = await axiosInstance.post(
        `/api/boosts/initiate`,
        { productId: product._id, tier: selectedTier }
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
      await axiosInstance.post(
        `/api/boosts/credit`,
        { productId: product._id }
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
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen && !loading) onClose(); }}>
      <DialogContent className="sm:max-w-[900px]">
        <DialogHeader>
          <DialogTitle>Boost Product: {product?.name}</DialogTitle>
        </DialogHeader>
        
        {fetchingTiers ? (
          <div className="flex justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : !boostTiers ? (
          <p className="text-red-500">Boost tiers configuration not found.</p>
        ) : (
          <div>
            <p className="mb-6 text-gray-700 text-base">
              Choose a boost tier to increase your product&apos;s ranking and get more sales.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {Object.entries(boostTiers).map(([key, tier]) => (
                <Card 
                  key={key}
                  className={`cursor-pointer transition-all h-full ${selectedTier === key ? 'border-2 border-blue-600 bg-blue-50/50' : 'border border-gray-200 bg-white hover:border-gray-300'}`}
                  onClick={() => setSelectedTier(key)}
                >
                  <CardContent className="p-6 flex flex-col items-center text-center h-full">
                    <h3 className="text-xl font-semibold capitalize mb-3">{key}</h3>
                    <div className="mb-4">
                      <Badge className="bg-blue-600 hover:bg-blue-700 text-white">
                        {tier.label}
                      </Badge>
                    </div>
                    <p className="text-2xl font-bold text-blue-600 mb-2">
                      ₦{tier.price.toLocaleString()}
                    </p>
                    <p className="text-sm text-gray-500">
                      Duration: {tier.durationDays} Days
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <hr className="my-8 border-gray-200" />
            
            <h4 className="text-lg font-semibold mb-4">Payment Method</h4>
            <div className="flex flex-col sm:flex-row gap-4 items-center">
              <Button 
                size="lg"
                className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white"
                onClick={handlePaystackPayment}
                disabled={loading}
              >
                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : `Pay ₦${boostTiers[selectedTier].price.toLocaleString()} with Paystack`}
              </Button>

              <span className="text-sm text-gray-500 font-medium">OR</span>

              <div className="w-full sm:w-auto">
                <Button 
                  variant="outline"
                  size="lg"
                  className="w-full"
                  onClick={handleCreditPayment}
                  disabled={loading || selectedTier !== 'basic' || (vendor?.promoCredits || 0) < 1}
                >
                  Use Promo Credit ({(vendor?.promoCredits || 0)} available)
                </Button>
                {selectedTier !== 'basic' && (
                  <span className="block text-xs text-red-500 mt-2 text-center sm:text-left">
                    Promo credits can only be used for the Basic tier.
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
        <DialogFooter className="mt-2">
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ProductBoostModal;
