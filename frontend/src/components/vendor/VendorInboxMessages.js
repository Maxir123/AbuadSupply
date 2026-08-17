/* eslint-disable @next/next/no-img-element */
import React, { useState, useEffect, useCallback, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Search,
  Send,
  Paperclip,
  ArrowLeft,
  MoreVertical,
  Bell,
  Trash2,
  CheckCircle,
  Loader2,
  MessageSquare,
} from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";
import {
  fetchVendorNotifications,
  fetchVendorNotificationCount,
  markVendorNotificationAsRead,
  deleteVendorNotification,
} from "@/redux/slices/vendorSlice";
import { toast } from "react-toastify";
import { useSocket } from "../../../contexts/SocketContext";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

const VendorInboxMessages = () => {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const dispatch = useDispatch();
  const socket = useSocket();
  const { vendorInfo, notifications, notificationCount } = useSelector((state) => state.vendors);

  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [showConversationList, setShowConversationList] = useState(true);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [typingUser, setTypingUser] = useState(null);
  const [notificationsDrawerOpen, setNotificationsDrawerOpen] = useState(false);

  // Typing timeout ref — needed to clear the "is typing" indicator after inactivity
  const typingTimeoutRef = useRef(null);
  const messagesEndRef = useRef(null);
  
  // Guard against concurrent ensure-admin calls in React Strict Mode
  const initializingConversation = useRef(false);

  // ── Fetch conversations ────────────────────────────────────────────────────
  const fetchConversations = useCallback(async () => {
    if (!vendorInfo?._id) return;
    setLoadingConversations(true);
    try {
      const { data } = await axiosInstance.get("/api/vendors/conversations", {
        withCredentials: true,
      });
      setConversations(data.conversations || []);
    } catch (err) {
      console.error("Failed to fetch conversations", err);
    } finally {
      setLoadingConversations(false);
    }
  }, [vendorInfo?._id]);

  // ── Fetch messages ─────────────────────────────────────────────────────────
  const fetchMessages = useCallback(async (conversationId) => {
    if (!conversationId) return;
    try {
      const { data } = await axiosInstance.get(
        `/api/vendors/messages/${conversationId}`,
        { withCredentials: true }
      );
      setMessages(data.messages || []);
    } catch (err) {
      console.error("Failed to fetch messages", err);
    }
  }, []);

  const refreshNotifications = useCallback(() => {
    dispatch(fetchVendorNotificationCount());
    dispatch(fetchVendorNotifications());
  }, [dispatch]);

  // ── On mount: ensure the single vendor↔admin conversation exists, then open it ──
  const ensureAdminConversation = useCallback(async () => {
    if (!vendorInfo?._id) return;
    if (initializingConversation.current) return;
    initializingConversation.current = true;
    
    try {
      const { data } = await axiosInstance.post(
        "/api/vendors/conversations/ensure-admin",
        {},
        { withCredentials: true }
      );
      if (data.success && data.conversation) {
        const convo = data.conversation;
        setConversations(prev => {
          // Add it to the list if it's not already there
          if (!prev.find(c => c._id === convo._id)) {
            return [convo, ...prev];
          }
          return prev;
        });
        // Auto-open the conversation
        setSelectedConversation(convo);
        fetchMessages(convo._id);
      }
    } catch (err) {
      console.error("Failed to ensure admin conversation", err);
      // Fallback: just fetch whatever conversations exist
      fetchConversations();
    } finally {
      initializingConversation.current = false;
    }
  }, [vendorInfo?._id, fetchMessages, fetchConversations]);

  // ── Socket event listeners ─────────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (message) => {
      if (selectedConversation?._id === message.conversationId) {
        setMessages((prev) => [...prev, message]);
      }
      fetchConversations();
    };

    const handleMessageNotification = ({ conversationId, senderName, text }) => {
      toast.info(`${senderName}: ${text}`);
      fetchConversations();
    };

    const handleUserTyping = ({ conversationId, senderName, isTyping }) => {
      if (selectedConversation?._id === conversationId) {
        setTypingUser(isTyping ? senderName : null);
      }
    };

    // Real-time presence: when admin comes online/offline, update the conversation
    const handleUserOnline = ({ userId }) => {
      setConversations((prev) =>
        prev.map((conv) =>
          conv.otherParticipant?._id?.toString() === userId
            ? { ...conv, otherParticipant: { ...conv.otherParticipant, online: true } }
            : conv
        )
      );
      setSelectedConversation((prev) => {
        if (!prev) return prev;
        if (prev.otherParticipant?._id?.toString() === userId) {
          return { ...prev, otherParticipant: { ...prev.otherParticipant, online: true } };
        }
        return prev;
      });
    };

    const handleUserOffline = ({ userId }) => {
      setConversations((prev) =>
        prev.map((conv) =>
          conv.otherParticipant?._id?.toString() === userId
            ? { ...conv, otherParticipant: { ...conv.otherParticipant, online: false } }
            : conv
        )
      );
      setSelectedConversation((prev) => {
        if (!prev) return prev;
        if (prev.otherParticipant?._id?.toString() === userId) {
          return { ...prev, otherParticipant: { ...prev.otherParticipant, online: false } };
        }
        return prev;
      });
    };

    socket.on("new-message", handleNewMessage);
    socket.on("message-notification", handleMessageNotification);
    socket.on("user-typing", handleUserTyping);
    socket.on("user-online", handleUserOnline);
    socket.on("user-offline", handleUserOffline);

    return () => {
      socket.off("new-message", handleNewMessage);
      socket.off("message-notification", handleMessageNotification);
      socket.off("user-typing", handleUserTyping);
      socket.off("user-online", handleUserOnline);
      socket.off("user-offline", handleUserOffline);
    };
  }, [socket, selectedConversation, fetchConversations]);

  // ── Join/leave conversation room ──────────────────────────────────────────
  useEffect(() => {
    if (!socket || !selectedConversation) return;
    socket.emit("join-conversation", selectedConversation._id);
    return () => {
      socket.emit("leave-conversation", selectedConversation._id);
    };
  }, [socket, selectedConversation]);

  // ── Auto-scroll to latest message ─────────────────────────────────────────
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // ── Send message ──────────────────────────────────────────────────────────
  const sendMessage = useCallback(async () => {
    if (!newMessage.trim() || !selectedConversation) return;
    setSendingMessage(true);

    // Clear typing indicator immediately on send
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    if (socket && selectedConversation) {
      socket.emit("typing", {
        conversationId: selectedConversation._id,
        isTyping: false,
        senderName: vendorInfo?.name,
      });
    }

    try {
      if (socket && socket.connected) {
        const receiverId = selectedConversation.otherParticipant?._id;
        socket.emit("send-message", {
          conversationId: selectedConversation._id,
          text: newMessage,
          receiverId,
        });
        setNewMessage("");
      } else {
        await axiosInstance.post(
          `/api/vendors/messages/${selectedConversation._id}`,
          { text: newMessage },
          { withCredentials: true }
        );
        setNewMessage("");
        await fetchMessages(selectedConversation._id);
        await fetchConversations();
      }
    } catch (err) {
      console.error("Failed to send message", err);
      toast.error("Could not send message");
    } finally {
      setSendingMessage(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newMessage, selectedConversation, socket, vendorInfo?._id, fetchMessages, fetchConversations]);

  // ── Typing indicator with debounced clear ────────────────────────────────
  const handleTyping = (e) => {
    const value = e.target.value;
    setNewMessage(value);
    if (socket && selectedConversation) {
      socket.emit("typing", {
        conversationId: selectedConversation._id,
        isTyping: value.length > 0,
        senderName: vendorInfo?.name,
      });
      // Clear typing indicator after 2 s of inactivity
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit("typing", {
          conversationId: selectedConversation._id,
          isTyping: false,
          senderName: vendorInfo?.name,
        });
      }, 2000);
    }
  };

  // Cleanup typing timeout on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, []);

  // ── On mount / vendor ready ───────────────────────────────────────────────
  useEffect(() => {
    if (!vendorInfo) return;
    ensureAdminConversation();
    refreshNotifications();
    const interval = setInterval(() => {
      fetchConversations();
      refreshNotifications();
      if (selectedConversation) {
        fetchMessages(selectedConversation._id);
      }
    }, 30000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vendorInfo?._id]);

  const handleSelectConversation = (conv) => {
    setSelectedConversation(conv);
    setTypingUser(null);
    fetchMessages(conv._id);
    if (isMobile) setShowConversationList(false);
  };

  const handleBackToList = () => setShowConversationList(true);

  // Fix: when searchTerm is empty show all; only filter when user types
  const filteredConversations = conversations.filter((conv) => {
    if (!searchTerm.trim()) return true;
    return conv.otherParticipant?.name?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const handleMarkAsRead = (id) => {
    dispatch(markVendorNotificationAsRead(id));
  };
  const handleDeleteNotification = (id) => {
    dispatch(deleteVendorNotification(id));
  };

  // ── Conversation list ──────────────────────────────────────────────────────
  const renderConversationList = () => (
    <div className={`flex-col w-full md:w-72 lg:w-80 border-r border-gray-200 bg-white flex-shrink-0 h-full ${!isMobile || showConversationList ? 'flex' : 'hidden'}`}>
      <div className="p-2 sm:p-3 md:p-4 border-b border-gray-100">
        <h2 className="text-[10px] sm:text-xs md:text-sm font-semibold text-gray-800 mb-1 sm:mb-2">Messages</h2>
        <div className="relative">
          <Search className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4" />
          <Input
            className="pl-6 sm:pl-8 h-7 sm:h-8 md:h-9 lg:h-10 text-[9px] sm:text-xs md:text-sm bg-gray-50/50 rounded-lg"
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="flex-1 min-h-0 overscroll-contain overflow-y-auto overflow-x-hidden" style={{ WebkitOverflowScrolling: 'touch' }}>
        <div className="px-3 sm:px-4 py-4 sm:py-6 md:py-8">
          {loadingConversations ? (
            <div className="flex justify-center p-4"><Loader2 className="w-5 md:w-4 h-5 md:h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 animate-spin text-blue-500" /></div>
          ) : filteredConversations.length === 0 ? (
            <div className="p-4 text-center text-[9px] sm:text-xs text-gray-400">No conversations.</div>
          ) : (
            filteredConversations.map((conv) => {
              const other = conv.otherParticipant;
              const lastMsg = conv.lastMessage || "No messages";
              const lastTime = conv.lastMessageTime
                ? new Date(conv.lastMessageTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                : "";
              const unreadCount = conv.unreadCount || 0;
              const isSelected = selectedConversation?._id === conv._id;
              return (
                <button
                  key={conv._id}
                  onClick={() => handleSelectConversation(conv)}
                  className={`w-full flex items-center px-2 sm:px-3 md:px-4 py-2 sm:py-3 border-b border-gray-50 hover:bg-gray-50 transition-colors text-left ${isSelected ? 'bg-blue-50/50' : ''}`}
                >
                  <div className="relative flex-shrink-0">
                    <img
                      src={other?.avatar?.url || "/default-avatar.png"}
                      alt={other?.name || "Admin"}
                      className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-full object-cover border border-gray-200"
                    />
                    {other?.online && (
                      <span className="absolute bottom-0 right-0 w-2 h-2 sm:w-2.5 sm:h-2.5 md:w-3 md:h-3 bg-green-500 border border-white rounded-full"></span>
                    )}
                  </div>
                  <div className="ml-2 sm:ml-3 md:ml-4 flex-1 overflow-hidden">
                    <div className="flex justify-between items-baseline mb-0.5">
                      <span className={`text-[9px] sm:text-xs md:text-sm truncate ${unreadCount > 0 ? 'font-semibold text-gray-900' : 'font-medium text-gray-700'}`}>
                        {other?.name || "AbuadSupply Admin"}
                      </span>
                      <span className="text-[8px] sm:text-[10px] md:text-xs text-gray-400 flex-shrink-0 ml-1">{lastTime}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <p className={`text-[8px] sm:text-[10px] md:text-xs truncate ${unreadCount > 0 ? 'text-gray-900 font-medium' : 'text-gray-400'}`}>
                        {lastMsg}
                      </p>
                      {unreadCount > 0 && (
                        <span className="ml-1 bg-blue-600 text-white text-[7px] sm:text-[8px] md:text-[10px] font-medium px-2 md:px-1 sm:px-1.5 md:px-2 py-0.5 rounded-full">
                          {unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );

  // ── Chat area ──────────────────────────────────────────────────────────────
  const renderChatArea = () => {
    if (!selectedConversation) {
      return (
        <div className={`flex-1 flex-col items-center justify-center bg-gray-50 ${!isMobile || !showConversationList ? 'flex' : 'hidden'}`}>
          <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 mb-2 sm:mb-3 md:mb-4 rounded-full bg-white border border-gray-200 flex items-center justify-center shadow-sm">
            <Search className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 text-gray-300" />
          </div>
          <h3 className="text-[10px] sm:text-xs md:text-sm font-medium text-gray-600">Select a conversation</h3>
        </div>
      );
    }

    const other = selectedConversation.otherParticipant;
    return (
      <div className={`flex-1 flex flex-col bg-gray-50 h-full ${!isMobile || !showConversationList ? 'flex' : 'hidden'}`}>
        {/* Chat Header */}
        <div className="px-2 sm:px-3 md:px-4 py-1.5 md:py-1.5 sm:py-2 md:py-3 border-b border-gray-200 bg-white flex items-center gap-2 sm:gap-3">
          {isMobile && (
            <button onClick={handleBackToList} className="p-0.5 sm:p-1 text-gray-500 hover:bg-gray-100 rounded-full transition-colors">
              <ArrowLeft className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5" />
            </button>
          )}
          <img
            src={other?.avatar?.url || "/default-avatar.png"}
            alt={other?.name || "AbuadSupply Admin"}
            className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-full object-cover border border-gray-200"
          />
          <div className="flex-1">
            <h3 className="text-[9px] sm:text-xs md:text-sm font-semibold text-gray-900">
              {other?.name || "AbuadSupply Admin"}
            </h3>
            <p className="text-[7px] sm:text-[8px] md:text-[10px] text-gray-400">
              {typingUser
                ? <span className="text-blue-500 italic">{typingUser} is typing...</span>
                : (other?.online ? "Online" : "Offline")}
            </p>
          </div>
          <button className="p-0.5 sm:p-1 text-gray-400 hover:bg-gray-100 rounded-full transition-colors">
            <MoreVertical className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 min-h-0 overscroll-contain overflow-y-auto p-2 sm:p-3 md:p-4 space-y-1.5 sm:space-y-2 md:space-y-3" style={{ WebkitOverflowScrolling: 'touch' }}>
          {messages.map((msg) => {
            const isMe = msg.sender === vendorInfo?._id;
            return (
              <div key={msg._id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] px-2 sm:px-3 md:px-4 py-1 sm:py-1.5 md:py-2 rounded-xl shadow-sm ${isMe ? 'bg-blue-600 text-white rounded-br-none' : 'bg-white text-gray-800 border border-gray-200 rounded-bl-none'}`}>
                  <p className="text-[9px] sm:text-xs md:text-sm whitespace-pre-wrap break-words">{msg.text}</p>
                  <span className={`text-[7px] sm:text-[8px] md:text-[10px] block mt-0.5 text-right ${isMe ? 'text-blue-100' : 'text-gray-400'}`}>
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-1.5 sm:p-2 md:p-3 bg-white border-t border-gray-200 flex items-center gap-1 sm:gap-1.5 md:gap-2">
          <Button variant="ghost" size="icon" className="h-6 w-6 sm:h-7 sm:w-7 md:h-8 md:w-8 text-gray-400 hover:bg-gray-100 rounded-full shrink-0">
            <Paperclip className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5" />
          </Button>
          <Input
            className="flex-1 h-6 sm:h-7 md:h-8 lg:h-9 text-[8px] sm:text-xs md:text-sm bg-gray-50/50 rounded-full px-2 sm:px-3 md:px-4"
            placeholder="Type..."
            value={newMessage}
            onChange={handleTyping}
            onKeyDown={(e) => e.key === "Enter" && !sendingMessage && sendMessage()}
            disabled={sendingMessage}
          />
          <Button
            onClick={sendMessage}
            disabled={!newMessage.trim() || sendingMessage}
            size="icon"
            className="h-6 w-6 sm:h-7 sm:w-7 md:h-8 md:w-8 rounded-full shrink-0"
          >
            {sendingMessage ? <Loader2 className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 animate-spin" /> : <Send className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 ml-0.5" />}
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col min-h-0 bg-gray-50/30 p-0.5 sm:p-1 md:p-2 space-y-0.5 sm:space-y-1 md:space-y-2">
      {/* Top Header */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-1.5 sm:p-2 md:p-3 lg:p-4 flex justify-between items-center">
          <div className="flex items-center gap-1.5 sm:gap-2 md:gap-3">
            <div className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 lg:w-10 lg:h-10 rounded-lg bg-blue-50 flex items-center justify-center border border-blue-100">
              <MessageSquare className="text-blue-600 w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 lg:w-6 lg:h-6" />
            </div>
            <div>
              <h1 className="text-[9px] sm:text-xs md:text-sm lg:text-base font-bold tracking-tight text-gray-900">Inbox</h1>
              <p className="text-[7px] sm:text-[8px] md:text-[10px] lg:text-xs text-gray-400">Chat with AbuadSupply Admin</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setNotificationsDrawerOpen(true)}
            className="relative h-6 w-6 sm:h-7 sm:w-7 md:h-8 md:w-8 lg:h-9 lg:w-9 border-gray-200"
          >
            <Bell className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 lg:w-5 lg:h-5 text-gray-500" />
            {notificationCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 sm:-top-1 sm:-right-1 flex h-5 md:h-4 md:h-3.5 w-5 md:w-4 md:w-3.5 sm:h-4 sm:w-4 md:h-5 md:w-5 items-center justify-center rounded-full bg-red-500 text-[6px] sm:text-[7px] md:text-[8px] font-bold text-white ring-1 ring-white">
                {notificationCount > 99 ? "99+" : notificationCount}
              </span>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Main Container */}
      <Card className="shadow-sm border-gray-200 overflow-hidden flex-1 min-h-0 flex flex-col">
        <div className="flex flex-1 min-h-0">
          {renderConversationList()}
          {renderChatArea()}
        </div>
      </Card>

      {/* Notifications Drawer */}
      <Sheet open={notificationsDrawerOpen} onOpenChange={setNotificationsDrawerOpen}>
        <SheetContent className="w-full sm:max-w-sm md:max-w-md p-0 flex flex-col bg-white">
          <SheetHeader className="p-2 sm:p-3 md:p-4 border-b border-gray-100 bg-gray-50/50">
            <SheetTitle className="text-[10px] sm:text-xs md:text-sm font-semibold">Notifications</SheetTitle>
          </SheetHeader>
          <div className="flex-1 min-h-0 overscroll-contain overflow-y-auto p-2 sm:p-3 md:p-4 space-y-1.5 sm:space-y-2 md:space-y-3" style={{ WebkitOverflowScrolling: 'touch' }}>
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-32 sm:h-40 md:h-48 text-gray-300">
                <Bell className="w-5 h-5 sm:w-6 sm:h-6 md:w-8 md:h-8 mb-1 sm:mb-2 opacity-30" />
                <p className="text-[8px] sm:text-xs md:text-sm">No notifications</p>
              </div>
            ) : (
              notifications.map((n) => (
                <div key={n._id} className={`p-1.5 sm:p-2 md:p-3 rounded-lg border transition-colors flex flex-col gap-1 sm:gap-1.5 md:gap-2 ${n.isRead ? 'bg-white border-gray-100' : 'bg-blue-50/50 border-blue-100'}`}>
                  <p className="text-[8px] sm:text-xs md:text-sm text-gray-700 leading-tight">{n.message}</p>
                  <div className="flex justify-end gap-1 sm:gap-1.5 md:gap-2">
                    {!n.isRead && (
                      <Button variant="ghost" size="icon" onClick={() => handleMarkAsRead(n._id)} className="h-5 w-5 sm:h-6 sm:w-6 md:h-7 md:w-7 text-blue-600 hover:bg-blue-100">
                        <CheckCircle className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-3.5 sm:h-3.5" />
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" onClick={() => handleDeleteNotification(n._id)} className="h-5 w-5 sm:h-6 sm:w-6 md:h-7 md:w-7 text-red-400 hover:bg-red-50">
                      <Trash2 className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-3.5 sm:h-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default VendorInboxMessages;
