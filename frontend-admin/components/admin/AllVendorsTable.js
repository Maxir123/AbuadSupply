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

  // ─── DataTable columns (minimised) ──────────────────────────────
  const columns = [
    {
      accessorKey: "name",
      header: "Vendor",
      cell: ({ row }) => {
        const name = row.original.name || 'Unnamed';
        const email = row.original.email || 'N/A';
        return (
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-[8px]">
              {name.charAt(0).toUpperCase()}
            </div>
            <div className="flex flex-col">
              <span className="text-[8px] font-medium truncate max-w-[80px]">{name}</span>
              <span className="text-[6px] text-muted-foreground truncate max-w-[80px]">{email}</span>
            </div>
          </div>
        );
      }
    },
    {
      accessorKey: "phoneNumber",
      header: "Phone",
      cell: ({ row }) => <span className="text-[8px]">{row.original.phoneNumber || 'N/A'}</span>
    },
    {
      accessorKey: "matricNumber",
      header: "Matric",
      cell: ({ row }) => <span className="text-[8px]">{row.original.matricNumber || 'N/A'}</span>
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.original.status || 'pending';
        const isBlocked = row.original.isBlocked;
        return (
          <div className="flex flex-col gap-0.5 items-start">
            <Badge variant={statusBadgeVariant(status)} className="text-[7px] px-1.5 py-0">
              {statusLabel(status)}
            </Badge>
            {isBlocked && (
              <Badge variant="destructive" className="text-[6px] px-1 py-0">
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
      cell: ({ row }) => <span className="text-[7px]">{formatDate(row.original.createdAt)}</span>
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const vendor = row.original;
        const { _id, isBlocked, status, registrationFeePaid } = vendor;

        return (
          <div className="flex items-center gap-0.5">
            {(status === 'pending_verification' || (status === 'pending' && registrationFeePaid)) && (
              <>
                <Button
                  size="sm"
                  variant="default"
                  className="h-5 text-[7px] px-1 bg-blue-600 hover:bg-blue-700 text-white"
                  onClick={() => handleAction('approve', _id)}
                >
                  <CheckCircle className="mr-0.5 h-2.5 w-2.5" /> Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-5 text-[7px] px-1 text-destructive border-destructive"
                  onClick={() => handleAction('reject', _id)}
                >
                  <XCircle className="mr-0.5 h-2.5 w-2.5" /> Reject
                </Button>
              </>
            )}

            <Button
              variant={isBlocked ? 'outline' : 'destructive'}
              size="sm"
              className="h-5 text-[7px] px-1"
              onClick={() => handleAction('toggleBlock', _id, isBlocked)}
            >
              {isBlocked ? 'Unblock' : 'Block'}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-5 w-5 p-0">
                  <MoreVertical className="h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[100px]">
                {(status === 'pending_verification' || (status === 'pending' && registrationFeePaid)) && (
                  <DropdownMenuItem onClick={() => handleAction('moreInfo', _id)} className="text-[8px] px-1.5 py-1">
                    <Clock className="mr-1 h-3 w-3" /> More Info
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => handleAction('view', _id)} className="text-[8px] px-1.5 py-1">
                  <Eye className="mr-1 h-3 w-3" /> View
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleAction('edit', _id)} className="text-[8px] px-1.5 py-1">
                  <Edit className="mr-1 h-3 w-3" /> Edit
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => handleAction('delete', _id)}
                  className="text-[8px] px-1.5 py-1 text-destructive"
                >
                  <Trash2 className="mr-1 h-3 w-3" /> Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      }
    }
  ];

  if (isLoading) return <Loader />;
  if (error) return <Alert variant="destructive"><AlertDescription className="text-[8px]">{String(error)}</AlertDescription></Alert>;

  return (
    <div className="space-y-0.5 p-0.5 sm:p-1">
      {/* Header – ultra compact */}
      <div className="flex items-center justify-between gap-1 p-1 bg-white rounded border border-gray-100 shadow-sm">
        <div>
          <h2 className="text-[9px] font-bold tracking-tight">Vendors</h2>
          <p className="text-[6px] text-gray-400">Manage vendors</p>
        </div>
        <Badge variant="outline" className="text-[7px] px-1.5 py-0">
          {vendors?.length || 0}
        </Badge>
      </div>

      {/* Tabs – compressed */}
      <div className="flex items-center gap-1">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="h-5 bg-transparent gap-0.5">
            <TabsTrigger value="all" className="text-[7px] px-1.5 py-0 h-5 data-[state=active]:bg-gray-100 rounded">All ({vendors?.length || 0})</TabsTrigger>
            <TabsTrigger value="pending" className="text-[7px] px-1.5 py-0 h-5 data-[state=active]:bg-gray-100 rounded">Pending ({pendingCount})</TabsTrigger>
            <TabsTrigger value="approved" className="text-[7px] px-1.5 py-0 h-5 data-[state=active]:bg-gray-100 rounded">Approved ({approvedCount})</TabsTrigger>
            <TabsTrigger value="rejected" className="text-[7px] px-1.5 py-0 h-5 data-[state=active]:bg-gray-100 rounded">Rejected ({rejectedCount})</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* DataTable – micro cells */}
      <div className="bg-background rounded border border-gray-100 shadow-sm overflow-hidden">
        <DataTable columns={columns} data={filteredVendors} searchKey="name" />
      </div>

      {/* ─── Modals (compressed) ────────────── */}

      {/* View Dialog */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-xs p-2">
          <DialogHeader>
            <DialogTitle className="text-[10px] font-bold">Vendor Details</DialogTitle>
          </DialogHeader>
          {selectedVendor && (
            <div className="space-y-1.5 text-[8px]">
              <div className="flex items-center gap-1.5">
                <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-[10px]">
                  {selectedVendor.name?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-medium text-[8px]">{selectedVendor.name}</p>
                  <p className="text-[7px] text-muted-foreground">{selectedVendor.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1 text-[8px]">
                <div><span className="text-[7px] text-muted-foreground">Phone</span><p>{selectedVendor.phoneNumber || 'N/A'}</p></div>
                <div><span className="text-[7px] text-muted-foreground">Matric</span><p>{selectedVendor.matricNumber || 'N/A'}</p></div>
                <div><span className="text-[7px] text-muted-foreground">Status</span><Badge variant={statusBadgeVariant(selectedVendor.status)} className="text-[6px] px-1 py-0">{statusLabel(selectedVendor.status)}</Badge></div>
                <div><span className="text-[7px] text-muted-foreground">Fee Paid</span><p>{selectedVendor.registrationFeePaid ? 'Yes' : 'No'}</p></div>
              </div>
              {selectedVendor.studentIdCard?.url && (
                <div>
                  <p className="text-[7px] text-muted-foreground">Student ID</p>
                  <img src={selectedVendor.studentIdCard.url} alt="ID" className="max-h-20 object-contain border rounded-md mt-1" />
                </div>
              )}
            </div>
          )}
          <DialogFooter className="mt-1">
            <Button size="sm" className="h-5 text-[7px] px-1.5" onClick={() => setViewOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-xs p-2">
          <DialogHeader>
            <DialogTitle className="text-[10px] font-bold">Edit Vendor</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5">
            <div><Label className="text-[7px]">Name</Label><Input value={editData.name} onChange={(e) => setEditData({ ...editData, name: e.target.value })} className="h-6 text-[8px] px-1.5 rounded" /></div>
            <div><Label className="text-[7px]">Email</Label><Input value={editData.email} onChange={(e) => setEditData({ ...editData, email: e.target.value })} className="h-6 text-[8px] px-1.5 rounded" /></div>
            <div><Label className="text-[7px]">Phone</Label><Input value={editData.phoneNumber} onChange={(e) => setEditData({ ...editData, phoneNumber: e.target.value })} className="h-6 text-[8px] px-1.5 rounded" /></div>
          </div>
          <DialogFooter className="mt-1 gap-1">
            <Button variant="outline" size="sm" className="h-5 text-[7px] px-1.5" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button size="sm" className="h-5 text-[7px] px-1.5" onClick={handleEditSave} disabled={isSubmitting}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-xs p-2">
          <DialogHeader>
            <DialogTitle className="text-[10px] font-bold">Confirm Delete</DialogTitle>
            <DialogDescription className="text-[7px]">This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-1 gap-1">
            <Button variant="outline" size="sm" className="h-5 text-[7px] px-1.5" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button variant="destructive" size="sm" className="h-5 text-[7px] px-1.5" onClick={confirmDelete} disabled={isSubmitting}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent className="max-w-xs p-2">
          <DialogHeader>
            <DialogTitle className="text-[10px] font-bold">Reject Vendor</DialogTitle>
            <DialogDescription className="text-[7px]">Reason will be emailed.</DialogDescription>
          </DialogHeader>
          <div>
            <Label className="text-[7px]">Reason *</Label>
            <Input value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="e.g. Unclear ID" className="h-6 text-[8px] px-1.5 rounded mt-1" />
          </div>
          <DialogFooter className="mt-1 gap-1">
            <Button variant="outline" size="sm" className="h-5 text-[7px] px-1.5" onClick={() => setRejectOpen(false)}>Cancel</Button>
            <Button variant="destructive" size="sm" className="h-5 text-[7px] px-1.5" onClick={confirmReject} disabled={isSubmitting}>Reject</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* More Info Dialog */}
      <Dialog open={moreInfoOpen} onOpenChange={setMoreInfoOpen}>
        <DialogContent className="max-w-xs p-2">
          <DialogHeader>
            <DialogTitle className="text-[10px] font-bold">Request More Info</DialogTitle>
            <DialogDescription className="text-[7px]">Tell vendor what's needed.</DialogDescription>
          </DialogHeader>
          <div>
            <Label className="text-[7px]">Note *</Label>
            <Input value={moreInfoReason} onChange={(e) => setMoreInfoReason(e.target.value)} placeholder="e.g. Upload clearer photo" className="h-6 text-[8px] px-1.5 rounded mt-1" />
          </div>
          <DialogFooter className="mt-1 gap-1">
            <Button variant="outline" size="sm" className="h-5 text-[7px] px-1.5" onClick={() => setMoreInfoOpen(false)}>Cancel</Button>
            <Button size="sm" className="h-5 text-[7px] px-1.5" onClick={confirmMoreInfo} disabled={isSubmitting}>Send</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AllVendorsTable;