import React from "react";
import { Dialog, DialogActions, DialogContent, DialogTitle, Button } from "@mui/material";

const ConfirmationModal = ({ open, onClose, onConfirm, title, message }) => {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth={false} // we control width via PaperProps
      PaperProps={{
        sx: {
          bgcolor: 'background.paper', // solid background (white)
          borderRadius: 2,
          m: 1,
          width: {
            xs: '95%',     // very narrow on phones
            sm: '80%',     // a bit wider on tablets
            md: '500px',   // fixed width on desktops
          },
          maxWidth: '100%', // ensure it never exceeds viewport
        },
      }}
    >
      <DialogTitle
        sx={{
          fontSize: { xs: '1rem', sm: '1.25rem' },
          fontWeight: 600,
          p: { xs: 2, sm: 3 },
          pb: 0,
        }}
      >
        {title}
      </DialogTitle>
      <DialogContent
        sx={{
          p: { xs: 2, sm: 3 },
          pt: 1,
        }}
      >
        <p
          style={{
            fontSize: 'clamp(0.875rem, 2vw, 1rem)',
            margin: 0,
            color: '#555',
          }}
        >
          {message}
        </p>
      </DialogContent>
      <DialogActions
        sx={{
          p: { xs: 1.5, sm: 2 },
          pt: 0,
          gap: 0.5,
        }}
      >
        <Button
          onClick={onClose}
          size="small"
          color="secondary"
          sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
        >
          Cancel
        </Button>
        <Button
          onClick={onConfirm}
          size="small"
          color="primary"
          sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
        >
          Confirm
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ConfirmationModal;