/**
 * ManageAdmins.js
 * Superadmin-only component. Rendered by /pages/manage-admins.js.
 * Styled consistently with AllCustomersTable.js patterns.
 */
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import InlineAlert from "@/components/common/InlineAlert";
import { format } from "date-fns";
import { UserCog, Plus, MoreVertical, Edit, UserX, Loader2, ShieldCheck, Shield } from "lucide-react";

import {
  fetchAllAdminAccounts,
  createAdminAccount,
  updateAdminAccount,
  deactivateAdminAccount,
  clearSuperAdminMessage,
  clearSuperAdminError,
} from "@/redux/slices/superAdminSlice";

import { DataTable } from "@/components/ui/data-table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// ─── Role badge ────────────────────────────────────────────────────────────────
const RoleBadge = ({ role }) => {
  if (role === "superadmin") {
    return (
      <Badge className="bg-purple-100 text-purple-700 border-purple-200 flex items-center gap-1 w-fit">
        <ShieldCheck className="w-3 h-3" />
        Superadmin
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="flex items-center gap-1 w-fit text-muted-foreground">
      <Shield className="w-3 h-3" />
      Admin
    </Badge>
  );
};

// ─── Status badge ─────────────────────────────────────────────────────────────
const StatusBadge = ({ isActive }) =>
  isActive !== false ? (
    <Badge className="bg-green-100 text-green-700 border-green-200">Active</Badge>
  ) : (
    <Badge variant="outline" className="text-red-500 border-red-200">Deactivated</Badge>
  );

// ─── Main component ────────────────────────────────────────────────────────────
const ManageAdmins = () => {
  const dispatch = useDispatch();
  const { admins, isLoading, error, message } = useSelector((s) => s.superAdmin);
  const currentAdmin = useSelector((s) => s.admin.adminInfo);

  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDeactivate, setShowDeactivate] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [createForm, setCreateForm] = useState({ name: "", email: "" });
  const [editForm, setEditForm] = useState({ name: "", email: "", role: "admin" });
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    dispatch(fetchAllAdminAccounts());
  }, [dispatch]);

  useEffect(() => {
    if (message) {
      setAlert({ type: "success", message });
      dispatch(clearSuperAdminMessage());
    }
  }, [message, dispatch]);

  useEffect(() => {
    if (error) {
      setAlert({ type: "error", message: error });
      dispatch(clearSuperAdminError());
    }
  }, [error, dispatch]);

  // ── Create ──────────────────────────────────────────────────────────────────
  const handleCreate = async () => {
    if (!createForm.name.trim() || !createForm.email.trim()) {
      setAlert({ type: "error", message: "Name and email are required" });
      return;
    }
    setIsSubmitting(true);
    const result = await dispatch(createAdminAccount(createForm));
    if (result.meta.requestStatus === "fulfilled") {
      const payload = result.payload;
      setAlert({ 
        type: "success", 
        message: `${payload.message || "Admin created"}${payload.invitationWarning ? ` - ${payload.invitationWarning}` : ""}` 
      });
      setShowCreate(false);
      setCreateForm({ name: "", email: "" });
    } else {
      setAlert({ type: "error", message: result.payload || result.error?.message || "Failed to create admin account" });
    }
    setIsSubmitting(false);
  };

  // ── Edit ────────────────────────────────────────────────────────────────────
  const openEdit = (admin) => {
    setSelectedAdmin(admin);
    setEditForm({ name: admin.name, email: admin.email, role: admin.role });
    setShowEdit(true);
  };

  const handleEdit = async () => {
    setIsSubmitting(true);
    const result = await dispatch(
      updateAdminAccount({ id: selectedAdmin._id, updates: editForm })
    );
    if (result.meta.requestStatus === "fulfilled") {
      setAlert({ type: "success", message: "Admin updated" });
      setShowEdit(false);
    } else {
      setAlert({ type: "error", message: result.payload || result.error?.message || "Failed to update admin account" });
    }
    setIsSubmitting(false);
  };

  // ── Deactivate ──────────────────────────────────────────────────────────────
  const openDeactivate = (admin) => {
    setSelectedAdmin(admin);
    setShowDeactivate(true);
  };

  const handleDeactivate = async () => {
    setIsSubmitting(true);
    const result = await dispatch(deactivateAdminAccount(selectedAdmin._id));
    if (result.meta.requestStatus === "fulfilled") {
      setAlert({ type: "success", message: "Admin account deactivated" });
      setShowDeactivate(false);
    } else {
      setAlert({ type: "error", message: result.payload || result.error?.message || "Failed to deactivate admin account" });
    }
    setIsSubmitting(false);
  };

  // ── Table columns ────────────────────────────────────────────────────────────
  const columns = [
    {
      accessorKey: "_id",
      header: "ID",
      cell: ({ row }) => (
        <span className="text-xs font-mono text-muted-foreground">
          …{String(row.original._id).slice(-6)}
        </span>
      ),
    },
    { accessorKey: "name", header: "Name" },
    { accessorKey: "email", header: "Email" },
    {
      accessorKey: "role",
      header: "Role",
      cell: ({ row }) => <RoleBadge role={row.original.role} />,
    },
    {
      accessorKey: "isActive",
      header: "Status",
      cell: ({ row }) => <StatusBadge isActive={row.original.isActive} />,
    },
    {
      accessorKey: "createdAt",
      header: "Created",
      cell: ({ row }) =>
        row.original.createdAt
          ? format(new Date(row.original.createdAt), "MMM dd, yyyy")
          : "—",
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const admin = row.original;
        const isSelf = admin._id === currentAdmin?._id;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted rounded-full">
                <MoreVertical className="h-4 w-4 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem
                onClick={() => openEdit(admin)}
                className="text-xs sm:text-sm py-2 cursor-pointer"
              >
                <Edit className="mr-2 h-4 w-4 text-muted-foreground" />
                Edit
              </DropdownMenuItem>
              {!isSelf && admin.isActive !== false && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => openDeactivate(admin)}
                    className="text-xs sm:text-sm py-2 cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
                  >
                    <UserX className="mr-2 h-4 w-4" />
                    Deactivate
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <div className="p-1 sm:p-2 md:p-3 bg-gray-50 min-h-screen space-y-2">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-white rounded border border-gray-100 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded bg-purple-100 flex items-center justify-center">
            <UserCog className="w-4 h-4 text-purple-600" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-gray-800">Manage Admins</h1>
            <p className="text-xs text-gray-500">Create, edit, and deactivate admin accounts</p>
          </div>
        </div>
        <Button
          size="sm"
          className="flex items-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white"
          onClick={() => setShowCreate(true)}
        >
          <Plus className="w-4 h-4" />
          New Admin
        </Button>
      </div>

      <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />

      {/* Table */}
      <div className="bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
        {isLoading && admins.length === 0 ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground text-sm gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading admin accounts…
          </div>
        ) : (
          <DataTable columns={columns} data={admins} />
        )}
      </div>

      {/* ── Create Admin Dialog ── */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserCog className="w-5 h-5 text-purple-600" />
              Create New Admin
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700">Name</label>
              <Input
                id="create-admin-name"
                placeholder="Full name"
                value={createForm.name}
                onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700">Email</label>
              <Input
                id="create-admin-email"
                type="email"
                placeholder="admin@example.com"
                value={createForm.email}
                onChange={(e) => setCreateForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>
            <p className="text-xs text-muted-foreground bg-blue-50 border border-blue-100 rounded p-2">
              An invitation email will be sent to the provided address. The new admin signs up
              via Clerk using that email — their account is automatically linked on first login.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              id="create-admin-submit"
              onClick={handleCreate}
              disabled={isSubmitting}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              {isSubmitting && <Loader2 className="mr-2 w-4 h-4 animate-spin" />}
              Create Admin
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Edit Admin Dialog ── */}
      <Dialog open={showEdit} onOpenChange={setShowEdit}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="w-5 h-5 text-gray-600" />
              Edit Admin
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700">Name</label>
              <Input
                id="edit-admin-name"
                value={editForm.name}
                onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700">Email</label>
              <Input
                id="edit-admin-email"
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700">Role</label>
              <Select
                value={editForm.role}
                onValueChange={(val) => setEditForm((f) => ({ ...f, role: val }))}
              >
                <SelectTrigger id="edit-admin-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="superadmin">Superadmin</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEdit(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              id="edit-admin-submit"
              onClick={handleEdit}
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="mr-2 w-4 h-4 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Deactivate Confirm Dialog ── */}
      <Dialog open={showDeactivate} onOpenChange={setShowDeactivate}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <UserX className="w-5 h-5" />
              Deactivate Admin
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-gray-700 py-2">
            Are you sure you want to deactivate{" "}
            <span className="font-semibold">{selectedAdmin?.name}</span>? They will immediately
            lose access to the admin dashboard.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeactivate(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              id="deactivate-admin-confirm"
              variant="destructive"
              onClick={handleDeactivate}
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="mr-2 w-4 h-4 animate-spin" />}
              Deactivate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ManageAdmins;
