import React from "react";
import { RxCross1 } from "react-icons/rx";
import { IoBagHandleOutline } from "react-icons/io5";
import { toast } from "react-toastify";

import SingleWishListCard from "./SingleWishListCard";
import { useDispatch, useSelector } from "react-redux";

import styles from "../../styles/styles";
import { addItemToCart } from "@/redux/slices/cartSlice";
import { removeItemFromWishList } from "@/redux/slices/wishListSlice";

const Wishlist = ({ setOpenWishlist }) => {
  const { wishListItems } = useSelector((state) => state.wishList);
  const { cartItems } = useSelector((state) => state.cart);
  const dispatch = useDispatch();

  const addToCartHandler = (product) => {
    const already = cartItems.find((i) => i._id === product._id);
    if (already) {
      toast.error("Item already in cart!");
      return false;
    }
    const qty = 1;
    const stock = product?.stock ?? 0;
    if (stock < qty) {
      toast.error("Product stock limited!");
      return false;
    }
    dispatch(addItemToCart({ ...product, qty }));
    toast.success("Item added to cart!");
    return true;
  };

  const removeFromWishListHandler = (product) => {
    dispatch(removeItemFromWishList(product));
  };

  const addToCartAndRemove = (product) => {
    const added = addToCartHandler(product);
    if (added) removeFromWishListHandler(product);
  };

  return (
    <div className="fixed inset-0 bg-black/25 z-10 flex justify-end">
      <div className="h-full w-[80%] 800px:w-[45%] bg-white flex flex-col shadow-sm">
        {wishListItems?.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center">
            <div className="w-full flex justify-end p-1.5">
              <RxCross1
                size={16}
                className="cursor-pointer text-gray-500 hover:text-gray-700"
                onClick={() => setOpenWishlist(false)}
              />
            </div>
            <h5 className="text-[10px] text-gray-400 font-normal">Wishlist is empty!</h5>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between p-1.5 border-b border-gray-100">
              <div className="flex items-center gap-1">
                <IoBagHandleOutline size={16} className="text-gray-600" />
                <h5 className="text-[10px] font-medium text-gray-700">
                  {wishListItems.length} items
                </h5>
              </div>
              <RxCross1
                size={16}
                className="cursor-pointer text-gray-400 hover:text-gray-600"
                onClick={() => setOpenWishlist(false)}
              />
            </div>
            <div className="flex-1 overflow-y-auto">
              {wishListItems.map((item, idx) => (
                <SingleWishListCard
                  key={idx}
                  data={item}
                  addToCartHandler={addToCartAndRemove}
                  removeFromWishListHandler={removeFromWishListHandler}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Wishlist;