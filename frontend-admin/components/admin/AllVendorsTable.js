import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { format } from 'date-fns';
import { toast } from 'react-toastify';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import {
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
} from 'lucide-react';

import {
  fetchAllVendors,
  blockVendor,
  unblockVendor,
  fetchVendorById,
  updateVendor,
  deleteVendor,
  approveVendor,
  rejectVendor,
  requestVendorMoreInfo,
} from '@/redux/adminSlice';
import Loader from '@/components/admin/layout/Loader';
import { DataTable } from '@/components/ui/data-table';

// ─── Helpers ──────────────────────────────────────────────
const formatDate = (date) =>
  date ? format(new Date(date), 'MMM dd, yyyy') : 'N/A';

const statusBadgeVariant = (status) => {
  const map = {
    approved: 'success',
    pending: 'warning',
    rejected: 'destructive',
    pending_verification: 'warning',
    needs_more_info: 'secondary',
    pending_payment: 'outline',
    payment_received: 'info',
  };
  return map[status] || 'secondary';
};

const statusLabel = (status) => {
  const map = {
    approved: 'Approved',
    pending: 'Pending',
    rejected: 'Rejected',
    pending_verification: 'Pending Verification',
    needs_more_info: 'Needs More Info',
    pending_payment: 'Pending Payment',
    payment_received: 'Payment Received',
  };
  return map[status] || status || 'Unknown';
};

// ─── Main Component ──────────────────────────────────────
const AllVendorsTable = () => {
  const dispatch = useDispatch();
  const { isLoading, error, vendors, adminInfo } = useSelector((state) => state.admin);

  // UI state
  const [activeTab, setActiveTab] = useState('all');
  const [filteredVendors, setFilteredVendors] = useState([]);

  // Modal states
  const [viewOpen, setViewOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [moreInfoOpen, setMoreInfoOpen] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [moreInfoReason, setMoreInfoReason] = useState('');
  const [editData, setEditData] = useState({ name: '', email: '', phoneNumber: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch
  useEffect(() => {
    if (adminInfo) dispatch(fetchAllVendors());
  }, [dispatch, adminInfo]);

  // Filter
  useEffect(() => {
    let list = vendors || [];
    // Tab filter
    if (activeTab !== 'all') {
      list = list.filter((v) => (v.status || v.isApproved || 'pending') === activeTab);
    }
    setFilteredVendors(list);
  }, [vendors, activeTab]);

  // Tab counts
  const countByStatus = (s) =>
    (vendors || []).filter((v) => (v.status || v.isApproved || 'pending') === s).length;

  const pendingCount = countByStatus('pending') + countByStatus('pending_verification');
  const approvedCount = countByStatus('approved');
  const rejectedCount = countByStatus('rejected');

  // ── Action Handlers ──────────────────────────────────────
  const handleAction = async (action, id, payload) => {
    setIsSubmitting(true);
    let result;
    try {
      switch (action) {
        case 'toggleBlock': {
          const isBlocked = payload;
          const actionFn = isBlocked ? unblockVendor : blockVendor;
          result = await dispatch(actionFn(id));
          if (result.type.endsWith('/fulfilled')) {
            toast.success(`Vendor ${isBlocked ? 'unblocked' : 'blocked'}!`);
            dispatch(fetchAllVendors());
          }
          break;
        }
        case 'approve': {
          result = await dispatch(approveVendor(id));
          if (result.type.endsWith('/fulfilled')) {
            toast.success('Vendor approved!');
            dispatch(fetchAllVendors());
          }
          break;
        }
        case 'reject': {
          setSelectedVendor(id);
          setRejectReason('');
          setRejectOpen(true);
          setIsSubmitting(false);
          return;
        }
        case 'moreInfo': {
          setSelectedVendor(id);
          setMoreInfoReason('');
          setMoreInfoOpen(true);
          setIsSubmitting(false);
          return;
        }
        case 'view': {
          result = await dispatch(fetchVendorById(id));
          if (result.type.endsWith('/fulfilled')) {
            setSelectedVendor(result.payload);
            setViewOpen(true);
          }
          break;
        }
        case 'edit': {
          const vendor = vendors.find((v) => v._id === id);
          if (vendor) {
            setSelectedVendor(id);
            setEditData({ name: vendor.name, email: vendor.email, phoneNumber: vendor.phoneNumber });
            setEditOpen(true);
          }
          break;
        }
        case 'delete': {
          setSelectedVendor(id);
          setDeleteOpen(true);
          setIsSubmitting(false);
          return;
        }
        default:
          break;
      }
    } catch (err) {
      toast.error('Operation failed.');
    }
    setIsSubmitting(false);
  };

  // Confirm reject
  const confirmReject = async () => {
    if (!rejectReason.trim()) {
      toast.error('Please provide a reason.');
      return;
    }
    setIsSubmitting(true);
    const result = await dispatch(rejectVendor({ id: selectedVendor, reason: rejectReason }));
    if (result.type.endsWith('/fulfilled')) {
      toast.success('Vendor rejected.');
      dispatch(fetchAllVendors());
      setRejectOpen(false);
    } else {
      toast.error('Failed to reject vendor.');
    }
    setIsSubmitting(false);
  };

  // Confirm more info
  const confirmMoreInfo = async () => {
    if (!moreInfoReason.trim()) {
      toast.error('Please provide a note.');
      return;
    }
    setIsSubmitting(true);
    const result = await dispatch(requestVendorMoreInfo({ id: selectedVendor, reason: moreInfoReason }));
    if (result.type.endsWith('/fulfilled')) {
      toast.success('Request sent.');
      dispatch(fetchAllVendors());
      setMoreInfoOpen(false);
    } else {
      toast.error('Failed to send request.');
    }
    setIsSubmitting(false);
  };

  // Edit
  const handleEditSave = async () => {
    setIsSubmitting(true);
    const result = await dispatch(updateVendor({ id: selectedVendor, updatedVendor: editData }));
    if (result.type.endsWith('/fulfilled')) {
      toast.success('Vendor updated.');
      dispatch(fetchAllVendors());
      setEditOpen(false);
    } else {
      toast.error('Update failed.');
    }
    setIsSubmitting(false);
  };

  // Delete
  const confirmDelete = async () => {
    setIsSubmitting(true);
    const result = await dispatch(deleteVendor(selectedVendor));
    if (result.type.endsWith('/fulfilled')) {
      toast.success('Vendor deleted.');
      dispatch(fetchAllVendors());
      setDeleteOpen(false);
    } else {
      toast.error('Delete failed.');
    }
    setIsSubmitting(false);
  };

  const columns = [
    {
      accessorKey: "name",
      header: "Vendor",
      cell: ({ row }) => {
        const name = row.original.name || 'Unnamed';
        const email = row.original.email || 'N/A';
        return (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-lg">
              {name.charAt(0).toUpperCase()}
            </div>
            <div className="flex flex-col">
              <span className="font-medium">{name}</span>
              <span className="text-xs text-muted-foreground">{email}</span>
            </div>
          </div>
        );
      }
    },
    {
      accessorKey: "phoneNumber",
      header: "Phone",
      cell: ({ row }) => row.original.phoneNumber || 'N/A'
    },
    {
      accessorKey: "matricNumber",
      header: "Matric No.",
      cell: ({ row }) => row.original.matricNumber || 'N/A'
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.original.status || 'pending';
        const isBlocked = row.original.isBlocked;
        return (
          <div className="flex flex-col gap-1 items-start">
            <Badge variant={statusBadgeVariant(status)}>
              {statusLabel(status)}
            </Badge>
            {isBlocked && (
              <Badge variant="destructive" className="text-xs mt-1">
                Blocked
              </Badge>
            )}
          </div>
        );
      }
    },
    {
      accessorKey: "createdAt",
      header: "Joined",
      cell: ({ row }) => formatDate(row.original.createdAt)
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const vendor = row.original;
        const { _id, isBlocked, status, registrationFeePaid } = vendor;

        return (
          <div className="flex items-center gap-2">
            {/* Quick actions for pending vendors */}
            {(status === 'pending_verification' || (status === 'pending' && registrationFeePaid)) && (
              <>
                <Button
                  size="sm"
                  variant="default"
                  className="text-xs h-8 px-2"
                  onClick={() => handleAction('approve', _id)}
                >
                  <CheckCircle className="mr-1 h-3 w-3" /> Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-xs text-destructive border-destructive h-8 px-2"
                  onClick={() => handleAction('reject', _id)}
                >
                  <XCircle className="mr-1 h-3 w-3" /> Reject
                </Button>
              </>
            )}

            <Button
              variant={isBlocked ? 'outline' : 'destructive'}
              size="sm"
              className="text-xs h-8 px-2"
              onClick={() => handleAction('toggleBlock', _id, isBlocked)}
            >
              {isBlocked ? 'Unblock' : 'Block'}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {(status === 'pending_verification' || (status === 'pending' && registrationFeePaid)) && (
                  <DropdownMenuItem onClick={() => handleAction('moreInfo', _id)}>
                    <Clock className="mr-2 h-4 w-4" /> More Info
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => handleAction('view', _id)}>
                  <Eye className="mr-2 h-4 w-4" /> View
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleAction('edit', _id)}>
                  <Edit className="mr-2 h-4 w-4" /> Edit
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => handleAction('delete', _id)}
                  className="text-destructive"
                >
                  <Trash2 className="mr-2 h-4 w-4" /> Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      }
    }
  ];

  if (isLoading) return <Loader />;
  if (error) return <Alert variant="destructive"><AlertDescription>{String(error)}</AlertDescription></Alert>;

  return (
    <div className="space-y-4 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Vendors</h2>
          <p className="text-muted-foreground text-sm">
            Manage all registered vendors
          </p>
        </div>
        <Badge variant="outline" className="text-sm px-3 py-1">
          Total {vendors?.length || 0}
        </Badge>
      </div>

      {/* Tabs */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="w-full sm:w-auto"
        >
          <TabsList>
            <TabsTrigger value="all">All ({vendors?.length || 0})</TabsTrigger>
            <TabsTrigger value="pending">
              Pending ({pendingCount})
            </TabsTrigger>
            <TabsTrigger value="approved">
              Approved ({approvedCount})
            </TabsTrigger>
            <TabsTrigger value="rejected">
              Rejected ({rejectedCount})
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* DataTable */}
      <div className="bg-background rounded-lg border shadow-sm p-4 overflow-hidden">
        <DataTable columns={columns} data={filteredVendors} searchKey="name" />
      </div>

      {/* ─── Modals ────────────────────────────────────────── */}

      {/* View Dialog */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Vendor Details</DialogTitle>
            <DialogDescription>
              Details for {selectedVendor?.name}
            </DialogDescription>
          </DialogHeader>
          {selectedVendor && (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-xl">
                  {selectedVendor.name?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-medium">{selectedVendor.name}</p>
                  <p className="text-sm text-muted-foreground">{selectedVendor.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-muted-foreground">Phone</span>
                  <p>{selectedVendor.phoneNumber || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Matric</span>
                  <p>{selectedVendor.matricNumber || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Status</span>
                  <div className="mt-1">
                    <Badge variant={statusBadgeVariant(selectedVendor.status)}>
                      {statusLabel(selectedVendor.status)}
                    </Badge>
                  </div>
                </div>
                <div>
                  <span className="text-muted-foreground">Fee Paid</span>
                  <p>{selectedVendor.registrationFeePaid ? 'Yes' : 'No'}</p>
                </div>
              </div>
              {selectedVendor.studentIdCard?.url && (
                <div className="mt-2">
                  <span className="text-muted-foreground text-sm">Student ID</span>
                  <img
                    src={selectedVendor.studentIdCard.url}
                    alt="ID"
                    className="max-h-32 object-contain border rounded-md mt-1"
                  />
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setViewOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Vendor</DialogTitle>
            <DialogDescription>
              Update vendor details.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Name</Label>
              <Input
                value={editData.name}
                onChange={(e) => setEditData({ ...editData, name: e.target.value })}
              />
            </div>
            <div>
              <Label>Email</Label>
              <Input
                value={editData.email}
                onChange={(e) => setEditData({ ...editData, email: e.target.value })}
              />
            </div>
            <div>
              <Label>Phone</Label>
              <Input
                value={editData.phoneNumber}
                onChange={(e) => setEditData({ ...editData, phoneNumber: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleEditSave} disabled={isSubmitting}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Delete</DialogTitle>
            <DialogDescription>
              This action cannot be undone. Are you sure you want to delete this vendor?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={isSubmitting}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Vendor</DialogTitle>
            <DialogDescription>
              Provide a reason for rejection. This will be emailed to the vendor.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2">
            <Label>Reason *</Label>
            <Input
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Unclear student ID"
            />
          </div>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setRejectOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmReject} disabled={isSubmitting}>
              Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* More Info Dialog */}
      <Dialog open={moreInfoOpen} onOpenChange={setMoreInfoOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request More Info</DialogTitle>
            <DialogDescription>
              Tell the vendor what additional information is needed.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2">
            <Label>Note *</Label>
            <Input
              value={moreInfoReason}
              onChange={(e) => setMoreInfoReason(e.target.value)}
              placeholder="e.g. Please upload a clearer photo of your ID."
            />
          </div>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setMoreInfoOpen(false)}>
              Cancel
            </Button>
            <Button onClick={confirmMoreInfo} disabled={isSubmitting}>
              Send Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AllVendorsTable;