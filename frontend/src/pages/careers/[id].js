import React, { useState, useEffect } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Box, Typography, Container, Grid, Card, TextField, Button, CircularProgress } from '@mui/material';
import axios from 'axios';
import { useRouter } from 'next/router';
import { toast } from 'react-toastify';
import WorkOutlineIcon from '@mui/icons-material/WorkOutline';
import LocationOnIcon from '@mui/icons-material/LocationOn';

const JobDetails = () => {
  const router = useRouter();
  const { id } = router.query;
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    applicantName: '',
    email: '',
    phone: '',
    shortAnswer: '',
    resumeUrl: ''
  });

  useEffect(() => {
    if (id) {
      const fetchJob = async () => {
        try {
          const { data } = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/jobs/${id}`);
          setJob(data.job);
        } catch (error) {
          toast.error('Job not found');
          router.push('/careers');
        } finally {
          setLoading(false);
        }
      };
      fetchJob();
    }
  }, [id, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/jobs/${id}/apply`, formData);
      toast.success('Application submitted successfully!');
      router.push('/careers');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit application');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return (
    <><Header /><Box p={8} textAlign="center"><CircularProgress /></Box><Footer /></>
  );

  if (!job) return null;

  return (
    <>
      <Header />
      <Box sx={{ bgcolor: '#f4f7f6', py: 8, minHeight: '60vh' }}>
        <Container maxWidth="lg">
          <Grid container spacing={4}>
            {/* Job Details */}
            <Grid item xs={12} md={7}>
              <Typography variant="h3" fontWeight="bold" gutterBottom>{job.title}</Typography>
              <Box display="flex" gap={3} mb={4} color="text.secondary">
                <Typography display="flex" alignItems="center" gap={0.5}><WorkOutlineIcon fontSize="small"/> {job.jobType}</Typography>
                <Typography display="flex" alignItems="center" gap={0.5}><LocationOnIcon fontSize="small"/> {job.campusLocation}</Typography>
              </Box>

              <Typography variant="h6" fontWeight="bold" gutterBottom>About the Role</Typography>
              <Typography variant="body1" paragraph sx={{ whiteSpace: 'pre-line' }}>{job.description}</Typography>
              
              <Typography variant="h6" fontWeight="bold" gutterBottom mt={4}>Requirements</Typography>
              <Typography variant="body1" paragraph sx={{ whiteSpace: 'pre-line' }}>{job.requirements}</Typography>
            </Grid>

            {/* Application Form */}
            <Grid item xs={12} md={5}>
              <Card sx={{ p: 3, borderRadius: 3, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
                <Typography variant="h5" fontWeight="bold" mb={3}>Apply Now</Typography>
                <form onSubmit={handleSubmit}>
                  <TextField fullWidth label="Full Name" required margin="normal" value={formData.applicantName} onChange={e => setFormData({...formData, applicantName: e.target.value})} />
                  <TextField fullWidth label="Email Address" type="email" required margin="normal" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                  <TextField fullWidth label="Phone Number" required margin="normal" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
                  <TextField fullWidth label="Why are you a good fit? (Short Answer)" multiline rows={4} required margin="normal" value={formData.shortAnswer} onChange={e => setFormData({...formData, shortAnswer: e.target.value})} />
                  <TextField fullWidth label="Resume Link (Google Drive, Dropbox, etc.)" required margin="normal" value={formData.resumeUrl} onChange={e => setFormData({...formData, resumeUrl: e.target.value})} />
                  
                  <Button type="submit" variant="contained" color="primary" fullWidth size="large" sx={{ mt: 3, py: 1.5 }} disabled={submitting}>
                    {submitting ? <CircularProgress size={24} color="inherit" /> : 'Submit Application'}
                  </Button>
                </form>
              </Card>
            </Grid>
          </Grid>
        </Container>
      </Box>
      <Footer />
    </>
  );
};

export default JobDetails;
