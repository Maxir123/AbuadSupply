import React, { useState, useEffect } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Box, Typography, Container, Grid, Card, CardContent, Button, Chip } from '@mui/material';
import axios from 'axios';
import Link from 'next/link';

const Careers = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const { data } = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/jobs`);
        setJobs(data.jobs || []);
      } catch (error) {
        console.error('Error fetching jobs', error);
      } finally {
        setLoading(false);
      }
    };
    fetchJobs();
  }, []);

  return (
    <>
      <Header />
      <Box sx={{ bgcolor: '#f4f7f6', py: 8, minHeight: '60vh' }}>
        <Container maxWidth="lg">
          <Typography variant="h3" fontWeight="bold" textAlign="center" mb={2}>
            Join Our Team
          </Typography>
          <Typography variant="h6" color="text.secondary" textAlign="center" mb={6}>
            Help us build the future of campus commerce at ABUAD.
          </Typography>

          {loading ? (
            <Typography textAlign="center">Loading positions...</Typography>
          ) : jobs.length === 0 ? (
            <Typography textAlign="center" color="text.secondary">
              There are no open positions at the moment. Please check back later.
            </Typography>
          ) : (
            <Grid container spacing={4}>
              {jobs.map((job) => (
                <Grid item xs={12} md={6} key={job._id}>
                  <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', p: 2, borderRadius: 3, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
                    <CardContent sx={{ flexGrow: 1 }}>
                      <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                        <Typography variant="h5" fontWeight="bold">{job.title}</Typography>
                        <Chip label={job.jobType} color="primary" variant="outlined" size="small" />
                      </Box>
                      <Typography variant="subtitle2" color="primary" mb={2} fontWeight="bold">
                        {job.category} • {job.campusLocation}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {job.description}
                      </Typography>
                    </CardContent>
                    <Box p={2} pt={0}>
                      <Link href={`/careers/${job._id}`} passHref>
                        <Button variant="contained" fullWidth>View Details & Apply</Button>
                      </Link>
                    </Box>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </Container>
      </Box>
      <Footer />
    </>
  );
};

export default Careers;
