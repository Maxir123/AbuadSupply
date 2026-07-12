import React, { useState, useEffect } from 'react';
import AdminLayout from '../../components/admin/AdminLayout';
import { Edit, Briefcase } from 'lucide-react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { useSelector } from 'react-redux';

// Shadcn UI components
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
      const { data } = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/jobs?admin=true`);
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
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      if (editingJob) {
        await axios.put(`${process.env.NEXT_PUBLIC_API_URL}/api/jobs/${editingJob._id}`, formData, config);
        toast.success("Job updated!");
      } else {
        await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/jobs`, formData, config);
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
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      const { data } = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/jobs/admin/applications?jobId=${jobId}`, config);
      setApplications(data.applications);
      setIsAppsModalOpen(true);
    } catch (error) {
      toast.error('Failed to fetch applications');
    }
  };

  const handleStatusChange = async (appId, newStatus) => {
    try {
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      await axios.put(`${process.env.NEXT_PUBLIC_API_URL}/api/jobs/admin/applications/${appId}`, { status: newStatus }, config);
      toast.success("Status updated and applicant notified.");
      setApplications(apps => apps.map(app => app._id === appId ? { ...app, status: newStatus } : app));
    } catch (error) {
      toast.error('Error updating status');
    }
  };

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
          <h1 className="text-2xl font-bold flex items-center text-gray-800">
            <Briefcase className="mr-2 h-6 w-6 text-blue-600" /> 
            Jobs Portal
          </h1>
          <Button onClick={() => handleOpenJobModal()}>Post New Job</Button>
        </div>

        <div className="rounded-md border bg-white shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="font-semibold text-gray-700">Title</TableHead>
                <TableHead className="font-semibold text-gray-700">Category</TableHead>
                <TableHead className="font-semibold text-gray-700">Type</TableHead>
                <TableHead className="font-semibold text-gray-700">Location</TableHead>
                <TableHead className="font-semibold text-gray-700">Status</TableHead>
                <TableHead className="text-right font-semibold text-gray-700">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.map(job => (
                <TableRow key={job._id} className="hover:bg-gray-50/50">
                  <TableCell className="font-medium text-gray-900">{job.title}</TableCell>
                  <TableCell className="text-gray-600">{job.category}</TableCell>
                  <TableCell className="text-gray-600">{job.jobType}</TableCell>
                  <TableCell className="text-gray-600">{job.campusLocation}</TableCell>
                  <TableCell>
                    <Badge variant={job.status === 'Open' ? 'default' : 'secondary'} className={job.status === 'Open' ? 'bg-green-100 text-green-800 hover:bg-green-100' : 'bg-gray-100 text-gray-800 hover:bg-gray-100'}>
                      {job.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" className="mr-2" onClick={() => fetchApplications(job._id)}>
                      View Apps
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => handleOpenJobModal(job)} className="text-blue-600 hover:text-blue-700 hover:bg-blue-50">
                      <Edit className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {jobs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center h-24 text-gray-500">
                    No jobs posted yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Job Create/Edit Modal */}
        <Dialog open={isJobModalOpen} onOpenChange={setIsJobModalOpen}>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-xl font-semibold">
                {editingJob ? 'Edit Job' : 'Create Job'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSaveJob} className="space-y-5 mt-4">
              <div className="space-y-2">
                <Label htmlFor="title">Job Title</Label>
                <Input 
                  id="title" 
                  value={formData.title} 
                  onChange={e => setFormData({...formData, title: e.target.value})} 
                  required 
                  placeholder="e.g. Senior Software Engineer"
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Input 
                    id="category" 
                    value={formData.category} 
                    onChange={e => setFormData({...formData, category: e.target.value})} 
                    required 
                    placeholder="e.g. Engineering"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="campusLocation">Campus Location</Label>
                  <Input 
                    id="campusLocation" 
                    value={formData.campusLocation} 
                    onChange={e => setFormData({...formData, campusLocation: e.target.value})} 
                    required 
                    placeholder="e.g. Main Campus"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="jobType">Job Type</Label>
                  <Select value={formData.jobType} onValueChange={(value) => setFormData({...formData, jobType: value})}>
                    <SelectTrigger id="jobType">
                      <SelectValue placeholder="Select Job Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Full-time">Full-time</SelectItem>
                      <SelectItem value="Part-time">Part-time</SelectItem>
                      <SelectItem value="Contract">Contract</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select value={formData.status} onValueChange={(value) => setFormData({...formData, status: value})}>
                    <SelectTrigger id="status">
                      <SelectValue placeholder="Select Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Open">Open</SelectItem>
                      <SelectItem value="Closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <textarea 
                  id="description" 
                  className="flex min-h-[120px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 resize-y"
                  value={formData.description} 
                  onChange={e => setFormData({...formData, description: e.target.value})} 
                  required 
                  placeholder="Describe the job role..."
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="requirements">Requirements</Label>
                <textarea 
                  id="requirements" 
                  className="flex min-h-[120px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 resize-y"
                  value={formData.requirements} 
                  onChange={e => setFormData({...formData, requirements: e.target.value})} 
                  required 
                  placeholder="List the job requirements..."
                />
              </div>
              
              <div className="pt-2">
                <Button type="submit" className="w-full">
                  {editingJob ? 'Save Changes' : 'Post Job'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Applications Modal */}
        <Dialog open={isAppsModalOpen} onOpenChange={setIsAppsModalOpen}>
          <DialogContent className="sm:max-w-[800px] max-h-[90vh] flex flex-col">
            <DialogHeader>
              <DialogTitle className="text-xl font-semibold">Job Applications</DialogTitle>
            </DialogHeader>
            <div className="flex-1 overflow-auto rounded-md border mt-4">
              <Table>
                <TableHeader className="sticky top-0 bg-white shadow-sm z-10">
                  <TableRow className="bg-gray-50">
                    <TableHead className="font-semibold text-gray-700">Applicant</TableHead>
                    <TableHead className="font-semibold text-gray-700">Contact</TableHead>
                    <TableHead className="font-semibold text-gray-700">Answer / Resume</TableHead>
                    <TableHead className="font-semibold text-gray-700 w-[160px]">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {applications.map(app => (
                    <TableRow key={app._id} className="hover:bg-gray-50/50">
                      <TableCell className="font-medium text-gray-900 align-top">
                        {app.applicantName}
                      </TableCell>
                      <TableCell className="align-top text-gray-600">
                        <div>{app.email}</div>
                        <div className="text-xs text-gray-500 mt-1">{app.phone}</div>
                      </TableCell>
                      <TableCell className="align-top">
                        <div className="max-w-[250px] max-h-[80px] overflow-auto mb-2 text-sm text-gray-700 bg-gray-50 p-2 rounded border border-gray-100">
                          {app.shortAnswer || <span className="text-gray-400 italic">No answer provided</span>}
                        </div>
                        {app.resumeUrl && (
                          <a 
                            href={app.resumeUrl} 
                            target="_blank" 
                            rel="noreferrer" 
                            className="inline-flex items-center text-blue-600 hover:text-blue-800 hover:underline text-sm font-medium"
                          >
                            View Resume
                          </a>
                        )}
                      </TableCell>
                      <TableCell className="align-top">
                        <Select value={app.status} onValueChange={(value) => handleStatusChange(app._id, value)}>
                          <SelectTrigger className="w-full h-9 text-sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Under Review">Under Review</SelectItem>
                            <SelectItem value="Accepted">Accepted</SelectItem>
                            <SelectItem value="Rejected">Rejected</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))}
                  {applications.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center h-32 text-gray-500">
                        No applications found for this job.
                      </TableCell>
                    </TableRow>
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
