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
        window.location.href = data.authorizationUrl;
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
      <DialogContent className="max-w-md md:max-w-lg p-2">
        <DialogHeader>
          <DialogTitle className="text-xs font-bold truncate">
            Boost: {product?.name}
          </DialogTitle>
        </DialogHeader>
        
        {fetchingTiers ? (
          <div className="flex justify-center p-4">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        ) : !boostTiers ? (
          <p className="text-[10px] text-red-500">Boost tiers not found.</p>
        ) : (
          <div>
            <p className="mb-2 text-[9px] text-gray-600">
              Choose a tier to increase your product&apos;s ranking.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              {Object.entries(boostTiers).map(([key, tier]) => (
                <Card 
                  key={key}
                  className={`cursor-pointer transition-all h-full ${selectedTier === key ? 'border-2 border-blue-600 bg-blue-50/50' : 'border border-gray-200 bg-white hover:border-gray-300'}`}
                  onClick={() => setSelectedTier(key)}
                >
                  <CardContent className="p-2 flex flex-col items-center text-center h-full">
                    <h3 className="text-[10px] font-semibold capitalize mb-0.5">{key}</h3>
                    <Badge className="bg-blue-600 hover:bg-blue-700 text-white text-[8px] px-1.5 py-0.5">
                      {tier.label}
                    </Badge>
                    <p className="text-xs font-bold text-blue-600 mt-1">
                      ₦{tier.price.toLocaleString()}
                    </p>
                    <p className="text-[8px] text-gray-400">
                      {tier.durationDays}d
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <hr className="my-2 border-gray-200" />
            
            <h4 className="text-[9px] font-semibold mb-1">Payment Method</h4>
            <div className="flex flex-col sm:flex-row gap-1.5 items-center">
              <Button 
                size="sm"
                className="w-full sm:w-auto h-6 text-[8px] px-2 bg-green-600 hover:bg-green-700 text-white"
                onClick={handlePaystackPayment}
                disabled={loading}
              >
                {loading ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : `Pay ₦${boostTiers[selectedTier].price.toLocaleString()}`}
              </Button>

              <span className="text-[8px] text-gray-400 font-medium">OR</span>

              <div className="w-full sm:w-auto">
                <Button 
                  variant="outline"
                  size="sm"
                  className="w-full h-6 text-[8px] px-2"
                  onClick={handleCreditPayment}
                  disabled={loading || selectedTier !== 'basic' || (vendor?.promoCredits || 0) < 1}
                >
                  Use Promo Credit ({vendor?.promoCredits || 0})
                </Button>
                {selectedTier !== 'basic' && (
                  <span className="block text-[7px] text-red-400 mt-0.5 text-center sm:text-left">
                    Credits only for Basic tier.
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
        <DialogFooter className="mt-1">
          <Button variant="ghost" size="sm" className="h-5 text-[8px] px-2" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ProductBoostModal;