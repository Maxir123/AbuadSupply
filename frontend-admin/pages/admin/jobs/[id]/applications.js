import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import withAdminAuth from '@/lib/withAdminAuth';
import Head from 'next/head';
import axiosInstance from '@/utils/axiosInstance';
import { toast } from 'react-toastify';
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
      toast.error('Failed to load applications');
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
      toast.success(`Status updated to "${newStatus}"`);
    } catch {
      toast.error('Failed to update status');
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = statusFilter
    ? applications.filter((a) => a.status === statusFilter)
    : applications;

  return (
    <AdminLayout active={20}>
      <Head>
        <title>Applications | {job?.title || 'Job'} | AbuadSupply Admin</title>
      </Head>

      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Link
            href="/jobs"
            className="p-2 rounded-xl hover:bg-gray-100 transition-colors text-gray-600"
          >
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Applications {job && `— ${job.title}`}
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              {job && `${job.department} · ${job.location} · ${job.type}`}
            </p>
          </div>
        </div>

        {/* Filter & count */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setStatusFilter('')}
              className={`text-xs font-medium px-3 py-1.5 rounded-full border transition-colors ${!statusFilter ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-400'}`}
            >
              All ({applications.length})
            </button>
            {STATUS_OPTIONS.map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`text-xs font-medium px-3 py-1.5 rounded-full border capitalize transition-colors ${statusFilter === s ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-400'}`}
              >
                {s} ({applications.filter((a) => a.status === s).length})
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-48">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-gray-100 shadow-sm">
            <FileText className="mx-auto text-gray-300 mb-3" size={40} />
            <p className="text-gray-500 font-medium">No applications yet</p>
            {statusFilter && (
              <button onClick={() => setStatusFilter('')} className="text-sm text-blue-600 hover:underline mt-2">
                Clear filter
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((app) => (
              <div
                key={app._id}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4 hover:shadow-md transition-shadow"
              >
                {/* Applicant info */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {app.applicantId?.avatar?.url ? (
                      <img
                        src={app.applicantId.avatar.url}
                        alt={app.applicantName}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-sm">
                        {app.applicantName?.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">{app.applicantName}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(app.createdAt).toLocaleDateString('en-GB', {
                          day: 'numeric', month: 'short', year: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border capitalize ${STATUS_COLORS[app.status]}`}>
                    {app.status}
                  </span>
                </div>

                {/* Contact */}
                <div className="space-y-1.5 text-xs text-gray-600">
                  <p className="flex items-center gap-1.5"><Mail size={12} /> {app.email}</p>
                  {app.phone && <p className="flex items-center gap-1.5"><Phone size={12} /> {app.phone}</p>}
                </div>

                {/* Cover note */}
                {app.coverNote && (
                  <div className="bg-gray-50 rounded-xl p-3 text-xs text-gray-700 leading-relaxed line-clamp-3 border border-gray-100">
                    {app.coverNote}
                  </div>
                )}

                {/* Resume */}
                {app.resumeUrl && (
                  <a
                    href={app.resumeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-xs text-blue-600 hover:underline font-medium"
                  >
                    <FileText size={13} /> View Resume <ExternalLink size={11} />
                  </a>
                )}

                {/* Status updater */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Update Status</label>
                  <select
                    id={`status-select-${app._id}`}
                    value={app.status}
                    disabled={updatingId === app._id}
                    onChange={(e) => handleStatusChange(app._id, e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 capitalize disabled:opacity-50"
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
