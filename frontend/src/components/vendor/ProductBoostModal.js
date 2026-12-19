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
import { formatNaira } from '@/utils/format';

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
      <DialogContent className="max-w-md sm:max-w-lg md:max-w-2xl bg-white shadow-2xl rounded-xl border-none p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="text-lg sm:text-xl font-bold truncate text-gray-900">
            Boost: {product?.name}
          </DialogTitle>
        </DialogHeader>

        {fetchingTiers ? (
          <div className="flex justify-center p-6 sm:p-8">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          </div>
        ) : !boostTiers ? (
          <p className="text-sm sm:text-base text-red-500">Boost tiers not found.</p>
        ) : (
          <div className="py-2">
            <p className="mb-4 sm:mb-6 text-sm sm:text-base text-gray-600 font-medium">
              Choose a tier to increase your product&apos;s ranking.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              {Object.entries(boostTiers).map(([key, tier]) => (
                <Card
                  key={key}
                  className={`cursor-pointer transition-all h-full shadow-sm rounded-lg ${
                    selectedTier === key
                      ? 'border-2 border-blue-600 bg-blue-50/50'
                      : 'border border-gray-200 bg-white hover:border-gray-300'
                  }`}
                  onClick={() => setSelectedTier(key)}
                >
                  <CardContent className="p-4 sm:p-5 flex flex-col items-center text-center h-full">
                    <h3 className="text-base sm:text-lg font-bold capitalize mb-2 text-gray-900">
                      {key}
                    </h3>
                    <Badge className="bg-blue-600 hover:bg-blue-700 text-white text-sm md:text-xs px-2 py-0.5">
                      {tier.label}
                    </Badge>
                    <p className="text-xl sm:text-2xl font-black text-blue-600 mt-3 sm:mt-4">
                      {formatNaira(tier.price)}
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      {tier.durationDays} days
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <hr className="my-5 sm:my-6 border-gray-200" />

            <h4 className="text-sm sm:text-base font-bold mb-3 text-gray-900">
              Payment Method
            </h4>
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 items-center">
              <Button
                size="default"
                className="w-full sm:w-auto h-10 sm:h-11 text-sm sm:text-base px-6 bg-green-600 hover:bg-green-700 text-white shadow-sm font-semibold"
                onClick={handlePaystackPayment}
                disabled={loading}
              >
                {loading ? (
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                ) : (
                  `Pay ${formatNaira(boostTiers[selectedTier].price)}`
                )}
              </Button>

              <span className="text-sm md:text-xs sm:text-sm text-gray-400 font-bold px-2">OR</span>

              <div className="w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="default"
                  className="w-full h-10 sm:h-11 text-sm sm:text-base px-6 shadow-sm font-medium border-gray-300 text-gray-700"
                  onClick={handleCreditPayment}
                  disabled={loading || selectedTier !== 'basic' || (vendor?.promoCredits || 0) < 1}
                >
                  Use Promo Credit ({vendor?.promoCredits || 0})
                </Button>
                {selectedTier !== 'basic' && (
                  <span className="block text-[10px] sm:text-xs text-red-500 mt-1.5 text-center sm:text-left font-medium">
                    Credits only available for Basic tier.
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
        <DialogFooter className="mt-4 sm:mt-6 border-t border-gray-100 pt-4">
          <Button
            variant="ghost"
            size="default"
            className="text-sm sm:text-base font-medium text-gray-500 hover:text-gray-800"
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
