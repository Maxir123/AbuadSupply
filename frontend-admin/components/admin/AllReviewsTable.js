import React, { useState, useEffect } from 'react';
import axios from 'axios';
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
      const res = await axios.get(`${API_URL}/api/admin/reviews`, { withCredentials: true });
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
      await axios.put(`${API_URL}/api/admin/reviews/${id}/approval`, {
        isApproved: !currentStatus
      }, { withCredentials: true });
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
      await axios.delete(`${API_URL}/api/admin/reviews/${id}`, { withCredentials: true });
      toast.success('Review deleted successfully');
      fetchReviews();
    } catch (error) {
      toast.error('Failed to delete review');
    } finally {
      setActionLoading(null);
    }
  };

  const columns = [
    {
      accessorKey: "productId",
      header: "Product",
      cell: ({ row }) => (
        <p className="font-medium text-gray-900 truncate max-w-[200px]">
          {row.original.productId?.name || 'Unknown Product'}
        </p>
      )
    },
    {
      accessorKey: "user",
      header: "Customer",
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-gray-900">{row.original.user?.name || 'Unknown'}</p>
          <p className="text-xs text-gray-500">{row.original.user?.email}</p>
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
        <p className="text-sm text-gray-700 truncate max-w-md">{row.original.comment || 'No comment'}</p>
      )
    },
    {
      accessorKey: "isApproved",
      header: "Status",
      cell: ({ row }) => (
        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${row.original.isApproved ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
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
          <div className="flex justify-end gap-2">
            <button 
              onClick={() => handleToggleApproval(review._id, review.isApproved)}
              disabled={actionLoading === review._id}
              title={review.isApproved ? "Hide Review" : "Approve Review"}
              className={`p-2 rounded-lg transition-colors ${review.isApproved ? 'bg-orange-50 text-orange-600 hover:bg-orange-100' : 'bg-green-50 text-green-600 hover:bg-green-100'}`}
            >
              <CheckCircle className="w-4 h-4" />
            </button>
            <button 
              onClick={() => handleDelete(review._id)}
              disabled={actionLoading === review._id}
              title="Delete Review"
              className="p-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        );
      }
    }
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Star className="text-yellow-500 w-6 h-6 fill-yellow-500" /> Reviews Moderation
          </h1>
          <p className="text-sm text-gray-500 mt-1">Manage and moderate product reviews</p>
        </div>
        <Button 
          onClick={fetchReviews}
          variant="outline"
          className="flex items-center gap-2"
        >
          <RefreshCcw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex justify-center p-12">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600" />
          </div>
        ) : reviews.length === 0 ? (
          <div className="text-center p-12 text-gray-500">
            <Star className="w-10 h-10 mx-auto mb-3 text-gray-300" />
            <p>No reviews found.</p>
          </div>
        ) : (
          <div className="p-4">
            <DataTable columns={columns} data={reviews} searchKey="comment" />
          </div>
        )}
      </div>
    </div>
  );
};

export default AllReviewsTable;
