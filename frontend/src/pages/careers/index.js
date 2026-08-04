import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import axios from 'axios';
import Link from 'next/link';



const TYPE_COLORS = {
  'Full-time':  'bg-blue-100 text-blue-700 border-blue-200',
  'Part-time':  'bg-green-100 text-green-700 border-green-200',
  'Contract':   'bg-amber-100 text-amber-700 border-amber-200',
  'Internship': 'bg-purple-100 text-purple-700 border-purple-200',
};

const Careers = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const { data } = await axios.get(`/api/jobs`);
        setJobs(data.jobs || []);
      } catch {
        // silently fail — empty state will show
      } finally {
        setLoading(false);
      }
    };
    fetchJobs();
  }, []);

  const filtered = jobs.filter((j) => {
    const matchesSearch =
      !search ||
      j.title.toLowerCase().includes(search.toLowerCase()) ||
      j.department.toLowerCase().includes(search.toLowerCase()) ||
      j.location.toLowerCase().includes(search.toLowerCase());
    const matchesType = !typeFilter || j.type === typeFilter;
    return matchesSearch && matchesType;
  });

  return (
    <>
      <Head>
        <title>Careers | AbuadSupply</title>
        <meta name="description" content="Join the AbuadSupply team. Explore open positions at ABUAD's premier campus marketplace." />
      </Head>
      <Header />

      {/* ── Hero – ultra compact on mobile ── */}
      <div className="relative bg-gradient-to-br from-indigo-700 via-blue-600 to-violet-700 text-white py-10 sm:py-16 md:py-20 px-3 sm:px-4 text-center overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:20px_20px]" />
        <div className="relative max-w-3xl mx-auto">
          <span className="inline-block bg-white/20 text-white text-[8px] sm:text-xs font-semibold px-2 sm:px-3 py-0.5 sm:py-1 rounded-full mb-2 sm:mb-4 border border-white/30">
            We&apos;re Hiring 🎉
          </span>
          <h1 className="text-xl sm:text-3xl md:text-5xl font-extrabold tracking-tight mb-2 sm:mb-4">
            Join Our Team
          </h1>
          <p className="text-blue-100 text-sm md:text-xs sm:text-base md:text-lg max-w-xl mx-auto">
            Help us build the future of campus commerce at ABUAD. Find your role below.
          </p>
        </div>
      </div>

      {/* ── Filters – compact ── */}
      <div className="max-w-6xl mx-auto px-3 sm:px-4 py-4 sm:py-8">
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 mb-4 sm:mb-8">
          <input className="text-base"
            id="job-search"
            type="text"
            placeholder="Search by title, department, or location…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 border border-gray-200 rounded-xl px-3 sm:px-4 py-2 sm:py-3 text-sm md:text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white shadow-sm"
          />
          <select className="text-base"
            id="job-type-filter"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="border border-gray-200 rounded-xl px-3 sm:px-4 py-2 sm:py-3 text-sm md:text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white shadow-sm"
          >
            <option value="">All Types</option>
            {['Full-time', 'Part-time', 'Contract', 'Internship'].map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-48">
            <div className="animate-spin rounded-full h-8 w-8 sm:h-10 sm:w-10 border-b-2 border-blue-600" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 sm:py-20">
            <div className="text-4xl sm:text-5xl mb-3 sm:mb-4">🗂️</div>
            <p className="text-gray-500 text-base sm:text-lg font-medium">No positions found</p>
            <p className="text-gray-400 text-sm md:text-xs sm:text-sm mt-1">Try adjusting your filters or check back later.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4 md:gap-6">
            {filtered.map((job) => (
              <div
                key={job._id}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col overflow-hidden"
              >
                <div className="p-3 sm:p-5 flex-1">
                  <div className="flex items-start justify-between mb-2 sm:mb-3">
                    <span
                      className={`text-[8px] sm:text-xs font-semibold px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-full border ${TYPE_COLORS[job.type] || 'bg-gray-100 text-gray-600 border-gray-200'}`}
                    >
                      {job.type}
                    </span>
                  </div>
                  <h2 className="text-sm sm:text-lg font-bold text-gray-900 mb-0.5 sm:mb-1">{job.title}</h2>
                  <p className="text-[10px] sm:text-sm font-medium text-blue-600 mb-2 sm:mb-3">
                    {job.department} &bull; {job.location}
                  </p>
                  
                  {/* ── Structured & Well-Arranged Price/Salary Range ── */}
                  {job.salary && (
                    <div className="inline-flex items-center gap-1.5 text-sm md:text-xs sm:text-sm font-semibold text-gray-800 bg-emerald-50/60 border border-emerald-100/80 px-2.5 py-1.5 md:py-1 rounded-lg">
                      <span className="text-emerald-600 font-extrabold text-sm leading-none">₦</span>
                      <span className="tracking-tight">{job.salary}</span>
                    </div>
                  )}
                </div>

                <div className="px-3 sm:px-5 pb-3 sm:pb-5">
                  <Link
                    href={`/careers/${job._id}`}
                    className="block text-center bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[10px] sm:text-sm px-3 sm:px-4 py-2 sm:py-3 rounded-xl transition-colors no-underline"
                  >
                    View & Apply
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Footer />
    </>
  );
};

export default Careers;