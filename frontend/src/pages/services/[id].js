import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';
import { fetchPublicServiceById } from '../../redux/slices/serviceSlice';
import Header from '../../components/layout/Header';
import Footer from '../../components/layout/Footer';
import { Button } from '@/components/ui/button';
import { MessageCircle, ArrowLeft, CheckCircle } from 'lucide-react';
import { toast } from 'react-toastify';

const ServiceDetailsPage = () => {
  const dispatch = useDispatch();
  const router = useRouter();
  const { id } = router.query;

  const { serviceDetails: service, loading, error } = useSelector((state) => state.services);
  const { products, categories } = useSelector((state) => state.products);

  useEffect(() => {
    if (id) {
      dispatch(fetchPublicServiceById(id));
    }
  }, [id, dispatch]);

  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header products={products} categories={categories} />
        <div className="flex-1 flex justify-center items-center py-20">
          <span className="animate-spin h-8 w-8 sm:h-10 sm:w-10 border-4 border-emerald-600 rounded-full border-t-transparent"></span>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !service) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header products={products} categories={categories} />
        <div className="flex-1 flex flex-col justify-center items-center py-16 px-4 text-center">
          <h2 className="text-lg sm:text-2xl font-bold text-gray-800 mb-2 sm:mb-4">Service Not Found</h2>
          <p className="text-sm md:text-xs sm:text-base text-gray-500 mb-4 sm:mb-6">This service may have been removed or is currently unavailable.</p>
          <Link href="/services">
            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-sm md:text-xs sm:text-sm h-9 sm:h-10 px-4">Back to Services</Button>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const handleWhatsAppClick = () => {
    const text = encodeURIComponent(`Hi, I'm interested in the "${service.title}" service listed on AbuadSupply.`);
    window.open(`https://wa.me/${service.phoneNumber}?text=${text}`, '_blank');
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Head>
        <title>{service.title} | AbuadSupply Services</title>
        <meta name="description" content={service.description?.substring(0, 160)} />
      </Head>

      <Header products={products} categories={categories} />

      <main className="flex-1 py-4 sm:py-10">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8">
          
          {/* Back Navigation */}
          <Link href="/services" className="inline-flex items-center text-sm md:text-xs sm:text-sm font-medium text-gray-500 hover:text-emerald-600 mb-3 sm:mb-6 transition-colors">
            <ArrowLeft className="h-5 md:h-4 md:h-3.5 w-5 md:w-4 md:w-3.5 sm:h-4 sm:w-4 mr-1" /> Back to Services
          </Link>

          {/* Main Card */}
          <div className="bg-white rounded-lg sm:rounded-2xl shadow-xs border border-gray-100 overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5">
              
              {/* Image Section - Scaled down height on mobile so text is visible above the fold */}
              <div className="lg:col-span-3 relative h-56 sm:h-80 md:h-full md:min-h-[400px] bg-gray-100">
                <Image
                  src={service.image?.url || '/placeholder.png'}
                  alt={service.title}
                  layout="fill"
                  objectFit="cover"
                  priority
                />
              </div>

              {/* Details Section - Compact padding and typography for mobile */}
              <div className="lg:col-span-2 p-4 sm:p-8 lg:p-10 flex flex-col">
                <div className="flex items-center gap-2 mb-2 sm:mb-4">
                  <span className="bg-emerald-100 text-emerald-800 text-[10px] sm:text-xs font-bold px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full uppercase tracking-wide">
                    {service.category}
                  </span>
                  <span className="flex items-center text-[11px] sm:text-xs text-gray-500">
                    <CheckCircle className="h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 sm:h-3.5 sm:w-3.5 mr-1 text-emerald-500" />
                    Verified Provider
                  </span>
                </div>

                <h1 className="text-lg sm:text-2xl lg:text-3xl font-bold text-gray-900 mb-1 sm:mb-2">{service.title}</h1>
                
                <div className="text-base sm:text-xl lg:text-2xl font-bold text-gray-900 mb-4 sm:mb-6">
                  From <span className="text-emerald-600">₦{service.startingPrice.toLocaleString()}</span>
                </div>

                <div className="prose prose-sm text-gray-600 mb-6 sm:mb-8 flex-1">
                  <h3 className="text-sm md:text-xs sm:text-base font-semibold text-gray-800 mb-1 sm:mb-2 uppercase tracking-wider sm:normal-case sm:tracking-normal">About this service</h3>
                  <p className="whitespace-pre-line text-sm md:text-xs sm:text-sm leading-relaxed">{service.description}</p>
                </div>

                {/* Call to Action - Compact button on mobile */}
                <div className="mt-auto space-y-2 sm:space-y-4 pt-4 sm:pt-6 border-t border-gray-100">
                  <Button 
                    onClick={handleWhatsAppClick}
                    className="w-full h-10 sm:h-14 text-sm md:text-xs sm:text-base font-bold bg-[#25D366] hover:bg-[#128C7E] text-white shadow-xs hover:shadow-md transition-all"
                  >
                    <MessageCircle className="mr-1.5 sm:mr-2 h-5 md:h-4 w-5 md:w-4 sm:h-6 sm:w-6" /> 
                    Contact on WhatsApp
                  </Button>
                  <p className="text-[10px] sm:text-xs text-center text-gray-400 sm:text-gray-500 leading-tight">
                    You will be redirected to WhatsApp to discuss your requirements directly with the provider.
                  </p>
                </div>
              </div>

            </div>
          </div>
          
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ServiceDetailsPage;