import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import axios from 'axios';
import Link from 'next/link';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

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
        const { data } = await axios.get(`${API}/api/jobs`);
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

      {/* Hero */}
      <div className="relative bg-gradient-to-br from-indigo-700 via-blue-600 to-violet-700 text-white py-20 px-4 text-center overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:20px_20px]" />
        <div className="relative max-w-3xl mx-auto">
          <span className="inline-block bg-white/20 text-white text-xs font-semibold px-3 py-1 rounded-full mb-4 border border-white/30">
            We&apos;re Hiring 🎉
          </span>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4">
            Join Our Team
          </h1>
          <p className="text-blue-100 text-lg max-w-xl mx-auto">
            Help us build the future of campus commerce at ABUAD. Find your role below.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row gap-3 mb-8">
          <input
            id="job-search"
            type="text"
            placeholder="Search by title, department, or location…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white shadow-sm"
          />
          <select
            id="job-type-filter"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white shadow-sm"
          >
            <option value="">All Types</option>
            {['Full-time', 'Part-time', 'Contract', 'Internship'].map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-48">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">🗂️</div>
            <p className="text-gray-500 text-lg font-medium">No positions found</p>
            <p className="text-gray-400 text-sm mt-1">Try adjusting your filters or check back later.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filtered.map((job) => (
              <div
                key={job._id}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col overflow-hidden"
              >
                <div className="p-6 flex-1">
                  <div className="flex items-start justify-between mb-3">
                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${TYPE_COLORS[job.type] || 'bg-gray-100 text-gray-600 border-gray-200'}`}
                    >
                      {job.type}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-gray-900 mb-1">{job.title}</h2>
                  <p className="text-sm font-medium text-blue-600 mb-3">
                    {job.department} &bull; {job.location}
                  </p>
                  {job.salary && (
                    <p className="text-sm text-gray-500 mb-3">💰 {job.salary}</p>
                  )}
                  <p className="text-sm text-gray-500 line-clamp-3">{job.description}</p>
                </div>
                <div className="px-6 pb-6">
                  <Link
                    href={`/careers/${job._id}`}
                    className="block text-center bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-4 py-3 rounded-xl transition-colors no-underline"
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
