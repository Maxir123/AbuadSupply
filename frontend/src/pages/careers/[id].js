import React, { useState, useEffect, useCallback } from 'react';
import Head from 'next/head';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import axios from '@/utils/axiosInstance';
import { useRouter } from 'next/router';
import { toast } from 'react-toastify';
import { useSelector } from 'react-redux';
import Link from 'next/link';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const STATUS_BADGE = {
  submitted:   'bg-blue-100 text-blue-700',
  reviewing:   'bg-amber-100 text-amber-700',
  shortlisted: 'bg-green-100 text-green-700',
  rejected:    'bg-red-100 text-red-700',
};

const JobDetails = () => {
  const router = useRouter();
  const { id } = router.query;

  const { userInfo } = useSelector((s) => s.user);

  const [job, setJob]               = useState(null);
  const [loading, setLoading]       = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [existingApp, setExistingApp] = useState(null);

  const [coverNote, setCoverNote]     = useState('');
  const [phone, setPhone]             = useState(userInfo?.phoneNumber || '');
  const [resumeFile, setResumeFile]   = useState(null);
  const [resumeUrl, setResumeUrl]     = useState('');
  const [uploadMode, setUploadMode]   = useState('file'); // 'file' | 'url'

  const fetchJob = useCallback(async () => {
    if (!id) return;
    try {
      const { data } = await axios.get(`${API}/api/jobs/${id}`);
      setJob(data.job);
    } catch {
      toast.error('Job not found');
      router.push('/careers');
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => { fetchJob(); }, [fetchJob]);

  // Pre-fill phone from logged-in user
  useEffect(() => {
    if (userInfo?.phoneNumber) setPhone(userInfo.phoneNumber);
  }, [userInfo]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!userInfo) {
      toast.error('Please sign in to apply');
      router.push('/user/login');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('coverNote', coverNote);
      formData.append('phone', phone);

      if (uploadMode === 'file' && resumeFile) {
        formData.append('resume', resumeFile);
      } else if (uploadMode === 'url' && resumeUrl) {
        formData.append('resumeUrl', resumeUrl);
      } else {
        toast.error('Please attach a resume (file or link)');
        setSubmitting(false);
        return;
      }

      const { data } = await axios.post(`${API}/api/jobs/${id}/apply`, formData, {
        withCredentials: true,
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setExistingApp(data.application);
      toast.success("Application submitted! We'll be in touch.");
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to submit application';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <>
        <Header />
        <div className="flex justify-center items-center min-h-[50vh]">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
        </div>
        <Footer />
      </>
    );
  }

  if (!job) return null;

  return (
    <>
      <Head>
        <title>{job.title} | AbuadSupply Careers</title>
        <meta name="description" content={`Apply for ${job.title} at AbuadSupply, ABUAD's campus marketplace.`} />
      </Head>
      <Header />

      <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-1 lg:grid-cols-5 gap-8">

        {/* ── Job Details ───────────────────────────────────── */}
        <div className="lg:col-span-3 space-y-6">
          {/* Back */}
          <Link href="/careers" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
            ← Back to all jobs
          </Link>

          {/* Header card */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <span className="bg-blue-100 text-blue-700 text-xs font-semibold px-2.5 py-1 rounded-full border border-blue-200">
                {job.type}
              </span>
              <span className="bg-gray-100 text-gray-600 text-xs font-medium px-2.5 py-1 rounded-full">
                {job.status}
              </span>
            </div>
            <h1 className="text-3xl font-extrabold text-gray-900 mb-2">{job.title}</h1>
            <p className="text-blue-600 font-semibold mb-1">{job.department}</p>
            <p className="text-gray-500 text-sm">📍 {job.location}</p>
            {job.salary && <p className="text-gray-500 text-sm mt-1">💰 {job.salary}</p>}
          </div>

          {/* Description */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900 mb-3">About the Role</h2>
              <p className="text-gray-600 text-sm whitespace-pre-line leading-relaxed">{job.description}</p>
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900 mb-3">Requirements</h2>
              <p className="text-gray-600 text-sm whitespace-pre-line leading-relaxed">{job.requirements}</p>
            </div>
          </div>
        </div>

        {/* ── Application Form ──────────────────────────────── */}
        <div className="lg:col-span-2">
          <div className="sticky top-6 bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">

            {existingApp ? (
              /* Already applied */
              <div className="text-center py-6 space-y-3">
                <div className="text-5xl">🎉</div>
                <h2 className="text-xl font-bold text-gray-900">Application Submitted!</h2>
                <p className="text-gray-500 text-sm">We&apos;ll review your application and get back to you.</p>
                <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${STATUS_BADGE[existingApp.status] || 'bg-gray-100 text-gray-600'}`}>
                  Status: {existingApp.status}
                </div>
              </div>
            ) : !userInfo ? (
              /* Not logged in */
              <div className="text-center py-6 space-y-4">
                <div className="text-5xl">🔒</div>
                <h2 className="text-xl font-bold text-gray-900">Sign In to Apply</h2>
                <p className="text-gray-500 text-sm">You need to be logged in to submit an application.</p>
                <Link
                  href={`/user/login?redirect=/careers/${id}`}
                  className="block bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-4 py-3 rounded-xl text-center transition-colors no-underline"
                >
                  Sign In
                </Link>
              </div>
            ) : (
              /* Application form */
              <form onSubmit={handleSubmit} className="space-y-4">
                <h2 className="text-xl font-bold text-gray-900">Apply Now</h2>

                {/* Read-only user info */}
                <div className="bg-gray-50 rounded-xl p-3 text-sm text-gray-600 border border-gray-200">
                  <p className="font-medium text-gray-900">{userInfo.name}</p>
                  <p>{userInfo.email}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                  <input
                    id="apply-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+234 800 000 0000"
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Resume section */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Resume / CV</label>
                  <div className="flex gap-2 mb-2">
                    <button
                      type="button"
                      onClick={() => setUploadMode('file')}
                      className={`flex-1 text-xs font-medium px-3 py-2 rounded-lg border transition-colors ${uploadMode === 'file' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-400'}`}
                    >
                      Upload File
                    </button>
                    <button
                      type="button"
                      onClick={() => setUploadMode('url')}
                      className={`flex-1 text-xs font-medium px-3 py-2 rounded-lg border transition-colors ${uploadMode === 'url' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-400'}`}
                    >
                      Paste Link
                    </button>
                  </div>

                  {uploadMode === 'file' ? (
                    <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-xl p-5 cursor-pointer hover:border-blue-400 transition-colors bg-gray-50">
                      <span className="text-2xl mb-1">📎</span>
                      <span className="text-sm text-gray-600">
                        {resumeFile ? resumeFile.name : 'Click to upload PDF/DOC (max 10MB)'}
                      </span>
                      <input
                        id="apply-resume-file"
                        type="file"
                        accept=".pdf,.doc,.docx"
                        className="hidden"
                        onChange={(e) => setResumeFile(e.target.files[0])}
                      />
                    </label>
                  ) : (
                    <input
                      id="apply-resume-url"
                      type="url"
                      value={resumeUrl}
                      onChange={(e) => setResumeUrl(e.target.value)}
                      placeholder="https://drive.google.com/..."
                      className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Cover Note <span className="text-gray-400 font-normal">(optional)</span>
                  </label>
                  <textarea
                    id="apply-cover-note"
                    rows={4}
                    value={coverNote}
                    onChange={(e) => setCoverNote(e.target.value)}
                    placeholder="Tell us why you're a great fit for this role…"
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                </div>

                <button
                  id="apply-submit-btn"
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold text-sm px-4 py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                      Submitting…
                    </>
                  ) : (
                    'Submit Application'
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
};

export default JobDetails;
