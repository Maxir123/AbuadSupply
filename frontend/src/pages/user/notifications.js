import React, { useEffect, useState } from 'react';
import Header from '@/components/layout/Header';
import ProfileSideBar from '@/components/user/layout/ProfileSideBar';
import withUserAuth from '@/lib/withUserAuth';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCategories } from '@/redux/slices/categorySlice';
import Head from 'next/head';
import axios from '@/utils/axiosInstance';
import { FiBell, FiCheck, FiShoppingBag, FiCreditCard, FiRotateCcw, FiAlertTriangle, FiGift, FiAward, FiInfo } from 'react-icons/fi';
import { toast } from 'react-toastify';

const API_URL = process.env.NEXT_PUBLIC_SERVER_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const getIconForType = (type) => {
  switch (type) {
    case 'order_update': return <FiShoppingBag />;
    case 'payment_received': return <FiCreditCard />;
    case 'return_update': return <FiRotateCcw />;
    case 'dispute_update': return <FiAlertTriangle />;
    case 'referral_reward': return <FiGift />;
    case 'loyalty_points': return <FiAward />;
    default: return <FiInfo />;
  }
};

const getColorForType = (type) => {
  switch (type) {
    case 'order_update': return 'bg-blue-100 text-blue-600';
    case 'payment_received': return 'bg-green-100 text-green-600';
    case 'return_update': return 'bg-orange-100 text-orange-600';
    case 'dispute_update': return 'bg-red-100 text-red-600';
    case 'referral_reward': return 'bg-purple-100 text-purple-600';
    case 'loyalty_points': return 'bg-yellow-100 text-yellow-600';
    default: return 'bg-gray-100 text-gray-600';
  }
};

const NotificationsContent = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`/api/notifications`, { withCredentials: true });
      setNotifications(res.data.notifications || []);
    } catch (error) {
      console.error('Failed to load notifications', error);
      toast.error('Could not load notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const markAsRead = async (id) => {
    try {
      await axios.put(`/api/notifications/${id}/read`, {}, { withCredentials: true });
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
    } catch (err) {
      console.error('Failed to mark read', err);
    }
  };

  const markAllRead = async () => {
    try {
      await axios.put(`/api/notifications/read-all`, {}, { withCredentials: true });
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      toast.success('All marked as read');
    } catch (err) {
      toast.error('Failed to mark all as read');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 sm:h-12 sm:w-12 border-t-2 border-b-2 border-blue-500" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4 sm:space-y-6 py-1.5 md:py-1 sm:py-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-gray-900">Notifications</h1>
          <p className="text-gray-500 text-sm md:text-xs sm:text-sm mt-0.5 sm:mt-1">Updates on your orders, account, and more</p>
        </div>
        {notifications.some(n => !n.isRead) && (
          <button
            onClick={markAllRead}
            className="flex items-center gap-1 text-sm md:text-xs sm:text-sm font-medium text-blue-600 bg-blue-50 px-2.5 sm:px-3 py-1.5 md:py-1 sm:py-1.5 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap"
          >
            <FiCheck className="text-sm md:text-xs sm:text-sm" /> Mark all as read
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {notifications.length === 0 ? (
          <div className="text-center py-12 sm:py-16 text-gray-400">
            <FiBell className="text-4xl sm:text-5xl mx-auto mb-2 sm:mb-3" />
            <p className="font-medium text-gray-900 text-sm sm:text-base">All caught up!</p>
            <p className="text-sm md:text-xs sm:text-sm mt-1">You have no new notifications.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {notifications.map((n) => (
              <div
                key={n._id}
                onClick={() => !n.isRead && markAsRead(n._id)}
                className={`flex gap-3 sm:gap-4 p-3 sm:p-5 transition-colors ${!n.isRead ? 'bg-blue-50/50 hover:bg-blue-50 cursor-pointer' : 'hover:bg-gray-50'}`}
              >
                <div className={`flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center ${getColorForType(n.type)}`}>
                  <span className="text-sm sm:text-base">{getIconForType(n.type)}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-xs sm:text-sm ${!n.isRead ? 'text-gray-900 font-medium' : 'text-gray-700'}`}>
                    {n.message}
                  </p>
                  <p className="text-[10px] sm:text-xs text-gray-400 mt-0.5 sm:mt-1">
                    {new Date(n.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                {!n.isRead && (
                  <div className="flex-shrink-0 flex items-center">
                    <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 bg-blue-600 rounded-full"></span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const NotificationsPage = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  return (
     <div className="flex flex-col h-dvh bg-gray-50">
      <Head>
        <title>Notifications | AbuadSupply</title>
      </Head>
      <Header />
      <div className="flex flex-1 min-h-0 overflow-hidden">

        {/* Sidebar – hidden on mobile, visible on md+ */}
        <div className="hidden md:block w-[100px] lg:w-[280px] bg-white shrink-0 border-r border-gray-200">
          <ProfileSideBar active={9} />
        </div>
        <div className="flex-1 min-h-0 overscroll-contain overflow-y-auto px-2 sm:px-4 py-2 sm:py-6 md:py-8" style={{ WebkitOverflowScrolling: 'touch' }}>
          <NotificationsContent />
        </div>
      </div>
    </div>
  );
};

export default withUserAuth(NotificationsPage);