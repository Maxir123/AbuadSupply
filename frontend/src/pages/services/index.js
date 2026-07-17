import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { fetchPublicServices } from '../../redux/slices/serviceSlice';
import Header from '../../components/layout/Header';
import Footer from '../../components/layout/Footer';
import { Button } from '@/components/ui/button';
import { MessageCircle } from 'lucide-react';
import Image from 'next/image';

const ServicesPage = () => {
  const dispatch = useDispatch();
  const router = useRouter();
  
  const { category } = router.query;
  const [activeCategory, setActiveCategory] = useState(category || '');

  const { services, loading, error, pages, page } = useSelector((state) => state.services);
  const { products, categories } = useSelector((state) => state.products);

  const categoriesList = ['All', 'Birthday Arrangement', 'Event Decoration', 'Tutoring', 'Photography', 'Hair/Beauty', 'Other'];

  useEffect(() => {
    if (router.isReady) {
      const cat = router.query.category || '';
      setActiveCategory(cat);
      dispatch(fetchPublicServices({ category: cat === 'All' ? '' : cat, page: 1, limit: 12 }));
    }
  }, [dispatch, router.isReady, router.query]);

  const handleCategoryClick = (cat) => {
    setActiveCategory(cat);
    router.push(`/services${cat !== 'All' ? `?category=${encodeURIComponent(cat)}` : ''}`);
  };

  const handlePageChange = (newPage) => {
    dispatch(fetchPublicServices({ category: activeCategory === 'All' ? '' : activeCategory, page: newPage, limit: 12 }));
  };

  return (
    <div>
      <Head>
        <title>Campus Services | AbuadSupply</title>
        <meta name="description" content="Discover campus services like tutoring, event decoration, and more." />
      </Head>

      <Header products={products} categories={categories} />

      <main className="min-h-screen bg-gray-50 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">Campus Services</h1>
            <p className="text-gray-600">Find the best services to make your campus life easier and more fun.</p>
          </div>

          {/* Category Filter */}
          <div className="flex flex-wrap gap-2 mb-8">
            {categoriesList.map((cat) => (
              <button
                key={cat}
                onClick={() => handleCategoryClick(cat)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  (activeCategory === cat || (activeCategory === '' && cat === 'All'))
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white text-gray-700 hover:bg-emerald-50 hover:text-emerald-600 border border-gray-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Services Grid */}
          {loading ? (
            <div className="flex justify-center py-20">
              <span className="animate-spin h-10 w-10 border-4 border-emerald-600 rounded-full border-t-transparent"></span>
            </div>
          ) : error ? (
            <div className="text-center py-20 text-red-500">
              {error}
            </div>
          ) : services && services.length > 0 ? (
            <div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {services.map((service) => (
                  <div key={service._id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow group flex flex-col">
                    <Link href={`/services/${service._id}`} className="block relative aspect-[4/3] bg-gray-100 overflow-hidden">
                      <Image
                        src={service.image?.url || '/placeholder.png'}
                        alt={service.title}
                        layout="fill"
                        objectFit="cover"
                        className="group-hover:scale-105 transition-transform duration-300"
                      />
                    </Link>
                    <div className="p-5 flex flex-col flex-1">
                      <div className="text-xs font-semibold text-emerald-600 mb-2 uppercase tracking-wider">{service.category}</div>
                      <Link href={`/services/${service._id}`}>
                        <h3 className="font-bold text-lg text-gray-900 mb-2 line-clamp-1 hover:text-emerald-600 transition-colors">
                          {service.title}
                        </h3>
                      </Link>
                      <p className="text-sm text-gray-500 line-clamp-2 mb-4 flex-1">
                        {service.description}
                      </p>
                      <div className="mt-auto">
                        <div className="text-lg font-bold text-gray-900 mb-4">
                          From ₦{service.startingPrice.toLocaleString()}
                        </div>
                        <a
                          href={`https://wa.me/${service.phoneNumber}?text=${encodeURIComponent(`Hi, I'm interested in the "${service.title}" service listed on AbuadSupply.`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full block"
                        >
                          <Button className="w-full bg-[#25D366] hover:bg-[#128C7E] text-white">
                            <MessageCircle className="mr-2 h-4 w-4" /> Chat on WhatsApp
                          </Button>
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {pages > 1 && (
                <div className="mt-12 flex justify-center gap-2">
                  {[...Array(pages).keys()].map((p) => (
                    <button
                      key={p + 1}
                      onClick={() => handlePageChange(p + 1)}
                      className={`w-10 h-10 rounded-md flex items-center justify-center transition-colors ${
                        page === p + 1 ? 'bg-emerald-600 text-white font-bold' : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
                      }`}
                    >
                      {p + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-20 bg-white rounded-xl shadow-sm border border-gray-100">
              <div className="text-gray-400 mb-4">
                <MessageCircle className="h-16 w-16 mx-auto" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">No services found</h3>
              <p className="text-gray-500">There are currently no active services in this category.</p>
              {activeCategory !== '' && (
                <button
                  onClick={() => handleCategoryClick('All')}
                  className="mt-4 text-emerald-600 hover:underline font-medium"
                >
                  View all categories
                </button>
              )}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ServicesPage;
