import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import withAdminAuth from '@/lib/withAdminAuth';
import Head from 'next/head';
import axiosInstance from '@/utils/axiosInstance';
import InlineAlert from '@/components/common/InlineAlert';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { ArrowLeft, FileText, User, Phone, Mail, ExternalLink } from 'lucide-react';

const STATUS_OPTIONS = ['submitted', 'reviewing', 'shortlisted', 'rejected'];

const STATUS_COLORS = {
  submitted:   'bg-blue-100 text-blue-700 border-blue-200',
  reviewing:   'bg-amber-100 text-amber-700 border-amber-200',
  shortlisted: 'bg-green-100 text-green-700 border-green-200',
  rejected:    'bg-red-100 text-red-600 border-red-200',
};

const JobApplications = () => {
  const router = useRouter();
  const { id: jobId } = router.query;

  const [job, setJob]                   = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading]           = useState(true);
  const [updatingId, setUpdatingId]     = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [alert, setAlert]               = useState(null);

  const fetchData = useCallback(async () => {
    if (!jobId) return;
    setLoading(true);
    try {
      const [jobRes, appsRes] = await Promise.all([
        axiosInstance.get(`/api/jobs/${jobId}`),
        axiosInstance.get(`/api/jobs/admin/applications?jobId=${jobId}`),
      ]);
      setJob(jobRes.data.job);
      setApplications(appsRes.data.applications || []);
    } catch {
      setAlert({ type: 'error', message: 'Failed to load applications' });
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleStatusChange = async (appId, newStatus) => {
    setUpdatingId(appId);
    try {
      const { data } = await axiosInstance.put(
        `/api/jobs/admin/applications/${appId}`,
        { status: newStatus }
      );
      setApplications((apps) =>
        apps.map((a) => (a._id === appId ? { ...a, status: data.application.status } : a))
      );
      setAlert({ type: 'success', message: `Status updated to "${newStatus}"` });
    } catch {
      setAlert({ type: 'error', message: 'Failed to update status' });
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = statusFilter
    ? applications.filter((a) => a.status === statusFilter)
    : applications;

  return (
    <AdminLayout active={18}>
      <Head>
        <title>Applications | {job?.title || 'Job'} | AbuadSupply Admin</title>
      </Head>

      <div className="max-w-7xl mx-auto p-0.5 sm:p-1 space-y-1 md:p-4 lg:p-6 md:space-y-3 lg:space-y-4">
        {/* Header – ultra compact on mobile, spacious on larger screens */}
        <div className="flex items-center gap-1 p-1 bg-white rounded border border-gray-100 shadow-sm md:gap-2 md:p-3 lg:p-4">
          <Link
            href="/jobs"
            className="p-0.5 rounded hover:bg-gray-100 transition-colors text-gray-500 md:p-1"
          >
            <ArrowLeft size={12} className="md:w-5 md:h-5" />
          </Link>
          <div>
            <h1 className="text-[9px] font-bold tracking-tight md:text-sm lg:text-base">
              Applications {job && `— ${job.title}`}
            </h1>
            <p className="text-[7px] text-gray-400 mt-0.5 md:text-xs lg:text-sm">
              {job && `${job.department} · ${job.location} · ${job.type}`}
            </p>
          </div>
        </div>

        <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />

        {/* Filter & count – compact on mobile, larger on bigger screens */}
        <div className="flex flex-wrap items-center gap-0.5 p-0.5 bg-white rounded border border-gray-100 shadow-sm md:gap-1.5 md:p-2 lg:gap-2 lg:p-3">
          <button
            onClick={() => setStatusFilter('')}
            className={`text-[7px] font-medium px-1.5 py-0.5 rounded-full border transition md:text-xs md:px-3 md:py-1 lg:text-sm ${
              !statusFilter ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-400'
            }`}
          >
            All ({applications.length})
          </button>
          {STATUS_OPTIONS.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`text-[7px] font-medium px-1.5 py-0.5 rounded-full border capitalize transition md:text-xs md:px-3 md:py-1 lg:text-sm ${
                statusFilter === s ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-400'
              }`}
            >
              {s} ({applications.filter((a) => a.status === s).length})
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-32">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 md:h-6 md:w-6" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-8 bg-white rounded border border-gray-100 shadow-sm md:py-12">
            <FileText className="mx-auto text-gray-300 mb-1 md:w-10 md:h-10" size={24} />
            <p className="text-[8px] text-gray-400 font-medium md:text-sm">No applications yet</p>
            {statusFilter && (
              <button onClick={() => setStatusFilter('')} className="text-[7px] text-blue-600 hover:underline mt-1 md:text-xs">
                Clear filter
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-0.5 md:gap-3 lg:gap-4">
            {filtered.map((app) => (
              <div
                key={app._id}
                className="bg-white rounded border border-gray-100 shadow-sm p-1.5 space-y-1 hover:shadow-md transition-shadow md:p-3 lg:p-4 md:space-y-2"
              >
                {/* Applicant info */}
                <div className="flex items-start justify-between gap-1 md:gap-2">
                  <div className="flex items-center gap-1.5 md:gap-2">
                    {app.applicantId?.avatar?.url ? (
                      <img
                        src={app.applicantId.avatar.url}
                        alt={app.applicantName}
                        className="w-6 h-6 rounded-full object-cover md:w-8 md:h-8"
                      />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-[8px] md:w-8 md:h-8 md:text-sm">
                        {app.applicantName?.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p className="font-semibold text-gray-900 text-[8px] md:text-sm lg:text-base">
                        {app.applicantName}
                      </p>
                      <p className="text-[6px] text-gray-400 md:text-xs">
                        {new Date(app.createdAt).toLocaleDateString('en-GB', {
                          day: 'numeric', month: 'short', year: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>
                  <span className={`text-[6px] font-semibold px-1 py-0.5 rounded-full border capitalize md:text-xs md:px-2 ${STATUS_COLORS[app.status]}`}>
                    {app.status}
                  </span>
                </div>

                {/* Contact */}
                <div className="space-y-0.5 text-[7px] text-gray-500 md:text-xs md:space-y-1">
                  <p className="flex items-center gap-0.5 md:gap-1">
                    <Mail size={10} className="md:w-4 md:h-4" /> {app.email}
                  </p>
                  {app.phone && (
                    <p className="flex items-center gap-0.5 md:gap-1">
                      <Phone size={10} className="md:w-4 md:h-4" /> {app.phone}
                    </p>
                  )}
                </div>

                {/* Cover note */}
                {app.coverNote && (
                  <div className="bg-gray-50 rounded p-1 text-[7px] text-gray-600 leading-tight line-clamp-2 border border-gray-100 md:text-xs md:p-2">
                    {app.coverNote}
                  </div>
                )}

                {/* Resume */}
                {app.resumeUrl && (
                  <a
                    href={app.resumeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-0.5 text-[7px] text-blue-600 hover:underline font-medium md:text-xs md:gap-1"
                  >
                    <FileText size={10} className="md:w-4 md:h-4" /> View Resume <ExternalLink size={9} className="md:w-3.5 md:h-3.5" />
                  </a>
                )}

                {/* Status updater */}
                <div>
                  <label className="block text-[6px] font-medium text-gray-400 uppercase tracking-wider mb-0.5 md:text-xs md:mb-1">
                    Status
                  </label>
                  <select
                    id={`status-select-${app._id}`}
                    value={app.status}
                    disabled={updatingId === app._id}
                    onChange={(e) => handleStatusChange(app._id, e.target.value)}
                    className="w-full border border-gray-200 rounded px-1.5 py-0.5 text-[7px] focus:outline-none focus:ring-1 focus:ring-blue-500 capitalize disabled:opacity-50 bg-white md:text-xs md:px-2 md:py-1"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default withAdminAuth(JobApplications);