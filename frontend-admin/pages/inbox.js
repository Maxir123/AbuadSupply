import React, { useState, useEffect, useCallback } from "react";
import axiosInstance from "@/utils/axiosInstance";
import withAdminAuth from "@/lib/withAdminAuth";
import DashboardHeader from "@/components/admin/layout/DashboardHeader";
import DashboardSideBar from "@/components/admin/layout/DashboardSidebar";
import { useSocket } from "../contexts/SocketContext";
import { toast } from "react-toastify";
import {
  Box,
  Paper,
  Typography,
  TextField,
  InputAdornment,
  IconButton,
  Avatar,
  Badge,
  Divider,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  ListItemButton,
  Chip,
  CircularProgress,
  Drawer,
  AppBar,
  Toolbar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
} from "@mui/material";
import {
  Search,
  Send,
  AttachFile,
  ArrowBack,
  MoreVert,
  Notifications,
  AddComment,
} from "@mui/icons-material";

const AdminInboxPage = () => {
  const isMobile = typeof window !== "undefined" && window.innerWidth < 900;
  const socket = useSocket();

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

  // ---------- Send message (socket first, fallback to HTTP) ----------
  const sendMessage = useCallback(async () => {
    if (!newMessage.trim() || !selectedConversation) return;
    setSending(true);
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
        senderName: "Admin", // or your admin name
      });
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
  const filteredConversations = conversations.filter((conv) =>
    conv.otherParticipant?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const filteredVendors = vendors.filter((vendor) =>
    vendor.name?.toLowerCase().includes(vendorSearch.toLowerCase())
  );

  // ---------- Conversation List Panel ----------
  const ConversationList = () => (
    <Box
      sx={{
        width: { xs: "100%", md: 320 },
        borderRight: "1px solid #e5e7eb",
        display: "flex",
        flexDirection: "column",
        bgcolor: "white",
        height: "100%",
      }}
    >
      <Box
        sx={{
          p: 2,
          borderBottom: "1px solid #e5e7eb",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Typography variant="h6" fontWeight="bold">
          Conversations
        </Typography>
        <IconButton onClick={() => setNewConvoOpen(true)} color="primary">
          <AddComment />
        </IconButton>
      </Box>
      <Box sx={{ px: 2, pb: 2 }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Search conversations..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Search fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
      </Box>
      <List sx={{ flex: 1, overflowY: "auto", p: 0 }}>
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}>
            <CircularProgress size={32} />
          </Box>
        ) : filteredConversations.length === 0 ? (
          <Box sx={{ p: 4, textAlign: "center" }}>
            <Typography variant="body2" color="text.secondary">
              No conversations found.
            </Typography>
            <Button
              startIcon={<AddComment />}
              onClick={() => setNewConvoOpen(true)}
              sx={{ mt: 2 }}
            >
              Start a new conversation
            </Button>
          </Box>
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
              <ListItemButton
                key={conv._id}
                selected={selectedConversation?._id === conv._id}
                onClick={() => handleSelectConversation(conv)}
                sx={{ px: 2, py: 1.5, borderBottom: "1px solid #f1f5f9" }}
              >
                <ListItemAvatar>
                  <Badge color="success" variant="dot" invisible={!other?.online}>
                    <Avatar src={other?.avatar?.url || "/default-avatar.png"} />
                  </Badge>
                </ListItemAvatar>
                <ListItemText
                  primary={
                    <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                      <Typography
                        variant="body1"
                        fontWeight={unread ? "bold" : "normal"}
                      >
                        {other?.name || "User"}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {lastTime}
                      </Typography>
                    </Box>
                  }
                  secondary={
                    <Typography
                      variant="body2"
                      color={unread ? "text.primary" : "text.secondary"}
                      noWrap
                    >
                      {lastMsg}
                    </Typography>
                  }
                />
                {unread > 0 && (
                  <Chip
                    label={unread}
                    size="small"
                    color="primary"
                    sx={{ ml: 1 }}
                  />
                )}
              </ListItemButton>
            );
          })
        )}
      </List>
    </Box>
  );

  // ---------- Chat Area ----------
  const ChatArea = () => {
    if (!selectedConversation) {
      return (
        <Box
          sx={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: "#fafafa",
            flexDirection: "column",
            gap: 2,
          }}
        >
          <Typography variant="h6" color="text.secondary">
            Select a conversation
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddComment />}
            onClick={() => setNewConvoOpen(true)}
          >
            New conversation
          </Button>
        </Box>
      );
    }
    const other = selectedConversation.otherParticipant;
    return (
      <Box
        sx={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          bgcolor: "#fafafa",
          height: "100%",
        }}
      >
        <Box
          sx={{
            p: 2,
            borderBottom: "1px solid #e5e7eb",
            bgcolor: "white",
            display: "flex",
            alignItems: "center",
            gap: 1,
          }}
        >
          {isMobile && (
            <IconButton onClick={handleBackToList}>
              <ArrowBack />
            </IconButton>
          )}
          <Avatar src={other?.avatar?.url || "/default-avatar.png"} />
          <Box>
            <Typography variant="subtitle1" fontWeight="bold">
              {other?.name || "User"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {typingUser
                ? `${typingUser} is typing...`
                : other?.online
                ? "Online"
                : "Offline"}
            </Typography>
          </Box>
          <IconButton sx={{ ml: "auto" }}>
            <MoreVert />
          </IconButton>
        </Box>
        <Box
          sx={{
            flex: 1,
            overflowY: "auto",
            p: 2,
            display: "flex",
            flexDirection: "column",
            gap: 1.5,
          }}
        >
          {messages.map((msg) => {
            const isAdmin = msg.sender === other?._id ? false : true;
            return (
              <Box
                key={msg._id}
                sx={{
                  display: "flex",
                  justifyContent: isAdmin ? "flex-end" : "flex-start",
                }}
              >
                <Paper
                  sx={{
                    p: 1.5,
                    maxWidth: "70%",
                    borderRadius: 2,
                    bgcolor: isAdmin ? "primary.main" : "white",
                    color: isAdmin ? "white" : "text.primary",
                    border: isAdmin ? "none" : "1px solid #e5e7eb",
                  }}
                >
                  <Typography variant="body2">{msg.text}</Typography>
                  <Typography
                    variant="caption"
                    sx={{ display: "block", textAlign: "right", mt: 0.5, opacity: 0.7 }}
                  >
                    {new Date(msg.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </Typography>
                </Paper>
              </Box>
            );
          })}
        </Box>
        <Box
          sx={{
            p: 2,
            borderTop: "1px solid #e5e7eb",
            bgcolor: "white",
            display: "flex",
            gap: 1,
          }}
        >
          <IconButton size="small">
            <AttachFile />
          </IconButton>
          <TextField
            fullWidth
            size="small"
            placeholder="Type a message..."
            value={newMessage}
            onChange={handleTyping}
            onKeyPress={(e) => e.key === "Enter" && !sending && sendMessage()}
            disabled={sending}
          />
          <IconButton
            color="primary"
            onClick={sendMessage}
            disabled={!newMessage.trim() || sending}
          >
            {sending ? <CircularProgress size={20} /> : <Send />}
          </IconButton>
        </Box>
      </Box>
    );
  };

  return (
    <div className="flex flex-col h-screen bg-gray-100">
      <DashboardHeader />
      <div className="flex flex-1 overflow-hidden">
        <div className="hidden 800px:block">
          <DashboardSideBar active={12} />
        </div>
        <div className="flex-1 overflow-hidden p-0 md:p-4">
          <Paper
            sx={{
              height: "100%",
              display: "flex",
              flexDirection: "column",
              borderRadius: 2,
              overflow: "hidden",
            }}
          >
            <AppBar
              position="static"
              color="transparent"
              elevation={0}
              sx={{
                borderBottom: "1px solid #e5e7eb",
                p: 1,
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Typography variant="h6" fontWeight="bold" sx={{ ml: 2 }}>
                Admin Inbox
              </Typography>
              <IconButton onClick={() => setNotificationsDrawerOpen(true)}>
                <Notifications />
              </IconButton>
            </AppBar>
            <Box sx={{ display: "flex", flex: 1, overflow: "hidden" }}>
              {(!isMobile || showConversationList) && <ConversationList />}
              {(!isMobile || !showConversationList) && <ChatArea />}
            </Box>
          </Paper>
        </div>
      </div>

      {/* Notifications Drawer */}
      <Drawer
        anchor="right"
        open={notificationsDrawerOpen}
        onClose={() => setNotificationsDrawerOpen(false)}
      >
        <Box sx={{ width: 320, p: 2 }}>
          <Typography variant="h6">Notifications</Typography>
          <Divider sx={{ my: 2 }} />
          <Typography variant="body2" color="text.secondary">
            No new notifications
          </Typography>
        </Box>
      </Drawer>

      {/* New Conversation Modal */}
      <Dialog
        open={newConvoOpen}
        onClose={() => setNewConvoOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Start a new conversation</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            size="small"
            placeholder="Search vendor..."
            value={vendorSearch}
            onChange={(e) => setVendorSearch(e.target.value)}
            sx={{ mb: 2, mt: 1 }}
          />
          {vendorsLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <List sx={{ maxHeight: 400, overflow: "auto" }}>
              {filteredVendors.map((vendor) => (
                <ListItemButton
                  key={vendor._id}
                  onClick={() => startConversationWithVendor(vendor._id)}
                >
                  <ListItemAvatar>
                    <Avatar src={vendor.avatar?.url || "/default-avatar.png"} />
                  </ListItemAvatar>
                  <ListItemText primary={vendor.name} secondary={vendor.email} />
                </ListItemButton>
              ))}
              {filteredVendors.length === 0 && (
                <Typography sx={{ p: 2, textAlign: "center" }}>
                  No vendors found
                </Typography>
              )}
            </List>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setNewConvoOpen(false)}>Cancel</Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default withAdminAuth(AdminInboxPage);