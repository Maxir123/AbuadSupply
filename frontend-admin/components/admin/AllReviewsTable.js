import React, { useState, useEffect } from 'react';
import axiosInstance from '@/utils/axiosInstance';
import { toast } from 'react-toastify';
import { Star, Trash2, CheckCircle, RefreshCcw } from 'lucide-react';
import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';

const API_URL = process.env.NEXT_PUBLIC_SERVER_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const AllReviewsTable = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  const fetchReviews = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get(`/api/admin/reviews`);
      setReviews(res.data.reviews || []);
    } catch (error) {
      toast.error('Failed to load reviews');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const handleToggleApproval = async (id, currentStatus) => {
    try {
      setActionLoading(id);
      await axiosInstance.put(`/api/admin/reviews/${id}/approval`, {
        isApproved: !currentStatus
      });
      toast.success(`Review ${!currentStatus ? 'approved' : 'hidden'} successfully`);
      fetchReviews();
    } catch (error) {
      toast.error('Failed to update review status');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this review permanently?')) return;
    try {
      setActionLoading(id);
      await axiosInstance.delete(`/api/admin/reviews/${id}`);
      toast.success('Review deleted successfully');
      fetchReviews();
    } catch (error) {
      toast.error('Failed to delete review');
    } finally {
      setActionLoading(null);
    }
  };

  // ─── Desktop columns (minimised) ──────────────────────────────
  const columns = [
    {
      accessorKey: "productId",
      header: "Product",
      cell: ({ row }) => (
        <p className="text-[8px] font-medium text-gray-900 truncate max-w-[120px]">
          {row.original.productId?.name || 'Unknown'}
        </p>
      )
    },
    {
      accessorKey: "user",
      header: "Customer",
      cell: ({ row }) => (
        <div>
          <p className="text-[8px] font-medium text-gray-900">{row.original.user?.name || 'Unknown'}</p>
          <p className="text-[6px] text-gray-400">{row.original.user?.email}</p>
        </div>
      )
    },
    {
      accessorKey: "rating",
      header: "Rating",
      cell: ({ row }) => (
        <div className="flex text-yellow-400">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className={`w-3 h-3 ${i < row.original.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200'}`} />
          ))}
        </div>
      )
    },
    {
      accessorKey: "comment",
      header: "Comment",
      cell: ({ row }) => (
        <p className="text-[8px] text-gray-600 truncate max-w-[140px]">{row.original.comment || 'No comment'}</p>
      )
    },
    {
      accessorKey: "isApproved",
      header: "Status",
      cell: ({ row }) => (
        <span className={`px-1.5 py-0 rounded-full text-[7px] font-medium ${row.original.isApproved ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {row.original.isApproved ? 'Approved' : 'Hidden'}
        </span>
      )
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const review = row.original;
        return (
          <div className="flex justify-end gap-0.5">
            <button
              onClick={() => handleToggleApproval(review._id, review.isApproved)}
              disabled={actionLoading === review._id}
              title={review.isApproved ? "Hide" : "Approve"}
              className={`p-0.5 rounded transition-colors ${review.isApproved ? 'bg-orange-50 text-orange-600 hover:bg-orange-100' : 'bg-green-50 text-green-600 hover:bg-green-100'}`}
            >
              <CheckCircle className="w-3 h-3" />
            </button>
            <button
              onClick={() => handleDelete(review._id)}
              disabled={actionLoading === review._id}
              title="Delete"
              className="p-0.5 bg-red-50 text-red-600 hover:bg-red-100 rounded transition-colors"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        );
      }
    }
  ];

  return (
    <div className="p-0.5 sm:p-1 space-y-0.5">
      {/* ── Header – ultra compact ── */}
      <div className="flex items-center justify-between gap-1 p-1 bg-white rounded border border-gray-100 shadow-sm">
        <div className="flex items-center gap-1">
          <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
          <h1 className="text-[9px] font-bold text-gray-800">Reviews</h1>
          <span className="text-[7px] text-gray-400 hidden sm:inline">Moderation</span>
        </div>
        <Button
          onClick={fetchReviews}
          variant="outline"
          size="sm"
          className="h-5 text-[7px] px-1.5 rounded"
        >
          <RefreshCcw className={`w-2.5 h-2.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      {/* ── DataTable – micro cells ── */}
      <div className="bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center p-4">
            <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-blue-600" />
          </div>
        ) : reviews.length === 0 ? (
          <div className="text-center p-4 text-gray-400 text-[8px]">
            <Star className="w-5 h-5 mx-auto mb-1 text-gray-300" />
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