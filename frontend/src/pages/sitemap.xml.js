import axios from 'axios';

const EXTERNAL_DATA_URL = 'https://www.abuadsupply.com';

function escapeXmlUrl(url) {
  // 1. Encode the URI to handle spaces (turning them to %20) and non-ASCII chars
  let encoded = encodeURI(url);
  // 2. Escape special XML characters
  return encoded
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function generateSiteMap(products, categories) {
  return `<?xml version="1.0" encoding="UTF-8"?>
   <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
     <!-- Core Pages -->
     <url>
       <loc>${EXTERNAL_DATA_URL}</loc>
       <changefreq>daily</changefreq>
       <priority>1.0</priority>
     </url>
     <url>
       <loc>${EXTERNAL_DATA_URL}/categories</loc>
       <changefreq>weekly</changefreq>
       <priority>0.8</priority>
     </url>
     <url>
       <loc>${EXTERNAL_DATA_URL}/sellers</loc>
       <changefreq>weekly</changefreq>
       <priority>0.8</priority>
     </url>
     <url>
       <loc>${EXTERNAL_DATA_URL}/best-sellers</loc>
       <changefreq>daily</changefreq>
       <priority>0.9</priority>
     </url>
     <url>
       <loc>${EXTERNAL_DATA_URL}/faq</loc>
       <changefreq>monthly</changefreq>
       <priority>0.5</priority>
     </url>

     <!-- Dynamic Categories -->
     ${categories
       .map((category) => {
         const catPath = category.slug || category.name.toLowerCase();
         return `
       <url>
           <loc>${escapeXmlUrl(`${EXTERNAL_DATA_URL}/category/${catPath}`)}</loc>
           <changefreq>weekly</changefreq>
           <priority>0.7</priority>
       </url>
     `;
       })
       .join('')}

     <!-- Dynamic Products -->
     ${products
       .map((product) => {
         const prodPath = product.slug || product._id;
         return `
       <url>
           <loc>${escapeXmlUrl(`${EXTERNAL_DATA_URL}/product/${prodPath}`)}</loc>
           <changefreq>daily</changefreq>
           <priority>0.8</priority>
       </url>
     `;
       })
       .join('')}
   </urlset>
 `;
}

export default function SiteMap() {
  // getServerSideProps will do the heavy lifting
}

export async function getServerSideProps({ res }) {
  try {
    const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    
    // Fetch products and categories to inject into the sitemap
    const [productsRes, categoriesRes] = await Promise.all([
      axios.get(`${baseURL}/api/products?limit=1000`).catch(() => null),
      axios.get(`${baseURL}/api/categories`).catch(() => null),
    ]);

    const products = productsRes?.data?.products || [];
    const categories = categoriesRes?.data?.categories || [];

    // Generate the XML sitemap
    const sitemap = generateSiteMap(products, categories);

    // Send the XML response
    res.setHeader('Content-Type', 'text/xml');
    res.write(sitemap);
    res.end();
  } catch (error) {
    console.error("Sitemap generation failed", error);
    res.setHeader('Content-Type', 'text/xml');
    res.write('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>');
    res.end();
  }

  return {
    props: {},
  };
}
