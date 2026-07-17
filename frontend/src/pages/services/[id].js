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
import { MessageCircle, ArrowLeft, Calendar, Tag, CheckCircle } from 'lucide-react';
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
      <div className="min-h-screen flex flex-col">
        <Header products={products} categories={categories} />
        <div className="flex-1 flex justify-center items-center">
          <span className="animate-spin h-10 w-10 border-4 border-emerald-600 rounded-full border-t-transparent"></span>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !service) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header products={products} categories={categories} />
        <div className="flex-1 flex flex-col justify-center items-center py-20 px-4">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Service Not Found</h2>
          <p className="text-gray-500 mb-6">This service may have been removed or is currently unavailable.</p>
          <Link href="/services">
            <Button className="bg-emerald-600 hover:bg-emerald-700">Back to Services</Button>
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
    <div className="min-h-screen flex flex-col">
      <Head>
        <title>{service.title} | AbuadSupply Services</title>
        <meta name="description" content={service.description?.substring(0, 160)} />
      </Head>

      <Header products={products} categories={categories} />

      <main className="flex-1 bg-gray-50 py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <Link href="/services" className="inline-flex items-center text-sm text-gray-500 hover:text-emerald-600 mb-6 transition-colors">
            <ArrowLeft className="h-4 w-4 mr-1" /> Back to Services
          </Link>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5">
              
              {/* Image Section */}
              <div className="lg:col-span-3 relative h-64 sm:h-80 md:h-full min-h-[400px] bg-gray-100">
                <Image
                  src={service.image?.url || '/placeholder.png'}
                  alt={service.title}
                  layout="fill"
                  objectFit="cover"
                  priority
                />
              </div>

              {/* Details Section */}
              <div className="lg:col-span-2 p-8 lg:p-10 flex flex-col">
                <div className="flex items-center gap-2 mb-4">
                  <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-1 rounded-full uppercase tracking-wide">
                    {service.category}
                  </span>
                  <span className="flex items-center text-xs text-gray-500">
                    <CheckCircle className="h-3.5 w-3.5 mr-1 text-emerald-500" />
                    Verified Provider
                  </span>
                </div>

                <h1 className="text-3xl font-extrabold text-gray-900 mb-2">{service.title}</h1>
                
                <div className="text-2xl font-bold text-gray-900 mb-6">
                  From <span className="text-emerald-600">₦{service.startingPrice.toLocaleString()}</span>
                </div>

                <div className="prose prose-sm text-gray-600 mb-8 flex-1">
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">About this service</h3>
                  <p className="whitespace-pre-line">{service.description}</p>
                </div>

                <div className="mt-auto space-y-4 pt-6 border-t border-gray-100">
                  <Button 
                    onClick={handleWhatsAppClick}
                    className="w-full h-14 text-base font-bold bg-[#25D366] hover:bg-[#128C7E] text-white shadow-md hover:shadow-lg transition-all"
                  >
                    <MessageCircle className="mr-2 h-6 w-6" /> 
                    Contact on WhatsApp
                  </Button>
                  <p className="text-xs text-center text-gray-500">
                    You will be redirected to WhatsApp to discuss your requirements directly with the service provider.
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
