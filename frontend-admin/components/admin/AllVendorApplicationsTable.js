import React, { useEffect, useState, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { format } from 'date-fns';
import { toast } from 'react-toastify';
import { useRouter } from 'next/router';

// shadcn/ui components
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
import { DataTable } from '@/components/ui/data-table';

// Icons
import {
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  CheckCircle,
  XCircle,
  Mail,
} from 'lucide-react';

import {
  fetchVendorApplications,
  fetchVendorById,
  updateVendor,
  deleteVendorApplication,
  approveVendor,
  rejectVendor,
  requestVendorMoreInfo,
} from '@/redux/adminSlice';
import Loader from '@/components/admin/layout/Loader';

// ─── Helpers ─────────────────────────────────────────────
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
const AllVendorApplicationsTable = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { isLoading, error, vendorApplications, adminInfo } = useSelector((state) => state.admin);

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
    if (adminInfo) dispatch(fetchVendorApplications());
  }, [dispatch, adminInfo]);

  // Filter
  useEffect(() => {
    let list = vendorApplications || [];
    if (activeTab !== 'all') {
      list = list.filter((v) => (v.status || v.isApproved || 'pending') === activeTab);
    }
    setFilteredVendors(list);
  }, [vendorApplications, activeTab]);

  // Counts
  const countByStatus = (s) =>
    (vendorApplications || []).filter((v) => (v.status || v.isApproved || 'pending') === s).length;

  const pendingCount = countByStatus('pending') + countByStatus('pending_verification');
  const approvedCount = countByStatus('approved');
  const rejectedCount = countByStatus('rejected');

  // ── Action Handlers ──
  const handleAction = async (action, id) => {
    setIsSubmitting(true);
    let result;
    try {
      switch (action) {
        case 'approve': {
          result = await dispatch(approveVendor(id));
          if (result.type.endsWith('/fulfilled')) {
            toast.success('Vendor approved!');
            dispatch(fetchVendorApplications());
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
          router.push(`/admin/vendors/applications/${id}`);
          break;
        }
        case 'edit': {
          const vendor = vendorApplications.find((v) => v._id === id);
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

  // Confirm actions
  const confirmReject = async () => {
    if (!rejectReason.trim()) {
      toast.error('Please provide a reason.');
      return;
    }
    setIsSubmitting(true);
    const result = await dispatch(rejectVendor({ id: selectedVendor, reason: rejectReason }));
    if (result.type.endsWith('/fulfilled')) {
      toast.success('Vendor rejected.');
      dispatch(fetchVendorApplications());
      setRejectOpen(false);
    } else {
      toast.error('Failed to reject vendor.');
    }
    setIsSubmitting(false);
  };

  const confirmMoreInfo = async () => {
    if (!moreInfoReason.trim()) {
      toast.error('Please provide a note.');
      return;
    }
    setIsSubmitting(true);
    const result = await dispatch(requestVendorMoreInfo({ id: selectedVendor, reason: moreInfoReason }));
    if (result.type.endsWith('/fulfilled')) {
      toast.success('Request sent.');
      dispatch(fetchVendorApplications());
      setMoreInfoOpen(false);
    } else {
      toast.error('Failed to send request.');
    }
    setIsSubmitting(false);
  };

  const handleEditSave = async () => {
    setIsSubmitting(true);
    const result = await dispatch(updateVendor({ id: selectedVendor, updatedVendor: editData }));
    if (result.type.endsWith('/fulfilled')) {
      toast.success('Vendor updated.');
      dispatch(fetchVendorApplications());
      setEditOpen(false);
    } else {
      toast.error('Update failed.');
    }
    setIsSubmitting(false);
  };

  const confirmDelete = async () => {
    setIsSubmitting(true);
    const result = await dispatch(deleteVendorApplication(selectedVendor));
    if (result.type.endsWith('/fulfilled')) {
      toast.success('Vendor application deleted.');
      dispatch(fetchVendorApplications());
      setDeleteOpen(false);
    } else {
      toast.error('Delete failed.');
    }
    setIsSubmitting(false);
  };

  // DataTable columns
  const columns = useMemo(
    () => [
      {
        accessorKey: 'name',
        header: 'Name',
        cell: ({ row }) => {
          const app = row.original;
          const name = app.fullName || app.businessName || app.user?.name || app.name || 'Unnamed';
          return (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm">
                {name.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-medium text-sm">{name}</p>
                {row.original.isBlocked && (
                  <Badge variant="destructive" className="text-[10px] mt-1">
                    Blocked
                  </Badge>
                )}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'email',
        header: 'Email',
        cell: ({ row }) => {
          const app = row.original;
          return app.email || app.user?.email || 'N/A';
        }
      },
      {
        accessorKey: 'phoneNumber',
        header: 'Phone',
      },
      {
        accessorKey: 'matricNumber',
        header: 'Matric No',
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const status = row.original.status || 'pending';
          return (
            <Badge variant={statusBadgeVariant(status)}>
              {statusLabel(status)}
            </Badge>
          );
        },
      },
      {
        accessorKey: 'createdAt',
        header: 'Applied Date',
        cell: ({ row }) => formatDate(row.original.createdAt),
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => {
          const vendor = row.original;
          const status = vendor.status || 'pending';
          const canQuickApprove =
            status === 'pending_verification' ||
            (status === 'pending' && vendor.registrationFeePaid);

          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => handleAction('view', vendor._id)}>
                  <Eye className="mr-2 h-4 w-4" /> View
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleAction('edit', vendor._id)}>
                  <Edit className="mr-2 h-4 w-4" /> Edit
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => handleAction('delete', vendor._id)}
                  className="text-destructive"
                >
                  <Trash2 className="mr-2 h-4 w-4" /> Delete
                </DropdownMenuItem>
                {canQuickApprove && (
                  <>
                    <DropdownMenuItem onClick={() => handleAction('approve', vendor._id)}>
                      <CheckCircle className="mr-2 h-4 w-4" /> Approve
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleAction('reject', vendor._id)}>
                      <XCircle className="mr-2 h-4 w-4 text-destructive" /> Reject
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleAction('moreInfo', vendor._id)}>
                      <Mail className="mr-2 h-4 w-4" /> More Info
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  if (isLoading) return <Loader />;
  if (error) return <Alert variant="destructive"><AlertDescription>{String(error)}</AlertDescription></Alert>;

  return (
    <div className="space-y-4 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Vendor Applications</h2>
          <p className="text-muted-foreground text-sm">
            Review and manage pending applications
          </p>
        </div>
        <Badge variant="outline" className="text-sm px-3 py-1">
          Total {vendorApplications?.length || 0}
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
            <TabsTrigger value="all">All ({vendorApplications?.length || 0})</TabsTrigger>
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
      <div className="bg-background rounded-lg border shadow-sm">
        <DataTable columns={columns} data={filteredVendors} searchKey="name" />
      </div>

      {/* ─── Modals ────────────── */}

      {/* View Dialog */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Application Details</DialogTitle>
            <DialogDescription>
              Review the vendor&apos;s application information.
            </DialogDescription>
          </DialogHeader>
          {selectedVendor && (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-xl">
                  {selectedVendor.name?.charAt(0).toUpperCase() || 'V'}
                </div>
                <div>
                  <p className="font-medium">{selectedVendor.name || 'Unnamed'}</p>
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
                  <div>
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
                <div>
                  <p className="text-sm text-muted-foreground">Student ID</p>
                  <img
                    src={selectedVendor.studentIdCard.url}
                    alt="ID"
                    className="max-h-32 object-contain border rounded-md mt-2"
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
              Update the vendor&apos;s basic information.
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
              This action cannot be undone. Are you sure you want to delete this application?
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
            <DialogTitle>Reject Application</DialogTitle>
            <DialogDescription>
              Provide a reason for rejection. This will be emailed to the vendor.
            </DialogDescription>
          </DialogHeader>
          <div>
            <Label>Reason *</Label>
            <Input
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Unclear student ID"
              className="mt-2"
            />
          </div>
          <DialogFooter>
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
          <div>
            <Label>Note *</Label>
            <Input
              value={moreInfoReason}
              onChange={(e) => setMoreInfoReason(e.target.value)}
              placeholder="e.g. Please upload a clearer photo of your ID."
              className="mt-2"
            />
          </div>
          <DialogFooter>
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

export default AllVendorApplicationsTable;