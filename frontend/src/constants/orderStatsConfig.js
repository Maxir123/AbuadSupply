import {
  FaClock,
  FaTruck,
  FaBoxOpen,
  FaTimesCircle,
  FaUndo,
  FaCheckCircle,
  FaBan,
} from "react-icons/fa";

export const ORDER_STATS_CONFIG = [
  { label: "Processing", key: "processing", icon: FaClock, color: "#f59e0b" },
  { label: "Shipped", key: "shipped", icon: FaTruck, color: "#3b82f6" },
  { label: "Delivered", key: "delivered", icon: FaBoxOpen, color: "#10b981" },
  { label: "Cancelled", key: "cancelled", icon: FaTimesCircle, color: "#ef4444" },
  { label: "Refunded", key: "refunded", icon: FaUndo, color: "#f59e0b" },
  { label: "Refund Pending", key: "processingRefund", icon: FaClock, color: "#6366f1" },
  { label: "Refund Approved", key: "refundApproved", icon: FaCheckCircle, color: "#10b981" },
  { label: "Refund Rejected", key: "refundRejected", icon: FaBan, color: "#ef4444" },
];