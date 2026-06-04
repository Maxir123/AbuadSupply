import React, { useState, useEffect, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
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
  useMediaQuery,
  useTheme,
  Drawer,
  AppBar,
  Toolbar,
  CircularProgress,
} from "@mui/material";
import {
  Search,
  Send,
  AttachFile,
  ArrowBack,
  MoreVert,
  Notifications,
  Delete,
  CheckCircle,
  Close,
} from "@mui/icons-material";
import axiosInstance from "@/utils/axiosInstance";
import {
  fetchVendorNotifications,
  fetchVendorNotificationCount,
  markVendorNotificationAsRead,
  deleteVendorNotification,
} from "@/redux/slices/vendorSlice";
import { toast } from "react-toastify";
import { useSocket } from "../../../contexts/SocketContext";

const VendorInboxMessages = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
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
    <Box
      sx={{
        width: { xs: "100%", md: 320 },
        borderRight: { md: "1px solid", borderColor: "grey.200" },
        display: "flex",
        flexDirection: "column",
        bgcolor: "white",
        flexShrink: 0,
        height: "100%",
      }}
    >
      <Box sx={{ p: 2, borderBottom: "1px solid", borderColor: "grey.100" }}>
        <Typography variant="h6" fontWeight="bold" gutterBottom>
          Messages
        </Typography>
        <TextField
          fullWidth
          size="small"
          placeholder="Search conversations..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Search fontSize="small" color="action" />
              </InputAdornment>
            ),
          }}
        />
      </Box>

      <List sx={{ flex: 1, overflowY: "auto", p: 0 }}>
        {loadingConversations ? (
          <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}>
            <CircularProgress size={32} />
          </Box>
        ) : filteredConversations.length === 0 ? (
          <Box sx={{ p: 4, textAlign: "center" }}>
            <Typography variant="body2" color="text.secondary">
              No conversations found.
            </Typography>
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
            const unreadCount = conv.unreadCount || 0;
            return (
              <ListItemButton
                key={conv._id}
                selected={selectedConversation?._id === conv._id}
                onClick={() => handleSelectConversation(conv)}
                sx={{ px: 2, py: 1.5, borderBottom: "1px solid", borderColor: "grey.100" }}
              >
                <ListItemAvatar>
                  <Badge
                    color="success"
                    variant="dot"
                    invisible={!other?.online}
                    anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                  >
                    <Avatar src={other?.avatar?.url || "/default-avatar.png"} />
                  </Badge>
                </ListItemAvatar>
                <ListItemText
                  primary={
                    <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                      <Typography variant="body1" fontWeight={unreadCount > 0 ? "bold" : "normal"}>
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
                      color={unreadCount > 0 ? "text.primary" : "text.secondary"}
                      noWrap
                      sx={{ maxWidth: 200 }}
                    >
                      {lastMsg}
                    </Typography>
                  }
                />
                {unreadCount > 0 && (
                  <Chip label={unreadCount} size="small" color="primary" sx={{ ml: 1, height: 20 }} />
                )}
              </ListItemButton>
            );
          })
        )}
      </List>
    </Box>
  );

  // ---------- Render chat area (right panel) ----------
  const renderChatArea = () => {
    if (!selectedConversation) {
      return (
        <Box
          sx={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "column",
            bgcolor: "#fafafa",
          }}
        >
          <Typography variant="h6" color="text.secondary">
            Select a conversation
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Choose a customer to start messaging
          </Typography>
        </Box>
      );
    }

    const other = selectedConversation.otherParticipant;
    return (
      <Box sx={{ flex: 1, display: "flex", flexDirection: "column", bgcolor: "#fafafa", height: "100%" }}>
        {/* Chat Header */}
        <Box
          sx={{
            p: 2,
            borderBottom: "1px solid",
            borderColor: "grey.200",
            display: "flex",
            alignItems: "center",
            gap: 1,
            bgcolor: "white",
          }}
        >
          {isMobile && (
            <IconButton onClick={handleBackToList}>
              <ArrowBack />
            </IconButton>
          )}
          <Avatar src={other?.avatar?.url || "/default-avatar.png"} />
          <Box sx={{ flex: 1 }}>
            <Typography variant="subtitle1" fontWeight="bold">
              {other?.name || "Customer"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {typingUser ? `${typingUser} is typing...` : (other?.online ? "Online" : "Offline")}
            </Typography>
          </Box>
          <IconButton size="small">
            <MoreVert />
          </IconButton>
        </Box>

        {/* Messages List */}
        <Box sx={{ flex: 1, overflowY: "auto", p: 2, display: "flex", flexDirection: "column", gap: 1.5 }}>
          {messages.map((msg) => (
            <Box
              key={msg._id}
              sx={{
                display: "flex",
                justifyContent: msg.sender === vendorInfo._id ? "flex-end" : "flex-start",
              }}
            >
              <Paper
                elevation={0}
                sx={{
                  p: 1.5,
                  maxWidth: "70%",
                  borderRadius: 2,
                  bgcolor: msg.sender === vendorInfo._id ? "primary.main" : "white",
                  color: msg.sender === vendorInfo._id ? "white" : "text.primary",
                  border: msg.sender === vendorInfo._id ? "none" : "1px solid",
                  borderColor: "grey.200",
                }}
              >
                <Typography variant="body2">{msg.text}</Typography>
                <Typography
                  variant="caption"
                  sx={{ display: "block", textAlign: "right", mt: 0.5, opacity: 0.7 }}
                >
                  {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </Typography>
              </Paper>
            </Box>
          ))}
        </Box>

        {/* Message Input */}
        <Box
          sx={{
            p: 2,
            borderTop: "1px solid",
            borderColor: "grey.200",
            bgcolor: "white",
            display: "flex",
            alignItems: "center",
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
            onKeyPress={(e) => e.key === "Enter" && !sendingMessage && sendMessage()}
            disabled={sendingMessage}
          />
          <IconButton
            color="primary"
            onClick={sendMessage}
            disabled={!newMessage.trim() || sendingMessage}
          >
            {sendingMessage ? <CircularProgress size={20} /> : <Send />}
          </IconButton>
        </Box>
      </Box>
    );
  };

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#f5f5f5", p: { xs: 1, sm: 2, md: 3 } }}>
      <AppBar
        position="static"
        color="transparent"
        elevation={0}
        sx={{ mb: 2, bgcolor: "white", borderRadius: 2 }}
      >
        <Toolbar sx={{ justifyContent: "space-between" }}>
          <Typography variant="h6" fontWeight="bold">
            Inbox
          </Typography>
          <IconButton onClick={() => setNotificationsDrawerOpen(true)} color="inherit">
            <Badge badgeContent={notificationCount} color="error">
              <Notifications />
            </Badge>
          </IconButton>
        </Toolbar>
      </AppBar>

      <Paper
        elevation={0}
        sx={{
          display: "flex",
          flexDirection: "row",
          height: { xs: "calc(100vh - 140px)", md: "calc(100vh - 120px)" },
          borderRadius: 3,
          overflow: "hidden",
          border: "1px solid",
          borderColor: "grey.100",
          bgcolor: "white",
        }}
      >
        {(!isMobile || showConversationList) && renderConversationList()}
        {(!isMobile || !showConversationList) && renderChatArea()}
      </Paper>

      <Drawer
        anchor="right"
        open={notificationsDrawerOpen}
        onClose={() => setNotificationsDrawerOpen(false)}
        PaperProps={{ sx: { width: { xs: "100%", sm: 400 } } }}
      >
        <Box sx={{ p: 2 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
            <Typography variant="h6" fontWeight="bold">
              Notifications
            </Typography>
            <IconButton onClick={() => setNotificationsDrawerOpen(false)}>
              <Close />
            </IconButton>
          </Box>
          <Divider />
          <List sx={{ mt: 2 }}>
            {notifications.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center", p: 4 }}>
                No notifications
              </Typography>
            ) : (
              notifications.map((n) => (
                <ListItem
                  key={n._id}
                  sx={{
                    bgcolor: n.isRead ? "transparent" : "action.hover",
                    borderRadius: 1,
                    mb: 1,
                    flexDirection: "column",
                    alignItems: "flex-start",
                  }}
                >
                  <Typography variant="body2">{n.message}</Typography>
                  <Box sx={{ display: "flex", gap: 1, mt: 1, alignSelf: "flex-end" }}>
                    {!n.isRead && (
                      <IconButton size="small" onClick={() => handleMarkAsRead(n._id)}>
                        <CheckCircle fontSize="small" />
                      </IconButton>
                    )}
                    <IconButton size="small" onClick={() => handleDeleteNotification(n._id)}>
                      <Delete fontSize="small" />
                    </IconButton>
                  </Box>
                </ListItem>
              ))
            )}
          </List>
        </Box>
      </Drawer>
    </Box>
  );
};

export default VendorInboxMessages;