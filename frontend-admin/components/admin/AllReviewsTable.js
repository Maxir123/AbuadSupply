import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { MdStar, MdDelete, MdCheckCircle } from 'react-icons/md';
import { FiRefreshCcw } from 'react-icons/fi';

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

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <MdStar className="text-yellow-500" /> Reviews Moderation
          </h1>
          <p className="text-sm text-gray-500 mt-1">Manage and moderate product reviews</p>
        </div>
        <button 
          onClick={fetchReviews}
          className="flex items-center gap-2 bg-white border border-gray-200 text-gray-600 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
        >
          <FiRefreshCcw className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex justify-center p-12">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600" />
          </div>
        ) : reviews.length === 0 ? (
          <div className="text-center p-12 text-gray-500">
            <MdStar className="text-4xl mx-auto mb-3 text-gray-300" />
            <p>No reviews found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Product</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Customer</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Rating</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase max-w-md">Comment</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-center">Status</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {reviews.map((review) => (
                  <tr key={review._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900 truncate max-w-[200px]">
                        {review.productId?.name || 'Unknown Product'}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900">{review.user?.name || 'Unknown'}</p>
                      <p className="text-xs text-gray-500">{review.user?.email}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex text-yellow-400">
                        {[...Array(5)].map((_, i) => (
                          <MdStar key={i} className={i < review.rating ? 'text-yellow-400' : 'text-gray-200'} />
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 max-w-md">
                      <p className="text-sm text-gray-700 truncate">{review.comment || 'No comment'}</p>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${review.isApproved ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {review.isApproved ? 'Approved' : 'Hidden'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => handleToggleApproval(review._id, review.isApproved)}
                          disabled={actionLoading === review._id}
                          title={review.isApproved ? "Hide Review" : "Approve Review"}
                          className={`p-2 rounded-lg transition-colors ${review.isApproved ? 'bg-orange-50 text-orange-600 hover:bg-orange-100' : 'bg-green-50 text-green-600 hover:bg-green-100'}`}
                        >
                          <MdCheckCircle />
                        </button>
                        <button 
                          onClick={() => handleDelete(review._id)}
                          disabled={actionLoading === review._id}
                          title="Delete Review"
                          className="p-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-colors"
                        >
                          <MdDelete />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AllReviewsTable;
