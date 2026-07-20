import React, { useState } from 'react';
import axios from '@/utils/axiosInstance';
import { FiX, FiAlertTriangle } from 'react-icons/fi';
import { toast } from 'react-toastify';
import { useSelector } from 'react-redux';
import { useRouter } from 'next/router';

const API_URL = process.env.NEXT_PUBLIC_SERVER_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const ReportModal = ({ isOpen, onClose, targetType, targetId, targetName }) => {
  const { userInfo } = useSelector((state) => state.user);
  const router = useRouter();
  const [reason, setReason] = useState('counterfeit');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!userInfo) {
      toast.error('Please log in');
      router.push('/login');
      return;
    }
    try {
      setSubmitting(true);
      await axios.post(`/api/reports`, {
        targetType,
        targetId,
        reason,
        description
      }, { withCredentials: true });
      toast.success(`Report submitted.`);
      onClose();
      setDescription('');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-900 z-[9999] flex items-center justify-center p-2 sm:p-4">
      {/* Solid backdrop – no transparency */}
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-xs sm:max-w-sm md:max-w-md mx-auto p-4 sm:p-5 md:p-6 animate-fade-in">
        <button 
          onClick={onClose}
          className="float-right text-gray-400 hover:text-gray-700 transition -mt-1 -mr-1"
        >
          <FiX className="text-lg sm:text-xl" />
        </button>
        
        <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
          <div className="bg-red-100 text-red-600 p-1.5 sm:p-2 rounded-full">
            <FiAlertTriangle className="text-base sm:text-lg" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base md:text-lg font-bold text-gray-900">
              Report {targetType}
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 truncate max-w-[180px] sm:max-w-[220px] md:max-w-[280px]">
              {targetName}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
          <div>
            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
              Reason
            </label>
            <select 
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-2 sm:p-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none bg-white"
              required
            >
              <option value="counterfeit">Counterfeit</option>
              <option value="inappropriate">Inappropriate</option>
              <option value="spam">Spam</option>
              <option value="scam">Scam</option>
              <option value="offensive">Offensive</option>
              <option value="wrong_info">Wrong Info</option>
              <option value="poor_quality">Poor Quality</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
              Description (Optional)
            </label>
            <textarea 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="More details..."
              className="w-full border border-gray-300 rounded-lg p-2 sm:p-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none resize-none bg-white"
              rows={3}
              maxLength={500}
            />
            <p className="text-[10px] sm:text-xs text-gray-400 text-right mt-1">
              {description.length}/500
            </p>
          </div>

          <div className="flex gap-2 pt-1">
            <button 
              type="button" 
              onClick={onClose}
              className="flex-1 px-3 py-1.5 sm:py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium transition text-xs sm:text-sm"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={submitting}
              className="flex-1 px-3 py-1.5 sm:py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition text-xs sm:text-sm disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {submitting ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                'Submit'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReportModal;