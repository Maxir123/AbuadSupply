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
import { Card, CardContent } from "@/components/ui/card";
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

  const handleSelectConversation = (conv) => {
    setSelectedConversation(conv);
    fetchMessages(conv._id);
    if (isMobile) setShowConversationList(false);
  };
  const handleBackToList = () => setShowConversationList(true);

  const filteredConversations = conversations.filter((conv) =>
    conv.otherParticipant?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleMarkAsRead = (id) => {
    dispatch(markVendorNotificationAsRead(id));
  };
  const handleDeleteNotification = (id) => {
    dispatch(deleteVendorNotification(id));
  };

  // ── Conversation list (left) – ultra compact ──
  const renderConversationList = () => (
    <div className={`flex-col w-full md:w-64 border-r border-gray-200 bg-white flex-shrink-0 h-full ${!isMobile || showConversationList ? 'flex' : 'hidden'}`}>
      <div className="p-1.5 border-b border-gray-100">
        <h2 className="text-[10px] font-semibold text-gray-800 mb-1">Messages</h2>
        <div className="relative">
          <Search className="absolute left-1.5 top-1/2 -translate-y-1/2 text-gray-400 w-2.5 h-2.5" />
          <Input
            className="pl-5 h-6 text-[8px] bg-gray-50/50 rounded-lg"
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loadingConversations ? (
          <div className="flex justify-center p-4"><Loader2 className="w-4 h-4 animate-spin text-blue-500" /></div>
        ) : filteredConversations.length === 0 ? (
          <div className="p-4 text-center text-[8px] text-gray-400">No conversations.</div>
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
                className={`w-full flex items-center px-1.5 py-1.5 border-b border-gray-50 hover:bg-gray-50 transition-colors text-left ${isSelected ? 'bg-blue-50/50' : ''}`}
              >
                <div className="relative flex-shrink-0">
                  <img
                    src={other?.avatar?.url || "/default-avatar.png"}
                    alt={other?.name || "User"}
                    className="w-8 h-8 rounded-full object-cover border border-gray-200"
                  />
                  {other?.online && (
                    <span className="absolute bottom-0 right-0 w-2 h-2 bg-green-500 border border-white rounded-full"></span>
                  )}
                </div>
                <div className="ml-1.5 flex-1 overflow-hidden">
                  <div className="flex justify-between items-baseline mb-0.5">
                    <span className={`text-[8px] truncate ${unreadCount > 0 ? 'font-semibold text-gray-900' : 'font-medium text-gray-700'}`}>
                      {other?.name || "User"}
                    </span>
                    <span className="text-[7px] text-gray-400 flex-shrink-0 ml-1">{lastTime}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <p className={`text-[7px] truncate ${unreadCount > 0 ? 'text-gray-900 font-medium' : 'text-gray-400'}`}>
                      {lastMsg}
                    </p>
                    {unreadCount > 0 && (
                      <span className="ml-1 bg-blue-600 text-white text-[7px] font-medium px-1 py-0.5 rounded-full">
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

  // ── Chat area (right) – ultra compact ──
  const renderChatArea = () => {
    if (!selectedConversation) {
      return (
        <div className={`flex-1 flex-col items-center justify-center bg-gray-50 ${!isMobile || !showConversationList ? 'flex' : 'hidden'}`}>
          <div className="w-10 h-10 mb-2 rounded-full bg-white border border-gray-200 flex items-center justify-center shadow-sm">
            <Search className="w-4 h-4 text-gray-300" />
          </div>
          <h3 className="text-[10px] font-medium text-gray-600">Select a conversation</h3>
        </div>
      );
    }

    const other = selectedConversation.otherParticipant;
    return (
      <div className={`flex-1 flex flex-col bg-gray-50 h-full ${!isMobile || !showConversationList ? 'flex' : 'hidden'}`}>
        {/* Chat Header */}
        <div className="px-2 py-1.5 border-b border-gray-200 bg-white flex items-center gap-1.5">
          {isMobile && (
            <button onClick={handleBackToList} className="p-0.5 text-gray-500 hover:bg-gray-100 rounded-full transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          )}
          <img
            src={other?.avatar?.url || "/default-avatar.png"}
            alt={other?.name}
            className="w-7 h-7 rounded-full object-cover border border-gray-200"
          />
          <div className="flex-1">
            <h3 className="text-[9px] font-semibold text-gray-900">{other?.name || "Customer"}</h3>
            <p className="text-[7px] text-gray-400">
              {typingUser ? <span className="text-blue-500 italic">{typingUser} is typing...</span> : (other?.online ? "Online" : "Offline")}
            </p>
          </div>
          <button className="p-0.5 text-gray-400 hover:bg-gray-100 rounded-full transition-colors">
            <MoreVertical className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
          {messages.map((msg) => {
            const isMe = msg.sender === vendorInfo._id;
            return (
              <div key={msg._id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] px-2 py-1 rounded-xl shadow-sm ${isMe ? 'bg-blue-600 text-white rounded-br-none' : 'bg-white text-gray-800 border border-gray-200 rounded-bl-none'}`}>
                  <p className="text-[8px] whitespace-pre-wrap break-words">{msg.text}</p>
                  <span className={`text-[6px] block mt-0.5 text-right ${isMe ? 'text-blue-100' : 'text-gray-400'}`}>
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-1.5 bg-white border-t border-gray-200 flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-6 w-6 text-gray-400 hover:bg-gray-100 rounded-full shrink-0">
            <Paperclip className="w-3.5 h-3.5" />
          </Button>
          <Input
            className="flex-1 h-6 text-[8px] bg-gray-50/50 rounded-full px-2"
            placeholder="Type..."
            value={newMessage}
            onChange={handleTyping}
            onKeyPress={(e) => e.key === "Enter" && !sendingMessage && sendMessage()}
            disabled={sendingMessage}
          />
          <Button
            onClick={sendMessage}
            disabled={!newMessage.trim() || sendingMessage}
            size="icon"
            className="h-6 w-6 rounded-full shrink-0"
          >
            {sendingMessage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5 ml-0.5" />}
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50/30 p-0.5 sm:p-1 space-y-0.5">
      {/* Top Header – ultra compact */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-1.5 flex justify-between items-center">
          <div className="flex items-center gap-1.5">
            <div className="w-6 h-6 rounded-lg bg-blue-50 flex items-center justify-center border border-blue-100">
              <MessageSquare className="text-blue-600 w-3.5 h-3.5" />
            </div>
            <div>
              <h1 className="text-[9px] font-bold tracking-tight text-gray-900">Inbox</h1>
              <p className="text-[7px] text-gray-400">Chat with customers</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setNotificationsDrawerOpen(true)}
            className="relative h-6 w-6 border-gray-200"
          >
            <Bell className="w-3.5 h-3.5 text-gray-500" />
            {notificationCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[7px] font-bold text-white ring-1 ring-white">
                {notificationCount}
              </span>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Main Container */}
      <Card className="shadow-sm border-gray-200 overflow-hidden h-[calc(100vh-70px)]">
        <div className="flex h-full">
          {renderConversationList()}
          {renderChatArea()}
        </div>
      </Card>

      {/* Notifications Drawer – compact */}
      <Sheet open={notificationsDrawerOpen} onOpenChange={setNotificationsDrawerOpen}>
        <SheetContent className="w-full sm:max-w-sm p-0 flex flex-col">
          <SheetHeader className="p-2 border-b border-gray-100 bg-gray-50/50">
            <SheetTitle className="text-[10px] font-semibold">Notifications</SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-32 text-gray-300">
                <Bell className="w-5 h-5 mb-1 opacity-30" />
                <p className="text-[8px]">No notifications</p>
              </div>
            ) : (
              notifications.map((n) => (
                <div key={n._id} className={`p-1.5 rounded-lg border transition-colors flex flex-col gap-1 ${n.isRead ? 'bg-white border-gray-100' : 'bg-blue-50/50 border-blue-100'}`}>
                  <p className="text-[8px] text-gray-700 leading-tight">{n.message}</p>
                  <div className="flex justify-end gap-1">
                    {!n.isRead && (
                      <Button variant="ghost" size="icon" onClick={() => handleMarkAsRead(n._id)} className="h-5 w-5 text-blue-600 hover:bg-blue-100">
                        <CheckCircle className="w-3 h-3" />
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" onClick={() => handleDeleteNotification(n._id)} className="h-5 w-5 text-red-400 hover:bg-red-50">
                      <Trash2 className="w-3 h-3" />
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