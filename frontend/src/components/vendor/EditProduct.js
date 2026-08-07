import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/router";
import { toast } from "react-toastify";
import { Tag, DollarSign, Loader2 } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import { vendorUpdateProduct, fetchVendorSingleProduct } from "@/redux/slices/productSlice";

const SectionHeader = ({ icon: Icon, title }) => (
  <div className="flex items-center gap-1.5 sm:gap-2 md:gap-3 mb-1.5 sm:mb-2 md:mb-3">
    <Icon className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 lg:w-6 lg:h-6 text-blue-600" />
    <h3 className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-gray-800">
      {title}
    </h3>
  </div>
);

const EditProduct = ({ productId }) => {
  const dispatch = useDispatch();
  const router = useRouter();
  const { vendorInfo } = useSelector((state) => state.vendors);
  const { product, isLoading } = useSelector((state) => state.products);

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const [productData, setProductData] = useState({
    name: "",
    originalPrice: "",
    discountPrice: "",
  });

  useEffect(() => {
    if (productId) {
      dispatch(fetchVendorSingleProduct(productId));
    }
  }, [dispatch, productId]);

  useEffect(() => {
    if (product && product._id === productId) {
      setProductData({
        name: product.name || "",
        originalPrice: product.compareAtPrice || product.originalPrice || product.price || "",
        discountPrice: product.price || "",
      });
    }
  }, [product, productId]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setProductData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!productData.name.trim()) newErrors.name = "Name is required.";
    if (!productData.originalPrice || isNaN(productData.originalPrice))
      newErrors.originalPrice = "Valid price is required.";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    
    setLoading(true);
    
    const payload = {
      id: productId,
      name: productData.name,
      originalPrice: productData.originalPrice,
      discountPrice: productData.discountPrice || "",
      vendorId: vendorInfo?._id || "",
    };

    try {
      const result = await dispatch(vendorUpdateProduct(payload));
      if (result.type === "products/vendorUpdateProduct/fulfilled") {
        toast.success("Product updated successfully!");
        router.push("/vendor/products");
      } else {
        toast.error(result.payload?.message || "Update failed");
      }
    } catch {
      toast.error("Unexpected error");
    } finally {
      setLoading(false);
    }
  };

  if (isLoading && !productData.name) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
      <div className="p-3 sm:p-4 md:p-5 lg:p-6 bg-gradient-to-br from-blue-50 to-indigo-50 border-b border-gray-100">
        <h2 className="text-lg md:text-xl lg:text-2xl font-bold text-gray-900">
          Edit Product (Restricted)
        </h2>
        <p className="text-sm md:text-xs sm:text-sm text-gray-500">Update basic product details.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 p-4 sm:p-6">
        {/* Product Information */}
        <Card className="border-gray-100 shadow-sm rounded-lg">
          <CardContent className="p-4 sm:p-5">
            <SectionHeader icon={Tag} title="Product Name" />
            <hr className="mb-3 border-gray-100" />
            <div>
              <Label htmlFor="name" className="text-sm font-medium block mb-1">
                Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                name="name"
                value={productData.name}
                onChange={handleInputChange}
                className={`h-10 text-base ${errors.name ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                placeholder="Product name"
              />
              {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
            </div>
          </CardContent>
        </Card>

        {/* Pricing */}
        <Card className="border-gray-100 shadow-sm rounded-lg">
          <CardContent className="p-4 sm:p-5">
            <SectionHeader icon={DollarSign} title="Pricing" />
            <hr className="mb-3 border-gray-100" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="originalPrice" className="text-sm font-medium block mb-1">
                  Original Price (₦) <span className="text-red-500">*</span>
                </Label>
                <Input
                  type="number"
                  id="originalPrice"
                  name="originalPrice"
                  value={productData.originalPrice}
                  onChange={handleInputChange}
                  className={`h-10 text-base ${errors.originalPrice ? "border-red-500" : ""}`}
                  placeholder="0.00"
                />
                {errors.originalPrice && (
                  <p className="text-xs text-red-500 mt-1">{errors.originalPrice}</p>
                )}
              </div>
              <div>
                <Label htmlFor="discountPrice" className="text-sm font-medium block mb-1">
                  Discount Price (₦)
                </Label>
                <Input
                  type="number"
                  id="discountPrice"
                  name="discountPrice"
                  value={productData.discountPrice}
                  onChange={handleInputChange}
                  className="h-10 text-base"
                  placeholder="0.00"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Submit */}
        <div className="flex justify-end gap-3 pt-4">
          <Button
            type="button"
            variant="outline"
            className="h-10 px-6"
            onClick={() => router.push("/vendor/products")}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="h-10 px-6 bg-blue-600 hover:bg-blue-700 text-white"
            disabled={loading}
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
            Save Changes
          </Button>
        </div>
      </form>
    </div>
  );
};

export default EditProduct;
