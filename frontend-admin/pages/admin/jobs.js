import React, { useState, useEffect } from 'react';
import AdminLayout from '../../components/admin/AdminLayout';
import { 
  Box, Typography, Button, Table, TableBody, TableCell, 
  TableContainer, TableHead, TableRow, Paper, Modal, 
  TextField, Select, MenuItem, FormControl, InputLabel, Chip,
  IconButton
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import WorkIcon from '@mui/icons-material/Work';
import VisibilityIcon from '@mui/icons-material/Visibility';
import axios from 'axios';
import { toast } from 'react-toastify';
import { useSelector } from 'react-redux';

const modalStyle = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: '600px',
  maxHeight: '90vh',
  overflowY: 'auto',
  bgcolor: 'background.paper',
  boxShadow: 24,
  p: 4,
  borderRadius: 2
};

const appModalStyle = {
  ...modalStyle,
  width: '800px',
};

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
      <Box sx={{ p: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4"><WorkIcon sx={{ mr: 1, verticalAlign: 'bottom' }}/> Jobs Portal</Typography>
          <Button variant="contained" color="primary" onClick={() => handleOpenJobModal()}>Post New Job</Button>
        </Box>

        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Title</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Location</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {jobs.map(job => (
                <TableRow key={job._id}>
                  <TableCell><strong>{job.title}</strong></TableCell>
                  <TableCell>{job.category}</TableCell>
                  <TableCell>{job.jobType}</TableCell>
                  <TableCell>{job.campusLocation}</TableCell>
                  <TableCell>
                    <Chip label={job.status} color={job.status === 'Open' ? 'success' : 'error'} size="small"/>
                  </TableCell>
                  <TableCell align="right">
                    <Button size="small" variant="outlined" sx={{ mr: 1 }} onClick={() => fetchApplications(job._id)}>
                      View Apps
                    </Button>
                    <IconButton onClick={() => handleOpenJobModal(job)} color="primary">
                      <EditIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
              {jobs.length === 0 && (
                <TableRow><TableCell colSpan={6} align="center">No jobs posted yet.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      {/* Job Create/Edit Modal */}
      <Modal open={isJobModalOpen} onClose={() => setIsJobModalOpen(false)}>
        <Box sx={modalStyle}>
          <Typography variant="h6" mb={2}>{editingJob ? 'Edit Job' : 'Create Job'}</Typography>
          <form onSubmit={handleSaveJob}>
            <TextField fullWidth label="Job Title" margin="normal" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required />
            <TextField fullWidth label="Category (e.g. Engineering, Sales)" margin="normal" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} required />
            <TextField fullWidth label="Campus Location" margin="normal" value={formData.campusLocation} onChange={e => setFormData({...formData, campusLocation: e.target.value})} required />
            
            <FormControl fullWidth margin="normal">
              <InputLabel>Job Type</InputLabel>
              <Select value={formData.jobType} label="Job Type" onChange={e => setFormData({...formData, jobType: e.target.value})}>
                <MenuItem value="Full-time">Full-time</MenuItem>
                <MenuItem value="Part-time">Part-time</MenuItem>
                <MenuItem value="Contract">Contract</MenuItem>
              </Select>
            </FormControl>

            <FormControl fullWidth margin="normal">
              <InputLabel>Status</InputLabel>
              <Select value={formData.status} label="Status" onChange={e => setFormData({...formData, status: e.target.value})}>
                <MenuItem value="Open">Open</MenuItem>
                <MenuItem value="Closed">Closed</MenuItem>
              </Select>
            </FormControl>

            <TextField fullWidth label="Description" multiline rows={4} margin="normal" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} required />
            <TextField fullWidth label="Requirements" multiline rows={4} margin="normal" value={formData.requirements} onChange={e => setFormData({...formData, requirements: e.target.value})} required />
            
            <Button type="submit" variant="contained" fullWidth sx={{ mt: 2 }}>Save Job</Button>
          </form>
        </Box>
      </Modal>

      {/* Applications Modal */}
      <Modal open={isAppsModalOpen} onClose={() => setIsAppsModalOpen(false)}>
        <Box sx={appModalStyle}>
          <Typography variant="h6" mb={2}>Job Applications</Typography>
          <TableContainer component={Paper} sx={{ maxHeight: 500 }}>
            <Table stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>Applicant</TableCell>
                  <TableCell>Contact</TableCell>
                  <TableCell>Answer / Resume</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {applications.map(app => (
                  <TableRow key={app._id}>
                    <TableCell><strong>{app.applicantName}</strong></TableCell>
                    <TableCell>{app.email}<br/><Typography variant="caption">{app.phone}</Typography></TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ maxWidth: 200, maxHeight: 60, overflow: 'auto', mb: 1 }}>{app.shortAnswer}</Typography>
                      {app.resumeUrl && <a href={app.resumeUrl} target="_blank" rel="noreferrer">View Resume</a>}
                    </TableCell>
                    <TableCell>
                      <Select size="small" value={app.status} onChange={(e) => handleStatusChange(app._id, e.target.value)}>
                        <MenuItem value="Under Review">Under Review</MenuItem>
                        <MenuItem value="Accepted">Accepted</MenuItem>
                        <MenuItem value="Rejected">Rejected</MenuItem>
                      </Select>
                    </TableCell>
                  </TableRow>
                ))}
                {applications.length === 0 && (
                  <TableRow><TableCell colSpan={4} align="center">No applications yet.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      </Modal>

    </AdminLayout>
  );
};

export default JobsPage;
