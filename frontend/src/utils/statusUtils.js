export const formatOrderStatus = (status) => {
  if (!status) return "Unknown";
  
  // Standardize common raw strings
  const map = {
    pending_acceptance: "Pending Acceptance",
    out_for_delivery: "Out For Delivery",
    return_requested: "Return Requested",
    refund_pending: "Refund Pending",
    refund_approved: "Refund Approved",
    refund_rejected: "Refund Rejected",
    partially_refunded: "Partially Refunded",
    rejected_by_vendor: "Rejected By Vendor",
    in_transit: "In Transit",
    on_hold: "On Hold",
  };

  if (map[status]) return map[status];

  // Fallback for nicely formatting other string values
  return status
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

export const getOrderStatusColor = (status) => {
  switch (status) {
    case "delivered":
    case "completed":
      return "bg-green-100 text-green-800 border-none whitespace-nowrap";
    case "cancelled":
    case "rejected_by_vendor":
    case "failed":
      return "bg-red-100 text-red-800 border-none whitespace-nowrap";
    case "returned":
    case "return_requested":
      return "text-orange-600 border-orange-200 bg-orange-50 whitespace-nowrap";
    case "processing":
    case "accepted":
      return "text-blue-600 border-blue-200 bg-blue-50 whitespace-nowrap";
    case "shipped":
    case "out_for_delivery":
    case "in_transit":
      return "text-indigo-600 border-indigo-200 bg-indigo-50 whitespace-nowrap";
    case "pending":
    case "pending_acceptance":
    case "on_hold":
    default:
      return "text-yellow-600 border-yellow-200 bg-yellow-50 whitespace-nowrap";
  }
};
