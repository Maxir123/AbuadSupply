import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const ConfirmationModal = ({ open, onClose, onConfirm, title, message }) => {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-xs p-2">
        <DialogHeader className="px-0 pt-0">
          <DialogTitle className="text-[10px] font-bold">{title}</DialogTitle>
        </DialogHeader>
        <div className="py-1">
          <p className="text-[8px] text-muted-foreground">{message}</p>
        </div>
        <DialogFooter className="p-0 pt-1 gap-1">
          <Button
            variant="outline"
            size="sm"
            className="h-5 text-[7px] px-1.5"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            size="sm"
            className="h-5 text-[7px] px-1.5"
            onClick={onConfirm}
          >
            Confirm
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ConfirmationModal;