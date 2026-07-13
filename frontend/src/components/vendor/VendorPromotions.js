import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Zap, PackageOpen, TrendingUp } from 'lucide-react';
import { vendorGetAllProducts } from '@/redux/slices/productSlice';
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
  const { vendorProducts, isLoading } = useSelector((state) => state.products);
  
  const [boostModalOpen, setBoostModalOpen] = useState(false);
  const [productToBoost, setProductToBoost] = useState(null);

  useEffect(() => {
    if (vendorInfo?._id) {
      dispatch(vendorGetAllProducts(vendorInfo._id));
    }
  }, [dispatch, vendorInfo]);

  const handleBoost = (product) => {
    setProductToBoost(product);
    setBoostModalOpen(true);
  };

  if (isLoading) return <Loader />;

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="shadow-sm border-gray-200">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-orange-50 flex items-center justify-center border border-orange-100">
              <Zap className="text-orange-500" size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Available Promo Credits</p>
              <h2 className="text-2xl font-bold text-gray-900">{vendorInfo?.promoCredits || 0}</h2>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-gray-200">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center border border-blue-100">
              <TrendingUp className="text-blue-600" size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Active Boosts</p>
              <h2 className="text-2xl font-bold text-gray-900">
                {vendorProducts?.filter(p => p.activeBoost?.status === 'active' && new Date(p.activeBoost.expiresAt) > new Date()).length || 0}
              </h2>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Products Grid */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-gray-900">Select a Product to Promote</h2>
        
        {vendorProducts?.length === 0 ? (
          <div className="text-center py-10">
            <PackageOpen className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-semibold text-gray-900">No products</h3>
            <p className="mt-1 text-sm text-gray-500">Get started by creating a new product.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {vendorProducts?.map((product) => {
              const isBoosted = product.activeBoost?.status === 'active' && new Date(product.activeBoost.expiresAt) > new Date();
              
              return (
                <Card key={product._id} className={`shadow-sm border transition-all ${isBoosted ? 'border-orange-200 bg-orange-50/10' : 'border-gray-200'}`}>
                  <CardContent className="p-4 flex flex-col h-full">
                    <div className="flex gap-4 mb-4">
                      <div className="w-20 h-20 flex-shrink-0 bg-gray-100 rounded-lg overflow-hidden border border-gray-200">
                        {product.images?.[0]?.url ? (
                          <Image src={product.images[0].url} alt={product.name} width={80} height={80} className="w-full h-full object-cover" />
                        ) : (
                          <PackageOpen className="w-8 h-8 m-auto mt-6 text-gray-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900 truncate" title={product.name}>
                          {product.name}
                        </h3>
                        <p className="font-bold text-gray-900 mt-1">{formatNaira(product.price)}</p>
                        {isBoosted ? (
                          <Badge className="mt-2 bg-orange-100 text-orange-800 hover:bg-orange-200 border-none">
                            <Zap size={12} className="mr-1 inline" />
                            {product.activeBoost.label || "Boosted"}
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="mt-2 text-gray-500 border-gray-200">
                            Standard Listing
                          </Badge>
                        )}
                      </div>
                    </div>
                    
                    <div className="mt-auto pt-4 border-t border-gray-100">
                      {isBoosted ? (
                        <div className="text-xs text-orange-600 font-medium mb-3">
                          Expires: {new Date(product.activeBoost.expiresAt).toLocaleDateString()}
                        </div>
                      ) : null}
                      
                      <Button 
                        className={`w-full ${isBoosted ? 'bg-orange-500 hover:bg-orange-600 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}
                        onClick={() => handleBoost(product)}
                      >
                        {isBoosted ? "Extend Boost" : "Boost Product"}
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
          onBoostSuccess={() => dispatch(vendorGetAllProducts(vendorInfo._id))}
        />
      )}
    </div>
  );
};

export default VendorPromotions;
