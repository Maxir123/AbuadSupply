import React, { useState, useEffect, useCallback, useRef } from "react";
import { useSelector } from "react-redux";
import axiosInstance from "@/utils/axiosInstance";
import withAdminAuth from "@/lib/withAdminAuth";
import DashboardHeader from "@/components/admin/layout/DashboardHeader";
import DashboardSideBar from "@/components/admin/layout/DashboardSidebar";
import { useSocket } from "../contexts/SocketContext";
import { toast } from "react-toastify";
import {
  Search,
  Send,
  Paperclip,
  ArrowLeft,
  MoreVertical,
  Bell,
  MessageSquarePlus,
  Loader2,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

// ---------- Conversation List Panel ----------
const ConversationList = React.memo(({ searchTerm, setSearchTerm, setNewConvoOpen, loading, filteredConversations, selectedConversation, handleSelectConversation }) => (
    <div className="w-full md:w-80 border-r border-gray-200 flex flex-col bg-white h-full">
      {/* Header */}
      <div className="p-2 md:p-4 border-b border-gray-200 flex justify-between items-center">
        <h2 className="text-sm md:text-lg font-bold">Conversations</h2>
        <Button variant="ghost" size="icon" className="h-7 w-7 md:h-9 md:w-9" onClick={() => setNewConvoOpen(true)}>
          <MessageSquarePlus className="w-4 h-4 md:w-5 md:h-5 text-blue-600" />
        </Button>
      </div>
      {/* Search */}
      <div className="px-2 py-1.5 md:px-4 md:py-2">
        <div className="relative">
          <Search className="w-3 h-3 md:w-4 md:h-4 absolute left-2.5 md:left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <Input
            className="pl-7 md:pl-9 w-full text-xs md:text-sm h-7 md:h-9"
            placeholder="Search conversations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>
      {/* List */}
      <div className="flex-1 overflow-y-auto p-0">
        {loading ? (
          <div className="flex justify-center p-6 md:p-8">
            <Loader2 className="w-5 h-5 md:w-8 md:h-8 animate-spin text-blue-600" />
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="p-4 md:p-8 text-center">
            <p className="text-xs md:text-sm text-gray-500">No conversations found.</p>
            <Button
              variant="outline"
              className="mt-2 md:mt-4 text-xs md:text-sm px-2 py-1 md:px-4 md:py-2 h-auto"
              onClick={() => setNewConvoOpen(true)}
            >
              <MessageSquarePlus className="w-3 h-3 md:w-4 md:h-4 mr-1 md:mr-2" />
              Start a new conversation
            </Button>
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
            const unread = conv.unreadCount || 0;
            return (
              <div
                key={conv._id}
                className={`px-2 md:px-4 py-2 md:py-3 border-b border-gray-100 cursor-pointer flex items-center gap-2 md:gap-3 hover:bg-gray-50 transition-colors ${
                  selectedConversation?._id === conv._id ? "bg-gray-100" : ""
                }`}
                onClick={() => handleSelectConversation(conv)}
              >
                <div className="relative">
                  <Avatar className="w-8 h-8 md:w-10 md:h-10">
                    <AvatarImage src={other?.avatar?.url || "/default-avatar.png"} />
                    <AvatarFallback className="text-xs md:text-sm">{other?.name?.[0] || "U"}</AvatarFallback>
                  </Avatar>
                  {other?.online && (
                    <span className="absolute bottom-0 right-0 w-2 h-2 md:w-3 md:h-3 bg-green-500 border-2 border-white rounded-full"></span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline mb-0.5 md:mb-1">
                    <p className={`text-xs md:text-sm truncate ${unread ? "font-bold text-gray-900" : "text-gray-900"}`}>
                      {other?.name || "User"}
                    </p>
                    <span className="text-[10px] md:text-xs text-gray-500">{lastTime}</span>
                  </div>
                  <p className={`text-[10px] md:text-sm truncate ${unread ? "text-gray-900 font-medium" : "text-gray-500"}`}>
                    {lastMsg}
                  </p>
                </div>
                {unread > 0 && (
                  <Badge variant="default" className="ml-1 md:ml-2 bg-blue-600 hover:bg-blue-700 text-[10px] px-1.5 py-0 md:px-2.5 md:py-0.5">
                    {unread}
                  </Badge>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  ));

// ---------- Chat Area ----------
const ChatArea = React.memo(({ selectedConversation, setNewConvoOpen, isMobile, handleBackToList, typingUser, messages, adminInfo, newMessage, handleTyping, sending, sendMessage }) => {
    if (!selectedConversation) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 gap-3 md:gap-4 p-4">
          <p className="text-sm md:text-lg text-gray-500">Select a conversation</p>
          <Button onClick={() => setNewConvoOpen(true)} className="text-xs md:text-sm px-3 py-1.5 md:px-4 md:py-2 h-auto">
            <MessageSquarePlus className="w-3 h-3 md:w-4 md:h-4 mr-1 md:mr-2" />
            New conversation
          </Button>
        </div>
      );
    }
    const other = selectedConversation.otherParticipant;
    return (
      <div className="flex-1 flex flex-col bg-gray-50 h-full">
        {/* Chat header */}
        <div className="p-2 md:p-4 border-b border-gray-200 bg-white flex items-center gap-2 md:gap-3">
          {isMobile && (
            <Button variant="ghost" size="icon" className="h-7 w-7 md:h-9 md:w-9" onClick={handleBackToList}>
              <ArrowLeft className="w-4 h-4 md:w-5 md:h-5" />
            </Button>
          )}
          <Avatar className="w-8 h-8 md:w-10 md:h-10">
            <AvatarImage src={other?.avatar?.url || "/default-avatar.png"} />
            <AvatarFallback className="text-xs md:text-sm">{other?.name?.[0] || "U"}</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <h3 className="text-sm md:text-base font-bold text-gray-900">{other?.name || "User"}</h3>
            <p className="text-[10px] md:text-xs text-gray-500">
              {typingUser
                ? `${typingUser} is typing...`
                : other?.online
                ? "Online"
                : "Offline"}
            </p>
          </div>
          <Button variant="ghost" size="icon" className="h-7 w-7 md:h-9 md:w-9">
            <MoreVertical className="w-4 h-4 md:w-5 md:h-5 text-gray-500" />
          </Button>
        </div>
        
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-2 md:p-4 flex flex-col gap-2 md:gap-3">
          {messages.map((msg) => {
            const senderId = msg.sender?._id || msg.sender;
            const adminId = adminInfo?._id || adminInfo;
            const isAdmin = senderId === adminId;
            return (
              <div
                key={msg._id}
                className={`flex ${isAdmin ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`p-2 md:p-3 max-w-[80%] md:max-w-[70%] rounded-2xl ${
                    isAdmin
                      ? "bg-blue-600 text-white rounded-br-none"
                      : "bg-white text-gray-900 border border-gray-200 rounded-bl-none"
                  }`}
                >
                  <p className="text-xs md:text-sm break-words">{msg.text}</p>
                  <span
                    className={`block text-right mt-0.5 md:mt-1 text-[8px] md:text-[10px] ${
                      isAdmin ? "text-blue-100" : "text-gray-400"
                    }`}
                  >
                    {new Date(msg.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        
        {/* Input area */}
        <div className="p-2 md:p-4 border-t border-gray-200 bg-white flex items-center gap-2">
          <Button variant="ghost" size="icon" className="h-7 w-7 md:h-9 md:w-9 shrink-0 text-gray-500">
            <Paperclip className="w-4 h-4 md:w-5 md:h-5" />
          </Button>
          <Input
            className="flex-1 text-xs md:text-sm h-7 md:h-9"
            placeholder="Type a message..."
            value={newMessage}
            onChange={handleTyping}
            onKeyPress={(e) => e.key === "Enter" && !sending && sendMessage()}
            disabled={sending}
          />
          <Button
            onClick={sendMessage}
            disabled={!newMessage.trim() || sending}
            className="h-7 w-7 md:h-9 md:w-9 shrink-0 bg-blue-600 hover:bg-blue-700 p-0"
          >
            {sending ? <Loader2 className="w-3 h-3 md:w-5 md:h-5 animate-spin" /> : <Send className="w-3 h-3 md:w-5 md:h-5" />}
          </Button>
        </div>
      </div>
    );
  });

const AdminInboxPage = () => {
  const isMobile = typeof window !== "undefined" && window.innerWidth < 900;
  const socket = useSocket();
  const { adminInfo } = useSelector((state) => state.admin);
  const typingTimeoutRef = useRef(null);

  // Conversations state
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [showConversationList, setShowConversationList] = useState(true);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [typingUser, setTypingUser] = useState(null);

  // New conversation modal
  const [newConvoOpen, setNewConvoOpen] = useState(false);
  const [vendors, setVendors] = useState([]);
  const [vendorsLoading, setVendorsLoading] = useState(false);
  const [vendorSearch, setVendorSearch] = useState("");

  // Notifications drawer (placeholder)
  const [notificationsDrawerOpen, setNotificationsDrawerOpen] = useState(false);

  // ---------- Fetch all vendors (for starting new conversation) ----------
  const fetchVendors = useCallback(async () => {
    setVendorsLoading(true);
    try {
      const { data } = await axiosInstance.get("/api/admin/vendors", {
        withCredentials: true,
      });
      setVendors(data.vendors || []);
    } catch (err) {
      console.error("Failed to fetch vendors", err);
    } finally {
      setVendorsLoading(false);
    }
  }, []);

  // ---------- Fetch admin conversations ----------
  const fetchConversations = useCallback(async () => {
    try {
      const { data } = await axiosInstance.get("/api/admin/conversations", {
        withCredentials: true,
      });
      if (data.success && Array.isArray(data.conversations)) {
        setConversations(data.conversations);
      } else {
        setConversations([]);
      }
    } catch (err) {
      console.error("Failed to fetch conversations", err);
      setConversations([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // ---------- Fetch messages for a conversation ----------
  const fetchMessages = useCallback(async (conversationId) => {
    if (!conversationId) return;
    try {
      const { data } = await axiosInstance.get(`/api/admin/messages/${conversationId}`, {
        withCredentials: true,
      });
      if (data.success && Array.isArray(data.messages)) {
        setMessages(data.messages);
      } else {
        setMessages([]);
      }
    } catch (err) {
      console.error("Failed to fetch messages", err);
    }
  }, []);

  // ---------- Socket event listeners ----------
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

    // Real-time presence updates from server broadcast
    socket.on("user-online", ({ userId }) => {
      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.otherParticipant?._id?.toString() === userId) {
            return {
              ...conv,
              otherParticipant: { ...conv.otherParticipant, online: true },
            };
          }
          return conv;
        })
      );
      // Also update selected conversation if it's the one that came online
      setSelectedConversation((prev) => {
        if (!prev) return prev;
        if (prev.otherParticipant?._id?.toString() === userId) {
          return {
            ...prev,
            otherParticipant: { ...prev.otherParticipant, online: true },
          };
        }
        return prev;
      });
    });

    socket.on("user-offline", ({ userId }) => {
      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.otherParticipant?._id?.toString() === userId) {
            return {
              ...conv,
              otherParticipant: { ...conv.otherParticipant, online: false },
            };
          }
          return conv;
        })
      );
      setSelectedConversation((prev) => {
        if (!prev) return prev;
        if (prev.otherParticipant?._id?.toString() === userId) {
          return {
            ...prev,
            otherParticipant: { ...prev.otherParticipant, online: false },
          };
        }
        return prev;
      });
    });

    return () => {
      socket.off("new-message");
      socket.off("message-notification");
      socket.off("user-typing");
      socket.off("user-online");
      socket.off("user-offline");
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

  // ---------- Send message (socket first, fallback to HTTP) ----------
  const sendMessage = useCallback(async () => {
    if (!newMessage.trim() || !selectedConversation) return;

    const receiverId = selectedConversation.otherParticipant?._id;
    if (!receiverId) {
      toast.error("Cannot send message: Receiver is unavailable");
      return;
    }

    setSending(true);
    try {
      if (socket && socket.connected) {
        socket.emit("send-message", {
          conversationId: selectedConversation._id,
          text: newMessage,
          receiverId,
        });
        setNewMessage("");
      } else {
        await axiosInstance.post(
          `/api/admin/messages/${selectedConversation._id}`,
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
      setSending(false);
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
        senderName: "Admin",
      });

      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit("typing", {
          conversationId: selectedConversation._id,
          isTyping: false,
          senderName: "Admin",
        });
      }, 2000);
    }
  };

  // ---------- Start new conversation with selected vendor ----------
  const startConversationWithVendor = async (vendorId) => {
    try {
      const { data } = await axiosInstance.post(
        "/api/admin/conversations/start",
        { vendorId },
        { withCredentials: true }
      );
      if (data.success && data.conversation) {
        const newConv = data.conversation;
        setConversations((prev) => {
          const current = Array.isArray(prev) ? prev : [];
          const exists = current.find((c) => c._id === newConv._id);
          if (exists) return current;
          return [newConv, ...current];
        });
        setSelectedConversation(newConv);
        await fetchMessages(newConv._id);
        setNewConvoOpen(false);
        if (isMobile) setShowConversationList(false);
      } else {
        console.error("Invalid response when starting conversation", data);
      }
    } catch (err) {
      console.error("Failed to start conversation", err);
      toast.error("Could not start conversation. Please try again.");
    }
  };

  // ---------- Polling fallback (every 30 seconds) ----------
  useEffect(() => {
    fetchConversations();
    const interval = setInterval(() => {
      fetchConversations();
      if (selectedConversation) fetchMessages(selectedConversation._id);
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchConversations, fetchMessages, selectedConversation]);

  // Load vendors when modal opens
  useEffect(() => {
    if (newConvoOpen) fetchVendors();
  }, [newConvoOpen, fetchVendors]);

  const handleSelectConversation = (conv) => {
    setSelectedConversation(conv);
    fetchMessages(conv._id);
    if (isMobile) setShowConversationList(false);
  };
  const handleBackToList = () => setShowConversationList(true);

  // Filtering
  // Filter: when searchTerm is empty, show all; only filter by name when user types
  const filteredConversations = conversations.filter((conv) => {
    if (!searchTerm.trim()) return true;
    return conv.otherParticipant?.name?.toLowerCase().includes(searchTerm.toLowerCase());
  });
  const filteredVendors = vendors.filter((vendor) =>
    vendor.name?.toLowerCase().includes(vendorSearch.toLowerCase())
  );

  return (
    <div className="flex flex-col h-screen bg-gray-100">
      <DashboardHeader />
      <div className="flex flex-1 min-h-0 overflow-hidden">

        <div className="hidden 800px:block">
          <DashboardSideBar active={12} />
        </div>
        <div className="flex-1 overflow-hidden p-0 md:p-3 lg:p-4">
          <div className="h-full flex flex-col bg-white rounded-none md:rounded-xl overflow-hidden shadow-sm">
            <div className="border-b border-gray-200 p-2 md:p-3 flex justify-between items-center bg-white">
              <h1 className="text-sm md:text-lg font-bold ml-1 md:ml-4 text-gray-900">Admin Inbox</h1>
              <Button variant="ghost" size="icon" className="h-7 w-7 md:h-9 md:w-9" onClick={() => setNotificationsDrawerOpen(true)}>
                <Bell className="w-4 h-4 md:w-5 md:h-5 text-gray-600" />
              </Button>
            </div>
            <div className="flex flex-1 min-h-0 overflow-hidden">
              {(!isMobile || showConversationList) && <ConversationList 
                  searchTerm={searchTerm}
                  setSearchTerm={setSearchTerm}
                  setNewConvoOpen={setNewConvoOpen}
                  loading={loading}
                  filteredConversations={filteredConversations}
                  selectedConversation={selectedConversation}
                  handleSelectConversation={handleSelectConversation}
                />}
              {(!isMobile || !showConversationList) && <ChatArea 
                  selectedConversation={selectedConversation}
                  setNewConvoOpen={setNewConvoOpen}
                  isMobile={isMobile}
                  handleBackToList={handleBackToList}
                  typingUser={typingUser}
                  messages={messages}
                  adminInfo={adminInfo}
                  newMessage={newMessage}
                  handleTyping={handleTyping}
                  sending={sending}
                  sendMessage={sendMessage}
                />}
            </div>
          </div>
        </div>
      </div>

      {/* Notifications Drawer */}
      {notificationsDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div 
            className="fixed inset-0 bg-black/50" 
            onClick={() => setNotificationsDrawerOpen(false)}
          ></div>
          <div className="relative w-64 md:w-80 bg-white h-full shadow-xl flex flex-col animate-in slide-in-from-right">
            <div className="p-3 md:p-4 border-b border-gray-200">
              <h2 className="text-sm md:text-lg font-semibold">Notifications</h2>
            </div>
            <div className="p-3 md:p-4">
              <p className="text-xs md:text-sm text-gray-500">No new notifications</p>
            </div>
          </div>
        </div>
      )}

      {/* New Conversation Modal */}
      <Dialog open={newConvoOpen} onOpenChange={setNewConvoOpen}>
        <DialogContent className="max-w-xs md:max-w-md p-3 md:p-6">
          <DialogHeader>
            <DialogTitle className="text-sm md:text-lg">Start a new conversation</DialogTitle>
          </DialogHeader>
          <div className="py-2 md:py-4">
            <Input
              placeholder="Search vendor..."
              value={vendorSearch}
              onChange={(e) => setVendorSearch(e.target.value)}
              className="text-xs md:text-sm h-7 md:h-10 mb-3 md:mb-4"
            />
            {vendorsLoading ? (
              <div className="flex justify-center py-4 md:py-8">
                <Loader2 className="w-5 h-5 md:w-6 md:h-6 animate-spin text-blue-600" />
              </div>
            ) : (
              <div className="max-h-[300px] md:max-h-[400px] overflow-y-auto -mx-2 md:-mx-4 px-2 md:px-4 space-y-1">
                {filteredVendors.map((vendor) => (
                  <div
                    key={vendor._id}
                    onClick={() => startConversationWithVendor(vendor._id)}
                    className="flex items-center gap-2 md:gap-3 p-1.5 md:p-2 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors"
                  >
                    <Avatar className="w-7 h-7 md:w-10 md:h-10">
                      <AvatarImage src={vendor.avatar?.url || "/default-avatar.png"} />
                      <AvatarFallback className="text-xs md:text-sm">{vendor.name?.[0] || "V"}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs md:text-sm font-medium text-gray-900 truncate">{vendor.name}</p>
                      <p className="text-[10px] md:text-xs text-gray-500 truncate">{vendor.email}</p>
                    </div>
                  </div>
                ))}
                {filteredVendors.length === 0 && (
                  <p className="text-center text-xs md:text-sm text-gray-500 py-3 md:py-4">No vendors found</p>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default withAdminAuth(AdminInboxPage);