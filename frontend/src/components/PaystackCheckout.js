// components/PaystackCheckout.js
import { usePaystackPayment } from "react-paystack";
import { Button } from "@/components/ui/button";

const PaystackCheckout = ({ config, onSuccess, onClose, disabled, children }) => {
  const initializePayment = usePaystackPayment(config);

  return (
    <Button
      onClick={() => initializePayment(onSuccess, onClose)}
      disabled={disabled}
      className="w-full h-7 sm:h-8 text-[9px] sm:text-[10px] font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-lg mt-1.5 transition"
    >
      {children}
    </Button>
  );
};

export default PaystackCheckout;