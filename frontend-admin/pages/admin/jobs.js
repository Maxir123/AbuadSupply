import React, { useState, useEffect } from 'react';
import AdminLayout from '../../components/admin/AdminLayout';
import { Edit, Briefcase } from 'lucide-react';
import axiosInstance from '@/utils/axiosInstance';
import InlineAlert from '@/components/common/InlineAlert';
import { useSelector } from 'react-redux';

import { Button } from '../../components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Badge } from '../../components/ui/badge';

const JobsPage = () => {
  const { adminToken } = useSelector((state) => state.admin);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [isJobModalOpen, setIsJobModalOpen] = useState(false);
  const [isAppsModalOpen, setIsAppsModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [alert, setAlert] = useState(null);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    requirements: '',
    location: '',
    jobType: 'Full-time',
    category: '',
    status: 'Open'
  });

  const fetchJobs = async () => {
    try {
      const { data } = await axiosInstance.get(`/api/jobs?admin=true`);
      setJobs(data.jobs);
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to fetch jobs' });
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  const handleOpenJobModal = (job = null) => {
    if (job) {
      setEditingJob(job);
      setFormData({
        title: job.title,
        description: job.description,
        requirements: job.requirements,
        location: job.location || job.campusLocation || '',
        jobType: job.jobType,
        category: job.category,
        status: job.status
      });
    } else {
      setEditingJob(null);
      setFormData({
        title: '', description: '', requirements: '', 
        location: '', jobType: 'Full-time', category: '', status: 'Open'
      });
    }
    setIsJobModalOpen(true);
  };

  const handleSaveJob = async (e) => {
    e.preventDefault();
    try {
      if (editingJob) {
        await axiosInstance.put(`/api/jobs/${editingJob._id}`, formData);
        setAlert({ type: 'success', message: "Job updated!" });
      } else {
        await axiosInstance.post(`/api/jobs`, formData);
        setAlert({ type: 'success', message: "Job created!" });
      }
      setIsJobModalOpen(false);
      fetchJobs();
    } catch (error) {
      setAlert({ type: 'error', message: error.response?.data?.message || "Error saving job" });
    }
  };

  const fetchApplications = async (jobId) => {
    try {
      const { data } = await axiosInstance.get(`/api/jobs/admin/applications?jobId=${jobId}`);
      setApplications(data.applications);
      setIsAppsModalOpen(true);
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to fetch applications' });
    }
  };

  const handleStatusChange = async (appId, newStatus) => {
    try {
      await axiosInstance.put(`/api/jobs/admin/applications/${appId}`, { status: newStatus });
      setAlert({ type: 'success', message: "Status updated." });
      setApplications(apps => apps.map(app => app._id === appId ? { ...app, status: newStatus } : app));
    } catch (error) {
      setAlert({ type: 'error', message: 'Error updating status' });
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto p-0.5 space-y-0.5 md:p-4 lg:p-6 md:space-y-3 lg:space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-1 p-1 bg-white rounded border border-gray-100 shadow-sm md:gap-2 md:p-3 lg:p-4">
          <div className="flex items-center gap-1 md:gap-2">
            <Briefcase className="h-3.5 w-3.5 text-blue-600 md:h-5 md:w-5 lg:h-6 lg:w-6" />
            <h1 className="text-[9px] font-bold text-gray-800 md:text-base lg:text-xl">Jobs Portal</h1>
          </div>
          <Button size="sm" className="h-6 text-[8px] px-1.5 rounded md:h-8 md:text-xs md:px-3" onClick={() => handleOpenJobModal()}>
            Post New Job
          </Button>
        </div>

        <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />

        {/* ─── Mobile card view (hidden on md+) ─── */}
        <div className="block md:hidden space-y-1">
          {jobs.length === 0 ? (
            <div className="text-center py-4 text-[8px] text-gray-400">No jobs posted yet.</div>
          ) : (
            jobs.map((job) => (
              <div key={job._id} className="bg-white rounded border border-gray-100 shadow-sm p-1.5 space-y-1">
                <div className="flex justify-between items-start">
                  <div className="text-[8px] font-medium text-gray-900">{job.title}</div>
                  <Badge className={`text-[6px] px-1.5 py-0 ${job.status === 'Open' ? 'bg-green-100 text-green-800 border-0' : 'bg-gray-100 text-gray-800 border-0'}`}>
                    {job.status}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-0.5 text-[7px] text-gray-600">
                  <span>Category: {job.category}</span>
                  <span>Type: {job.jobType}</span>
                  <span>Location: {job.location || job.campusLocation}</span>
                </div>
                <div className="flex justify-end gap-0.5 pt-0.5">
                  <Button size="sm" variant="outline" className="h-5 text-[7px] px-1.5 rounded" onClick={() => fetchApplications(job._id)}>
                    Apps
                  </Button>
                  <Button size="icon" variant="ghost" className="h-5 w-5 text-blue-600 hover:text-blue-700 hover:bg-blue-50 p-0" onClick={() => handleOpenJobModal(job)}>
                    <Edit className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* ─── Desktop table (hidden on mobile) ─── */}
        <div className="hidden md:block overflow-x-auto bg-white rounded border border-gray-100 shadow-sm">
          <Table className="min-w-[600px] md:min-w-[800px] lg:min-w-[1000px]">
            <TableHeader>
              <TableRow>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1 md:text-xs md:px-3 md:py-2">Title</TableHead>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1 md:text-xs md:px-3 md:py-2">Category</TableHead>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1 md:text-xs md:px-3 md:py-2">Type</TableHead>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1 md:text-xs md:px-3 md:py-2">Location</TableHead>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1 md:text-xs md:px-3 md:py-2">Status</TableHead>
                <TableHead className="text-right text-[7px] font-medium text-gray-500 px-1.5 py-1 md:text-xs md:px-3 md:py-2">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center h-12 text-[8px] text-gray-400 px-1.5 py-1 md:text-sm md:h-16 md:px-3">
                    No jobs posted yet.
                  </TableCell>
                </TableRow>
              ) : (
                jobs.map(job => (
                  <TableRow key={job._id} className="hover:bg-gray-50/50">
                    <TableCell className="text-[8px] font-medium text-gray-900 truncate max-w-[100px] px-1.5 py-1 md:text-sm md:px-3 md:py-2 md:max-w-[180px]">
                      {job.title}
                    </TableCell>
                    <TableCell className="text-[8px] text-gray-600 px-1.5 py-1 md:text-sm md:px-3 md:py-2">{job.category}</TableCell>
                    <TableCell className="text-[8px] text-gray-600 px-1.5 py-1 md:text-sm md:px-3 md:py-2">{job.jobType}</TableCell>
                    <TableCell className="text-[8px] text-gray-600 px-1.5 py-1 md:text-sm md:px-3 md:py-2">{job.location || job.campusLocation}</TableCell>
                    <TableCell className="px-1.5 py-1 md:px-3 md:py-2">
                      <Badge className={`text-[6px] px-1.5 py-0 md:text-xs md:px-2 md:py-0.5 ${job.status === 'Open' ? 'bg-green-100 text-green-800 border-0' : 'bg-gray-100 text-gray-800 border-0'}`}>
                        {job.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right px-1.5 py-1 space-x-0.5 whitespace-nowrap md:px-3 md:py-2 md:space-x-1">
                      <Button size="sm" variant="outline" className="h-5 text-[7px] px-1.5 rounded md:h-7 md:text-xs md:px-2" onClick={() => fetchApplications(job._id)}>
                        Apps
                      </Button>
                      <Button size="icon" variant="ghost" className="h-5 w-5 text-blue-600 hover:text-blue-700 hover:bg-blue-50 p-0 md:h-7 md:w-7" onClick={() => handleOpenJobModal(job)}>
                        <Edit className="h-3 w-3 md:h-3.5 md:w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Job Create/Edit Modal – compact on mobile, larger on desktop */}
        <Dialog open={isJobModalOpen} onOpenChange={setIsJobModalOpen}>
          <DialogContent className="max-w-sm p-2 max-h-[90vh] overflow-y-auto md:max-w-lg md:p-4 lg:p-6">
            <DialogHeader className="p-0">
              <DialogTitle className="text-[10px] font-bold md:text-lg">
                {editingJob ? 'Edit Job' : 'Create Job'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSaveJob} className="space-y-1.5 mt-1 md:space-y-3 md:mt-2">
              <div className="space-y-0.5 md:space-y-1">
                <Label className="text-[8px] font-medium md:text-sm">Job Title</Label>
                <Input 
                  value={formData.title} 
                  onChange={e => setFormData({...formData, title: e.target.value})} 
                  required 
                  placeholder="e.g. Senior Engineer"
                  className="h-6 text-[8px] px-1.5 rounded md:h-8 md:text-sm md:px-3"
                />
              </div>
              <div className="grid grid-cols-2 gap-1 md:gap-3">
                <div className="space-y-0.5 md:space-y-1">
                  <Label className="text-[8px] font-medium md:text-sm">Category</Label>
                  <Input 
                    value={formData.category} 
                    onChange={e => setFormData({...formData, category: e.target.value})} 
                    required 
                    placeholder="e.g. Engineering"
                    className="h-6 text-[8px] px-1.5 rounded md:h-8 md:text-sm md:px-3"
                  />
                </div>
                <div className="space-y-0.5 md:space-y-1">
                  <Label className="text-[8px] font-medium md:text-sm">Location</Label>
                  <Input 
                    value={formData.location} 
                    onChange={e => setFormData({...formData, location: e.target.value})} 
                    required 
                    placeholder="Lagos / Remote"
                    className="h-6 text-[8px] px-1.5 rounded md:h-8 md:text-sm md:px-3"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1 md:gap-3">
                <div className="space-y-0.5 md:space-y-1">
                  <Label className="text-[8px] font-medium md:text-sm">Job Type</Label>
                  <Select value={formData.jobType} onValueChange={(value) => setFormData({...formData, jobType: value})}>
                    <SelectTrigger className="h-6 text-[8px] px-1.5 rounded md:h-8 md:text-sm md:px-3">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Full-time" className="text-[8px] md:text-sm">Full-time</SelectItem>
                      <SelectItem value="Part-time" className="text-[8px] md:text-sm">Part-time</SelectItem>
                      <SelectItem value="Contract" className="text-[8px] md:text-sm">Contract</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-0.5 md:space-y-1">
                  <Label className="text-[8px] font-medium md:text-sm">Status</Label>
                  <Select value={formData.status} onValueChange={(value) => setFormData({...formData, status: value})}>
                    <SelectTrigger className="h-6 text-[8px] px-1.5 rounded md:h-8 md:text-sm md:px-3">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Open" className="text-[8px] md:text-sm">Open</SelectItem>
                      <SelectItem value="Closed" className="text-[8px] md:text-sm">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-0.5 md:space-y-1">
                <Label className="text-[8px] font-medium md:text-sm">Description</Label>
                <textarea 
                  className="w-full min-h-[60px] rounded border border-input bg-transparent px-1.5 py-1 text-[8px] shadow-sm resize-none focus:outline-none focus:ring-1 md:min-h-[80px] md:text-sm md:px-3 md:py-1.5"
                  value={formData.description} 
                  onChange={e => setFormData({...formData, description: e.target.value})} 
                  required 
                  placeholder="Describe the role..."
                />
              </div>
              <div className="space-y-0.5 md:space-y-1">
                <Label className="text-[8px] font-medium md:text-sm">Requirements</Label>
                <textarea 
                  className="w-full min-h-[60px] rounded border border-input bg-transparent px-1.5 py-1 text-[8px] shadow-sm resize-none focus:outline-none focus:ring-1 md:min-h-[80px] md:text-sm md:px-3 md:py-1.5"
                  value={formData.requirements} 
                  onChange={e => setFormData({...formData, requirements: e.target.value})} 
                  required 
                  placeholder="List requirements..."
                />
              </div>
              <div className="pt-0.5 md:pt-2">
                <Button type="submit" size="sm" className="w-full h-6 text-[8px] rounded md:h-8 md:text-sm">
                  {editingJob ? 'Save' : 'Post'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Applications Modal – compact on mobile, larger on desktop */}
        <Dialog open={isAppsModalOpen} onOpenChange={setIsAppsModalOpen}>
          <DialogContent className="max-w-sm p-2 max-h-[90vh] overflow-y-auto md:max-w-lg md:p-4 lg:p-6">
            <DialogHeader className="p-0">
              <DialogTitle className="text-[10px] font-bold md:text-lg">Applications</DialogTitle>
            </DialogHeader>
            <div className="overflow-x-auto mt-1 md:mt-2">
              <Table className="min-w-[400px] md:min-w-[500px] lg:min-w-[600px]">
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1 md:text-xs md:px-3 md:py-2">Applicant</TableHead>
                    <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1 md:text-xs md:px-3 md:py-2">Contact</TableHead>
                    <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1 md:text-xs md:px-3 md:py-2">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {applications.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center h-12 text-[8px] text-gray-400 px-1.5 py-1 md:text-sm md:h-16">
                        No applications.
                      </TableCell>
                    </TableRow>
                  ) : (
                    applications.map(app => (
                      <TableRow key={app._id} className="hover:bg-gray-50/50">
                        <TableCell className="text-[8px] font-medium text-gray-900 px-1.5 py-1 truncate max-w-[80px] md:text-sm md:px-3 md:py-2 md:max-w-[140px]">
                          {app.applicantName}
                        </TableCell>
                        <TableCell className="text-[7px] text-gray-500 px-1.5 py-1 md:text-xs md:px-3 md:py-2">
                          <div>{app.email}</div>
                          <div className="text-[6px] text-gray-400 md:text-xs">{app.phone}</div>
                          {app.resumeUrl && (
                            <a href={app.resumeUrl} target="_blank" rel="noreferrer" className="text-[7px] text-blue-600 hover:underline md:text-xs">Resume</a>
                          )}
                        </TableCell>
                        <TableCell className="px-1.5 py-1 align-top md:px-3 md:py-2">
                          <Select value={app.status} onValueChange={(value) => handleStatusChange(app._id, value)}>
                            <SelectTrigger className="h-5 text-[7px] px-1.5 rounded md:h-7 md:text-xs md:px-2">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Under Review" className="text-[7px] md:text-sm">Review</SelectItem>
                              <SelectItem value="Accepted" className="text-[7px] md:text-sm">Accept</SelectItem>
                              <SelectItem value="Rejected" className="text-[7px] md:text-sm">Reject</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default JobsPage;