import React, { useEffect, useState, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { format } from 'date-fns';
import InlineAlert from '@/components/common/InlineAlert';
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

  const [activeTab, setActiveTab] = useState('all');
  const [filteredVendors, setFilteredVendors] = useState([]);

  const [viewOpen, setViewOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [moreInfoOpen, setMoreInfoOpen] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [pendingApproveVendorId, setPendingApproveVendorId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [moreInfoReason, setMoreInfoReason] = useState('');
  const [editData, setEditData] = useState({ name: '', email: '', phoneNumber: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    if (adminInfo) dispatch(fetchVendorApplications());
  }, [dispatch, adminInfo]);

  useEffect(() => {
    let list = vendorApplications || [];
    if (activeTab !== 'all') {
      list = list.filter((v) => (v.status || v.isApproved || 'pending') === activeTab);
    }
    setFilteredVendors(list);
  }, [vendorApplications, activeTab]);

  const countByStatus = (s) =>
    (vendorApplications || []).filter((v) => (v.status || v.isApproved || 'pending') === s).length;

  const pendingCount = countByStatus('pending') + countByStatus('pending_verification');
  const approvedCount = countByStatus('approved');
  const rejectedCount = countByStatus('rejected');

  const handleAction = async (action, id) => {
    setIsSubmitting(true);
    let result;
    try {
      switch (action) {
        case 'approve': {
          // Open confirm dialog instead of immediately dispatching
          setPendingApproveVendorId(id);
          setApproveOpen(true);
          setIsSubmitting(false);
          return;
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
      setAlert({ type: 'error', message: 'Operation failed.' });
    }
    setIsSubmitting(false);
  };

  const confirmReject = async () => {
    if (!rejectReason.trim()) {
      setAlert({ type: 'error', message: 'Please provide a reason.' });
      return;
    }
    setIsSubmitting(true);
    const result = await dispatch(rejectVendor({ id: selectedVendor, reason: rejectReason }));
    if (result.type.endsWith('/fulfilled')) {
      setAlert({ type: 'success', message: 'Vendor rejected.' });
      dispatch(fetchVendorApplications());
      setRejectOpen(false);
    } else {
      setAlert({ type: 'error', message: 'Failed to reject vendor.' });
    }
    setIsSubmitting(false);
  };

  const confirmMoreInfo = async () => {
    if (!moreInfoReason.trim()) {
      setAlert({ type: 'error', message: 'Please provide a note.' });
      return;
    }
    setIsSubmitting(true);
    const result = await dispatch(requestVendorMoreInfo({ id: selectedVendor, reason: moreInfoReason }));
    if (result.type.endsWith('/fulfilled')) {
      setAlert({ type: 'success', message: 'Request sent.' });
      dispatch(fetchVendorApplications());
      setMoreInfoOpen(false);
    } else {
      setAlert({ type: 'error', message: 'Failed to send request.' });
    }
    setIsSubmitting(false);
  };

  const handleEditSave = async () => {
    setIsSubmitting(true);
    const result = await dispatch(updateVendor({ id: selectedVendor, updatedVendor: editData }));
    if (result.type.endsWith('/fulfilled')) {
      setAlert({ type: 'success', message: 'Vendor updated.' });
      dispatch(fetchVendorApplications());
      setEditOpen(false);
    } else {
      setAlert({ type: 'error', message: 'Update failed.' });
    }
    setIsSubmitting(false);
  };

  const confirmDelete = async () => {
    setIsSubmitting(true);
    const result = await dispatch(deleteVendorApplication(selectedVendor));
    if (result.type.endsWith('/fulfilled')) {
      setAlert({ type: 'success', message: 'Vendor application deleted.' });
      dispatch(fetchVendorApplications());
      setDeleteOpen(false);
    } else {
      setAlert({ type: 'error', message: 'Delete failed.' });
    }
    setIsSubmitting(false);
  };

  const confirmApprove = async () => {
    setApproveOpen(false);
    setIsSubmitting(true);
    const result = await dispatch(approveVendor(pendingApproveVendorId));
    if (result.type.endsWith('/fulfilled')) {
      setAlert({ type: 'success', message: 'Vendor approved!' });
      dispatch(fetchVendorApplications());
    } else {
      setAlert({ type: 'error', message: 'Failed to approve vendor.' });
    }
    setIsSubmitting(false);
    setPendingApproveVendorId(null);
  };

  // ─── Desktop columns ──────────────────────────────────────────
  const columns = useMemo(
    () => [
      {
        accessorKey: 'name',
        header: 'Name',
        cell: ({ row }) => {
          const app = row.original;
          const name = app.fullName || app.businessName || app.user?.name || app.name || 'Unnamed';
          return (
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs shrink-0">
                {name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-sm truncate max-w-[160px]">{name}</p>
                {row.original.isBlocked && (
                  <Badge variant="destructive" className="text-[10px] mt-0.5 px-1.5 py-0">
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
        cell: ({ row }) => <span className="text-xs sm:text-sm truncate max-w-[160px] block text-muted-foreground">{row.original.email || row.original.user?.email || 'N/A'}</span>,
      },
      {
        accessorKey: 'phoneNumber',
        header: 'Phone',
        cell: ({ row }) => <span className="text-xs sm:text-sm font-medium">{row.original.phoneNumber || 'N/A'}</span>,
      },
      {
        accessorKey: 'state',
        header: 'Location',
        cell: ({ row }) => <span className="text-xs sm:text-sm">{[row.original.city, row.original.state].filter(Boolean).join(', ') || 'N/A'}</span>,
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const status = row.original.status || 'pending';
          return (
            <Badge variant={statusBadgeVariant(status)} className="text-xs px-2.5 py-0.5 font-semibold">
              {statusLabel(status)}
            </Badge>
          );
        },
      },
      {
        accessorKey: 'createdAt',
        header: 'Date',
        cell: ({ row }) => <span className="text-xs text-muted-foreground">{formatDate(row.original.createdAt)}</span>,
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
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0 hover:bg-muted rounded-full">
                  <MoreVertical className="h-4 w-4 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuItem onClick={() => handleAction('view', vendor._id)} className="text-xs sm:text-sm py-2 cursor-pointer">
                  <Eye className="mr-2 h-4 w-4 text-muted-foreground" /> View
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleAction('edit', vendor._id)} className="text-xs sm:text-sm py-2 cursor-pointer">
                  <Edit className="mr-2 h-4 w-4 text-muted-foreground" /> Edit
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => handleAction('delete', vendor._id)}
                  className="text-xs sm:text-sm py-2 text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer"
                >
                  <Trash2 className="mr-2 h-4 w-4" /> Delete
                </DropdownMenuItem>
                {canQuickApprove && (
                  <>
                    <DropdownMenuItem onClick={() => handleAction('approve', vendor._id)} className="text-xs sm:text-sm py-2 cursor-pointer">
                      <CheckCircle className="mr-2 h-4 w-4 text-emerald-600" /> Approve
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleAction('reject', vendor._id)} className="text-xs sm:text-sm py-2 text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer">
                      <XCircle className="mr-2 h-4 w-4" /> Reject
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleAction('moreInfo', vendor._id)} className="text-xs sm:text-sm py-2 cursor-pointer">
                      <Mail className="mr-2 h-4 w-4 text-muted-foreground" /> More Info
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
  if (error) return <Alert variant="destructive"><AlertDescription className="text-sm">{String(error)}</AlertDescription></Alert>;

  return (
    <div className="space-y-3 sm:space-y-4 p-2 sm:p-4 md:p-6 select-none">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 bg-card rounded-xl border border-border shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-foreground">Vendor Applications</h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Review and manage pending store applications</p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Badge variant="secondary" className="text-xs px-2.5 py-1 font-semibold">
            Total: {vendorApplications?.length || 0}
          </Badge>
        </div>
      </div>

      <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />

      {/* ── Scrollable Tabs for Mobile ── */}
      <div className="w-full overflow-x-auto pb-1 no-scrollbar">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full sm:w-auto inline-block min-w-full">
          <TabsList className="h-9 sm:h-10 bg-muted/60 p-1 gap-1 justify-start w-full sm:w-auto inline-flex">
            <TabsTrigger value="all" className="text-xs sm:text-sm px-3 sm:px-4 py-1.5 h-7 sm:h-8 data-[state=active]:bg-background data-[state=active]:shadow-2xs rounded-md transition-all whitespace-nowrap">
              All ({vendorApplications?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="pending" className="text-xs sm:text-sm px-3 sm:px-4 py-1.5 h-7 sm:h-8 data-[state=active]:bg-background data-[state=active]:shadow-2xs rounded-md transition-all whitespace-nowrap">
              Pending ({pendingCount})
            </TabsTrigger>
            <TabsTrigger value="approved" className="text-xs sm:text-sm px-3 sm:px-4 py-1.5 h-7 sm:h-8 data-[state=active]:bg-background data-[state=active]:shadow-2xs rounded-md transition-all whitespace-nowrap">
              Approved ({approvedCount})
            </TabsTrigger>
            <TabsTrigger value="rejected" className="text-xs sm:text-sm px-3 sm:px-4 py-1.5 h-7 sm:h-8 data-[state=active]:bg-background data-[state=active]:shadow-2xs rounded-md transition-all whitespace-nowrap">
              Rejected ({rejectedCount})
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* ─── MOBILE CARD VIEW (hidden on md+) ─── */}
      <div className="block md:hidden space-y-2.5">
        {filteredVendors.length === 0 ? (
          <div className="p-6 bg-card rounded-xl border border-border text-center text-xs sm:text-sm text-muted-foreground font-medium">
            No vendor applications match this filter.
          </div>
        ) : (
          filteredVendors.map((vendor) => {
            const status = vendor.status || 'pending';
            const name = vendor.fullName || vendor.businessName || vendor.user?.name || vendor.name || 'Unnamed';
            const canQuickApprove =
              status === 'pending_verification' ||
              (status === 'pending' && vendor.registrationFeePaid);

            return (
              <div key={vendor._id} className="bg-card rounded-xl border border-border p-3.5 sm:p-4 shadow-2xs space-y-3">
                <div className="flex justify-between items-start gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
                      {name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-foreground truncate">{name}</p>
                      <p className="text-xs text-muted-foreground truncate">{vendor.email || vendor.user?.email || 'No email provided'}</p>
                    </div>
                  </div>
                  
                  <Badge variant={statusBadgeVariant(status)} className="text-[10px] sm:text-xs px-2 py-0.5 font-semibold shrink-0">
                    {statusLabel(status)}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs sm:text-sm bg-muted/30 p-2.5 rounded-lg border border-border/50">
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-muted-foreground block">Phone</span>
                    <span className="font-medium text-foreground truncate block">{vendor.phoneNumber || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-muted-foreground block">Location</span>
                    <span className="font-medium text-foreground truncate block">{[vendor.city, vendor.state].filter(Boolean).join(', ') || 'N/A'}</span>
                  </div>
                  <div className="col-span-2 pt-1 border-t border-border/50 flex justify-between items-center text-xs text-muted-foreground">
                    <span>Applied:</span>
                    <span className="font-medium text-foreground">{formatDate(vendor.createdAt)}</span>
                  </div>
                </div>

                <div className="flex justify-end pt-0.5">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs font-medium gap-1 text-muted-foreground hover:text-foreground">
                        <span>Actions</span>
                        <MoreVertical className="h-3.5 w-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem onClick={() => handleAction('view', vendor._id)} className="text-xs sm:text-sm py-2 cursor-pointer">
                        <Eye className="mr-2 h-4 w-4 text-muted-foreground" /> View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleAction('edit', vendor._id)} className="text-xs sm:text-sm py-2 cursor-pointer">
                        <Edit className="mr-2 h-4 w-4 text-muted-foreground" /> Edit Info
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => handleAction('delete', vendor._id)}
                        className="text-xs sm:text-sm py-2 text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer"
                      >
                        <Trash2 className="mr-2 h-4 w-4" /> Delete
                      </DropdownMenuItem>
                      {canQuickApprove && (
                        <>
                          <DropdownMenuItem onClick={() => handleAction('approve', vendor._id)} className="text-xs sm:text-sm py-2 cursor-pointer">
                            <CheckCircle className="mr-2 h-4 w-4 text-emerald-600" /> Approve
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleAction('reject', vendor._id)} className="text-xs sm:text-sm py-2 text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer">
                            <XCircle className="mr-2 h-4 w-4" /> Reject
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleAction('moreInfo', vendor._id)} className="text-xs sm:text-sm py-2 cursor-pointer">
                            <Mail className="mr-2 h-4 w-4 text-muted-foreground" /> Request Info
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ─── DESKTOP TABLE (hidden on mobile) ─── */}
      <div className="hidden md:block bg-card rounded-xl border border-border shadow-xs overflow-hidden">
        <DataTable columns={columns} data={filteredVendors} searchKey="name" />
      </div>

      {/* ─── Responsive Modals ────────────── */}

      {/* View Dialog */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="w-[92vw] max-w-md p-4 sm:p-6 rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-bold">Application Details</DialogTitle>
          </DialogHeader>
          {selectedVendor && (
            <div className="space-y-3 text-xs sm:text-sm">
              <div className="flex items-center gap-3 p-3 bg-muted/40 rounded-lg border border-border">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-base shrink-0">
                  {selectedVendor.name?.charAt(0).toUpperCase() || 'V'}
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-foreground truncate">{selectedVendor.name || 'Unnamed'}</p>
                  <p className="text-xs text-muted-foreground truncate">{selectedVendor.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 p-3 bg-muted/20 rounded-lg border border-border/60">
                <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Phone</span><p className="font-medium mt-0.5">{selectedVendor.phoneNumber || 'N/A'}</p></div>
                <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Location</span><p className="font-medium mt-0.5">{[selectedVendor.city, selectedVendor.state].filter(Boolean).join(', ') || 'N/A'}</p></div>
                <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Status</span><Badge variant={statusBadgeVariant(selectedVendor.status)} className="text-xs px-2 py-0.5 mt-0.5">{statusLabel(selectedVendor.status)}</Badge></div>
                <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Fee Paid</span><p className="font-medium mt-0.5">{selectedVendor.registrationFeePaid ? 'Yes' : 'No'}</p></div>
              </div>
              {selectedVendor.governmentId?.url && (
                <div className="pt-1">
                  <p className="text-xs font-semibold text-muted-foreground mb-1.5">Government ID</p>
                  <img src={selectedVendor.governmentId.url} alt="ID" className="max-h-40 w-full object-contain border border-border rounded-lg bg-muted/20 p-1" />
                </div>
              )}
            </div>
          )}
          <DialogFooter className="mt-3">
            <Button className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm" onClick={() => setViewOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="w-[92vw] max-w-md p-4 sm:p-6 rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-bold">Edit Vendor Information</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <div>
              <Label className="text-xs sm:text-sm font-semibold">Store / Full Name</Label>
              <Input
                value={editData.name}
                onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                className="h-9 sm:h-10 text-xs sm:text-sm mt-1"
              />
            </div>
            <div>
              <Label className="text-xs sm:text-sm font-semibold">Email Address</Label>
              <Input
                value={editData.email}
                onChange={(e) => setEditData({ ...editData, email: e.target.value })}
                className="h-9 sm:h-10 text-xs sm:text-sm mt-1"
              />
            </div>
            <div>
              <Label className="text-xs sm:text-sm font-semibold">Phone Number</Label>
              <Input
                value={editData.phoneNumber}
                onChange={(e) => setEditData({ ...editData, phoneNumber: e.target.value })}
                className="h-9 sm:h-10 text-xs sm:text-sm mt-1"
              />
            </div>
          </div>
          <DialogFooter className="mt-4 gap-2 flex-col sm:flex-row">
            <Button variant="outline" className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm" onClick={handleEditSave} disabled={isSubmitting}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="w-[92vw] max-w-sm p-4 sm:p-6 rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-bold">Confirm Deletion</DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">This action cannot be undone. The vendor application will be permanently removed.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2 flex-col sm:flex-row">
            <Button variant="outline" className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button variant="destructive" className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm" onClick={confirmDelete} disabled={isSubmitting}>Delete Application</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent className="w-[92vw] max-w-sm p-4 sm:p-6 rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-bold">Reject Application</DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">Please provide a reason. This will be sent to the applicant's email.</DialogDescription>
          </DialogHeader>
          <div className="py-1">
            <Label className="text-xs sm:text-sm font-semibold">Reason for Rejection *</Label>
            <Input
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Blurry ID document or incomplete store information"
              className="h-9 sm:h-10 text-xs sm:text-sm mt-1.5"
            />
          </div>
          <DialogFooter className="mt-4 gap-2 flex-col sm:flex-row">
            <Button variant="outline" className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm" onClick={() => setRejectOpen(false)}>Cancel</Button>
            <Button variant="destructive" className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm" onClick={confirmReject} disabled={isSubmitting}>Reject Vendor</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* More Info Dialog */}
      <Dialog open={moreInfoOpen} onOpenChange={setMoreInfoOpen}>
        <DialogContent className="w-[92vw] max-w-sm p-4 sm:p-6 rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-bold">Request More Information</DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">Let the vendor know what additional details or documents are required.</DialogDescription>
          </DialogHeader>
          <div className="py-1">
            <Label className="text-xs sm:text-sm font-semibold">Message to Vendor *</Label>
            <Input
              value={moreInfoReason}
              onChange={(e) => setMoreInfoReason(e.target.value)}
              placeholder="e.g. Please re-upload a clearer photo of your government ID"
              className="h-9 sm:h-10 text-xs sm:text-sm mt-1.5"
            />
          </div>
          <DialogFooter className="mt-4 gap-2 flex-col sm:flex-row">
            <Button variant="outline" className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm" onClick={() => setMoreInfoOpen(false)}>Cancel</Button>
            <Button className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm" onClick={confirmMoreInfo} disabled={isSubmitting}>Send Request</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Approve Confirmation Dialog */}
      <Dialog open={approveOpen} onOpenChange={setApproveOpen}>
        <DialogContent className="w-[92vw] max-w-sm p-4 sm:p-6 rounded-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-700 text-base sm:text-lg font-bold">
              <CheckCircle className="w-5 h-5" /> Confirm Vendor Approval
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              This will grant the vendor full access to the platform. <strong>This action cannot be undone</strong> without manually editing the vendor's status.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2 flex-col sm:flex-row">
            <Button variant="outline" className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm" onClick={() => setApproveOpen(false)}>Cancel</Button>
            <Button className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm bg-emerald-600 hover:bg-emerald-700 text-white" onClick={confirmApprove} disabled={isSubmitting}>
              <CheckCircle className="w-4 h-4 mr-1.5" /> Yes, Approve Vendor
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AllVendorApplicationsTable;