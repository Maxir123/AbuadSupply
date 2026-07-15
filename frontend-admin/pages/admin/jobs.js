import React, { useState, useEffect } from 'react';
import AdminLayout from '../../components/admin/AdminLayout';
import { Edit, Briefcase } from 'lucide-react';
import axiosInstance from '@/utils/axiosInstance';
import { toast } from 'react-toastify';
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
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    requirements: '',
    campusLocation: '',
    jobType: 'Full-time',
    category: '',
    status: 'Open'
  });

  const fetchJobs = async () => {
    try {
      const { data } = await axiosInstance.get(`/api/jobs?admin=true`);
      setJobs(data.jobs);
    } catch (error) {
      toast.error('Failed to fetch jobs');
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
        campusLocation: job.campusLocation,
        jobType: job.jobType,
        category: job.category,
        status: job.status
      });
    } else {
      setEditingJob(null);
      setFormData({
        title: '', description: '', requirements: '', 
        campusLocation: '', jobType: 'Full-time', category: '', status: 'Open'
      });
    }
    setIsJobModalOpen(true);
  };

  const handleSaveJob = async (e) => {
    e.preventDefault();
    try {
      if (editingJob) {
        await axiosInstance.put(`/api/jobs/${editingJob._id}`, formData);
        toast.success("Job updated!");
      } else {
        await axiosInstance.post(`/api/jobs`, formData);
        toast.success("Job created!");
      }
      setIsJobModalOpen(false);
      fetchJobs();
    } catch (error) {
      toast.error(error.response?.data?.message || "Error saving job");
    }
  };

  const fetchApplications = async (jobId) => {
    try {
      const { data } = await axiosInstance.get(`/api/jobs/admin/applications?jobId=${jobId}`);
      setApplications(data.applications);
      setIsAppsModalOpen(true);
    } catch (error) {
      toast.error('Failed to fetch applications');
    }
  };

  const handleStatusChange = async (appId, newStatus) => {
    try {
      await axiosInstance.put(`/api/jobs/admin/applications/${appId}`, { status: newStatus });
      toast.success("Status updated.");
      setApplications(apps => apps.map(app => app._id === appId ? { ...app, status: newStatus } : app));
    } catch (error) {
      toast.error('Error updating status');
    }
  };

  return (
    <AdminLayout>
      <div className="p-0.5 sm:p-1 space-y-0.5">
        {/* Header – ultra compact */}
        <div className="flex flex-wrap items-center justify-between gap-1 p-1 bg-white rounded border border-gray-100 shadow-sm">
          <div className="flex items-center gap-1">
            <Briefcase className="h-3.5 w-3.5 text-blue-600" />
            <h1 className="text-[9px] font-bold text-gray-800">Jobs Portal</h1>
          </div>
          <Button size="sm" className="h-6 text-[8px] px-1.5 rounded" onClick={() => handleOpenJobModal()}>
            Post New Job
          </Button>
        </div>

        {/* Table – horizontally scrollable */}
        <div className="overflow-x-auto bg-white rounded border border-gray-100 shadow-sm">
          <Table className="min-w-[600px]">
            <TableHeader>
              <TableRow>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1">Title</TableHead>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1">Category</TableHead>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1">Type</TableHead>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1">Location</TableHead>
                <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1">Status</TableHead>
                <TableHead className="text-right text-[7px] font-medium text-gray-500 px-1.5 py-1">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center h-12 text-[8px] text-gray-400 px-1.5 py-1">
                    No jobs posted yet.
                  </TableCell>
                </TableRow>
              ) : (
                jobs.map(job => (
                  <TableRow key={job._id} className="hover:bg-gray-50/50">
                    <TableCell className="text-[8px] font-medium text-gray-900 truncate max-w-[100px] px-1.5 py-1">
                      {job.title}
                    </TableCell>
                    <TableCell className="text-[8px] text-gray-600 px-1.5 py-1">{job.category}</TableCell>
                    <TableCell className="text-[8px] text-gray-600 px-1.5 py-1">{job.jobType}</TableCell>
                    <TableCell className="text-[8px] text-gray-600 px-1.5 py-1">{job.campusLocation}</TableCell>
                    <TableCell className="px-1.5 py-1">
                      <Badge className={`text-[6px] px-1.5 py-0 ${job.status === 'Open' ? 'bg-green-100 text-green-800 border-0' : 'bg-gray-100 text-gray-800 border-0'}`}>
                        {job.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right px-1.5 py-1 space-x-0.5 whitespace-nowrap">
                      <Button size="sm" variant="outline" className="h-5 text-[7px] px-1.5 rounded" onClick={() => fetchApplications(job._id)}>
                        Apps
                      </Button>
                      <Button size="icon" variant="ghost" className="h-5 w-5 text-blue-600 hover:text-blue-700 hover:bg-blue-50 p-0" onClick={() => handleOpenJobModal(job)}>
                        <Edit className="h-3 w-3" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Job Create/Edit Modal – compact */}
        <Dialog open={isJobModalOpen} onOpenChange={setIsJobModalOpen}>
          <DialogContent className="max-w-sm p-2 max-h-[90vh] overflow-y-auto">
            <DialogHeader className="p-0">
              <DialogTitle className="text-[10px] font-bold">
                {editingJob ? 'Edit Job' : 'Create Job'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSaveJob} className="space-y-1.5 mt-1">
              <div className="space-y-0.5">
                <Label className="text-[8px] font-medium">Job Title</Label>
                <Input 
                  value={formData.title} 
                  onChange={e => setFormData({...formData, title: e.target.value})} 
                  required 
                  placeholder="e.g. Senior Engineer"
                  className="h-6 text-[8px] px-1.5 rounded"
                />
              </div>
              <div className="grid grid-cols-2 gap-1">
                <div className="space-y-0.5">
                  <Label className="text-[8px] font-medium">Category</Label>
                  <Input 
                    value={formData.category} 
                    onChange={e => setFormData({...formData, category: e.target.value})} 
                    required 
                    placeholder="e.g. Engineering"
                    className="h-6 text-[8px] px-1.5 rounded"
                  />
                </div>
                <div className="space-y-0.5">
                  <Label className="text-[8px] font-medium">Location</Label>
                  <Input 
                    value={formData.campusLocation} 
                    onChange={e => setFormData({...formData, campusLocation: e.target.value})} 
                    required 
                    placeholder="Main Campus"
                    className="h-6 text-[8px] px-1.5 rounded"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1">
                <div className="space-y-0.5">
                  <Label className="text-[8px] font-medium">Job Type</Label>
                  <Select value={formData.jobType} onValueChange={(value) => setFormData({...formData, jobType: value})}>
                    <SelectTrigger className="h-6 text-[8px] px-1.5 rounded">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Full-time" className="text-[8px]">Full-time</SelectItem>
                      <SelectItem value="Part-time" className="text-[8px]">Part-time</SelectItem>
                      <SelectItem value="Contract" className="text-[8px]">Contract</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-0.5">
                  <Label className="text-[8px] font-medium">Status</Label>
                  <Select value={formData.status} onValueChange={(value) => setFormData({...formData, status: value})}>
                    <SelectTrigger className="h-6 text-[8px] px-1.5 rounded">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Open" className="text-[8px]">Open</SelectItem>
                      <SelectItem value="Closed" className="text-[8px]">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-0.5">
                <Label className="text-[8px] font-medium">Description</Label>
                <textarea 
                  className="w-full min-h-[60px] rounded border border-input bg-transparent px-1.5 py-1 text-[8px] shadow-sm resize-none focus:outline-none focus:ring-1"
                  value={formData.description} 
                  onChange={e => setFormData({...formData, description: e.target.value})} 
                  required 
                  placeholder="Describe the role..."
                />
              </div>
              <div className="space-y-0.5">
                <Label className="text-[8px] font-medium">Requirements</Label>
                <textarea 
                  className="w-full min-h-[60px] rounded border border-input bg-transparent px-1.5 py-1 text-[8px] shadow-sm resize-none focus:outline-none focus:ring-1"
                  value={formData.requirements} 
                  onChange={e => setFormData({...formData, requirements: e.target.value})} 
                  required 
                  placeholder="List requirements..."
                />
              </div>
              <div className="pt-0.5">
                <Button type="submit" size="sm" className="w-full h-6 text-[8px] rounded">
                  {editingJob ? 'Save' : 'Post'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Applications Modal – compact */}
        <Dialog open={isAppsModalOpen} onOpenChange={setIsAppsModalOpen}>
          <DialogContent className="max-w-sm p-2 max-h-[90vh] overflow-y-auto">
            <DialogHeader className="p-0">
              <DialogTitle className="text-[10px] font-bold">Applications</DialogTitle>
            </DialogHeader>
            <div className="overflow-x-auto mt-1">
              <Table className="min-w-[400px]">
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1">Applicant</TableHead>
                    <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1">Contact</TableHead>
                    <TableHead className="text-[7px] font-medium text-gray-500 px-1.5 py-1">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {applications.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center h-12 text-[8px] text-gray-400 px-1.5 py-1">
                        No applications.
                      </TableCell>
                    </TableRow>
                  ) : (
                    applications.map(app => (
                      <TableRow key={app._id} className="hover:bg-gray-50/50">
                        <TableCell className="text-[8px] font-medium text-gray-900 px-1.5 py-1 truncate max-w-[80px]">
                          {app.applicantName}
                        </TableCell>
                        <TableCell className="text-[7px] text-gray-500 px-1.5 py-1">
                          <div>{app.email}</div>
                          <div className="text-[6px] text-gray-400">{app.phone}</div>
                          {app.resumeUrl && (
                            <a href={app.resumeUrl} target="_blank" rel="noreferrer" className="text-[7px] text-blue-600 hover:underline">Resume</a>
                          )}
                        </TableCell>
                        <TableCell className="px-1.5 py-1 align-top">
                          <Select value={app.status} onValueChange={(value) => handleStatusChange(app._id, value)}>
                            <SelectTrigger className="h-5 text-[7px] px-1.5 rounded">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Under Review" className="text-[7px]">Review</SelectItem>
                              <SelectItem value="Accepted" className="text-[7px]">Accept</SelectItem>
                              <SelectItem value="Rejected" className="text-[7px]">Reject</SelectItem>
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