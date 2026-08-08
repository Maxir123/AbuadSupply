import React, { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import withAdminAuth from '@/lib/withAdminAuth';
import Head from 'next/head';
import axiosInstance from '@/utils/axiosInstance';
import { toast } from 'react-toastify';
import Link from 'next/link';
import {
  Briefcase, Plus, Pencil, Trash2, Users, Eye, X, Check,
} from 'lucide-react';

const STATUS_COLORS = {
  active: 'bg-green-100 text-green-700 border-green-200',
  draft:  'bg-gray-100 text-gray-600 border-gray-200',
  closed: 'bg-red-100 text-red-600 border-red-200',
};

const EMPTY_FORM = {
  title: '', description: '', requirements: '', location: '',
  type: 'Full-time', department: '', salary: '', status: 'draft',
};

const JobFormModal = ({ initial, onClose, onSaved }) => {
  const [form, setForm] = useState(initial || EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const isEdit = !!initial?._id;

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (isEdit) {
        await axiosInstance.put(`/api/jobs/${initial._id}`, form);
        toast.success('Job updated');
      } else {
        await axiosInstance.post(`/api/jobs`, form);
        toast.success('Job created');
      }
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save job');
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    { name: 'title', label: 'Job Title', type: 'text', required: true },
    { name: 'department', label: 'Department / Category', type: 'text', required: true },
    { name: 'location', label: 'Location', type: 'text', required: true },
    { name: 'salary', label: 'Salary / Compensation', type: 'text', placeholder: 'e.g. ₦80,000 – ₦120,000' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2 md:p-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-xl w-full max-w-sm md:max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-3 md:p-6 border-b">
          <h2 className="text-sm md:text-lg font-bold">{isEdit ? 'Edit Job' : 'Create New Job'}</h2>
          <button onClick={onClose} className="p-1.5 md:p-2 rounded-lg hover:bg-gray-100 transition-colors">
            <X size={16} className="md:w-[18px] md:h-[18px]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-3 md:p-6 space-y-3 md:space-y-4">
          {fields.map((f) => (
            <div key={f.name}>
              <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1">{f.label}</label>
              <input
                id={`job-form-${f.name}`}
                type={f.type}
                name={f.name}
                value={form[f.name]}
                onChange={handleChange}
                required={f.required}
                placeholder={f.placeholder || ''}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 md:px-4 md:py-2.5 text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          ))}

          <div className="grid grid-cols-2 gap-2 md:gap-4">
            <div>
              <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1">Employment Type</label>
              <select
                id="job-form-type"
                name="type"
                value={form.type}
                onChange={handleChange}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 md:px-4 md:py-2.5 text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {['Full-time', 'Part-time', 'Contract', 'Internship'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                id="job-form-status"
                name="status"
                value={form.status}
                onChange={handleChange}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 md:px-4 md:py-2.5 text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {['draft', 'active', 'closed'].map((s) => (
                  <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              id="job-form-description"
              name="description"
              value={form.description}
              onChange={handleChange}
              required
              rows={3}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 md:px-4 md:py-2.5 text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          <div>
            <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1">Requirements</label>
            <textarea
              id="job-form-requirements"
              name="requirements"
              value={form.requirements}
              onChange={handleChange}
              required
              rows={3}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 md:px-4 md:py-2.5 text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 md:gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 md:px-4 md:py-2.5 text-xs md:text-sm font-medium rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              id="job-form-submit"
              type="submit"
              disabled={saving}
              className="px-4 py-2 md:px-5 md:py-2.5 text-xs md:text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-colors disabled:opacity-60 flex items-center gap-1.5 md:gap-2"
            >
              {saving ? <span className="animate-spin rounded-full h-3 w-3 md:h-4 md:w-4 border-b-2 border-white" /> : <Check size={14} className="md:w-4 md:h-4" />}
              {isEdit ? 'Save Changes' : 'Create Job'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────
const Jobs = () => {
  const [jobs, setJobs]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal]     = useState(null); // null | 'create' | job_obj

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const { data } = await axiosInstance.get(`/api/jobs?admin=true`);
      setJobs(data.jobs || []);
    } catch {
      toast.error('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchJobs(); }, []);

  const handleDelete = async (jobId) => {
    if (!window.confirm('Delete this job? This cannot be undone.')) return;
    try {
      await axiosInstance.delete(`/api/jobs/${jobId}`);
      toast.success('Job deleted');
      setJobs((j) => j.filter((x) => x._id !== jobId));
    } catch {
      toast.error('Failed to delete job');
    }
  };

  const onSaved = () => {
    setModal(null);
    fetchJobs();
  };

  return (
    <AdminLayout active={18}>
      <Head>
        <title>Jobs | AbuadSupply Admin</title>
      </Head>

      {modal && (
        <JobFormModal
          initial={modal === 'create' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={onSaved}
        />
      )}

      <div className="p-2 md:p-6 space-y-3 md:space-y-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-lg md:text-2xl font-bold tracking-tight flex items-center gap-2">
              <Briefcase size={18} className="md:w-[22px] md:h-[22px] text-blue-600" /> Job Board
            </h1>
            <p className="text-xs md:text-sm text-muted-foreground mt-0.5">Create and manage job postings visible on the public careers page.</p>
          </div>
          <button
            id="create-job-btn"
            onClick={() => setModal('create')}
            className="flex items-center gap-1.5 md:gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs md:text-sm font-semibold px-3 py-2 md:px-4 md:py-2.5 rounded-xl transition-colors"
          >
            <Plus size={14} className="md:w-4 md:h-4" /> New Job
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-4">
          {[
            { label: 'Total Jobs', value: jobs.length, color: 'text-blue-600' },
            { label: 'Active', value: jobs.filter((j) => j.status === 'active').length, color: 'text-green-600' },
            { label: 'Draft', value: jobs.filter((j) => j.status === 'draft').length, color: 'text-gray-500' },
            { label: 'Total Applicants', value: jobs.reduce((s, j) => s + (j.applicationCount || 0), 0), color: 'text-indigo-600' },
          ].map((stat) => (
            <div key={stat.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-3 md:p-4">
              <p className="text-[10px] md:text-xs text-gray-500 font-medium">{stat.label}</p>
              <p className={`text-xl md:text-3xl font-bold mt-0.5 md:mt-1 ${stat.color}`}>{stat.value}</p>
            </div>
          ))}
        </div>

        {/* ─── Mobile card view (hidden on md+) ─── */}
        <div className="block md:hidden space-y-2">
          {loading ? (
            <div className="flex justify-center items-center h-32">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
            </div>
          ) : jobs.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-gray-100">
              <Briefcase className="mx-auto text-gray-300 mb-2" size={32} />
              <p className="text-sm text-gray-500 font-medium">No jobs yet</p>
              <p className="text-xs text-gray-400 mt-1">Click &ldquo;New Job&rdquo; to create your first listing.</p>
            </div>
          ) : (
            jobs.map((job) => (
              <div key={job._id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-3 space-y-2">
                <div className="flex justify-between items-start">
                  <div className="font-semibold text-gray-900 text-sm">{job.title}</div>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border capitalize ${STATUS_COLORS[job.status]}`}>
                    {job.status}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1 text-xs text-gray-600">
                  <span>Department: {job.department}</span>
                  <span>Location: {job.location}</span>
                  <span>Type: <span className="bg-blue-50 text-blue-700 text-[10px] font-medium px-1.5 py-0.5 rounded-full">{job.type}</span></span>
                  <span className="flex items-center gap-1">
                    <Users size={12} className="text-indigo-500" />
                    <Link href={`/admin/jobs/${job._id}/applications`} className="text-indigo-600 hover:underline font-medium">
                      {job.applicationCount || 0} applicants
                    </Link>
                  </span>
                </div>
                <div className="flex justify-end gap-1.5 pt-1 border-t border-gray-50">
                  <button
                    id={`edit-job-${job._id}`}
                    onClick={() => setModal(job)}
                    className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600 transition-colors"
                    title="Edit"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    id={`delete-job-${job._id}`}
                    onClick={() => handleDelete(job._id)}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 transition-colors"
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* ─── Desktop table (hidden on mobile) ─── */}
        <div className="hidden md:block bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex justify-center items-center h-48">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
            </div>
          ) : jobs.length === 0 ? (
            <div className="text-center py-20">
              <Briefcase className="mx-auto text-gray-300 mb-3" size={40} />
              <p className="text-gray-500 font-medium">No jobs yet</p>
              <p className="text-sm text-gray-400 mt-1">Click &ldquo;New Job&rdquo; to create your first listing.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-100 bg-gray-50/70">
                  <tr>
                    {['Title', 'Department', 'Location', 'Type', 'Status', 'Applicants', 'Actions'].map((h) => (
                      <th key={h} className="px-5 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {jobs.map((job) => (
                    <tr key={job._id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-5 py-4 font-semibold text-gray-900">{job.title}</td>
                      <td className="px-5 py-4 text-gray-600">{job.department}</td>
                      <td className="px-5 py-4 text-gray-600">{job.location}</td>
                      <td className="px-5 py-4">
                        <span className="bg-blue-50 text-blue-700 text-xs font-medium px-2.5 py-1 rounded-full">{job.type}</span>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border capitalize ${STATUS_COLORS[job.status]}`}>
                          {job.status}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <Link
                          href={`/admin/jobs/${job._id}/applications`}
                          className="flex items-center gap-1 text-indigo-600 hover:underline font-medium"
                        >
                          <Users size={14} /> {job.applicationCount || 0}
                        </Link>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            id={`edit-job-${job._id}`}
                            onClick={() => setModal(job)}
                            className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600 transition-colors"
                            title="Edit"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            id={`delete-job-${job._id}`}
                            onClick={() => handleDelete(job._id)}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};

export default withAdminAuth(Jobs);