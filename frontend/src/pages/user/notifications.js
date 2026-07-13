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
      const res = await axios.get(`${API_URL}/api/notifications`, { withCredentials: true });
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
      await axios.put(`${API_URL}/api/notifications/${id}/read`, {}, { withCredentials: true });
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
    } catch (err) {
      console.error('Failed to mark read', err);
    }
  };

  const markAllRead = async () => {
    try {
      await axios.put(`${API_URL}/api/notifications/read-all`, {}, { withCredentials: true });
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      toast.success('All marked as read');
    } catch (err) {
      toast.error('Failed to mark all as read');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 py-2">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          <p className="text-gray-500 text-sm mt-1">Updates on your orders, account, and more</p>
        </div>
        {notifications.some(n => !n.isRead) && (
          <button 
            onClick={markAllRead}
            className="flex items-center gap-1 text-sm font-medium text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg hover:bg-blue-100 transition-colors"
          >
            <FiCheck /> Mark all as read
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {notifications.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <FiBell className="text-4xl mx-auto mb-3" />
            <p className="font-medium text-gray-900">All caught up!</p>
            <p className="text-sm mt-1">You have no new notifications.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {notifications.map((n) => (
              <div 
                key={n._id} 
                onClick={() => !n.isRead && markAsRead(n._id)}
                className={`flex gap-4 p-5 transition-colors ${!n.isRead ? 'bg-blue-50/50 hover:bg-blue-50 cursor-pointer' : 'hover:bg-gray-50'}`}
              >
                <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${getColorForType(n.type)}`}>
                  {getIconForType(n.type)}
                </div>
                <div className="flex-1">
                  <p className={`text-sm ${!n.isRead ? 'text-gray-900 font-medium' : 'text-gray-700'}`}>
                    {n.message}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    {new Date(n.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                {!n.isRead && (
                  <div className="flex-shrink-0 flex items-center">
                    <span className="w-2.5 h-2.5 bg-blue-600 rounded-full"></span>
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
    <div className="flex flex-col min-h-screen">
      <Head>
        <title>Notifications | AbuadSupply</title>
      </Head>
      <Header />
      <div className="flex flex-1 bg-gray-100">
        <div className="w-0 md:w-[100px] lg:w-[330px] bg-white shrink-0">
          <ProfileSideBar active={9} />
        </div>
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <NotificationsContent />
        </div>
      </div>
    </div>
  );
};

export default withUserAuth(NotificationsPage);
