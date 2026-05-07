// components/TopVendors.tsx
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";

const TopVendors = ({ vendors = [] }) => {
  const bannerSrc = "/images/store.png";
  const backupLogo = "/images/store-backup.png";
  const topVendors = vendors.slice(0, 8); // Show up to 8 vendors

  if (topVendors.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-5 py-16 md:py-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-end mb-12 gap-4">
        <div>
          <span className="text-xs uppercase tracking-wider text-indigo-500 font-semibold">
            Trusted Partners
          </span>
          <h2 className="text-4xl md:text-5xl font-black text-gray-900 mt-2 leading-tight">
            Top Vendors
          </h2>
          <p className="text-gray-500 mt-3 max-w-md">
            Shop from the best sellers on our platform.
          </p>
        </div>
        <Link
          href="/vendors"
          className="inline-flex items-center gap-2 text-indigo-600 font-semibold hover:gap-3 transition-all"
        >
          View All Vendors
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
          </svg>
        </Link>
      </div>

      {/* Grid – no horizontal scroll */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {topVendors.map((vendor, idx) => (
          <motion.div
            key={vendor._id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            viewport={{ once: true }}
            className="group"
          >
            <Link href={`/vendor/dashboard/${vendor._id}`} className="block">
              <div className="bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100">
                {/* Banner with gradient overlay */}
                <div className="relative h-28 bg-gradient-to-r from-gray-200 to-gray-100">
                  <Image
                    src={bannerSrc}
                    alt={`${vendor.name} banner`}
                    fill
                    className="object-cover"
                    sizes="(max-width: 640px) 100vw, 300px"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                  
                  {/* Avatar – overlapping banner */}
                  <div className="absolute -bottom-8 left-4">
                    <div className="relative w-16 h-16 rounded-full border-4 border-white bg-white shadow-lg overflow-hidden">
                      <Image
                        src={vendor.avatar?.url || backupLogo}
                        alt={`${vendor.name} logo`}
                        fill
                        className="object-cover"
                      />
                    </div>
                  </div>
                </div>

                {/* Content */}
                <div className="pt-10 pb-5 px-4">
                  <h3 className="text-lg font-bold text-gray-900 truncate group-hover:text-indigo-600 transition-colors">
                    {vendor.name}
                  </h3>

                  {/* Rating with stars */}
                  <div className="flex items-center mt-1">
                    <div className="flex items-center">
                      {[...Array(5)].map((_, i) => (
                        <svg
                          key={i}
                          className={`w-4 h-4 ${
                            i < Math.floor(vendor.rating || 0)
                              ? "text-yellow-400"
                              : "text-gray-300"
                          }`}
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                      ))}
                    </div>
                    <span className="text-sm text-gray-500 ml-1">
                      ({vendor.reviews || 0})
                    </span>
                  </div>

                  {/* Stats with icons */}
                  <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-gray-100">
                    <div className="flex items-center gap-2">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <div>
                        <p className="font-bold text-gray-900">{vendor.reviews || 0}</p>
                        <p className="text-xs text-gray-500">Reviews</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                      </svg>
                      <div>
                        <p className="font-bold text-gray-900">{vendor.products || 0}</p>
                        <p className="text-xs text-gray-500">Products</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
};

export default TopVendors;