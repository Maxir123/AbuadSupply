import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'next/router';

// Icons
import { MdRateReview, MdCheckCircle } from 'react-icons/md';
import { FiUpload, FiTrash2, FiArrowRight } from 'react-icons/fi';
import { AiOutlineClose } from 'react-icons/ai';

// MUI
import {
  Box,
  Typography,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Rating,
  TextField,
  Button,
  IconButton,
  Chip,
  useTheme,
  useMediaQuery,
  Tabs,
  Tab,
} from '@mui/material';

import { getUserAllOrders } from '@/redux/slices/orderSlice';
import Loader from '@/components/vendor/layout/Loader';

const ReviewsPage = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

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

  const [tab, setTab] = useState(0);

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

  if (!isClient || !userInfo) return <Loader />;

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <div className="w-full bg-white min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-5">
          <div>
            <h1 className="text-2xl font-light text-gray-900 tracking-tight flex items-center gap-2">
              <span className="bg-blue-100 text-blue-600 p-1 rounded-md">
                <MdRateReview className="w-5 h-5" />
              </span>
              Review Queue
            </h1>
            <p className="text-sm text-gray-400 mt-0.5">
              {pendingRows.length} pending, {reviewedRows.length} reviewed
            </p>
          </div>
        </div>

        {error && (
          <Alert severity="error" sx={{ borderRadius: 2, mb: 3 }}>
            {error}
          </Alert>
        )}

        <Tabs
          value={tab}
          onChange={(e, newValue) => setTab(newValue)}
          sx={{ mb: 3 }}
        >
          <Tab label={`Pending (${pendingRows.length})`} />
          <Tab label={`Reviewed (${reviewedRows.length})`} />
        </Tabs>

        {tab === 0 && (
          <>
            {pendingRows.length > 0 ? (
              <ul className="divide-y divide-gray-100">
                {pendingRows.map(({ order, item }, idx) => (
                  <li
                    key={`${order._id || idx}-${item._id || item.productId || idx}`}
                    className="py-4 flex items-center gap-4 hover:bg-blue-50/50 transition-colors rounded-lg px-3 -mx-3 border-l-2 border-transparent hover:border-blue-200"
                  >
                    <div className="w-14 h-14 sm:w-16 sm:h-16 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100 border border-gray-200">
                      <img
                        src={item.image || 'https://placehold.co/100x100?text=Product'}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <Typography
                        variant="body1"
                        className="truncate font-medium text-gray-800 text-sm sm:text-base"
                      >
                        {item.name}
                      </Typography>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-400 mt-0.5">
                        <span>Order #{formatOrderNo(order)}</span>
                        <span className="hidden sm:inline">·</span>
                        <span>Delivered {formatDeliveredDate(order)}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleOpenReview(order, item)}
                      className="flex items-center gap-1 text-sm font-medium text-blue-500 hover:text-blue-600 transition-colors group"
                    >
                      <span className="group-hover:underline">Review</span>
                      <FiArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="text-center py-16 bg-blue-50/40 rounded-2xl border border-blue-100/60">
                <div className="w-12 h-12 rounded-full bg-blue-100 mx-auto flex items-center justify-center text-blue-400 mb-4">
                  <MdRateReview size={28} />
                </div>
                <h3 className="text-lg font-medium text-gray-700">All caught up</h3>
                <p className="text-sm text-gray-400 mt-1">
                  You have no pending product reviews.
                </p>
              </div>
            )}
          </>
        )}

        {tab === 1 && (
          <>
            {reviewedRows.length > 0 ? (
              <ul className="divide-y divide-gray-100">
                {reviewedRows.map(({ order, item }, idx) => (
                  <li
                    key={`reviewed-${order._id || idx}-${item._id || item.productId || idx}`}
                    className="py-4 flex items-center gap-4 rounded-lg px-3 -mx-3"
                  >
                    <div className="w-14 h-14 sm:w-16 sm:h-16 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100 border border-gray-200">
                      <img
                        src={item.image || 'https://placehold.co/100x100?text=Product'}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <Typography
                        variant="body1"
                        className="truncate font-medium text-gray-800 text-sm sm:text-base"
                      >
                        {item.name}
                      </Typography>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-400 mt-0.5">
                        <span>Order #{formatOrderNo(order)}</span>
                        <span className="hidden sm:inline">·</span>
                        <span>Delivered {formatDeliveredDate(order)}</span>
                      </div>
                    </div>

                    <Chip
                      icon={<MdCheckCircle />}
                      label="Already reviewed"
                      color="success"
                      variant="outlined"
                      sx={{ fontWeight: 600 }}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="text-center py-16 bg-green-50/40 rounded-2xl border border-green-100/60">
                <div className="w-12 h-12 rounded-full bg-green-100 mx-auto flex items-center justify-center text-green-500 mb-4">
                  <MdCheckCircle size={28} />
                </div>
                <h3 className="text-lg font-medium text-gray-700">No reviewed items yet</h3>
                <p className="text-sm text-gray-400 mt-1">
                  Reviewed products will appear here.
                </p>
              </div>
            )}
          </>
        )}

        <Dialog
          open={openModal}
          onClose={handleCloseModal}
          fullWidth
          maxWidth="sm"
          fullScreen={isMobile}
          PaperProps={{
            sx: {
              borderRadius: isMobile ? 0 : 3,
              boxShadow: '0 8px 40px rgba(0,0,0,0.06)',
            },
          }}
        >
          <form onSubmit={handleSubmitReview}>
            <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, px: 3, pt: 3 }}>
              <div>
                <Typography variant="h6" fontWeight={600} letterSpacing={-0.3}>
                  Write a review
                </Typography>
                <Typography variant="caption" color="text.secondary" className="block truncate max-w-[220px]">
                  {selectedItem?.name}
                </Typography>
              </div>
              <IconButton onClick={handleCloseModal} size="small">
                <AiOutlineClose size={18} />
              </IconButton>
            </DialogTitle>

            <DialogContent dividers sx={{ px: 3, py: 2 }}>
              <div className="space-y-5">
                <div className="flex items-center gap-3 pb-2 border-b border-gray-50">
                  <img
                    src={selectedItem?.image || 'https://placehold.co/60x60?text=Product'}
                    alt={selectedItem?.name || 'Product'}
                    className="w-12 h-12 object-cover rounded-lg border border-gray-100"
                  />
                  <Typography variant="body2" fontWeight={500} className="truncate">
                    {selectedItem?.name}
                  </Typography>
                </div>

                <div>
                  <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>
                    Star rating *
                  </Typography>
                  <Rating
                    value={productRating}
                    onChange={(event, newValue) => setProductRating(newValue)}
                    precision={1}
                    size="large"
                    sx={{ fontSize: '2rem', color: '#3b82f6' }}
                  />
                </div>

                <TextField
                  label="Your review"
                  multiline
                  rows={4}
                  fullWidth
                  placeholder="What did you think about this product?"
                  value={productComment}
                  onChange={(e) => setProductComment(e.target.value)}
                  variant="outlined"
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                />

                <div className="space-y-2">
                  <Button
                    variant="outlined"
                    component="label"
                    startIcon={<FiUpload size={16} />}
                    sx={{
                      textTransform: 'none',
                      borderRadius: 2,
                      justifyContent: 'flex-start',
                      borderColor: '#e5e7eb',
                      color: '#6b7280',
                      '&:hover': { borderColor: '#3b82f6', color: '#3b82f6' },
                    }}
                  >
                    Add photos
                    <input hidden type="file" accept="image/*" multiple onChange={handleImageChange} />
                  </Button>

                  <Typography variant="caption" color="text.secondary">
                    Upload up to 5 images to support your review.
                  </Typography>

                  {reviewImagePreviews.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 pt-2">
                      {reviewImagePreviews.map((src, index) => (
                        <div
                          key={`${src}-${index}`}
                          className="relative aspect-square rounded-lg overflow-hidden border border-gray-100 bg-gray-50"
                        >
                          <img
                            src={src}
                            alt={`Preview ${index + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <IconButton
                            size="small"
                            onClick={() => handleRemoveImage(index)}
                            sx={{
                              position: 'absolute',
                              top: 4,
                              right: 4,
                              bgcolor: 'rgba(255,255,255,0.85)',
                              width: 24,
                              height: 24,
                              '&:hover': { bgcolor: 'white' },
                            }}
                          >
                            <FiTrash2 size={12} />
                          </IconButton>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </DialogContent>

            <DialogActions sx={{ px: 3, py: 2.5, gap: 1 }}>
              <Button onClick={handleCloseModal} color="inherit" sx={{ textTransform: 'none', fontWeight: 400 }}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="contained"
                disableElevation
                disabled={isSubmitting}
                sx={{
                  textTransform: 'none',
                  borderRadius: 2,
                  px: 4,
                  fontWeight: 600,
                  backgroundColor: '#3b82f6',
                  '&:hover': { backgroundColor: '#2563eb' },
                }}
              >
                {isSubmitting ? 'Submitting…' : 'Submit review'}
              </Button>
            </DialogActions>
          </form>
        </Dialog>
      </div>
    </div>
  );
};

export default ReviewsPage;