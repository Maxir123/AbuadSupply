import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'next/router';

// Icons
import { Star, Upload, Trash2, ArrowRight, X, MessageSquare, CheckCircle, Loader2 } from 'lucide-react';

import { getUserAllOrders } from '@/redux/slices/orderSlice';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

const ReviewsPage = () => {
  const router = useRouter();
  const dispatch = useDispatch();

  const { userInfo } = useSelector((state) => state.user);
  const { orders, isLoading, error } = useSelector((state) => state.orders);

  const [isClient, setIsClient] = useState(false);
  const [openModal, setOpenModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);

  const [productRating, setProductRating] = useState(0);
  const [productComment, setProductComment] = useState('');
  const [reviewImages, setReviewImages] = useState([]);
  const [reviewImagePreviews, setReviewImagePreviews] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setIsClient(true);
    if (!userInfo || !userInfo.email) {
      router.push('/user/login');
    }
  }, [userInfo, router]);

  useEffect(() => {
    if (userInfo?._id) {
      dispatch(getUserAllOrders(userInfo._id));
    }
  }, [dispatch, userInfo?._id]);

  useEffect(() => {
    return () => {
      reviewImagePreviews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [reviewImagePreviews]);

  const resetForm = () => {
    reviewImagePreviews.forEach((url) => URL.revokeObjectURL(url));
    setProductRating(0);
    setProductComment('');
    setReviewImages([]);
    setReviewImagePreviews([]);
  };

  const handleOpenReview = (order, item) => {
    setSelectedOrder(order);
    setSelectedItem(item);
    resetForm();
    setOpenModal(true);
  };

  const handleCloseModal = () => {
    setOpenModal(false);
    setSelectedOrder(null);
    setSelectedItem(null);
    resetForm();
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const previews = files.map((file) => URL.createObjectURL(file));
    setReviewImages((prev) => [...prev, ...files]);
    setReviewImagePreviews((prev) => [...prev, ...previews]);
    e.target.value = '';
  };

  const handleRemoveImage = (indexToRemove) => {
    setReviewImages((prev) => prev.filter((_, index) => index !== indexToRemove));
    setReviewImagePreviews((prev) => {
      const urlToRevoke = prev[indexToRemove];
      if (urlToRevoke) URL.revokeObjectURL(urlToRevoke);
      return prev.filter((_, index) => index !== indexToRemove);
    });
  };

  const isItemReviewed = (item) => {
    return Boolean(
      item?.hasReviewed ||
        item?.reviewedByCurrentUser ||
        item?.reviewId ||
        item?.reviewExists
    );
  };

  const reviewRows = useMemo(() => {
    if (!orders?.length) return [];

    return orders.flatMap((order) => {
      const isDelivered = String(order.status).toLowerCase() === 'delivered';
      const items = order.items || order.orderItems || [];

      return items.map((item) => ({
        order,
        item,
        isDelivered,
        alreadyReviewed: isItemReviewed(item),
      }));
    });
  }, [orders]);

  const pendingRows = reviewRows.filter((row) => row.isDelivered && !row.alreadyReviewed);
  const reviewedRows = reviewRows.filter((row) => row.isDelivered && row.alreadyReviewed);

  const formatOrderNo = (order) => {
    if (order?.orderNo) return order.orderNo;
    if (order?._id) return order._id.slice(-10).toUpperCase();
    return 'N/A';
  };

  const formatDeliveredDate = (order) => {
    const rawDate = order?.deliveredAt || order?.updatedAt || order?.createdAt;
    if (!rawDate) return 'Unknown date';
    try {
      return new Date(rawDate).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: '2-digit',
      });
    } catch {
      return 'Unknown date';
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();

    if (productRating === 0) {
      alert('Please select a star rating for the product.');
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('productId', selectedItem?.productId || selectedItem?._id || '');
      formData.append('rating', String(productRating));
      formData.append('comment', productComment.trim());
      formData.append('title', '');
      formData.append('userId', userInfo?._id || '');
      formData.append('name', userInfo?.name || userInfo?.username || 'Anonymous Buyer');

      reviewImages.forEach((file) => {
        formData.append('images', file);
      });

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/products/reviews`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            Authorization: `Bearer ${userInfo?.token || ''}`,
          },
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to submit review');
      }

      await dispatch(getUserAllOrders(userInfo._id));
      handleCloseModal();
    } catch (err) {
      console.error(err);
      alert(err.message || 'Something went wrong while submitting the review.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isClient || !userInfo) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-10 h-10 text-blue-600 animate-spin" /></div>;

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-5xl mx-auto md:mt-6 mb-10 px-2 sm:px-4 space-y-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight flex items-center gap-3">
            <span className="bg-blue-100 text-blue-600 p-2.5 rounded-xl">
              <MessageSquare className="w-6 h-6" />
            </span>
            Review Queue
          </h1>
          <p className="text-sm text-gray-500 mt-2">
            {pendingRows.length} pending, {reviewedRows.length} reviewed
          </p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-6">
          {error}
        </div>
      )}

      <Tabs defaultValue="pending" className="w-full">
        <TabsList className="mb-6 h-12 w-full justify-start bg-transparent border-b border-gray-200 rounded-none p-0">
          <TabsTrigger 
            value="pending" 
            className="data-[state=active]:border-blue-600 data-[state=active]:text-blue-600 data-[state=active]:shadow-none border-b-2 border-transparent rounded-none h-full px-6 transition-colors font-medium text-gray-500"
          >
            Pending ({pendingRows.length})
          </TabsTrigger>
          <TabsTrigger 
            value="reviewed" 
            className="data-[state=active]:border-blue-600 data-[state=active]:text-blue-600 data-[state=active]:shadow-none border-b-2 border-transparent rounded-none h-full px-6 transition-colors font-medium text-gray-500"
          >
            Reviewed ({reviewedRows.length})
          </TabsTrigger>
        </TabsList>

        <Card className="shadow-sm border-gray-200 overflow-hidden">
          <TabsContent value="pending" className="m-0">
            <CardContent className="p-0">
              {pendingRows.length > 0 ? (
                <ul className="divide-y divide-gray-100">
                  {pendingRows.map(({ order, item }, idx) => (
                    <li
                      key={`${order._id || idx}-${item._id || item.productId || idx}`}
                      className="py-4 flex items-center gap-4 hover:bg-gray-50 transition-colors px-4 sm:px-6"
                    >
                      <div className="w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 rounded-xl overflow-hidden bg-gray-100 border border-gray-200">
                        <img
                          src={item.image || 'https://placehold.co/100x100?text=Product'}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <h3 className="truncate font-semibold text-gray-900 text-sm sm:text-base mb-1">
                          {item.name}
                        </h3>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-gray-500">
                          <span className="font-medium bg-gray-100 px-2 py-0.5 rounded-md text-gray-600">Order #{formatOrderNo(order)}</span>
                          <span className="hidden sm:inline text-gray-300">•</span>
                          <span>Delivered {formatDeliveredDate(order)}</span>
                        </div>
                      </div>

                      <Button
                        onClick={() => handleOpenReview(order, item)}
                        variant="secondary"
                        className="bg-blue-50 text-blue-600 hover:bg-blue-100 hover:text-blue-700 font-medium"
                      >
                        <span className="hidden sm:inline mr-2">Review</span>
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-center py-16 px-4 bg-gray-50/50">
                  <div className="w-16 h-16 rounded-full bg-blue-50 mx-auto flex items-center justify-center text-blue-500 mb-4 ring-8 ring-blue-50/50">
                    <MessageSquare size={32} />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">All caught up</h3>
                  <p className="text-gray-500 mt-2 max-w-sm mx-auto">
                    You have no pending product reviews. Check back after your next delivery!
                  </p>
                </div>
              )}
            </CardContent>
          </TabsContent>

          <TabsContent value="reviewed" className="m-0">
            <CardContent className="p-0">
              {reviewedRows.length > 0 ? (
                <ul className="divide-y divide-gray-100">
                  {reviewedRows.map(({ order, item }, idx) => (
                    <li
                      key={`reviewed-${order._id || idx}-${item._id || item.productId || idx}`}
                      className="py-4 flex items-center gap-4 px-4 sm:px-6 hover:bg-gray-50 transition-colors"
                    >
                      <div className="w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 rounded-xl overflow-hidden bg-gray-100 border border-gray-200">
                        <img
                          src={item.image || 'https://placehold.co/100x100?text=Product'}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <h3 className="truncate font-semibold text-gray-900 text-sm sm:text-base mb-1">
                          {item.name}
                        </h3>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-gray-500">
                          <span className="font-medium bg-gray-100 px-2 py-0.5 rounded-md text-gray-600">Order #{formatOrderNo(order)}</span>
                          <span className="hidden sm:inline text-gray-300">•</span>
                          <span>Delivered {formatDeliveredDate(order)}</span>
                        </div>
                      </div>

                      <Badge variant="outline" className="text-emerald-600 bg-emerald-50 border-emerald-200 py-1 font-semibold">
                        <CheckCircle className="w-4 h-4 mr-1.5" />
                        <span className="hidden sm:inline">Reviewed</span>
                      </Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-center py-16 px-4 bg-gray-50/50">
                  <div className="w-16 h-16 rounded-full bg-emerald-50 mx-auto flex items-center justify-center text-emerald-500 mb-4 ring-8 ring-emerald-50/50">
                    <CheckCircle size={32} />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">No reviewed items</h3>
                  <p className="text-gray-500 mt-2">
                    Products you review will appear here.
                  </p>
                </div>
              )}
            </CardContent>
          </TabsContent>
        </Card>
      </Tabs>

      <Dialog open={openModal} onOpenChange={setOpenModal}>
        <DialogContent className="sm:max-w-[500px] p-0 overflow-hidden bg-white">
          <form onSubmit={handleSubmitReview} className="flex flex-col">
            <DialogHeader className="p-6 pb-4 border-b border-gray-100">
              <DialogTitle className="text-xl">Write a review</DialogTitle>
              <DialogDescription className="truncate mt-1 text-sm text-gray-500">
                {selectedItem?.name}
              </DialogDescription>
            </DialogHeader>

            <div className="p-6 overflow-y-auto max-h-[60vh] space-y-6">
              <div className="flex items-center gap-4 p-4 rounded-xl border border-gray-100 bg-gray-50/50">
                <img
                  src={selectedItem?.image || 'https://placehold.co/60x60?text=Product'}
                  alt={selectedItem?.name || 'Product'}
                  className="w-14 h-14 object-cover rounded-lg border border-gray-200 shadow-sm"
                />
                <div className="font-medium text-gray-800 line-clamp-2 text-sm">
                  {selectedItem?.name}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-3">
                  Rate this product <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setProductRating(star)}
                      className="focus:outline-none transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-10 h-10 ${
                          star <= productRating
                            ? 'fill-yellow-400 text-yellow-400'
                            : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Your review
                </label>
                <Textarea
                  rows={4}
                  placeholder="What did you think about this product?"
                  value={productComment}
                  onChange={(e) => setProductComment(e.target.value)}
                  className="bg-gray-50/50 focus-visible:bg-white resize-none text-gray-700 placeholder-gray-400"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-semibold text-gray-900">
                    Add photos
                  </label>
                  <span className="text-xs text-gray-500">Up to 5 images</span>
                </div>
                
                <label className="flex items-center justify-center w-full p-4 border-2 border-dashed border-gray-300 rounded-xl hover:bg-gray-50 hover:border-blue-500 cursor-pointer transition-colors group">
                  <div className="flex items-center gap-2 text-gray-600 group-hover:text-blue-600">
                    <Upload size={18} />
                    <span className="font-medium text-sm">Upload images</span>
                  </div>
                  <input
                    hidden
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageChange}
                  />
                </label>

                {reviewImagePreviews.length > 0 && (
                  <div className="grid grid-cols-4 sm:grid-cols-5 gap-3 mt-4">
                    {reviewImagePreviews.map((src, index) => (
                      <div
                        key={`${src}-${index}`}
                        className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 bg-gray-100 group"
                      >
                        <img
                          src={src}
                          alt={`Preview ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(index)}
                          className="absolute top-1 right-1 bg-white/90 hover:bg-red-50 text-gray-700 hover:text-red-600 w-6 h-6 rounded-full flex items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="p-6 border-t border-gray-100 bg-gray-50/50 shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={handleCloseModal}
                disabled={isSubmitting}
                className="bg-white"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-blue-600 text-white hover:bg-blue-700 flex items-center"
              >
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {isSubmitting ? 'Submitting...' : 'Submit review'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ReviewsPage;