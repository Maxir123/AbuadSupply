import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Zap, PackageOpen, TrendingUp } from 'lucide-react';
import { vendorGetAllProducts } from '@/redux/slices/productSlice';
import { vendorGetAllSales } from '@/redux/slices/saleSlice';
import ProductBoostModal from './ProductBoostModal';
import Image from 'next/image';
import Loader from './layout/Loader';

const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(amount || 0);
};

const VendorPromotions = () => {
  const dispatch = useDispatch();
  const { vendorInfo } = useSelector((state) => state.vendors);
  const { vendorProducts, isLoading: productsLoading } = useSelector((state) => state.products);
  const { sales, isLoading: salesLoading } = useSelector((state) => state.sales);
  
  const combinedItems = [
    ...(vendorProducts || []).map(p => ({ ...p, isSale: false })),
    ...(sales || []).map(s => ({ ...s, isSale: true }))
  ];
  const isLoading = productsLoading || salesLoading;
  
  const [boostModalOpen, setBoostModalOpen] = useState(false);
  const [productToBoost, setProductToBoost] = useState(null);

  useEffect(() => {
    if (vendorInfo?._id) {
      dispatch(vendorGetAllProducts(vendorInfo._id));
      dispatch(vendorGetAllSales(vendorInfo._id));
    }
  }, [dispatch, vendorInfo?._id]);

  const handleBoost = (product) => {
    setProductToBoost(product);
    setBoostModalOpen(true);
  };

  if (isLoading) return <Loader />;

  return (
    <div className="p-0.5 sm:p-2 md:p-3 lg:p-4 space-y-0.5 sm:space-y-2 md:space-y-3 lg:space-y-4">
      {/* ── Stats ── */}
      <div className="grid grid-cols-2 gap-0.5 sm:gap-2 md:gap-3">
        <Card className="shadow-sm border-gray-200">
          <CardContent className="p-1 sm:p-2 md:p-3 flex items-center gap-1 sm:gap-2 md:gap-3">
            <div className="w-5 h-5 sm:w-7 sm:h-7 md:w-9 md:h-9 lg:w-10 lg:h-10 rounded bg-orange-50 flex items-center justify-center border border-orange-100">
              <Zap className="text-orange-500 w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4 md:w-5 md:h-5 lg:w-6 lg:h-6" />
            </div>
            <div>
              <p className="text-[6px] sm:text-[8px] md:text-[10px] lg:text-xs font-medium text-gray-400 uppercase">Credits</p>
              <p className="text-[9px] sm:text-xs md:text-sm lg:text-base font-bold text-gray-900">
                {vendorInfo?.promoCredits || 0}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-gray-200">
          <CardContent className="p-1 sm:p-2 md:p-3 flex items-center gap-1 sm:gap-2 md:gap-3">
            <div className="w-5 h-5 sm:w-7 sm:h-7 md:w-9 md:h-9 lg:w-10 lg:h-10 rounded bg-blue-50 flex items-center justify-center border border-blue-100">
              <TrendingUp className="text-blue-600 w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4 md:w-5 md:h-5 lg:w-6 lg:h-6" />
            </div>
            <div>
              <p className="text-[6px] sm:text-[8px] md:text-[10px] lg:text-xs font-medium text-gray-400 uppercase">Active</p>
              <p className="text-[9px] sm:text-xs md:text-sm lg:text-base font-bold text-gray-900">
                {combinedItems.filter(p => p.activeBoost?.status === 'active' && new Date(p.activeBoost.expiresAt) > new Date()).length || 0}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Products grid ── */}
      <div className="space-y-0.5 sm:space-y-2 md:space-y-3">
        <h2 className="text-[8px] sm:text-xs md:text-sm lg:text-base font-bold text-gray-600 uppercase tracking-wider">Promote</h2>
        {combinedItems.length === 0 ? (
          <div className="text-center py-4 sm:py-6 md:py-8">
            <PackageOpen className="mx-auto h-6 w-6 sm:h-8 sm:w-8 md:h-10 md:w-10 text-gray-300" />
            <p className="text-[8px] sm:text-xs md:text-sm text-gray-400">No products</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-0.5 sm:gap-2 md:gap-3 lg:gap-4">
            {combinedItems.map((product) => {
              const isBoosted = product.activeBoost?.status === 'active' && new Date(product.activeBoost.expiresAt) > new Date();
              return (
                <Card key={product._id} className={`shadow-sm border transition-all ${isBoosted ? 'border-orange-200 bg-orange-50/10' : 'border-gray-200'}`}>
                  <CardContent className="p-1.5 sm:p-2 md:p-3 flex flex-col h-full">
                    <div className="flex gap-1.5 sm:gap-2 md:gap-3 mb-1 sm:mb-2">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 lg:w-16 lg:h-16 flex-shrink-0 bg-gray-100 rounded overflow-hidden border border-gray-200">
                        {product.images?.[0]?.url ? (
                          <Image
                            src={product.images[0].url}
                            alt={product.name}
                            width={40}
                            height={40}
                            className="w-full h-full object-cover sm:object-contain"
                          />
                        ) : (
                          <PackageOpen className="w-5 md:w-4 h-5 md:h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 m-2 sm:m-3 text-gray-300" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-[8px] sm:text-xs md:text-sm font-semibold text-gray-900 truncate" title={product.name}>
                          {product.name} {product.isSale ? "(Sale)" : ""}
                        </h3>
                        <p className="text-[8px] sm:text-xs md:text-sm font-bold text-gray-700">
                          {formatNaira(product.isSale ? product.discountPrice : product.price)}
                        </p>
                        {isBoosted ? (
                          <Badge className="mt-0.5 sm:mt-1 bg-orange-100 text-orange-800 text-[6px] sm:text-[8px] md:text-[10px] px-2 md:px-1 sm:px-1.5 md:px-2 py-0 border-none">
                            <Zap size={8} className="sm:w-3 sm:h-3 md:w-4 md:h-4 mr-0.5 sm:mr-1 inline" />
                            {product.activeBoost.label || "Boosted"}
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="mt-0.5 sm:mt-1 text-[6px] sm:text-[8px] md:text-[10px] px-2 md:px-1 sm:px-1.5 md:px-2 py-0 text-gray-400 border-gray-200">
                            Standard
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="mt-auto pt-1 sm:pt-2 border-t border-gray-100 flex items-center justify-between">
                      {isBoosted && (
                        <span className="text-[6px] sm:text-[8px] md:text-[10px] text-orange-500 font-medium">
                          Exp: {new Date(product.activeBoost.expiresAt).toLocaleDateString()}
                        </span>
                      )}
                      <Button
                        size="sm"
                        className={`h-5 sm:h-6 md:h-7 lg:h-8 text-[7px] sm:text-[8px] md:text-[10px] lg:text-xs px-1.5 sm:px-2 md:px-3 ml-auto ${
                          isBoosted
                            ? 'bg-orange-500 hover:bg-orange-600 text-white'
                            : 'bg-blue-600 hover:bg-blue-700 text-white'
                        }`}
                        onClick={() => handleBoost(product)}
                      >
                        {isBoosted ? "Extend" : "Boost"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {productToBoost && (
        <ProductBoostModal
          open={boostModalOpen}
          onClose={() => {
            setBoostModalOpen(false);
            setProductToBoost(null);
          }}
          product={productToBoost}
          onBoostSuccess={() => {
            dispatch(vendorGetAllProducts(vendorInfo._id));
            dispatch(vendorGetAllSales(vendorInfo._id));
          }}
        />
      )}
    </div>
  );
};

export default VendorPromotions;
