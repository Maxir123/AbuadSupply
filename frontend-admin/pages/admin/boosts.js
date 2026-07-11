import React, { useState, useEffect } from 'react';
import AdminLayout from '../../components/admin/AdminLayout';
import { 
  Box, Typography, Table, TableBody, TableCell, 
  TableContainer, TableHead, TableRow, Paper, Button, Chip
} from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import axios from 'axios';
import { toast } from 'react-toastify';
import { useSelector } from 'react-redux';

const BoostsPage = () => {
  const { adminToken } = useSelector((state) => state.admin);
  const [boosts, setBoosts] = useState([]);

  const fetchBoosts = async () => {
    try {
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      const { data } = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/boosts`, config);
      setBoosts(data.boosts);
    } catch (error) {
      toast.error('Failed to fetch boosts');
    }
  };

  useEffect(() => {
    fetchBoosts();
  }, []);

  const handleCancelBoost = async (boostId) => {
    if (!window.confirm("Are you sure you want to cancel this active boost? The vendor will immediately lose ranking benefits.")) return;
    
    try {
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/boosts/${boostId}/cancel`, {}, config);
      toast.success("Boost cancelled successfully!");
      fetchBoosts();
    } catch (error) {
      toast.error('Failed to cancel boost');
    }
  };

  return (
    <AdminLayout>
      <Box sx={{ p: 3 }}>
        <Typography variant="h4" mb={3}><TrendingUpIcon sx={{ mr: 1, verticalAlign: 'bottom' }}/> Active Product Boosts</Typography>
        
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Vendor</TableCell>
                <TableCell>Product</TableCell>
                <TableCell>Tier</TableCell>
                <TableCell>Paid With</TableCell>
                <TableCell>Price Paid</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Expires At</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {boosts.map(boost => (
                <TableRow key={boost._id}>
                  <TableCell>{boost.vendorId?.storeName || boost.vendorId?.name}</TableCell>
                  <TableCell>{boost.productId?.name}</TableCell>
                  <TableCell sx={{ textTransform: 'capitalize' }}>{boost.tier}</TableCell>
                  <TableCell>
                    {boost.paidWith === 'promo_credit' 
                      ? <Chip size="small" color="primary" label="Promo Credit" /> 
                      : <Chip size="small" color="success" label="Paystack" />}
                  </TableCell>
                  <TableCell>₦{boost.pricePaid?.toLocaleString()}</TableCell>
                  <TableCell>
                    <Chip 
                      size="small" 
                      label={boost.status} 
                      color={boost.status === 'active' ? 'success' : boost.status === 'cancelled' ? 'error' : 'default'} 
                    />
                  </TableCell>
                  <TableCell>{new Date(boost.expiresAt).toLocaleDateString()}</TableCell>
                  <TableCell align="right">
                    {boost.status === 'active' && new Date(boost.expiresAt) > new Date() && (
                      <Button size="small" color="error" variant="outlined" onClick={() => handleCancelBoost(boost._id)}>
                        Cancel Boost
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {boosts.length === 0 && (
                <TableRow><TableCell colSpan={8} align="center">No boosts found.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    </AdminLayout>
  );
};

export default BoostsPage;
