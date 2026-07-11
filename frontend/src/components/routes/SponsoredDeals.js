import React from 'react';
import { Box, Typography, Chip } from '@mui/material';
import Link from 'next/link';
import Image from 'next/image';

const formatNaira = (amount) => {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
  }).format(amount);
};

const SponsoredDeals = ({ products }) => {
  // Only show active boosts that haven't expired
  const boostedProducts = products.filter(p => 
    p.activeBoost?.status === 'active' && 
    new Date(p.activeBoost.expiresAt) > new Date()
  ).sort((a, b) => b.activeBoost.rankingBonus - a.activeBoost.rankingBonus); // Sort by highest tier/bonus first

  if (boostedProducts.length === 0) return null;

  return (
    <Box sx={{ px: 4, my: 6 }}>
      <Typography variant="h5" fontWeight="bold" mb={3} display="flex" alignItems="center" gap={1}>
        <span role="img" aria-label="sparkles">✨</span> Sponsored & Top Picks
      </Typography>
      
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {boostedProducts.slice(0, 10).map((product) => {
          const imageUrl = product.images?.[0]?.url || '/images/fallbackImage.jpg';
          const price = product.discountPrice || product.compareAtPrice || product.originalPrice || product.price;

          return (
            <Link key={product._id} href={`/product/${product._id}`} passHref>
              <Box 
                sx={{ 
                  bgcolor: '#fff', 
                  borderRadius: 2, 
                  border: '1px solid #ffe0b2', 
                  boxShadow: '0 4px 12px rgba(255, 152, 0, 0.1)',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  position: 'relative',
                  transition: 'transform 0.2s',
                  '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 8px 16px rgba(255, 152, 0, 0.2)' }
                }}
              >
                {/* Badge */}
                <Box sx={{ position: 'absolute', top: 8, left: 8, zIndex: 10 }}>
                  <Chip 
                    label={product.activeBoost.label || "Sponsored"} 
                    color="warning" 
                    size="small" 
                    sx={{ fontWeight: 'bold', fontSize: '0.7rem' }} 
                  />
                </Box>
                
                <Box sx={{ width: '100%', height: 160, position: 'relative', bgcolor: '#f9f9f9' }}>
                  <Image src={imageUrl} alt={product.name} layout="fill" objectFit="contain" />
                </Box>
                
                <Box sx={{ p: 2 }}>
                  <Typography variant="body2" sx={{ 
                    overflow: 'hidden', 
                    textOverflow: 'ellipsis', 
                    display: '-webkit-box', 
                    WebkitLineClamp: 2, 
                    WebkitBoxOrient: 'vertical',
                    height: 40
                  }}>
                    {product.name}
                  </Typography>
                  <Typography variant="h6" color="primary" fontWeight="bold" mt={1}>
                    {formatNaira(price)}
                  </Typography>
                </Box>
              </Box>
            </Link>
          );
        })}
      </div>
    </Box>
  );
};

export default SponsoredDeals;
