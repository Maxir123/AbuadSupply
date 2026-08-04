import React, { useState, useEffect, useCallback } from 'react';
import Head from 'next/head';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import axios from '@/utils/axiosInstance';
import { useRouter } from 'next/router';
import { toast } from 'react-toastify';
import { useSelector } from 'react-redux';
import Link from 'next/link';
import { 
  ArrowLeft, Briefcase, MapPin, 
  Clock, FileText, CheckCircle, AlertCircle 
} from 'lucide-react';



const STATUS_BADGE = {
  submitted:   'bg-blue-50 text-blue-700 border-blue-200',
  reviewing:   'bg-amber-50 text-amber-700 border-amber-200',
  shortlisted: 'bg-green-50 text-green-700 border-green-200',
  rejected:    'bg-red-50 text-red-700 border-red-200',
};

/** Smartly formats raw numbers or text ranges into clean, comma-separated figures */
const formatSalaryText = (salary) => {
  if (!salary) return '';
  // Strip out any pre-existing currency tags/symbols to prevent duplicates
  const cleaned = String(salary).replace(/₦|\$|NGN/gi, '').trim();
  // Automatically format any sequence of numbers with locale commas (e.g., 150000 -> 150,000)
  return cleaned.replace(/\b\d+\b/g, (match) => Number(match).toLocaleString('en-NG'));
};

const JobDetails = () => {
  const router = useRouter();
  const { id } = router.query;
  const { userInfo } = useSelector((s) => s.user);

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [existingApp, setExistingApp] = useState(null);
  const [coverNote, setCoverNote] = useState('');
  const [phone, setPhone] = useState(userInfo?.phoneNumber || '');
  const [resumeFile, setResumeFile] = useState(null);
  const [resumeUrl, setResumeUrl] = useState('');
  const [uploadMode, setUploadMode] = useState('file');

  const fetchJob = useCallback(async () => {
    if (!id) return;
    try {
      const { data } = await axios.get(`/api/jobs/${id}`);
      setJob(data.job);
    } catch {
      toast.error('Job not found');
      router.push('/careers');
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => { fetchJob(); }, [fetchJob]);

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

      const { data } = await axios.post(`/api/jobs/${id}/apply`, formData, {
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
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-600 border-t-transparent" />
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
        <meta name="description" content={`Apply for ${job.title} at AbuadSupply.`} />
      </Head>
      <Header />

      <div className="max-w-6xl mx-auto px-3 sm:px-4 py-3 sm:py-8 lg:py-10">
        
        {/* ── Back link ── */}
        <Link 
          href="/careers" 
          className="inline-flex items-center gap-1.5 text-sm md:text-xs sm:text-sm text-gray-500 hover:text-blue-600 transition-colors mb-3 sm:mb-5 group"
        >
          <ArrowLeft className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-4 sm:h-4 group-hover:-translate-x-0.5 transition-transform" />
          Back to all jobs
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-6 lg:gap-8">

          {/* ── Job Details ── */}
          <div className="lg:col-span-3 space-y-4 sm:space-y-5">

            {/* Job Header Card */}
            <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-3 sm:mb-4">
                <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 text-[10px] sm:text-xs font-semibold px-2 sm:px-3 py-0.5 sm:py-1 rounded-full border border-blue-200">
                  <Briefcase className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                  {job.type}
                </span>
                <span className="inline-flex items-center gap-1 bg-gray-50 text-gray-600 text-[10px] sm:text-xs font-medium px-2 sm:px-3 py-0.5 sm:py-1 rounded-full border border-gray-200">
                  <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                  {job.status}
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-gray-900 leading-tight mb-1.5">
                {job.title}
              </h1>

              <p className="text-blue-600 font-semibold text-sm sm:text-base mb-1">
                {job.department}
              </p>

              <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-sm md:text-xs sm:text-sm text-gray-500 mt-2">
                <span className="flex items-center gap-1">
                  <MapPin className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-4 sm:h-4" />
                  {job.location}
                </span>

                {/* ── Structured & Formatted Naira Price/Salary Display ── */}
                {job.salary && (
                  <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 font-semibold px-2.5 py-0.5 rounded-md border border-emerald-200/60 shadow-2xs">
                    <span className="text-emerald-600 font-extrabold text-sm leading-none">₦</span>
                    <span>{formatSalaryText(job.salary)}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Description & Requirements */}
            <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6 space-y-5 sm:space-y-6">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-gray-900 mb-2 flex items-center gap-2">
                  <FileText className="w-5 md:w-4 h-5 md:h-4 text-blue-500" />
                  About the Role
                </h2>
                <p className="text-gray-600 text-sm md:text-xs sm:text-sm leading-relaxed whitespace-pre-line">
                  {job.description}
                </p>
              </div>

              <div>
                <h2 className="text-sm sm:text-base font-bold text-gray-900 mb-2 flex items-center gap-2">
                  <CheckCircle className="w-5 md:w-4 h-5 md:h-4 text-emerald-500" />
                  Requirements
                </h2>
                <p className="text-gray-600 text-sm md:text-xs sm:text-sm leading-relaxed whitespace-pre-line">
                  {job.requirements}
                </p>
              </div>
            </div>
          </div>

          {/* ── Application Form ── */}
          <div className="lg:col-span-2">
            <div className="lg:sticky lg:top-6">

              {existingApp ? (
                /* Already applied */
                <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-7 text-center">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-3">
                    <CheckCircle className="w-8 h-8 sm:w-10 sm:h-10 text-emerald-500" />
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold text-gray-900">Applied!</h2>
                  <p className="text-gray-500 text-sm md:text-xs sm:text-sm mt-1">
                    Your application is being reviewed.
                  </p>
                  <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border mt-3 ${STATUS_BADGE[existingApp.status] || 'bg-gray-50 text-gray-600 border-gray-200'}`}>
                    {existingApp.status}
                  </div>
                </div>
              ) : !userInfo ? (
                /* Not logged in */
                <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-7 text-center">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-3">
                    <AlertCircle className="w-8 h-8 sm:w-10 sm:h-10 text-blue-500" />
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold text-gray-900">Sign in to Apply</h2>
                  <p className="text-gray-500 text-sm md:text-xs sm:text-sm mt-1">
                    You need to be logged in to submit an application.
                  </p>
                  <Link
                    href={`/user/login?redirect=/careers/${id}`}
                    className="block bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-4 py-2.5 rounded-xl text-center transition-colors mt-4"
                  >
                    Sign In
                  </Link>
                </div>
              ) : (
                /* Application form */
                <form onSubmit={handleSubmit} className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6 space-y-4">
                  <h2 className="text-lg sm:text-xl font-bold text-gray-900">Apply Now</h2>

                  {/* User info */}
                  <div className="bg-gray-50 rounded-xl p-3 text-sm md:text-xs sm:text-sm text-gray-600 border border-gray-200">
                    <p className="font-medium text-gray-900">{userInfo.name}</p>
                    <p className="text-gray-500">{userInfo.email}</p>
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="block text-sm md:text-xs font-medium text-gray-700 mb-1">Phone Number</label>
                    <input className="text-base"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+234 800 000 0000"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  {/* Resume */}
                  <div>
                    <label className="block text-sm md:text-xs font-medium text-gray-700 mb-1.5">Resume / CV</label>
                    <div className="flex gap-1.5 mb-2">
                      {['file', 'url'].map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setUploadMode(mode)}
                          className={`flex-1 text-[10px] sm:text-xs font-medium px-2 py-1.5 rounded-lg border transition-all ${
                            uploadMode === mode
                              ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                              : 'bg-white text-gray-600 border-gray-200 hover:border-blue-400'
                          }`}
                        >
                          {mode === 'file' ? '📎 Upload' : '🔗 Link'}
                        </button>
                      ))}
                    </div>

                    {uploadMode === 'file' ? (
                      <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-xl p-4 cursor-pointer hover:border-blue-400 transition-colors bg-gray-50/50">
                        <span className="text-2xl mb-0.5">📄</span>
                        <span className="text-[10px] sm:text-xs text-gray-600 text-center">
                          {resumeFile ? resumeFile.name : 'PDF or DOC (max 10MB)'}
                        </span>
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx"
                          className="hidden text-base"
                          onChange={(e) => setResumeFile(e.target.files[0])}
                        />
                      </label>
                    ) : (
                      <input className="text-base"
                        type="url"
                        value={resumeUrl}
                        onChange={(e) => setResumeUrl(e.target.value)}
                        placeholder="https://drive.google.com/..."
                        className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    )}
                  </div>

                  {/* Cover Note */}
                  <div>
                    <label className="block text-sm md:text-xs font-medium text-gray-700 mb-1">
                      Cover Note <span className="text-gray-400 font-normal">(optional)</span>
                    </label>
                    <textarea className="text-base"
                      rows={3}
                      value={coverNote}
                      onChange={(e) => setCoverNote(e.target.value)}
                      placeholder="Why are you a great fit?"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold text-sm px-4 py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm hover:shadow-md"
                  >
                    {submitting ? (
                      <>
                        <span className="animate-spin rounded-full h-5 md:h-4 md:h-3.5 w-5 md:w-4 md:w-3.5 border-2 border-white border-t-transparent" />
                        Submitting...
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
      </div>

      <Footer />
    </>
  );
};

export default JobDetails;