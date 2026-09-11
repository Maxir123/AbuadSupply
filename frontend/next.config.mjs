/** @type {import('next').NextConfig} */

const NEXT_API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const nextConfig = {
  output: "standalone",
  // reactStrictMode is disabled: in dev it double-invokes effects causing duplicate
  // API calls and misleading 401s in the console. Re-enable only for targeted debugging.
  reactStrictMode: false,
  compress: true,

  images: {
    formats: ["image/avif", "image/webp"],

    remotePatterns: [
      // Cloudinary
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },

      // Unsplash CDN
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },

      // Unsplash Website
      {
        protocol: "https",
        hostname: "unsplash.com",
        pathname: "/**",
      },

      // Icons8
      {
        protocol: "https",
        hostname: "img.icons8.com",
        pathname: "/**",
      },

      // Clerk
      {
        protocol: "https",
        hostname: "img.clerk.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "images.clerk.dev",
        pathname: "/**",
      },

      // Google
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "**.googleusercontent.com",
        pathname: "/**",
      },

      // GitHub Avatars
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
        pathname: "/**",
      },
    ],

    minimumCacheTTL: 60,
  },

  // Added as a workaround for OneDrive sync interfering with webpack file watchers on Windows
  // This helps prevent the Fast Refresh 404 hot-update loop by forcing polling and ignoring heavy directories.
  webpack: (config, { dev }) => {
    if (dev) {
      config.watchOptions = {
        poll: 1000,
        aggregateTimeout: 300,
        ignored: ['**/node_modules/**', '**/.git/**'],
      };
    }
    return config;
  },

  async rewrites() {
    return [
      {
        source: "/api/:path((?!auth).*)",
        destination: `${NEXT_API_URL}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;