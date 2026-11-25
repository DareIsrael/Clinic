'use client';
import { useState, useEffect, useCallback } from 'react';
import { dashboardService } from '@/services/dashboardService';
import { Ban, Plus, Trash2, Edit3, Search, FileText, Power, RotateCcw, Info } from 'lucide-react';

const EMPTY_FORM = { fullName: '', phone: '', email: '', reason: '', isActive: true };

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric' })
    : '—';

const personName = (user) => (user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '');

export default function BlacklistTab() {
  const [entries, setEntries] = useState([]);
  const [counts, setCounts] = useState({ total: 0, active: 0, inactive: 0 });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchEntries = useCallback(async () => {
    try {
      setLoading(true);
      const response = await dashboardService.getBlacklist({
        search: debouncedSearch,
        status: statusFilter,
      });
      if (response.success) {
        setEntries(response.entries || []);
        setCounts(response.counts || { total: 0, active: 0, inactive: 0 });
      }
    } catch (err) {
      console.error('Error fetching blacklist:', err);
      setError(err.response?.data?.message || 'Failed to load blacklist entries');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  // Clear success message after 4 seconds
  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(''), 4000);
    return () => clearTimeout(timer);
  }, [success]);

  const resetForm = () => {
    setFormData(EMPTY_FORM);
    setEditingEntry(null);
    setShowForm(false);
    setError('');
  };

  const openCreate = () => {
    setFormData(EMPTY_FORM);
    setEditingEntry(null);
    setShowForm(true);
    setError('');
    setSuccess('');
  };

  const openEdit = (entry) => {
    setEditingEntry(entry);
    setFormData({
      fullName: entry.fullName || '',
      phone: entry.phone || '',
      email: entry.email || '',
      reason: entry.reason || '',
      isActive: entry.isActive,
    });
    setShowForm(true);
    setError('');
    setSuccess('');
  };

  const nameOnly =
    formData.fullName.trim() && !formData.phone.trim() && !formData.email.trim();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.fullName.trim() && !formData.phone.trim() && !formData.email.trim()) {
      setError('Provide at least a full name, phone number or email address.');
      return;
    }
    if (!formData.reason.trim()) {
      setError('An internal reason is required.');
      return;
    }

    try {
      setSaving(true);
      const response = editingEntry
        ? await dashboardService.updateBlacklistEntry(editingEntry._id, formData)
        : await dashboardService.createBlacklistEntry(formData);

      if (response.success) {
        setSuccess(editingEntry ? 'Blacklist entry updated' : 'Blacklist entry added');
        resetForm();
        await fetchEntries();
      } else {
        setError(response.message || 'Failed to save blacklist entry');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save blacklist entry');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (entry) => {
    setError('');
    setSuccess('');
    try {
      const response = await dashboardService.updateBlacklistEntry(entry._id, {
        isActive: !entry.isActive,
      });
      if (response.success) {
        setSuccess(entry.isActive ? 'Entry deactivated — bookings are no longer restricted' : 'Entry reactivated — bookings are restricted again');
        await fetchEntries();
      } else {
        setError(response.message || 'Failed to update entry');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update entry');
    }
  };

  const handleDelete = async (entry) => {
    const label = entry.fullName || entry.email || entry.phone || 'this entry';
    if (!window.confirm(`Permanently delete the blacklist entry for ${label}? This cannot be undone.`)) return;

    setError('');
    setSuccess('');
    try {
      const response = await dashboardService.deleteBlacklistEntry(entry._id);
      if (response.success) {
        setSuccess('Blacklist entry deleted');
        if (editingEntry?._id === entry._id) resetForm();
        await fetchEntries();
      } else {
        setError(response.message || 'Failed to delete entry');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete entry');
    }
  };

  const inputClass =
    'w-full text-xs text-[#334155] px-3 py-2 bg-white border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/20';
  const labelClass = 'block text-xs font-bold text-[#475569] mb-1.5 uppercase';

  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-6 space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-[#F1F5F9] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-rose-50 rounded-xl flex items-center justify-center flex-shrink-0">
            <Ban className="w-5 h-5 text-rose-600" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#0F172A] uppercase tracking-wider">Blacklist</h2>
            <p className="text-xs text-[#64748B] mt-0.5 font-semibold">
              Customers on an active entry cannot book appointments or join the waitlist online. Internal only.
            </p>
          </div>
        </div>
        <button
          onClick={openCreate}
          className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
        >
          <Plus className="w-4 h-4" /> Add to Blacklist
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Total', value: counts.total, tone: 'text-[#0F172A]' },
          { label: 'Active', value: counts.active, tone: 'text-rose-600' },
          { label: 'Inactive', value: counts.inactive, tone: 'text-[#64748B]' },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-[#E2E8F0] p-3">
            <p className="text-[9px] font-bold text-[#94A3B8] uppercase tracking-wider">{item.label}</p>
            <p className={`text-lg font-extrabold mt-0.5 ${item.tone}`}>{item.value}</p>
          </div>
        ))}
      </div>

      {/* Status Messages */}
      {error && (
        <div className="p-3.5 bg-rose-50 border border-rose-100 text-rose-800 rounded-xl text-xs font-bold">{error}</div>
      )}
      {success && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-xl text-xs font-bold">{success}</div>
      )}

      {/* Create / Edit Form */}
      {showForm && (
        <div className="p-5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl">
          <div className="flex items-center gap-2 pb-2 border-b border-[#E2E8F0] mb-4">
            <FileText className="w-4 h-4 text-sky-600" />
            <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
              {editingEntry ? 'Edit Blacklist Entry' : 'New Blacklist Entry'}
            </h3>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-[11px] text-[#64748B] font-semibold">
              Enter a full name, phone number, email address, or any combination.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className={labelClass}>Full Name</label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className={inputClass}
                  placeholder="e.g. Jane Doe"
                  maxLength={150}
                />
              </div>
              <div>
                <label className={labelClass}>Phone Number</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className={inputClass}
                  placeholder="e.g. (343) 555-0123"
                  maxLength={40}
                />
              </div>
              <div>
                <label className={labelClass}>Email Address</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className={inputClass}
                  placeholder="e.g. jane@example.com"
                  maxLength={254}
                />
              </div>
            </div>

            {nameOnly && (
              <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800 font-semibold">
                <Info className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                <span>
                  Name-only entry: anyone booking with exactly this full name will be restricted, including
                  other people who share it. Add a phone number or email to restrict only this person.
                </span>
              </div>
            )}

            <div>
              <label className={labelClass}>Internal Reason *</label>
              <textarea
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                className={`${inputClass} resize-y`}
                rows="3"
                required
                maxLength={1000}
                placeholder="Visible to clinic staff only. Never shown to the customer."
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="blacklistIsActive"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="h-4 w-4 text-sky-600 focus:ring-sky-500 border-gray-300 rounded cursor-pointer"
              />
              <label htmlFor="blacklistIsActive" className="text-xs font-bold text-[#475569] cursor-pointer">
                Active — restrict online booking for this customer
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 text-xs font-bold text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingEntry ? 'Update Entry' : 'Add Entry'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#94A3B8]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone, email or reason..."
            className="w-full pl-8 pr-3 py-2 text-xs text-[#334155] bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:bg-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="text-xs text-[#334155] px-3 py-2 bg-white border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/20 cursor-pointer"
          aria-label="Filter by status"
        >
          <option value="all">All entries</option>
          <option value="active">Active only</option>
          <option value="inactive">Inactive only</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="text-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-sky-500 border-t-transparent mx-auto"></div>
          <p className="mt-3 text-xs text-[#94A3B8]">Loading blacklist...</p>
        </div>
      ) : entries.length === 0 ? (
        <div className="text-center py-16 text-[#94A3B8]">
          <Ban className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm font-semibold">
            {debouncedSearch || statusFilter !== 'all' ? 'No matching entries' : 'No blacklist entries'}
          </p>
          <p className="text-xs mt-1">Entries you add will appear here.</p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
          <table className="min-w-full text-xs">
            <thead className="bg-[#F8FAFC] text-[#64748B] uppercase text-[10px] tracking-wider">
              <tr>
                <th className="px-4 py-3 text-left font-bold">Customer</th>
                <th className="px-4 py-3 text-left font-bold">Contact</th>
                <th className="px-4 py-3 text-left font-bold">Internal Reason</th>
                <th className="px-4 py-3 text-left font-bold whitespace-nowrap">Date Added</th>
                <th className="px-4 py-3 text-left font-bold">Status</th>
                <th className="px-4 py-3 text-right font-bold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {entries.map((entry) => (
                <tr key={entry._id} className={entry.isActive ? 'bg-white' : 'bg-gray-50/70'}>
                  <td className="px-4 py-3 align-top">
                    <p className="font-bold text-[#0F172A]">{entry.fullName || <span className="text-[#94A3B8] font-semibold">No name</span>}</p>
                  </td>
                  <td className="px-4 py-3 align-top text-[#334155] whitespace-nowrap">
                    <p>{entry.phone || <span className="text-[#94A3B8]">—</span>}</p>
                    <p className="mt-0.5 text-[#64748B]">{entry.email || ''}</p>
                  </td>
                  <td className="px-4 py-3 align-top text-[#475569] min-w-[220px] max-w-sm">
                    <p className="line-clamp-3 whitespace-pre-line">{entry.reason}</p>
                  </td>
                  <td className="px-4 py-3 align-top text-[#475569] whitespace-nowrap">
                    <p>{formatDate(entry.createdAt)}</p>
                    {personName(entry.createdBy) && (
                      <p className="text-[10px] text-[#94A3B8] mt-0.5">by {personName(entry.createdBy)}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 align-top">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        entry.isActive
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-gray-100 text-gray-500 border-gray-200'
                      }`}
                    >
                      {entry.isActive ? 'ACTIVE' : 'INACTIVE'}
                    </span>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleToggleActive(entry)}
                        title={entry.isActive ? 'Deactivate' : 'Reactivate'}
                        aria-label={entry.isActive ? 'Deactivate entry' : 'Reactivate entry'}
                        className={`p-1.5 rounded-lg transition ${
                          entry.isActive
                            ? 'bg-amber-50 text-amber-600 hover:bg-amber-100'
                            : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                        }`}
                      >
                        {entry.isActive ? <Power className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        onClick={() => openEdit(entry)}
                        title="Edit"
                        aria-label="Edit entry"
                        className="p-1.5 rounded-lg bg-sky-50 text-sky-600 hover:bg-sky-100 transition"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(entry)}
                        title="Delete"
                        aria-label="Delete entry"
                        className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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
  );
}

