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

  // Modal states
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [infoNotes, setInfoNotes] = useState("");
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  // Full screen image view
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);

  useEffect(() => {
    if (id) {
      // First check if it's already in state
      const existing = vendorApplications.find((app) => app._id === id || app.id === id);
      if (existing) {
        setApplication(existing);
      } else {
        // Fetch it
        dispatch(fetchVendorApplicationById(id)).then((res) => {
          if (res.payload) {
            setApplication(res.payload);
          } else {
            toast.error("Failed to load application details.");
          }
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
              <Loader2 className="w-8 h-8 animate-spin text-gray-500" />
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
      <Card className="mb-4 shadow-sm border-gray-200">
        <div className="p-3 flex justify-between items-center border-b border-gray-100">
          <h3 className="text-sm font-bold">{title}</h3>
          <Button variant="ghost" size="icon" onClick={() => window.open(doc.url, "_blank")} className="h-8 w-8">
            <Download className="w-4 h-4" />
          </Button>
        </div>
        {doc.url.match(/\.(jpeg|jpg|gif|png)$/i) ? (
          <img
            src={doc.url}
            alt={title}
            onClick={() => openImage(doc.url)}
            className="w-full h-36 object-cover cursor-pointer rounded-b-lg"
          />
        ) : (
          <div className="p-4 text-center bg-gray-50 rounded-b-lg">
            <Button variant="outline" size="sm" onClick={() => window.open(doc.url, "_blank")}>
              View Document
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
          <div className="max-w-6xl mx-auto p-4 md:p-8">
            
            {/* Header */}
            <div className="flex items-center mb-6">
              <Button variant="ghost" size="icon" onClick={() => router.back()} className="mr-2">
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <h1 className="text-2xl font-bold">Application Details</h1>
            </div>

            {/* Quick Actions & Status */}
            <div className="p-6 mb-8 bg-white rounded-xl shadow-sm border border-gray-200 flex flex-wrap justify-between items-center gap-4">
              <div>
                <h2 className="text-xl font-bold mb-2">
                  {application.businessName || application.fullName || application.user?.name || application.name || 'Application'}
                </h2>
                <div className="flex gap-2">
                  <Badge variant={application.vendorType === "student" ? "default" : "secondary"} className="uppercase text-xs">
                    {application.vendorType || "Unknown"}
                  </Badge>
                  <Badge className={`uppercase text-xs ${statusColors[application.status] || "bg-gray-100 text-gray-800 border-gray-200"}`} variant="outline">
                    {application.status ? application.status.replace("_", " ") : "UNKNOWN"}
                  </Badge>
                </div>
              </div>
              
              <div className="flex gap-2 flex-wrap">
                <Button 
                  className="bg-green-600 hover:bg-green-700 text-white" 
                  onClick={handleApprove}
                  disabled={isLoading || application.status === "approved"}
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Approve
                </Button>
                <Button 
                  variant="destructive"
                  onClick={() => setRejectModalOpen(true)}
                  disabled={isLoading || application.status === "rejected"}
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Reject
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setInfoModalOpen(true)}
                  disabled={isLoading}
                >
                  <Info className="w-4 h-4 mr-2" />
                  Request Info
                </Button>
                <Button 
                  variant="ghost" 
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  onClick={() => setDeleteModalOpen(true)}
                  disabled={isLoading}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              
              {/* Left Column: Data Fields */}
              <div className="lg:col-span-7 space-y-6">
                
                <Card className="shadow-sm border-gray-200">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">Basic Information</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <div className="text-xs text-gray-500 mb-1">Full Name</div>
                        <div className="text-sm font-medium">{application.fullName || application.businessName || application.user?.name || application.name || "N/A"}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500 mb-1">Phone Number</div>
                        <div className="text-sm font-medium">{application.phoneNumber || application.user?.phoneNumber || "N/A"}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500 mb-1">Email</div>
                        <div className="text-sm font-medium">{application.email || application.user?.email || application.userEmail || "N/A"}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500 mb-1">Vendor Type</div>
                        <div className="text-sm font-medium capitalize">{application.vendorType || "N/A"}</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {application.vendorType === "student" && (
                  <Card className="shadow-sm border-gray-200">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg">Student Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <div className="text-xs text-gray-500 mb-1">Matric Number</div>
                          <div className="text-sm font-medium">{application.matricNumber || "N/A"}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500 mb-1">Level</div>
                          <div className="text-sm font-medium">{application.level || "N/A"}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500 mb-1">Department</div>
                          <div className="text-sm font-medium">{application.department || "N/A"}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500 mb-1">Faculty</div>
                          <div className="text-sm font-medium">{application.faculty || "N/A"}</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {application.vendorType === "external" && (
                  <Card className="shadow-sm border-gray-200">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg">Business Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <div className="text-xs text-gray-500 mb-1">Business Name</div>
                          <div className="text-sm font-medium">{application.businessName || "N/A"}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500 mb-1">Business Type</div>
                          <div className="text-sm font-medium">{application.businessType || "N/A"}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500 mb-1">CAC Number</div>
                          <div className="text-sm font-medium">{application.cacNumber || "N/A"}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500 mb-1">Social Media URL</div>
                          <div className="text-sm font-medium">
                            {application.socialMediaUrl ? (
                              <a href={application.socialMediaUrl} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">{application.socialMediaUrl}</a>
                            ) : "N/A"}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                <Card className="shadow-sm border-gray-200">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">Financial & Payment</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <div className="text-xs text-gray-500 mb-1">Registration Fee</div>
                        <div className="text-sm font-bold">
                          {application.registrationFee?.currency || "NGN"} {(application.registrationFee?.amount || 0).toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500 mb-1">Payment Status</div>
                        <div className="text-sm font-medium capitalize">
                          {application.registrationFee?.status || "pending"}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500 mb-1">Paystack Reference</div>
                        <div className="text-sm font-medium">{application.registrationFee?.paystackReference || "N/A"}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500 mb-1">Paid At</div>
                        <div className="text-sm font-medium">
                          {application.registrationFee?.paidAt ? moment(application.registrationFee.paidAt).format("lll") : "N/A"}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-sm border-gray-200">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">Timeline & Notes</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                      <div>
                        <div className="text-xs text-gray-500 mb-1">Submitted At</div>
                        <div className="text-sm font-medium">{application.submittedAt ? moment(application.submittedAt).format("lll") : moment(application.createdAt).format("lll")}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500 mb-1">Last Reviewed</div>
                        <div className="text-sm font-medium">{application.reviewedAt ? moment(application.reviewedAt).format("lll") : "Not reviewed yet"}</div>
                      </div>
                    </div>
                    
                    {application.verificationNotes && (
                      <div className="mb-4 p-4 bg-orange-50 rounded-lg border border-orange-100">
                        <div className="text-xs font-bold text-orange-800 mb-1">Verification Notes (More info requested)</div>
                        <div className="text-sm text-orange-900">{application.verificationNotes}</div>
                      </div>
                    )}

                    {application.rejectionReason && (
                      <div className="mb-4 p-4 bg-red-50 rounded-lg border border-red-100">
                        <div className="text-xs font-bold text-red-800 mb-1">Rejection Reason</div>
                        <div className="text-sm text-red-900">{application.rejectionReason}</div>
                      </div>
                    )}

                    {application.adminNotes && (
                      <div className="mb-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                        <div className="text-xs font-bold text-gray-600 mb-1">Internal Admin Notes</div>
                        <div className="text-sm text-gray-800">{application.adminNotes}</div>
                      </div>
                    )}

                    <div className="mt-6 mb-2 text-sm font-bold text-gray-800">Status History</div>
                    {application.statusHistory && application.statusHistory.length > 0 ? (
                      <div className="pl-4 border-l-2 border-gray-200 ml-2 space-y-4">
                        {application.statusHistory.map((hist, idx) => (
                          <div key={idx} className="relative">
                            <div className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-blue-600" />
                            <div className="text-sm font-bold">{hist?.status ? hist.status.replace("_", " ").toUpperCase() : "UNKNOWN"}</div>
                            <div className="text-xs text-gray-500">{moment(hist.changedAt).format("lll")}</div>
                            {hist.note && <div className="mt-1 text-sm italic text-gray-600">&quot;{hist.note}&quot;</div>}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-sm text-gray-500">No history available.</div>
                    )}
                  </CardContent>
                </Card>

              </div>

              {/* Right Column: Documents */}
              <div className="lg:col-span-5">
                <Card className="shadow-sm border-gray-200 bg-gray-50">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">Uploaded Documents</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {application.vendorType === "student" && (
                      <>
                        <DocumentCard title="Student ID Card" doc={application.studentIdCard} />
                        <DocumentCard title="Selfie Holding ID" doc={application.selfieHoldingId} />
                        {!application.studentIdCard?.url && !application.selfieHoldingId?.url && (
                          <div className="text-sm text-gray-500">No documents uploaded.</div>
                        )}
                      </>
                    )}

                    {application.vendorType === "external" && (
                      <>
                        <DocumentCard title="Government ID" doc={application.governmentId} />
                        <DocumentCard title="Utility Bill" doc={application.utilityBill} />
                        <DocumentCard title="CAC Certificate" doc={application.cacCertificate} />
                        {!application.governmentId?.url && !application.utilityBill?.url && !application.cacCertificate?.url && (
                          <div className="text-sm text-gray-500">No documents uploaded.</div>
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
            <DialogContent className="max-w-4xl p-1 bg-black border-none">
              <div className="relative flex justify-center">
                <img src={selectedImage} alt="Full Screen" className="max-w-full max-h-[85vh] object-contain" />
              </div>
            </DialogContent>
          </Dialog>

          {/* Reject Dialog */}
          <Dialog open={rejectModalOpen} onOpenChange={setRejectModalOpen}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Reject Application</DialogTitle>
              </DialogHeader>
              <div className="py-2">
                <p className="text-sm text-gray-500 mb-4">Please provide a reason for rejecting this vendor.</p>
                <div className="grid w-full items-center gap-1.5">
                  <Label htmlFor="rejectReason">Rejection Reason</Label>
                  <Textarea
                    id="rejectReason"
                    rows={4}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setRejectModalOpen(false)}>Cancel</Button>
                <Button variant="destructive" onClick={handleReject} disabled={isLoading}>
                  Confirm Reject
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Request Info Dialog */}
          <Dialog open={infoModalOpen} onOpenChange={setInfoModalOpen}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Request More Information</DialogTitle>
              </DialogHeader>
              <div className="py-2">
                <p className="text-sm text-gray-500 mb-4">What information is missing or needs clarification?</p>
                <div className="grid w-full items-center gap-1.5">
                  <Label htmlFor="infoNotes">Information Requested</Label>
                  <Textarea
                    id="infoNotes"
                    rows={4}
                    value={infoNotes}
                    onChange={(e) => setInfoNotes(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setInfoModalOpen(false)}>Cancel</Button>
                <Button onClick={handleRequestInfo} disabled={isLoading}>
                  Send Request
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Delete Dialog */}
          <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
            <DialogContent className="sm:max-w-xs">
              <DialogHeader>
                <DialogTitle className="text-red-600">Delete Application?</DialogTitle>
              </DialogHeader>
              <div className="py-2 text-sm text-gray-700">
                Are you sure you want to permanently delete this application? This action cannot be undone.
              </div>
              <DialogFooter className="mt-2">
                <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>Cancel</Button>
                <Button variant="destructive" onClick={handleDelete} disabled={isLoading}>
                  Delete Permanently
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

        </div>
      </div>
    </div>
  );
};

export default withAdminAuth(ApplicationDetail);
