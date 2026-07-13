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
      toast.error('You must be logged in to submit a report');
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
      
      toast.success(`Report submitted. Our team will review this ${targetType}.`);
      onClose();
      setDescription('');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-[9999] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl p-6 w-full max-w-md mx-auto relative shadow-2xl animate-fade-in">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 transition-colors"
        >
          <FiX className="text-xl" />
        </button>
        
        <div className="flex items-center gap-3 mb-5">
          <div className="bg-red-100 text-red-600 p-2 rounded-full">
            <FiAlertTriangle className="text-xl" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900">Report {targetType}</h2>
            <p className="text-xs text-gray-500 line-clamp-1">{targetName}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Reason for reporting</label>
            <select 
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none"
              required
            >
              <option value="counterfeit">Counterfeit / Fake</option>
              <option value="inappropriate">Inappropriate Content</option>
              <option value="spam">Spam / Misleading</option>
              <option value="scam">Scam / Fraud</option>
              <option value="offensive">Offensive</option>
              <option value="wrong_info">Wrong Information</option>
              <option value="poor_quality">Poor Quality</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description (Optional)</label>
            <textarea 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide more details to help us investigate..."
              className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none resize-none"
              rows={4}
              maxLength={500}
            />
            <p className="text-xs text-gray-400 mt-1 text-right">{description.length}/500</p>
          </div>

          <div className="flex gap-3 pt-2">
            <button 
              type="button" 
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg font-medium transition-colors text-sm"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={submitting}
              className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors text-sm disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {submitting ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                'Submit Report'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReportModal;
