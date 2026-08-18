/**
 * useBoostVerification.js
 * Custom hook that verifies a Paystack boost payment when a ?reference=...
 * query param is present in the URL (e.g. after Paystack redirects back to
 * the vendor products or promotions page).
 *
 * Usage:
 *   useBoostVerification('/vendor/products');
 *   useBoostVerification('/vendor/promotions');
 */
import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { toast } from 'react-toastify';
import axiosInstance from '@/utils/axiosInstance';

const useBoostVerification = (redirectPath) => {
  const router = useRouter();

  useEffect(() => {
    if (!router.isReady) return;

    const { reference } = router.query;
    if (!reference) return;

    const verifyBoost = async () => {
      try {
        const { data } = await axiosInstance.get(
          `/api/paystack/verify-boost-payment?reference=${reference}`
        );
        if (data.success) {
          toast.success('Boost payment verified and activated successfully!');
          // Remove reference from URL so it doesn't re-verify on refresh
          window.location.href = redirectPath;
        }
      } catch (error) {
        console.error('Boost verification failed:', error);
        // Silently ignore non-boost payment redirects; surface all others
        if (error.response?.data?.error !== 'Not a boost payment') {
          toast.error('Could not verify boost payment automatically.');
        }
      }
    };

    verifyBoost();
  }, [router.isReady, router.query, redirectPath]);
};

export default useBoostVerification;
