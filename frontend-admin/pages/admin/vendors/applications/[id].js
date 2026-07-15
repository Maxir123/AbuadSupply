import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useDispatch, useSelector } from "react-redux";
import Head from "next/head";
import {
  CheckCircle,
  XCircle,
  Trash2,
  Info,
  ArrowLeft,
  Download,
  Loader2
} from "lucide-react";
import { toast } from "react-toastify";
import moment from "moment";

import withAdminAuth from "@/lib/withAdminAuth";
import DashboardHeader from "@/components/admin/layout/DashboardHeader";
import DashboardSideBar from "@/components/admin/layout/DashboardSidebar";
import { 
  fetchVendorApplicationById, 
  approveVendor, 
  rejectVendor, 
  requestVendorMoreInfo,
  deleteVendorApplication
} from "@/redux/adminSlice";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

const ApplicationDetail = () => {
  const router = useRouter();
  const { id } = router.query;
  const dispatch = useDispatch();
  
  const { vendorApplications, isLoading } = useSelector((state) => state.admin);
  const [application, setApplication] = useState(null);

  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [infoNotes, setInfoNotes] = useState("");
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);

  useEffect(() => {
    if (id) {
      const existing = vendorApplications.find((app) => app._id === id || app.id === id);
      if (existing) {
        setApplication(existing);
      } else {
        dispatch(fetchVendorApplicationById(id)).then((res) => {
          if (res.payload) setApplication(res.payload);
          else toast.error("Failed to load application details.");
        });
      }
    }
  }, [id, dispatch, vendorApplications]);

  const handleApprove = async () => {
    const res = await dispatch(approveVendor(application._id));
    if (res.type === "admin/approveVendor/fulfilled") {
      toast.success("Application approved successfully.");
    } else {
      toast.error(res.payload || "Failed to approve application.");
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      toast.error("Please provide a reason for rejection.");
      return;
    }
    const res = await dispatch(rejectVendor({ id: application._id, reason: rejectReason }));
    if (res.type === "admin/rejectVendor/fulfilled") {
      toast.success("Application rejected.");
      setRejectModalOpen(false);
    } else {
      toast.error(res.payload || "Failed to reject application.");
    }
  };

  const handleRequestInfo = async () => {
    if (!infoNotes.trim()) {
      toast.error("Please specify what information is needed.");
      return;
    }
    const res = await dispatch(requestVendorMoreInfo({ id: application._id, notes: infoNotes }));
    if (res.type === "admin/requestMoreInfo/fulfilled") {
      toast.success("Requested more info from vendor.");
      setInfoModalOpen(false);
    } else {
      toast.error(res.payload || "Failed to request info.");
    }
  };

  const handleDelete = async () => {
    const res = await dispatch(deleteVendorApplication(application._id));
    if (res.type === "admin/deleteVendorApplication/fulfilled") {
      toast.success("Application deleted.");
      router.push("/vendor-applications");
    } else {
      toast.error(res.payload || "Failed to delete application.");
    }
  };

  const openImage = (url) => {
    setSelectedImage(url);
    setImageModalOpen(true);
  };

  if (!application) {
    return (
      <div className="flex flex-col h-screen">
        <Head><title>Application Details - AbuadSupply Admin</title></Head>
        <DashboardHeader />
        <div className="flex flex-1 overflow-hidden bg-gray-100">
          <div className="hidden 800px:block">
            <DashboardSideBar active={3} />
          </div>
          <div className="flex-1 overflow-y-auto">
            <div className="flex justify-center mt-10">
              <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const statusColors = {
    pending_payment: "bg-yellow-100 text-yellow-800 border-yellow-200",
    payment_received: "bg-blue-100 text-blue-800 border-blue-200",
    pending_verification: "bg-purple-100 text-purple-800 border-purple-200",
    needs_more_info: "bg-orange-100 text-orange-800 border-orange-200",
    approved: "bg-green-100 text-green-800 border-green-200",
    rejected: "bg-red-100 text-red-800 border-red-200"
  };

  const DocumentCard = ({ title, doc }) => {
    if (!doc || !doc.url) return null;
    return (
      <Card className="mb-1 shadow-sm border-gray-200">
        <div className="flex justify-between items-center p-1 border-b border-gray-100">
          <h3 className="text-[8px] font-bold">{title}</h3>
          <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => window.open(doc.url, "_blank")}>
            <Download className="w-3 h-3" />
          </Button>
        </div>
        {doc.url.match(/\.(jpeg|jpg|gif|png)$/i) ? (
          <img
            src={doc.url}
            alt={title}
            onClick={() => openImage(doc.url)}
            className="w-full h-16 object-cover cursor-pointer rounded-b"
          />
        ) : (
          <div className="p-1 text-center bg-gray-50 rounded-b">
            <Button variant="outline" size="sm" className="h-5 text-[7px] px-1.5" onClick={() => window.open(doc.url, "_blank")}>
              View
            </Button>
          </div>
        )}
      </Card>
    );
  };

  return (
    <div className="flex flex-col h-screen">
      <Head>
        <title>Application: {application.businessName || application.fullName || application.user?.name || application.name}</title>
      </Head>
      <DashboardHeader />
      <div className="flex flex-1 overflow-hidden bg-gray-50">
        <div className="hidden 800px:block">
          <DashboardSideBar active={3} />
        </div>
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-6xl mx-auto p-0.5 sm:p-1">
            
            {/* Header */}
            <div className="flex items-center mb-1">
              <Button variant="ghost" size="icon" className="h-6 w-6 mr-1" onClick={() => router.back()}>
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <h1 className="text-[10px] font-bold">Application Details</h1>
            </div>

            {/* Quick Actions & Status */}
            <div className="p-1 mb-1 bg-white rounded border border-gray-100 shadow-sm flex flex-wrap justify-between items-center gap-1">
              <div>
                <h2 className="text-[9px] font-bold mb-0.5 truncate max-w-[140px]">
                  {application.businessName || application.fullName || application.user?.name || application.name || 'Application'}
                </h2>
                <div className="flex gap-1">
                  <Badge variant={application.vendorType === "student" ? "default" : "secondary"} className="text-[6px] px-1 py-0 uppercase">
                    {application.vendorType || "Unknown"}
                  </Badge>
                  <Badge className={`text-[6px] px-1 py-0 uppercase ${statusColors[application.status] || "bg-gray-100 text-gray-800 border-gray-200"}`} variant="outline">
                    {application.status ? application.status.replace("_", " ") : "UNKNOWN"}
                  </Badge>
                </div>
              </div>
              <div className="flex gap-0.5 flex-wrap">
                <Button size="sm" className="h-5 text-[7px] px-1.5 bg-green-600 hover:bg-green-700 text-white" onClick={handleApprove} disabled={isLoading || application.status === "approved"}>
                  <CheckCircle className="w-3 h-3 mr-0.5" /> App
                </Button>
                <Button size="sm" variant="destructive" className="h-5 text-[7px] px-1.5" onClick={() => setRejectModalOpen(true)} disabled={isLoading || application.status === "rejected"}>
                  <XCircle className="w-3 h-3 mr-0.5" /> Rej
                </Button>
                <Button size="sm" variant="outline" className="h-5 text-[7px] px-1.5" onClick={() => setInfoModalOpen(true)} disabled={isLoading}>
                  <Info className="w-3 h-3 mr-0.5" /> Info
                </Button>
                <Button size="sm" variant="ghost" className="h-5 text-[7px] px-1.5 text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => setDeleteModalOpen(true)} disabled={isLoading}>
                  <Trash2 className="w-3 h-3 mr-0.5" /> Del
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-1">
              {/* Left Column */}
              <div className="lg:col-span-7 space-y-1">
                <Card className="shadow-sm border-gray-200">
                  <CardHeader className="p-1 pb-0">
                    <CardTitle className="text-[8px] font-bold">Basic Info</CardTitle>
                  </CardHeader>
                  <CardContent className="p-1 grid grid-cols-2 gap-0.5 text-[8px]">
                    <div><span className="text-gray-400">Name</span><br /><span className="font-medium">{application.fullName || application.businessName || application.user?.name || application.name || "N/A"}</span></div>
                    <div><span className="text-gray-400">Phone</span><br /><span className="font-medium">{application.phoneNumber || application.user?.phoneNumber || "N/A"}</span></div>
                    <div><span className="text-gray-400">Email</span><br /><span className="font-medium">{application.email || application.user?.email || application.userEmail || "N/A"}</span></div>
                    <div><span className="text-gray-400">Type</span><br /><span className="font-medium capitalize">{application.vendorType || "N/A"}</span></div>
                  </CardContent>
                </Card>

                {application.vendorType === "student" && (
                  <Card className="shadow-sm border-gray-200">
                    <CardHeader className="p-1 pb-0"><CardTitle className="text-[8px] font-bold">Student Details</CardTitle></CardHeader>
                    <CardContent className="p-1 grid grid-cols-2 gap-0.5 text-[8px]">
                      <div><span className="text-gray-400">Matric</span><br /><span className="font-medium">{application.matricNumber || "N/A"}</span></div>
                      <div><span className="text-gray-400">Level</span><br /><span className="font-medium">{application.level || "N/A"}</span></div>
                      <div><span className="text-gray-400">Dept</span><br /><span className="font-medium">{application.department || "N/A"}</span></div>
                      <div><span className="text-gray-400">Faculty</span><br /><span className="font-medium">{application.faculty || "N/A"}</span></div>
                    </CardContent>
                  </Card>
                )}

                {application.vendorType === "external" && (
                  <Card className="shadow-sm border-gray-200">
                    <CardHeader className="p-1 pb-0"><CardTitle className="text-[8px] font-bold">Business Details</CardTitle></CardHeader>
                    <CardContent className="p-1 grid grid-cols-2 gap-0.5 text-[8px]">
                      <div><span className="text-gray-400">Business</span><br /><span className="font-medium">{application.businessName || "N/A"}</span></div>
                      <div><span className="text-gray-400">Type</span><br /><span className="font-medium">{application.businessType || "N/A"}</span></div>
                      <div><span className="text-gray-400">CAC</span><br /><span className="font-medium">{application.cacNumber || "N/A"}</span></div>
                      <div><span className="text-gray-400">Social</span><br /><span className="font-medium">{application.socialMediaUrl ? <a href={application.socialMediaUrl} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline text-[7px]">Link</a> : "N/A"}</span></div>
                    </CardContent>
                  </Card>
                )}

                <Card className="shadow-sm border-gray-200">
                  <CardHeader className="p-1 pb-0"><CardTitle className="text-[8px] font-bold">Financial</CardTitle></CardHeader>
                  <CardContent className="p-1 grid grid-cols-2 gap-0.5 text-[8px]">
                    <div><span className="text-gray-400">Fee</span><br /><span className="font-bold">{(application.registrationFee?.amount || 0).toLocaleString()}</span></div>
                    <div><span className="text-gray-400">Status</span><br /><span className="font-medium capitalize">{application.registrationFee?.status || "pending"}</span></div>
                    <div><span className="text-gray-400">Ref</span><br /><span className="font-medium text-[7px]">{application.registrationFee?.paystackReference || "N/A"}</span></div>
                    <div><span className="text-gray-400">Paid</span><br /><span className="font-medium">{application.registrationFee?.paidAt ? moment(application.registrationFee.paidAt).format("ll") : "N/A"}</span></div>
                  </CardContent>
                </Card>

                <Card className="shadow-sm border-gray-200">
                  <CardHeader className="p-1 pb-0"><CardTitle className="text-[8px] font-bold">Timeline & Notes</CardTitle></CardHeader>
                  <CardContent className="p-1 text-[8px]">
                    <div className="grid grid-cols-2 gap-0.5 mb-1">
                      <div><span className="text-gray-400">Submitted</span><br /><span className="font-medium">{moment(application.submittedAt || application.createdAt).format("lll")}</span></div>
                      <div><span className="text-gray-400">Reviewed</span><br /><span className="font-medium">{application.reviewedAt ? moment(application.reviewedAt).format("lll") : "Not yet"}</span></div>
                    </div>
                    {application.verificationNotes && <div className="mb-1 p-1 bg-orange-50 rounded border border-orange-100 text-[8px]"><span className="font-bold text-orange-800">More info:</span> {application.verificationNotes}</div>}
                    {application.rejectionReason && <div className="mb-1 p-1 bg-red-50 rounded border border-red-100 text-[8px]"><span className="font-bold text-red-800">Rejected:</span> {application.rejectionReason}</div>}
                    {application.adminNotes && <div className="mb-1 p-1 bg-gray-50 rounded border border-gray-200 text-[8px]"><span className="font-bold text-gray-600">Admin:</span> {application.adminNotes}</div>}
                    <div className="text-[8px] font-bold mt-1">Status History</div>
                    {application.statusHistory && application.statusHistory.length > 0 ? (
                      <div className="pl-2 border-l border-gray-200 ml-1 space-y-1">
                        {application.statusHistory.map((hist, idx) => (
                          <div key={idx} className="relative">
                            <div className="absolute -left-[9px] top-1 w-1.5 h-1.5 rounded-full bg-blue-600" />
                            <div className="text-[7px] font-bold">{hist?.status?.replace("_", " ").toUpperCase()}</div>
                            <div className="text-[6px] text-gray-400">{moment(hist.changedAt).format("lll")}</div>
                            {hist.note && <div className="text-[7px] italic text-gray-600">"{hist.note}"</div>}
                          </div>
                        ))}
                      </div>
                    ) : <div className="text-[7px] text-gray-400">No history.</div>}
                  </CardContent>
                </Card>
              </div>

              {/* Right Column */}
              <div className="lg:col-span-5">
                <Card className="shadow-sm border-gray-200 bg-gray-50">
                  <CardHeader className="p-1 pb-0"><CardTitle className="text-[8px] font-bold">Documents</CardTitle></CardHeader>
                  <CardContent className="p-1 space-y-1">
                    {application.vendorType === "student" && (
                      <>
                        <DocumentCard title="Student ID" doc={application.studentIdCard} />
                        <DocumentCard title="Selfie ID" doc={application.selfieHoldingId} />
                        {!application.studentIdCard?.url && !application.selfieHoldingId?.url && (
                          <div className="text-[7px] text-gray-400">No documents.</div>
                        )}
                      </>
                    )}
                    {application.vendorType === "external" && (
                      <>
                        <DocumentCard title="Govt. ID" doc={application.governmentId} />
                        <DocumentCard title="Utility Bill" doc={application.utilityBill} />
                        <DocumentCard title="CAC Cert" doc={application.cacCertificate} />
                        {!application.governmentId?.url && !application.utilityBill?.url && !application.cacCertificate?.url && (
                          <div className="text-[7px] text-gray-400">No documents.</div>
                        )}
                      </>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>

          {/* Full Image Modal */}
          <Dialog open={imageModalOpen} onOpenChange={setImageModalOpen}>
            <DialogContent className="max-w-4xl p-0.5 bg-black border-none">
              <div className="relative flex justify-center">
                <img src={selectedImage} alt="Full Screen" className="max-w-full max-h-[85vh] object-contain" />
              </div>
            </DialogContent>
          </Dialog>

          {/* Reject Dialog */}
          <Dialog open={rejectModalOpen} onOpenChange={setRejectModalOpen}>
            <DialogContent className="max-w-xs p-2">
              <DialogHeader><DialogTitle className="text-[10px] font-bold">Reject Application</DialogTitle></DialogHeader>
              <div className="py-1">
                <p className="text-[8px] text-gray-500 mb-1">Provide a reason.</p>
                <Label htmlFor="rejectReason" className="text-[7px]">Reason</Label>
                <Textarea id="rejectReason" rows={3} className="text-[8px] p-1 h-12 resize-none" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
              </div>
              <DialogFooter className="gap-1">
                <Button variant="outline" size="sm" className="h-5 text-[7px] px-1.5" onClick={() => setRejectModalOpen(false)}>Cancel</Button>
                <Button variant="destructive" size="sm" className="h-5 text-[7px] px-1.5" onClick={handleReject} disabled={isLoading}>Reject</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Request Info Dialog */}
          <Dialog open={infoModalOpen} onOpenChange={setInfoModalOpen}>
            <DialogContent className="max-w-xs p-2">
              <DialogHeader><DialogTitle className="text-[10px] font-bold">Request More Info</DialogTitle></DialogHeader>
              <div className="py-1">
                <p className="text-[8px] text-gray-500 mb-1">What's missing?</p>
                <Label htmlFor="infoNotes" className="text-[7px]">Notes</Label>
                <Textarea id="infoNotes" rows={3} className="text-[8px] p-1 h-12 resize-none" value={infoNotes} onChange={(e) => setInfoNotes(e.target.value)} />
              </div>
              <DialogFooter className="gap-1">
                <Button variant="outline" size="sm" className="h-5 text-[7px] px-1.5" onClick={() => setInfoModalOpen(false)}>Cancel</Button>
                <Button size="sm" className="h-5 text-[7px] px-1.5" onClick={handleRequestInfo} disabled={isLoading}>Send</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Delete Dialog */}
          <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
            <DialogContent className="max-w-xs p-2">
              <DialogHeader><DialogTitle className="text-[10px] font-bold text-red-600">Delete?</DialogTitle></DialogHeader>
              <div className="py-1 text-[8px] text-gray-600">This action cannot be undone.</div>
              <DialogFooter className="gap-1">
                <Button variant="outline" size="sm" className="h-5 text-[7px] px-1.5" onClick={() => setDeleteModalOpen(false)}>Cancel</Button>
                <Button variant="destructive" size="sm" className="h-5 text-[7px] px-1.5" onClick={handleDelete} disabled={isLoading}>Delete</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

        </div>
      </div>
    </div>
  );
};

export default withAdminAuth(ApplicationDetail);