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
  X,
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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

  // ---------- Conversations State ----------
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [showConversationList, setShowConversationList] = useState(true);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [typingUser, setTypingUser] = useState(null);

  // ---------- Notifications State ----------
  const [notificationsDrawerOpen, setNotificationsDrawerOpen] = useState(false);

  // ---------- Fetch all conversations ----------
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
  }, [vendorInfo]);

  // ---------- Fetch messages for a specific conversation ----------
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

  // ---------- Refresh notifications ----------
  const refreshNotifications = useCallback(() => {
    dispatch(fetchVendorNotificationCount());
    dispatch(fetchVendorNotifications());
  }, [dispatch]);

  // ---------- Socket Event Listeners ----------
  useEffect(() => {
    if (!socket) return;

    socket.on("new-message", (message) => {
      if (selectedConversation?._id === message.conversationId) {
        setMessages((prev) => [...prev, message]);
      }
      fetchConversations();
    });

    socket.on("message-notification", ({ conversationId, senderName, text }) => {
      toast.info(`${senderName}: ${text}`);
      fetchConversations();
    });

    socket.on("user-typing", ({ senderName, isTyping }) => {
      setTypingUser(isTyping ? senderName : null);
    });

    return () => {
      socket.off("new-message");
      socket.off("message-notification");
      socket.off("user-typing");
    };
  }, [socket, selectedConversation, fetchConversations]);

  // Join conversation room when selected
  useEffect(() => {
    if (!socket || !selectedConversation) return;
    socket.emit("join-conversation", selectedConversation._id);
    return () => {
      socket.emit("leave-conversation", selectedConversation._id);
    };
  }, [socket, selectedConversation]);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // ---------- Send a new message (socket first, fallback to HTTP) ----------
  const sendMessage = useCallback(async () => {
    if (!newMessage.trim() || !selectedConversation) return;
    setSendingMessage(true);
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
  }, [newMessage, selectedConversation, socket, fetchMessages, fetchConversations]);

  // Typing indicator handler
  const handleTyping = (e) => {
    const value = e.target.value;
    setNewMessage(value);
    if (socket && selectedConversation) {
      socket.emit("typing", {
        conversationId: selectedConversation._id,
        isTyping: value.length > 0,
        senderName: vendorInfo?.name,
      });
    }
  };

  // ---------- Polling fallback (every 30 seconds) ----------
  useEffect(() => {
    if (!vendorInfo) return;
    fetchConversations();
    refreshNotifications();

    const interval = setInterval(() => {
      fetchConversations();
      refreshNotifications();
      if (selectedConversation) {
        fetchMessages(selectedConversation._id);
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [vendorInfo, selectedConversation, fetchConversations, fetchMessages, refreshNotifications]);

  // ---------- Handle conversation selection ----------
  const handleSelectConversation = (conv) => {
    setSelectedConversation(conv);
    fetchMessages(conv._id);
    if (isMobile) setShowConversationList(false);
  };

  const handleBackToList = () => setShowConversationList(true);

  // Filter conversations by participant name
  const filteredConversations = conversations.filter((conv) =>
    conv.otherParticipant?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Notifications handlers
  const handleMarkAsRead = (id) => {
    dispatch(markVendorNotificationAsRead(id));
  };
  const handleDeleteNotification = (id) => {
    dispatch(deleteVendorNotification(id));
  };

  // ---------- Render conversation list (left panel) ----------
  const renderConversationList = () => (
    <div className={`flex-col w-full md:w-80 border-r border-gray-200 bg-white flex-shrink-0 h-full ${!isMobile || showConversationList ? 'flex' : 'hidden'}`}>
      <div className="p-4 border-b border-gray-100">
        <h2 className="text-xl font-semibold mb-4 text-gray-800">Messages</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            className="pl-9 bg-gray-50/50"
            placeholder="Search conversations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loadingConversations ? (
          <div className="flex justify-center p-8">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="p-8 text-center text-gray-500 text-sm">
            No conversations found.
          </div>
        ) : (
          filteredConversations.map((conv) => {
            const other = conv.otherParticipant;
            const lastMsg = conv.lastMessage || "No messages yet";
            const lastTime = conv.lastMessageTime
              ? new Date(conv.lastMessageTime).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "";
            const unreadCount = conv.unreadCount || 0;
            const isSelected = selectedConversation?._id === conv._id;

            return (
              <button
                key={conv._id}
                onClick={() => handleSelectConversation(conv)}
                className={`w-full flex items-center px-4 py-3 border-b border-gray-50 hover:bg-gray-50 transition-colors text-left ${isSelected ? 'bg-blue-50/50' : ''}`}
              >
                <div className="relative flex-shrink-0">
                  <img
                    src={other?.avatar?.url || "/default-avatar.png"}
                    alt={other?.name || "User"}
                    className="w-12 h-12 rounded-full object-cover border border-gray-200"
                  />
                  {other?.online && (
                    <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></span>
                  )}
                </div>
                <div className="ml-3 flex-1 overflow-hidden">
                  <div className="flex justify-between items-baseline mb-1">
                    <span className={`text-sm truncate ${unreadCount > 0 ? 'font-semibold text-gray-900' : 'font-medium text-gray-700'}`}>
                      {other?.name || "User"}
                    </span>
                    <span className="text-xs text-gray-400 flex-shrink-0 ml-2">
                      {lastTime}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <p className={`text-sm truncate ${unreadCount > 0 ? 'text-gray-900 font-medium' : 'text-gray-500'}`}>
                      {lastMsg}
                    </p>
                    {unreadCount > 0 && (
                      <span className="ml-2 bg-blue-600 text-white text-xs font-medium px-2 py-0.5 rounded-full">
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
  );

  // ---------- Render chat area (right panel) ----------
  const renderChatArea = () => {
    if (!selectedConversation) {
      return (
        <div className={`flex-1 flex-col items-center justify-center bg-gray-50 ${!isMobile || !showConversationList ? 'flex' : 'hidden'}`}>
          <div className="w-16 h-16 mb-4 rounded-full bg-white border border-gray-200 flex items-center justify-center shadow-sm">
            <Search className="w-6 h-6 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-1">Select a conversation</h3>
          <p className="text-sm text-gray-500">Choose a customer to start messaging</p>
        </div>
      );
    }

    const other = selectedConversation.otherParticipant;
    return (
      <div className={`flex-1 flex flex-col bg-gray-50 h-full ${!isMobile || !showConversationList ? 'flex' : 'hidden'}`}>
        {/* Chat Header */}
        <div className="px-4 py-3 border-b border-gray-200 bg-white flex items-center gap-3">
          {isMobile && (
            <button onClick={handleBackToList} className="p-2 -ml-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <img
            src={other?.avatar?.url || "/default-avatar.png"}
            alt={other?.name}
            className="w-10 h-10 rounded-full object-cover border border-gray-200"
          />
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-gray-900">{other?.name || "Customer"}</h3>
            <p className="text-xs text-gray-500">
              {typingUser ? <span className="text-blue-500 italic">{typingUser} is typing...</span> : (other?.online ? "Online" : "Offline")}
            </p>
          </div>
          <button className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors">
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>

        {/* Messages List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => {
            const isMe = msg.sender === vendorInfo._id;
            return (
              <div key={msg._id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[75%] md:max-w-[60%] px-4 py-2 rounded-2xl shadow-sm ${isMe ? 'bg-blue-600 text-white rounded-br-none' : 'bg-white text-gray-800 border border-gray-200 rounded-bl-none'}`}>
                  <p className="text-sm whitespace-pre-wrap break-words">{msg.text}</p>
                  <span className={`text-[10px] block mt-1 text-right ${isMe ? 'text-blue-100' : 'text-gray-400'}`}>
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <div className="p-4 bg-white border-t border-gray-200 flex items-center gap-2">
          <Button variant="ghost" size="icon" className="text-gray-400 hover:bg-gray-100 rounded-full transition-colors shrink-0">
            <Paperclip className="w-5 h-5" />
          </Button>
          <Input
            className="flex-1 bg-gray-50/50 rounded-full"
            placeholder="Type a message..."
            value={newMessage}
            onChange={handleTyping}
            onKeyPress={(e) => e.key === "Enter" && !sendingMessage && sendMessage()}
            disabled={sendingMessage}
          />
          <Button
            onClick={sendMessage}
            disabled={!newMessage.trim() || sendingMessage}
            size="icon"
            className="rounded-full shrink-0"
          >
            {sendingMessage ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5 ml-0.5" />}
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50/30 p-4 sm:p-6 md:p-8 space-y-4">
      {/* Top Header */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-6 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center border border-blue-100">
              <MessageSquare className="text-blue-600" size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900">Inbox</h1>
              <p className="text-sm text-gray-500 mt-1">Chat with customers</p>
            </div>
          </div>
          <Button 
            variant="outline"
            size="icon"
            onClick={() => setNotificationsDrawerOpen(true)}
            className="relative"
          >
            <Bell className="w-5 h-5 text-gray-600" />
            {notificationCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white ring-2 ring-white">
                {notificationCount}
              </span>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Main Container */}
      <Card className="shadow-sm border-gray-200 overflow-hidden h-[calc(100vh-180px)]">
        <div className="flex h-full">
          {renderConversationList()}
          {renderChatArea()}
        </div>
      </Card>

      {/* Notifications Drawer */}
      <Sheet open={notificationsDrawerOpen} onOpenChange={setNotificationsDrawerOpen}>
        <SheetContent className="w-full sm:max-w-md p-0 flex flex-col">
          <SheetHeader className="p-6 border-b border-gray-100 bg-gray-50/50">
            <SheetTitle>Notifications</SheetTitle>
          </SheetHeader>
          
          <div className="flex-1 overflow-y-auto p-6 space-y-3">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-40 text-gray-400">
                <Bell className="w-8 h-8 mb-3 opacity-20" />
                <p className="text-sm">No new notifications</p>
              </div>
            ) : (
              notifications.map((n) => (
                <div key={n._id} className={`p-4 rounded-xl border transition-colors flex flex-col gap-3 ${n.isRead ? 'bg-white border-gray-100' : 'bg-blue-50/50 border-blue-100'}`}>
                  <p className="text-sm text-gray-700">{n.message}</p>
                  <div className="flex justify-end gap-2">
                    {!n.isRead && (
                      <Button 
                        variant="ghost"
                        size="icon"
                        onClick={() => handleMarkAsRead(n._id)}
                        className="h-8 w-8 text-blue-600 hover:bg-blue-100"
                        title="Mark as read"
                      >
                        <CheckCircle className="w-4 h-4" />
                      </Button>
                    )}
                    <Button 
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteNotification(n._id)}
                      className="h-8 w-8 text-red-500 hover:bg-red-50"
                      title="Delete notification"
                    >
                      <Trash2 className="w-4 h-4" />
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