import React from "react";
import { Dialog, DialogActions, DialogContent, DialogTitle, Button } from "@mui/material";

const ConfirmationModal = ({ open, onClose, onConfirm, title, message }) => {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{ sx: { m: 1, borderRadius: 2 } }}
    >
      <DialogTitle sx={{ fontSize: "1rem", fontWeight: 600, p: 2, pb: 0 }}>
        {title}
      </DialogTitle>
      <DialogContent sx={{ p: 2, pt: 1 }}>
        <p style={{ fontSize: "0.875rem", margin: 0, color: "#555" }}>{message}</p>
      </DialogContent>
      <DialogActions sx={{ p: 1.5, pt: 0, gap: 0.5 }}>
        <Button onClick={onClose} size="small" color="secondary" sx={{ fontSize: "0.75rem" }}>
          Cancel
        </Button>
        <Button onClick={onConfirm} size="small" color="primary" sx={{ fontSize: "0.75rem" }}>
          Confirm
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ConfirmationModal;