import React from "react";
import { RxCross1 } from "react-icons/rx";
import { IoBagHandleOutline } from "react-icons/io5";
import { useDispatch, useSelector } from "react-redux";
import { addItemToCart, removeItemFromCart } from "@/redux/slices/cartSlice";
import Link from "next/link";
import SingleCartCard from "./SingleCartCard";

const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(amount || 0);
};

const Cart = ({ setOpenCart }) => {
  const { cartItems } = useSelector((state) => state.cart);
  const dispatch = useDispatch();

  const totalPrice = cartItems.reduce(
    (acc, item) => acc + item.qty * (parseFloat(item.price ?? item.discountPrice) || 0),
    0
  );

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex justify-end">
      <div className="relative w-full max-w-sm sm:max-w-md md:max-w-lg bg-white h-full shadow-xl flex flex-col animate-slide-in-right">
        <div className="flex items-center justify-between p-2 border-b">
          <div className="flex items-center gap-1.5">
            <IoBagHandleOutline size={18} className="text-gray-700" />
            <h2 className="text-xs font-semibold text-gray-800">
              Cart ({cartItems.length})
            </h2>
          </div>
          <button
            onClick={() => setOpenCart(false)}
            className="p-0.5 rounded-full hover:bg-gray-100 transition"
            aria-label="Close cart"
          >
            <RxCross1 size={16} className="text-gray-600" />
          </button>
        </div>

        {cartItems.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-4 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-2">
              <IoBagHandleOutline size={28} className="text-gray-400" />
            </div>
            <h3 className="text-sm font-medium text-gray-800">Cart is empty</h3>
            <p className="text-[10px] text-gray-500 mt-0.5">Add items to get started.</p>
            <button
              onClick={() => setOpenCart(false)}
              className="mt-4 bg-blue-600 text-white px-4 py-1.5 rounded-lg hover:bg-blue-700 transition text-xs"
            >
              Shop Now
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
              {cartItems.map((item) => (
                <SingleCartCard
                  key={item._id}
                  data={item}
                  quantityChangeHandler={(data) => dispatch(addItemToCart(data))}
                  removeFromCartHandler={(id) => dispatch(removeItemFromCart(id))}
                />
              ))}
            </div>
            <div className="border-t p-2 bg-gray-50">
              <div className="flex justify-between items-center mb-1.5">
                <span className="text-[10px] text-gray-600 font-medium">Subtotal</span>
                <span className="text-sm font-bold text-gray-900">
                  {formatNaira(totalPrice)}
                </span>
              </div>
              <p className="text-[8px] text-gray-400 mb-2">Shipping & taxes at checkout.</p>
              <Link href="/checkout">
                <button className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg font-semibold transition text-xs shadow-sm">
                  Checkout → {formatNaira(totalPrice)}
                </button>
              </Link>
              <button
                onClick={() => setOpenCart(false)}
                className="w-full mt-1 text-center text-[9px] text-gray-400 hover:text-gray-600"
              >
                Continue Shopping
              </button>
            </div>
          </>
        )}
      </div>
      <style jsx>{`
        @keyframes slideInRight {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
        .animate-slide-in-right {
          animation: slideInRight 0.25s ease-out;
        }
      `}</style>
    </div>
  );
};

export default Cart;