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
  const { vendorInfo: vendor } = useSelector((state) => state.vendors);
  const [boostTiers, setBoostTiers] = useState(null);
  const [selectedTier, setSelectedTier] = useState('basic');
  const [loading, setLoading] = useState(false);
  const [fetchingTiers, setFetchingTiers] = useState(false);

  useEffect(() => {
    const fetchTiers = async () => {
      try {
        setFetchingTiers(true);
        const { data } = await axiosInstance.get(`/api/settings/public`);
        if (data?.boostTiers) {
          setBoostTiers(data.boostTiers);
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
      const productId = product._id || product.id;
      const { data } = await axiosInstance.post(
        `/api/boosts/initiate`,
        { productId, tier: selectedTier }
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
      const productId = product._id || product.id;
      await axiosInstance.post(
        `/api/boosts/credit`,
        { productId }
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
      <DialogContent className="max-w-sm sm:max-w-md md:max-w-lg lg:max-w-2xl xl:max-w-3xl p-2 sm:p-3 md:p-4 lg:p-6 xl:p-8">
        <DialogHeader>
          <DialogTitle className="text-[10px] sm:text-xs md:text-sm lg:text-base xl:text-lg font-bold truncate">
            Boost: {product?.name}
          </DialogTitle>
        </DialogHeader>

        {fetchingTiers ? (
          <div className="flex justify-center p-3 sm:p-4 md:p-6 lg:p-8">
            <Loader2 className="h-5 w-5 sm:h-6 sm:w-6 md:h-7 md:w-7 lg:h-8 lg:w-8 animate-spin text-primary" />
          </div>
        ) : !boostTiers ? (
          <p className="text-[10px] sm:text-xs md:text-sm lg:text-base text-red-500">Boost tiers not found.</p>
        ) : (
          <div>
            <p className="mb-2 sm:mb-3 md:mb-4 lg:mb-5 text-[9px] sm:text-xs md:text-sm lg:text-base text-gray-600">
              Choose a tier to increase your product&apos;s ranking.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 sm:gap-2 md:gap-3 lg:gap-4">
              {Object.entries(boostTiers).map(([key, tier]) => (
                <Card
                  key={key}
                  className={`cursor-pointer transition-all h-full ${
                    selectedTier === key
                      ? 'border-2 border-blue-600 bg-blue-50/50'
                      : 'border border-gray-200 bg-white hover:border-gray-300'
                  }`}
                  onClick={() => setSelectedTier(key)}
                >
                  <CardContent className="p-2 sm:p-3 md:p-4 lg:p-5 xl:p-6 flex flex-col items-center text-center h-full">
                    <h3 className="text-[10px] sm:text-xs md:text-sm lg:text-base xl:text-lg font-semibold capitalize mb-0.5 sm:mb-1 lg:mb-2">
                      {key}
                    </h3>
                    <Badge className="bg-blue-600 hover:bg-blue-700 text-white text-[8px] sm:text-[10px] md:text-xs lg:text-sm px-1.5 sm:px-2 md:px-2.5 lg:px-3 py-0.5 lg:py-1">
                      {tier.label}
                    </Badge>
                    <p className="text-xs sm:text-sm md:text-base lg:text-lg xl:text-xl font-bold text-blue-600 mt-1 sm:mt-1.5 md:mt-2 lg:mt-3">
                      ₦{tier.price.toLocaleString()}
                    </p>
                    <p className="text-[8px] sm:text-[10px] md:text-xs lg:text-sm text-gray-400">
                      {tier.durationDays}d
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <hr className="my-2 sm:my-3 md:my-4 lg:my-5 border-gray-200" />

            <h4 className="text-[9px] sm:text-xs md:text-sm lg:text-base font-semibold mb-1 sm:mb-1.5 md:mb-2 lg:mb-3">
              Payment Method
            </h4>
            <div className="flex flex-col sm:flex-row gap-1.5 sm:gap-2 md:gap-3 lg:gap-4 items-center">
              <Button
                size="default"
                className="w-full sm:w-auto h-6 sm:h-7 md:h-8 lg:h-10 xl:h-11 text-[8px] sm:text-xs md:text-sm lg:text-base px-2 sm:px-3 md:px-4 lg:px-6 bg-green-600 hover:bg-green-700 text-white"
                onClick={handlePaystackPayment}
                disabled={loading}
              >
                {loading ? (
                  <Loader2 className="mr-1 h-3 w-3 sm:h-4 sm:w-4 md:h-5 md:w-5 lg:h-6 lg:w-6 animate-spin" />
                ) : (
                  `Pay ₦${boostTiers[selectedTier].price.toLocaleString()}`
                )}
              </Button>

              <span className="text-[8px] sm:text-[10px] md:text-xs lg:text-sm text-gray-400 font-medium">OR</span>

              <div className="w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="default"
                  className="w-full h-6 sm:h-7 md:h-8 lg:h-10 xl:h-11 text-[8px] sm:text-xs md:text-sm lg:text-base px-2 sm:px-3 md:px-4 lg:px-6"
                  onClick={handleCreditPayment}
                  disabled={loading || selectedTier !== 'basic' || (vendor?.promoCredits || 0) < 1}
                >
                  Use Promo Credit ({vendor?.promoCredits || 0})
                </Button>
                {selectedTier !== 'basic' && (
                  <span className="block text-[7px] sm:text-[8px] md:text-[10px] lg:text-xs text-red-400 mt-0.5 text-center sm:text-left">
                    Credits only for Basic tier.
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
        <DialogFooter className="mt-1 sm:mt-2 md:mt-3 lg:mt-4">
          <Button
            variant="ghost"
            size="sm"
            className="h-5 sm:h-6 md:h-7 lg:h-8 text-[8px] sm:text-xs md:text-sm lg:text-base px-2 sm:px-3 lg:px-4"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ProductBoostModal;