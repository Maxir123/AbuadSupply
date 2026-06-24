import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AiOutlineCamera } from "react-icons/ai";
import { FaUser, FaEnvelope, FaPhone, FaLock, FaUnlock } from "react-icons/fa";
import { toast } from "react-toastify";
import {
  Box,
  Button,
  Grid,
  TextField,
  Avatar,
  IconButton,
  Typography,
  Paper,
  Divider,
  InputAdornment,
} from "@mui/material";
import {
  updateUserAvatar,
  updateUserInformation,
  changePassword,
} from "@/redux/slices/userSlice";

const ProfileContent = () => {
  const dispatch = useDispatch();
  const { userInfo } = useSelector((state) => state.user);

  const [mounted, setMounted] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (userInfo) {
      setName(userInfo.name || "");
      setEmail(userInfo.email || "");
      setPhoneNumber(userInfo.phoneNumber || "");
    }
  }, [userInfo]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();

    if (!userInfo?._id) {
      toast.error("User not found.");
      return;
    }

    try {
      const result = await dispatch(
        updateUserInformation({
          id: userInfo._id,
          name,
          email,
          phoneNumber: String(phoneNumber),
        })
      );

      if (result.type === "user/updateUserInformation/fulfilled") {
        toast.success("Profile updated successfully!");
      } else {
        toast.error(result.payload || "Failed to update profile");
      }
    } catch (error) {
      toast.error(error.message || "Something went wrong");
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();

    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("Please fill all password fields");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    try {
      const result = await dispatch(
        changePassword({
          oldPassword: currentPassword,
          newPassword,
          confirmPassword,
        })
      );

      if (result.type === "user/changePassword/fulfilled") {
        toast.success("Password updated successfully!");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        toast.error(result.payload || "Failed to update password");
      }
    } catch (error) {
      toast.error(error.message || "Something went wrong");
    }
  };

  const handleImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return toast.error("No file selected.");
    if (!userInfo?._id) return toast.error("User not found.");

    try {
      const result = await dispatch(updateUserAvatar({ id: userInfo._id, avatar: file }));

      if (result.type === "user/updateUserAvatar/fulfilled") {
        toast.success("Avatar updated successfully!");
      } else {
        toast.error(result.payload || "Failed to update avatar");
      }
    } catch (error) {
      toast.error(error.message || "Something went wrong");
    }
  };

  if (!mounted) return null;

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: "960px",
        mx: "auto",
        mt: { xs: 3, md: 5 },
        mb: { xs: 4, md: 6 },
        px: { xs: 2, sm: 3 },
      }}
    >
      <Paper
        elevation={3}
        sx={{
          borderRadius: 4,
          overflow: "hidden",
          backgroundColor: "#ffffff",
          transition: "box-shadow 0.3s ease",
          "&:hover": {
            boxShadow: "0 8px 30px rgba(0,0,0,0.12)",
          },
        }}
      >
        {/* Header */}
        <Box
          sx={{
            p: { xs: 2.5, sm: 4 },
            background: "linear-gradient(135deg, #f5f7fa 0%, #e9edf5 100%)",
            borderBottom: "1px solid",
            borderColor: "divider",
          }}
        >
          <Typography
            variant="h5"
            component="h1"
            sx={{
              fontWeight: 700,
              fontSize: { xs: "1.4rem", sm: "1.8rem" },
              color: "#1a202c",
              letterSpacing: "-0.5px",
            }}
          >
            Profile Settings
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: "#4a5568",
              mt: 0.5,
              fontWeight: 400,
            }}
          >
            Manage your personal information and security preferences
          </Typography>
        </Box>

        {/* Content */}
        <Box sx={{ p: { xs: 2.5, sm: 4 } }}>
          {/* Avatar Section */}
          <Box sx={{ display: "flex", justifyContent: "center", mb: 4 }}>
            <Box sx={{ position: "relative" }}>
              <Box
                sx={{
                  position: "absolute",
                  top: -10,
                  left: -10,
                  right: -10,
                  bottom: -10,
                  borderRadius: "50%",
                  background:
                    "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                  opacity: 0.15,
                  zIndex: 0,
                }}
              />
              <Avatar
                src={userInfo?.avatar?.url || ""}
                alt={name || "Profile"}
                sx={{
                  width: { xs: 120, sm: 140, md: 160 },
                  height: { xs: 120, sm: 140, md: 160 },
                  border: "4px solid #ffffff",
                  boxShadow: "0 8px 25px rgba(0,0,0,0.15)",
                  zIndex: 1,
                  position: "relative",
                  transition: "transform 0.3s ease",
                  "&:hover": {
                    transform: "scale(1.02)",
                  },
                }}
              />
              <label htmlFor="user-image">
                <input
                  type="file"
                  id="user-image"
                  hidden
                  accept="image/*"
                  onChange={handleImage}
                />
                <IconButton
                  component="span"
                  sx={{
                    position: "absolute",
                    bottom: 8,
                    right: 8,
                    backgroundColor: "#ffffff",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
                    border: "2px solid #ffffff",
                    zIndex: 2,
                    transition: "all 0.25s ease",
                    "&:hover": {
                      backgroundColor: "#f0f0f0",
                      transform: "scale(1.1)",
                    },
                    width: 40,
                    height: 40,
                  }}
                >
                  <AiOutlineCamera style={{ color: "#2d3748", fontSize: "1.2rem" }} />
                </IconButton>
              </label>
            </Box>
          </Box>

          <Divider sx={{ mb: 4 }} />

          {/* Profile Form */}
          <form onSubmit={handleProfileSubmit}>
            <Grid container spacing={3}>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Full Name"
                  fullWidth
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  variant="outlined"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <FaUser style={{ color: "#718096", fontSize: "0.9rem" }} />
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 2,
                      backgroundColor: "#fafafa",
                      "&:hover fieldset": {
                        borderColor: "#667eea",
                      },
                      "&.Mui-focused fieldset": {
                        borderColor: "#667eea",
                        borderWidth: 2,
                      },
                    },
                  }}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  label="Phone Number"
                  fullWidth
                  required
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  variant="outlined"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <FaPhone style={{ color: "#718096", fontSize: "0.9rem" }} />
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 2,
                      backgroundColor: "#fafafa",
                      "&:hover fieldset": {
                        borderColor: "#667eea",
                      },
                      "&.Mui-focused fieldset": {
                        borderColor: "#667eea",
                        borderWidth: 2,
                      },
                    },
                  }}
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  label="Email Address"
                  fullWidth
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  variant="outlined"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <FaEnvelope style={{ color: "#718096", fontSize: "0.9rem" }} />
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 2,
                      backgroundColor: "#fafafa",
                      "&:hover fieldset": {
                        borderColor: "#667eea",
                      },
                      "&.Mui-focused fieldset": {
                        borderColor: "#667eea",
                        borderWidth: 2,
                      },
                    },
                  }}
                />
              </Grid>

              <Grid item xs={12}>
                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  sx={{
                    py: 1.5,
                    borderRadius: 3,
                    textTransform: "none",
                    fontWeight: 600,
                    fontSize: "1rem",
                    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                    boxShadow: "0 4px 14px rgba(102, 126, 234, 0.4)",
                    "&:hover": {
                      background: "linear-gradient(135deg, #5a6fd6 0%, #6a41a0 100%)",
                      boxShadow: "0 6px 20px rgba(102, 126, 234, 0.6)",
                      transform: "translateY(-2px)",
                    },
                    transition: "all 0.3s ease",
                  }}
                >
                  Update Profile
                </Button>
              </Grid>
            </Grid>
          </form>

          <Divider sx={{ my: 4 }} />

          {/* Password Form */}
          <Typography
            variant="h6"
            sx={{
              mb: 3,
              fontWeight: 600,
              color: "#1a202c",
              display: "flex",
              alignItems: "center",
              gap: 1,
            }}
          >
            <FaLock style={{ fontSize: "1.1rem", color: "#667eea" }} />
            Change Password
          </Typography>

          <form onSubmit={handlePasswordSubmit}>
            <Grid container spacing={3}>
              <Grid item xs={12}>
                <TextField
                  label="Current Password"
                  fullWidth
                  required
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  variant="outlined"
                  placeholder="Enter current password"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <FaLock style={{ color: "#718096", fontSize: "0.9rem" }} />
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 2,
                      backgroundColor: "#fafafa",
                      "&:hover fieldset": {
                        borderColor: "#667eea",
                      },
                      "&.Mui-focused fieldset": {
                        borderColor: "#667eea",
                        borderWidth: 2,
                      },
                    },
                  }}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  label="New Password"
                  fullWidth
                  required
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  variant="outlined"
                  placeholder="Enter new password"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <FaUnlock style={{ color: "#718096", fontSize: "0.9rem" }} />
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 2,
                      backgroundColor: "#fafafa",
                      "&:hover fieldset": {
                        borderColor: "#667eea",
                      },
                      "&.Mui-focused fieldset": {
                        borderColor: "#667eea",
                        borderWidth: 2,
                      },
                    },
                  }}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  label="Confirm Password"
                  fullWidth
                  required
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  variant="outlined"
                  placeholder="Confirm new password"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <FaUnlock style={{ color: "#718096", fontSize: "0.9rem" }} />
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 2,
                      backgroundColor: "#fafafa",
                      "&:hover fieldset": {
                        borderColor: "#667eea",
                      },
                      "&.Mui-focused fieldset": {
                        borderColor: "#667eea",
                        borderWidth: 2,
                      },
                    },
                  }}
                />
              </Grid>

              <Grid item xs={12}>
                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  sx={{
                    py: 1.5,
                    borderRadius: 3,
                    textTransform: "none",
                    fontWeight: 600,
                    fontSize: "1rem",
                    background: "linear-gradient(135deg, #2d3748 0%, #1a202c 100%)",
                    boxShadow: "0 4px 14px rgba(26, 32, 44, 0.3)",
                    "&:hover": {
                      background: "linear-gradient(135deg, #1a202c 0%, #0d1117 100%)",
                      boxShadow: "0 6px 20px rgba(26, 32, 44, 0.5)",
                      transform: "translateY(-2px)",
                    },
                    transition: "all 0.3s ease",
                  }}
                >
                  Update Password
                </Button>
              </Grid>
            </Grid>
          </form>
        </Box>
      </Paper>
    </Box>
  );
};

export default ProfileContent;
