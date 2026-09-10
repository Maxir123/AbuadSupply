import React, { useState } from 'react';
import {
  FaFacebookF,
  FaInstagram,
  FaPhoneAlt,
  FaEnvelope,
  FaMapMarkerAlt,
  FaPaperPlane,
} from 'react-icons/fa';
import { FaXTwitter, FaTiktok } from 'react-icons/fa6';
import Link from 'next/link';
import Image from 'next/image';
import axios from '@/utils/axiosInstance';

const Footer = () => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [message, setMessage] = useState('');

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;

    setStatus('loading');
    setMessage('');
    try {
      const { data } = await axios.post('/api/newsletter/subscribe', { email });
      setStatus('success');
      setMessage(data.message || "You're subscribed!");
      setEmail('');
    } catch (err) {
      setStatus('error');
      setMessage(err.response?.data?.message || 'Something went wrong. Please try again.');
    }
  };

  return (
    <footer className="bg-white text-gray-800 border-t border-gray-200">
      {/* Top social bar – fresh green gradient */}
      <div className="bg-gradient-to-r from-green-50 to-emerald-50 py-2 sm:py-4 px-3 sm:px-6 lg:px-8 border-b border-green-200">
        <div className="container mx-auto flex flex-row justify-between items-center gap-2">
          <span className="text-xs sm:text-sm font-medium text-gray-700 tracking-wide hidden sm:inline">
            📱 Connect with us on social networks
          </span>
          <span className="text-xs font-medium text-gray-700 tracking-wide sm:hidden">
            📱 Connect with us
          </span>
          <div className="flex space-x-2 sm:space-x-4">
            {[
              { Icon: FaInstagram, url: 'https://www.instagram.com/abuadsupply?' },
              { Icon: FaTiktok, url: 'https://www.tiktok.com/@abuadsupply?_r=1&_t=ZS-99cIwzwoPRo' },
              { Icon: FaFacebookF, url: 'https://www.instagram.com/abuadsupply?stkn=MW5pcDYyZ2preGFkeQ%3D%3D&utm_source=qr' },
              { Icon: FaXTwitter, url: ' https://x.com/abuadsupply?s=11' }
            ].map(({ Icon, url }, idx) => (
              <a
                key={idx}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-600 hover:text-white hover:bg-green-600 p-1.5 sm:p-2 rounded-full transition-all duration-300 transform hover:scale-110"
              >
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Main footer content */}
      <div className="container mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-10 md:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-8 lg:gap-12">
          
          {/* Company info */}
          <div className="space-y-2 sm:space-y-4">
            <div className="flex items-center">
              <Image
                src="/logo.png"
                alt="Abuad Supply"
                width={110}
                height={36}
                className="object-contain sm:w-[140px] sm:h-[48px]"
                style={{ width: "auto", height: "auto" }}
              />
            </div>
            <p className="text-xs sm:text-sm text-gray-600 leading-snug sm:leading-relaxed">
              Your campus delivery partner – fast, reliable, and always on time.
              We bring your favorite products right to your doorstep.
            </p>
          </div>

          {/* Products – green headings */}
          <div>
            <h3 className="text-sm sm:text-lg font-bold sm:font-semibold mb-2 sm:mb-4 text-green-600 relative inline-block">
              Products
              <span className="absolute bottom-0 left-0 w-1/2 h-0.5 bg-green-700 rounded-full"></span>
            </h3>
            <ul className="space-y-1.5 sm:space-y-2 text-[11px] sm:text-sm">
              {[
                { label: 'Flash Deals', href: '/deals' },
                { label: 'Latest Products', href: '/products?filter=latest' },
                { label: 'Best selling', href: '/products' },
                { label: 'Sell on Abuad', href: '/vendor/dashboard' },
              ].map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="text-gray-600 hover:text-green-600 transition-colors duration-200 flex items-center group py-0.5"
                  >
                    <span className="w-1 h-1 sm:w-1.5 sm:h-1.5 bg-gray-400 rounded-full mr-1.5 sm:mr-2 group-hover:bg-green-600 transition-colors"></span>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Useful links */}
          <div>
            <h3 className="text-sm sm:text-lg font-bold sm:font-semibold mb-2 sm:mb-4 text-green-600 relative inline-block">
              Useful Links
              <span className="absolute bottom-0 left-0 w-1/2 h-0.5 bg-green-700 rounded-full"></span>
            </h3>
            <ul className="space-y-1.5 sm:space-y-2 text-[11px] sm:text-sm">
              {[
                { label: 'Your Account', href: '/user/profile' },
                { label: 'Track Order', href: '/user/orders/track-order' },

                { label: 'Careers', href: '/careers' },
                { label: 'Help Center', href: '/support' },
              ].map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="text-gray-600 hover:text-green-600 transition-colors duration-200 flex items-center group py-0.5"
                  >
                    <span className="w-1 h-1 sm:w-1.5 sm:h-1.5 bg-gray-400 rounded-full mr-1.5 sm:mr-2 group-hover:bg-green-600 transition-colors"></span>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact – green icon backgrounds */}
          <div>
            <h3 className="text-sm sm:text-lg font-bold sm:font-semibold mb-2 sm:mb-4 text-green-600 relative inline-block">
              Contact
              <span className="absolute bottom-0 left-0 w-1/2 h-0.5 bg-green-700 rounded-full"></span>
            </h3>
            <ul className="space-y-2 sm:space-y-3 text-xs sm:text-sm text-gray-600">
              <li className="flex items-center sm:items-start">
                <div className="bg-green-100 p-1.5 sm:p-2 rounded-full mr-2 sm:mr-3 shrink-0">
                  <FaMapMarkerAlt className="text-green-600 w-3 h-3 sm:w-4 sm:h-4" />
                </div>
                <span>Abuad, Nigeria</span>
              </li>
              <li className="flex items-center sm:items-start">
                <div className="bg-green-100 p-1.5 sm:p-2 rounded-full mr-2 sm:mr-3 shrink-0">
                  <FaEnvelope className="text-green-600 w-3 h-3 sm:w-4 sm:h-4" />
                </div>
                <span className="break-all">abuadsupply@gmail.com</span>
              </li>
              <li className="flex items-center sm:items-start">
                <div className="bg-green-100 p-1.5 sm:p-2 rounded-full mr-2 sm:mr-3 shrink-0">
                  <FaPhoneAlt className="text-green-600 w-3 h-3 sm:w-4 sm:h-4" />
                </div>
                <span>0704 166 5118</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Newsletter section */}
        <div className="mt-6 sm:mt-12 p-3.5 sm:p-6 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg sm:rounded-xl border border-green-200 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 sm:gap-6">

            {/* Text */}
            <div className="text-center md:text-left">
              <h4 className="text-sm sm:text-lg font-bold sm:font-semibold text-gray-800">
                Subscribe to our newsletter
              </h4>
              <p className="text-[11px] sm:text-sm text-gray-600 mt-0.5 sm:mt-1">
                Get the latest deals and campus updates straight to your inbox.
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubscribe} className="flex flex-col w-full md:w-auto mt-1 sm:mt-0 gap-2">
              <div className="flex flex-row">
                <input
                  id="newsletter-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  disabled={status === 'loading' || status === 'success'}
                  className="w-full sm:w-64 px-3 py-1.5 sm:py-2 text-xs sm:text-sm border border-gray-300
                  rounded-l-md sm:rounded-l-lg rounded-r-none
                  focus:outline-none focus:ring-1 sm:focus:ring-2 focus:ring-green-500
                  focus:border-transparent bg-white disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={status === 'loading' || status === 'success' || !email.trim()}
                  className="bg-green-600 hover:bg-green-700 disabled:opacity-60 disabled:cursor-not-allowed text-white
                  px-3 sm:px-5 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-r-md sm:rounded-r-lg rounded-l-none
                  transition-colors duration-200 flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                >
                  {status === 'loading' ? (
                    <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                  ) : (
                    <FaPaperPlane className="w-3 h-3 sm:w-4 sm:h-4" />
                  )}
                  <span>{status === 'success' ? 'Subscribed!' : 'Subscribe'}</span>
                </button>
              </div>

              {/* Feedback message */}
              {message && (
                <p className={`text-xs sm:text-sm font-medium ${
                  status === 'success' ? 'text-green-600' : 'text-red-500'
                }`}>
                  {status === 'success' ? '✅ ' : '⚠️ '}{message}
                </p>
              )}
            </form>

          </div>
        </div>
      </div>

      {/* Bottom copyright – green hover */}
      <div className="bg-gray-100 py-3 sm:py-4 px-3 sm:px-6 lg:px-8 border-t border-green-200">
        <div className="container mx-auto flex flex-col sm:flex-row justify-between items-center gap-1.5 text-[10px] sm:text-xs text-gray-600">
          <span>© {new Date().getFullYear()} Abuad Supply. All rights reserved.</span>
          <div className="flex space-x-4 sm:space-x-6">
            <Link href="/terms" className="hover:text-green-600 transition-colors duration-200">
              Terms of Service
            </Link>
            <Link href="/privacy" className="hover:text-green-600 transition-colors duration-200">
              Privacy Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;