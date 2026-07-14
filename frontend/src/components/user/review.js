import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'next/router';
import { Star, Upload, Trash2, ArrowRight, X, MessageSquare, CheckCircle, Loader2 } from 'lucide-react';
import { getUserAllOrders } from '@/redux/slices/orderSlice';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

const ReviewsPage = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { userInfo } = useSelector((s) => s.user);
  const { orders, isLoading, error } = useSelector((s) => s.orders);

  const [isClient, setIsClient] = useState(false);
  const [openModal, setOpenModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [reviewImages, setReviewImages] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setIsClient(true);
    if (!userInfo?.email) router.push('/user/login');
  }, [userInfo, router]);

  useEffect(() => {
    if (userInfo?._id) dispatch(getUserAllOrders(userInfo._id));
  }, [dispatch, userInfo?._id]);

  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews]);

  const resetForm = () => {
    previews.forEach(URL.revokeObjectURL);
    setRating(0); setComment(''); setReviewImages([]); setPreviews([]);
  };

  const handleOpen = (order, item) => { setSelectedOrder(order); setSelectedItem(item); resetForm(); setOpenModal(true); };
  const handleClose = () => { setOpenModal(false); setSelectedOrder(null); setSelectedItem(null); resetForm(); };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setReviewImages(prev => [...prev, ...files]);
    setPreviews(prev => [...prev, ...files.map(f => URL.createObjectURL(f))]);
    e.target.value = '';
  };

  const handleRemoveImage = (idx) => {
    setReviewImages(prev => prev.filter((_, i) => i !== idx));
    setPreviews(prev => { URL.revokeObjectURL(prev[idx]); return prev.filter((_, i) => i !== idx); });
  };

  const isReviewed = (item) => Boolean(item?.hasReviewed || item?.reviewedByCurrentUser || item?.reviewId || item?.reviewExists);

  const rows = useMemo(() => {
    if (!orders?.length) return [];
    return orders.flatMap(order => {
      const isDelivered = String(order.status).toLowerCase() === 'delivered';
      return (order.items || order.orderItems || []).map(item => ({ order, item, isDelivered, reviewed: isReviewed(item) }));
    });
  }, [orders]);

  const pending = rows.filter(r => r.isDelivered && !r.reviewed);
  const reviewed = rows.filter(r => r.isDelivered && r.reviewed);

  const formatOrder = (order) => order?.orderNo || order?._id?.slice(-10).toUpperCase() || 'N/A';
  const formatDate = (order) => {
    const d = order?.deliveredAt || order?.updatedAt || order?.createdAt;
    return d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit' }) : 'Unknown';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating === 0) return alert('Please select a star rating.');
    setIsSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('productId', selectedItem?.productId || selectedItem?._id || '');
      fd.append('rating', String(rating));
      fd.append('comment', comment.trim());
      fd.append('title', '');
      fd.append('userId', userInfo?._id || '');
      fd.append('name', userInfo?.name || 'Anonymous');
      reviewImages.forEach(f => fd.append('images', f));

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/products/reviews`, {
        method: 'POST',
        credentials: 'include',
        headers: { Authorization: `Bearer ${userInfo?.token || ''}` },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed');
      await dispatch(getUserAllOrders(userInfo._id));
      handleClose();
    } catch (err) { alert(err.message || 'Something went wrong.'); } finally { setIsSubmitting(false); }
  };

  if (!isClient || !userInfo) return <div className="flex justify-center items-center min-h-[50vh]"><Loader2 className="h-6 w-6 animate-spin text-blue-600" /></div>;
  if (isLoading) return <div className="flex justify-center items-center min-h-[50vh]"><Loader2 className="h-6 w-6 animate-spin text-blue-600" /></div>;

  return (
    <div className="max-w-5xl mx-auto px-0.5 py-1 sm:px-3 sm:py-2 space-y-1.5">
      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <MessageSquare className="h-3.5 w-3.5 text-blue-600" />
          <h1 className="text-xs font-bold text-gray-900">Reviews</h1>
        </div>
        <span className="text-[8px] text-gray-400">{pending.length} pending</span>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 p-1.5 rounded-lg text-[8px]">{error}</div>}

      {/* ── Tabs ── */}
      <Tabs defaultValue="pending" className="w-full">
        <TabsList className="h-6 bg-transparent border-b border-gray-200 rounded-none p-0 w-full justify-start gap-4">
          <TabsTrigger value="pending" className="data-[state=active]:border-blue-600 data-[state=active]:text-blue-600 border-b-2 border-transparent rounded-none h-full px-1 text-[8px] font-medium text-gray-500">
            Pending ({pending.length})
          </TabsTrigger>
          <TabsTrigger value="reviewed" className="data-[state=active]:border-blue-600 data-[state=active]:text-blue-600 border-b-2 border-transparent rounded-none h-full px-1 text-[8px] font-medium text-gray-500">
            Done ({reviewed.length})
          </TabsTrigger>
        </TabsList>

        {/* ── Pending List ── */}
        <TabsContent value="pending" className="m-0">
          <Card className="shadow-sm border-gray-200 overflow-hidden">
            <CardContent className="p-0">
              {pending.length > 0 ? (
                <div className="divide-y divide-gray-100">
                  {pending.map(({ order, item }, i) => (
                    <div key={`${order._id||i}-${item._id||i}`} className="py-1.5 px-2 flex items-center gap-2 hover:bg-gray-50">
                      <div className="w-10 h-10 shrink-0 rounded-lg overflow-hidden bg-gray-100 border border-gray-200">
                        <img src={item.image || 'https://placehold.co/80x80?text=P'} alt={item.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-[9px] font-medium text-gray-900 truncate flex-1">{item.name}</span>
                          <span className="text-[7px] text-gray-400 bg-gray-100 px-1 rounded">#{formatOrder(order)}</span>
                        </div>
                        <span className="text-[7px] text-gray-400">Delivered {formatDate(order)}</span>
                      </div>
                      <Button onClick={() => handleOpen(order, item)} variant="secondary" className="h-5 text-[7px] px-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg">
                        Review
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center">
                  <MessageSquare className="h-6 w-6 text-gray-300 mx-auto mb-0.5" />
                  <p className="text-[10px] font-medium text-gray-600">All caught up</p>
                  <p className="text-[7px] text-gray-400">No pending reviews</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Reviewed List ── */}
        <TabsContent value="reviewed" className="m-0">
          <Card className="shadow-sm border-gray-200 overflow-hidden">
            <CardContent className="p-0">
              {reviewed.length > 0 ? (
                <div className="divide-y divide-gray-100">
                  {reviewed.map(({ order, item }, i) => (
                    <div key={`rev-${order._id||i}-${item._id||i}`} className="py-1.5 px-2 flex items-center gap-2 hover:bg-gray-50">
                      <div className="w-10 h-10 shrink-0 rounded-lg overflow-hidden bg-gray-100 border border-gray-200">
                        <img src={item.image || 'https://placehold.co/80x80?text=P'} alt={item.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-[9px] font-medium text-gray-900 truncate flex-1">{item.name}</span>
                          <span className="text-[7px] text-gray-400 bg-gray-100 px-1 rounded">#{formatOrder(order)}</span>
                        </div>
                        <span className="text-[7px] text-gray-400">Delivered {formatDate(order)}</span>
                      </div>
                      <Badge className="text-[6px] px-1 py-0 bg-emerald-50 text-emerald-700 border-emerald-200">
                        <CheckCircle className="w-2.5 h-2.5 mr-0.5" /> Reviewed
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center">
                  <CheckCircle className="h-6 w-6 text-gray-300 mx-auto mb-0.5" />
                  <p className="text-[10px] font-medium text-gray-600">No reviewed items</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ── Review Modal ── */}
      <Dialog open={openModal} onOpenChange={setOpenModal}>
        <DialogContent className="max-w-[95vw] sm:max-w-md p-0 bg-white rounded-xl">
          <form onSubmit={handleSubmit} className="flex flex-col">
            <DialogHeader className="p-3 pb-1 border-b border-gray-100">
              <DialogTitle className="text-xs font-bold">Write Review</DialogTitle>
              <DialogDescription className="text-[8px] text-gray-500 truncate">{selectedItem?.name}</DialogDescription>
            </DialogHeader>

            <div className="p-3 space-y-2 max-h-[60vh] overflow-y-auto">
              {/* Product preview */}
              <div className="flex items-center gap-2 p-1.5 rounded-lg bg-gray-50/50 border border-gray-100">
                <img src={selectedItem?.image || 'https://placehold.co/40x40?text=P'} alt="" className="w-8 h-8 object-cover rounded border" />
                <span className="text-[8px] font-medium text-gray-700 truncate">{selectedItem?.name}</span>
              </div>

              {/* Stars */}
              <div>
                <label className="text-[8px] font-medium text-gray-700">Rating <span className="text-red-500">*</span></label>
                <div className="flex gap-0.5 mt-0.5">
                  {[1,2,3,4,5].map(s => (
                    <button key={s} type="button" onClick={() => setRating(s)} className="focus:outline-none">
                      <Star className={`w-6 h-6 ${s <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Comment */}
              <div>
                <label className="text-[8px] font-medium text-gray-700">Review</label>
                <Textarea rows={3} placeholder="What did you think?" value={comment} onChange={e => setComment(e.target.value)} className="text-[8px] p-1.5 h-12 bg-gray-50/50 rounded-lg resize-none" />
              </div>

              {/* Images */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-[8px] font-medium text-gray-700">Photos</label>
                  <span className="text-[6px] text-gray-400">Max 5</span>
                </div>
                <label className="flex items-center justify-center w-full p-2 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-400 cursor-pointer">
                  <Upload className="w-3 h-3 text-gray-400 mr-1" />
                  <span className="text-[7px] text-gray-500">Upload</span>
                  <input hidden type="file" accept="image/*" multiple onChange={handleImageChange} />
                </label>
                {previews.length > 0 && (
                  <div className="flex gap-1.5 mt-1.5 flex-wrap">
                    {previews.map((src, i) => (
                      <div key={i} className="relative w-10 h-10 rounded border border-gray-200 overflow-hidden group">
                        <img src={src} alt="" className="w-full h-full object-cover" />
                        <button type="button" onClick={() => handleRemoveImage(i)} className="absolute top-0 right-0 bg-white/80 hover:bg-red-50 w-4 h-4 rounded-full flex items-center justify-center">
                          <Trash2 className="w-2.5 h-2.5 text-gray-500" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="p-2 border-t border-gray-100 bg-gray-50/50 flex gap-1">
              <Button type="button" variant="outline" onClick={handleClose} disabled={isSubmitting} className="h-6 text-[7px] px-2">Cancel</Button>
              <Button type="submit" disabled={isSubmitting} className="h-6 text-[7px] px-2 bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1">
                {isSubmitting && <Loader2 className="h-3 w-3 animate-spin" />}
                {isSubmitting ? 'Sending...' : 'Submit'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ReviewsPage;