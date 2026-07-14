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
      await axios.post(`${API_URL}/api/reports`, {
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
    <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-1.5">
      <div className="bg-white rounded-xl p-3 w-full max-w-xs mx-auto shadow-xl animate-fade-in">
        <button 
          onClick={onClose}
          className="float-right text-gray-400 hover:text-gray-700 transition -mt-0.5 -mr-0.5"
        >
          <FiX className="text-base" />
        </button>
        
        <div className="flex items-center gap-1.5 mb-2">
          <div className="bg-red-100 text-red-600 p-1 rounded-full">
            <FiAlertTriangle className="text-sm" />
          </div>
          <div>
            <h2 className="text-xs font-bold text-gray-900">Report {targetType}</h2>
            <p className="text-[8px] text-gray-500 truncate max-w-[180px]">{targetName}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-1.5">
          <div>
            <label className="block text-[9px] font-medium text-gray-700 mb-0.5">Reason</label>
            <select 
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-1 text-[9px] focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none"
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
            <label className="block text-[9px] font-medium text-gray-700 mb-0.5">Description (Optional)</label>
            <textarea 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="More details..."
              className="w-full border border-gray-300 rounded-lg p-1.5 text-[9px] focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none resize-none"
              rows={2}
              maxLength={500}
            />
            <p className="text-[7px] text-gray-400 text-right mt-0.5">{description.length}/500</p>
          </div>

          <div className="flex gap-1 pt-1">
            <button 
              type="button" 
              onClick={onClose}
              className="flex-1 px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium transition text-[9px]"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={submitting}
              className="flex-1 px-2 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition text-[9px] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {submitting ? (
                <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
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