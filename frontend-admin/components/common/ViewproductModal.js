import React from "react";
import Image from "next/image";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(amount || 0);
};

const ViewProductModal = ({ open, onClose, isLoading, singleProduct }) => {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-bold text-xl">Product Details</DialogTitle>
        </DialogHeader>
        
        {isLoading ? (
          <div className="flex justify-center p-5">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : singleProduct ? (
          <div className="space-y-6">
            {/* Product Information */}
            <Card>
              <CardContent className="pt-6">
                <h3 className="text-lg font-semibold">Product Name: {singleProduct.name}</h3>
                <div className="my-3 border-b" />
                <div className="space-y-2 text-sm text-muted-foreground">
                  <p><strong>Brand:</strong> {singleProduct.brand || "No brand"}</p>
                  <p><strong>Main Category:</strong> {singleProduct.mainCategory?.name || singleProduct.mainCategory || "N/A"}</p>
                  <p><strong>Sub Category:</strong> {singleProduct.subCategory?.name || singleProduct.subCategory || "N/A"}</p>
                  <p><strong>Sub Sub Category:</strong> {singleProduct.subSubCategory?.name || singleProduct.subSubCategory || "N/A"}</p>
                </div>
              </CardContent>
            </Card>

            {/* Vendor Information */}
            <Card>
              <CardContent className="pt-6">
                <h3 className="text-lg font-semibold">Vendor Information</h3>
                <div className="my-3 border-b" />
                <div className="space-y-2 text-sm">
                  <p><strong>Vendor Name:</strong> {singleProduct?.vendorId?.name}</p>
                  <p><strong>Vendor Email:</strong> {singleProduct?.vendorId?.email || "N/A"}</p>
                  <p><strong>Vendor Phone:</strong> {singleProduct?.vendorId?.phoneNumber || "N/A"}</p>
                  <p><strong>Vendor Address:</strong> {singleProduct?.vendorId?.address || "N/A"}</p>
                  {singleProduct?.vendorId?.avatar?.url && (
                    <Image
                      src={singleProduct?.vendorId?.avatar.url}
                      alt="Vendor Avatar"
                      width={50}
                      height={50}
                      className="rounded-full"
                    />
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Product Pricing and Stock */}
            <Card>
              <CardContent className="pt-6">
                <h3 className="text-lg font-semibold">Pricing & Stock</h3>
                <div className="my-3 border-b" />
                <div className="space-y-2 text-sm">
                  <p><strong>Original Price:</strong> {formatNaira(singleProduct.compareAtPrice || singleProduct.price)}</p>
                  {singleProduct.compareAtPrice && (
                    <p><strong>Discount Price:</strong> {formatNaira(singleProduct.price)}</p>
                  )}
                  <p><strong>Stock:</strong> {singleProduct.stock}</p>
                </div>
              </CardContent>
            </Card>

            {/* Product Images */}
            <Card>
              <CardContent className="pt-6">
                <h3 className="text-lg font-semibold">Product Images</h3>
                <div className="my-3 border-b" />
                <div className="flex flex-wrap gap-3">
                  {singleProduct.images.map((img, index) => (
                    <Image
                      key={img?._id || index}
                      src={img?.url || "/images/product-placeholder.jpg"}
                      alt={`Product Image ${index + 1}`}
                      width={100}
                      height={100}
                      sizes="100px"
                      className="rounded-[5px] object-cover"
                    />
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Product Reviews */}
            <Card>
              <CardContent className="pt-6">
                <h3 className="text-lg font-semibold">Product Reviews</h3>
                <div className="my-3 border-b" />
                {singleProduct.reviews.length > 0 ? (
                  <ul className="space-y-4">
                    {singleProduct.reviews.map((review) => (
                      <li key={review._id}>
                        <p className="text-sm font-semibold">
                          {review.user.name} ({review.rating} stars)
                        </p>
                        <p className="text-sm text-muted-foreground">{review.comment}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">No reviews yet.</p>
                )}
              </CardContent>
            </Card>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Product details are not available.</p>
        )}
        
        <div className="mt-4 flex justify-end">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ViewProductModal;
