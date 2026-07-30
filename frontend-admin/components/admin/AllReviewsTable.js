import React, { useState, useEffect } from 'react';
import axiosInstance from '@/utils/axiosInstance';
import InlineAlert from '@/components/common/InlineAlert';
import { Star, Trash2, CheckCircle, RefreshCcw, User } from 'lucide-react';
import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const API_URL = process.env.NEXT_PUBLIC_SERVER_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const AllReviewsTable = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [alert, setAlert] = useState(null);

  const fetchReviews = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get(`/api/admin/reviews`);
      setReviews(res.data.reviews || []);
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to load reviews' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const handleToggleApproval = async (productId, reviewId, currentStatus) => {
    try {
      setActionLoading(reviewId);
      const action = currentStatus === 'approved' ? 'reject' : 'approve';
      await axiosInstance.put(`/api/admin/reviews/${productId}/${reviewId}`, {
        action
      });
      setAlert({ type: 'success', message: `Review ${action}d successfully` });
      fetchReviews();
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to update review status' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (productId, reviewId) => {
    if (!window.confirm('Are you sure you want to delete this review permanently?')) return;
    try {
      setActionLoading(reviewId);
      await axiosInstance.put(`/api/admin/reviews/${productId}/${reviewId}`, { action: 'delete' });
      setAlert({ type: 'success', message: 'Review deleted successfully' });
      fetchReviews();
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to delete review' });
    } finally {
      setActionLoading(null);
    }
  };

  // ─── Desktop columns ──────────────────────────────────────────
  const columns = [
    {
      accessorKey: "productId",
      header: "Product",
      cell: ({ row }) => (
        <p className="text-sm font-medium text-gray-900 truncate max-w-[160px]">
          {row.original.productName || 'Unknown'}
        </p>
      )
    },
    {
      accessorKey: "user",
      header: "Customer",
      cell: ({ row }) => (
        <div>
          <p className="text-sm font-medium text-gray-900">{row.original.user?.name || row.original.name || 'Anonymous'}</p>
          <p className="text-xs text-gray-400">{row.original.user?.email || 'No email'}</p>
        </div>
      )
    },
    {
      accessorKey: "rating",
      header: "Rating",
      cell: ({ row }) => (
        <div className="flex text-yellow-400">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className={`w-4 h-4 ${i < row.original.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200'}`} />
          ))}
        </div>
      )
    },
    {
      accessorKey: "comment",
      header: "Comment",
      cell: ({ row }) => (
        <p className="text-sm text-gray-600 truncate max-w-[180px]">{row.original.comment || 'No comment'}</p>
      )
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={row.original.status === 'approved' ? 'default' : 'secondary'} className="text-xs">
          {row.original.status === 'approved' ? 'Approved' : row.original.status === 'rejected' ? 'Hidden' : row.original.status}
        </Badge>
      )
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const review = row.original;
        return (
          <div className="flex justify-end gap-1">
            <button
              onClick={() => handleToggleApproval(review.productId, review._id, review.status)}
              disabled={actionLoading === review._id}
              title={review.status === 'approved' ? "Hide" : "Approve"}
              className={`p-1 rounded transition-colors ${review.status === 'approved' ? 'bg-orange-50 text-orange-600 hover:bg-orange-100' : 'bg-green-50 text-green-600 hover:bg-green-100'}`}
            >
              <CheckCircle className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleDelete(review.productId, review._id)}
              disabled={actionLoading === review._id}
              title="Delete"
              className="p-1 bg-red-50 text-red-600 hover:bg-red-100 rounded transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        );
      }
    }
  ];

  // Helper to render stars for mobile cards
  const renderStars = (rating) => {
    return (
      <div className="flex text-yellow-400">
        {[...Array(5)].map((_, i) => (
          <Star key={i} className={`w-3.5 h-3.5 ${i < rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200'}`} />
        ))}
      </div>
    );
  };

  return (
    <div className="p-1 sm:p-2 md:p-3 space-y-1 sm:space-y-2">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-white rounded border border-gray-100 shadow-sm">
        <div className="flex items-center gap-2">
          <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
          <h1 className="text-sm font-bold text-gray-800">Reviews</h1>
          <Badge variant="secondary" className="text-xs">
            {reviews.length}
          </Badge>
          <span className="text-xs text-gray-400 hidden sm:inline">Moderation</span>
        </div>
        <Button
          onClick={fetchReviews}
          variant="outline"
          size="sm"
          className="h-7 text-xs px-3"
        >
          <RefreshCcw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />

      {/* ─── MOBILE CARD VIEW (hidden on md+) ─── */}
      <div className="block md:hidden space-y-2">
        {loading ? (
          <div className="flex justify-center p-4">
            <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-blue-600" />
          </div>
        ) : reviews.length === 0 ? (
          <div className="text-center p-4 text-gray-400 text-sm">
            <Star className="w-6 h-6 mx-auto mb-1 text-gray-300" />
            <p>No reviews found.</p>
          </div>
        ) : (
          reviews.map((review) => {
            const isApproved = review.status === 'approved';
            return (
              <div key={review._id} className="bg-white rounded border border-gray-100 p-3 shadow-sm space-y-1.5">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-semibold text-sm">{review.productName || 'Unknown Product'}</p>
                    <p className="text-xs text-gray-500">{review.user?.name || review.name || 'Anonymous'} · {review.user?.email || 'No email'}</p>
                  </div>
                  <Badge variant={isApproved ? 'default' : 'secondary'} className="text-xs capitalize">
                    {review.status}
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  {renderStars(review.rating)}
                  <span className="text-xs text-gray-500">({review.rating}/5)</span>
                </div>
                <p className="text-sm text-gray-600">{review.comment || 'No comment'}</p>
                <div className="flex justify-end gap-1 pt-1 border-t border-gray-50">
                  <button
                    onClick={() => handleToggleApproval(review.productId, review._id, review.status)}
                    disabled={actionLoading === review._id}
                    title={isApproved ? "Hide" : "Approve"}
                    className={`p-1 rounded transition-colors ${isApproved ? 'bg-orange-50 text-orange-600 hover:bg-orange-100' : 'bg-green-50 text-green-600 hover:bg-green-100'}`}
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(review.productId, review._id)}
                    disabled={actionLoading === review._id}
                    title="Delete"
                    className="p-1 bg-red-50 text-red-600 hover:bg-red-100 rounded transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ─── DESKTOP TABLE (hidden on mobile) ─── */}
      <div className="hidden md:block bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center p-6">
            <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-blue-600" />
          </div>
        ) : reviews.length === 0 ? (
          <div className="text-center p-6 text-gray-400 text-sm">
            <Star className="w-8 h-8 mx-auto mb-1 text-gray-300" />
            <p>No reviews found.</p>
          </div>
        ) : (
          <DataTable columns={columns} data={reviews} searchKey="comment" />
        )}
      </div>
    </div>
  );
};

export default AllReviewsTable;