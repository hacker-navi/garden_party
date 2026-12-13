import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  Power,
  Search,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/client';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

export function ManageVotersPage() {
  const [voters, setVoters] = useState([]);
  const [totalCategories, setTotalCategories] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState('');

  // Add / Batch Add Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addMode, setAddMode] = useState('single'); // 'single' | 'batch'
  const [singleName, setSingleName] = useState('');
  const [singleCode, setSingleCode] = useState('');
  const [batchText, setBatchText] = useState('');
  const [savingAdd, setSavingAdd] = useState(false);
  const [addError, setAddError] = useState('');

  // Edit Modal
  const [editTarget, setEditTarget] = useState(null);
  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editActive, setEditActive] = useState(true);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  // Bulk Upload Modal
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [sheetFile, setSheetFile] = useState(null);
  const [uploadingBulk, setUploadingBulk] = useState(false);
  const [bulkError, setBulkError] = useState('');

  // Delete Confirm
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadVoters = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/voters');
      setVoters(data.voters || []);
      setTotalCategories(data.totalCategories || 0);
      setError('');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVoters();
  }, [loadVoters]);

  const filteredVoters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return voters.filter((v) => {
      if (statusFilter === 'active' && !v.isActive) return false;
      if (statusFilter === 'inactive' && v.isActive) return false;
      if (!q) return true;
      return (
        v.name.toLowerCase().includes(q) ||
        (v.voterCode || '').toLowerCase().includes(q)
      );
    });
  }, [voters, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const active = voters.filter((v) => v.isActive).length;
    const participated = voters.filter((v) => v.votesCast > 0).length;
    return { total: voters.length, active, participated };
  }, [voters]);

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setAddError('');
    setSavingAdd(true);

    try {
      if (addMode === 'single') {
        const res = await api.post('/admin/voters', {
          name: singleName.trim(),
          voterCode: singleCode.trim() || undefined,
        });
        setBanner(
          `Added eligible voter "${res.data.voters[0].name}" (Code: ${res.data.voters[0].voterCode}).`
        );
      } else {
        const lines = batchText
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        if (lines.length === 0) {
          setAddError('Enter at least one voter name.');
          setSavingAdd(false);
          return;
        }
        const entries = lines.map((line) => {
          const [namePart, codePart] = line.split(',').map((s) => s.trim());
          return { name: namePart, voterCode: codePart || undefined };
        });
        const res = await api.post('/admin/voters', { entries });
        setBanner(
          `Added ${res.data.createdCount} eligible voter(s)${
            res.data.errors?.length ? ` (${res.data.errors.length} skipped)` : ''
          }.`
        );
      }
      setAddModalOpen(false);
      setSingleName('');
      setSingleCode('');
      setBatchText('');
      await loadVoters();
    } catch (err) {
      setAddError(getApiErrorMessage(err));
    } finally {
      setSavingAdd(false);
    }
  };

  const openEditModal = (v) => {
    setEditTarget(v);
    setEditName(v.name);
    setEditCode(v.voterCode);
    setEditActive(Boolean(v.isActive));
    setEditError('');
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    setEditError('');
    setSavingEdit(true);
    try {
      await api.put(`/admin/voters/${editTarget._id}`, {
        name: editName.trim(),
        voterCode: editCode.trim(),
        isActive: editActive,
      });
      setEditTarget(null);
      setBanner(`Updated voter "${editName.trim()}".`);
      await loadVoters();
    } catch (err) {
      setEditError(getApiErrorMessage(err));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleActive = async (v) => {
    try {
      await api.put(`/admin/voters/${v._id}`, { isActive: !v.isActive });
      await loadVoters();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleBulkUpload = async (e) => {
    e.preventDefault();
    if (!sheetFile) {
      setBulkError('Please select a CSV or Excel file.');
      return;
    }
    setBulkError('');
    setUploadingBulk(true);
    try {
      const formData = new FormData();
      formData.append('file', sheetFile);
      const { data } = await api.post('/admin/voters/bulk', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setBulkModalOpen(false);
      setSheetFile(null);
      setBanner(
        `Bulk import complete: ${data.addedCount} voter(s) added${
          data.skippedCount ? `, ${data.skippedCount} skipped` : ''
        }.`
      );
      await loadVoters();
    } catch (err) {
      setBulkError(getApiErrorMessage(err));
    } finally {
      setUploadingBulk(false);
    }
  };

  const downloadSampleCsv = () => {
    const csv = 'Name,Voting Code,Status\nNaveen Kumar,GP-2001,active\nAnanya Rao,GP-2002,active\nVikram Patel,,active\n';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'eligible-voters-sample.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/voters/${deleteTarget._id}`);
      setBanner(`Removed voter "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await loadVoters();
    } catch (err) {
      setError(getApiErrorMessage(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading eligible voters..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
            Access Control
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold gold-gradient-text sm:text-4xl">
            Manage Eligible Voters
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Only active voters registered here can enter the voting portal and cast ballots.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setBulkError('');
              setSheetFile(null);
              setBulkModalOpen(true);
            }}
            className="gold-outline-btn"
          >
            <Upload className="h-4 w-4" />
            Bulk Upload CSV / Excel
          </button>
          <button
            type="button"
            onClick={() => {
              setAddError('');
              setAddModalOpen(true);
            }}
            className="gold-btn"
          >
            <UserPlus className="h-4 w-4" />
            Add Eligible Voters
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="gala-card flex items-center justify-between p-4">
          <div>
            <p className="text-xs text-slate-400">Registered Voters</p>
            <p className="mt-1 font-display text-3xl font-bold text-slate-100">{stats.total}</p>
          </div>
          <Users className="h-6 w-6 text-gold-400" />
        </div>
        <div className="gala-card flex items-center justify-between p-4">
          <div>
            <p className="text-xs text-slate-400">Active Eligibility</p>
            <p className="mt-1 font-display text-3xl font-bold text-emerald-300">{stats.active}</p>
          </div>
          <UserCheck className="h-6 w-6 text-emerald-400" />
        </div>
        <div className="gala-card flex items-center justify-between p-4">
          <div>
            <p className="text-xs text-slate-400">Participated in Voting</p>
            <p className="mt-1 font-display text-3xl font-bold text-gold-300">
              {stats.participated}
            </p>
          </div>
          <CheckCircle2 className="h-6 w-6 text-gold-400" />
        </div>
      </div>

      {banner && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          <span>{banner}</span>
          <button type="button" onClick={() => setBanner('')} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Search & Status Filter */}
      <div className="gala-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by voter name or voting code (e.g., GP-1001)..."
            className="gala-input pl-10"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="gala-input sm:w-48"
        >
          <option value="all">All Voters</option>
          <option value="active">Active Only</option>
          <option value="inactive">Inactive Only</option>
        </select>
      </div>

      {/* Voters Table */}
      <div className="gala-card overflow-hidden">
        {filteredVoters.length === 0 ? (
          <div className="p-12 text-center">
            <UserCheck className="mx-auto h-12 w-12 text-gold-500/50" />
            <h2 className="mt-4 font-display text-2xl font-bold text-slate-200">
              No Eligible Voters Found
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              {voters.length === 0
                ? 'Add voters manually or upload a CSV/Excel list to enable voting.'
                : 'No voters match your current search or filter.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 bg-obsidian-950/80 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Voter Name</th>
                  <th className="px-5 py-3.5">Unique Voting Code</th>
                  <th className="px-5 py-3.5">Eligibility</th>
                  <th className="px-5 py-3.5">Voting Participation</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredVoters.map((v) => (
                  <tr key={v._id} className="transition hover:bg-obsidian-850/50">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-100">{v.name}</span>
                        {v.hasDuplicateName && (
                          <span
                            title="Multiple voters share this name; distinguished by unique voting code"
                            className="rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-300"
                          >
                            Shared Name
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded-lg border border-gold-500/25 bg-gold-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-gold-200">
                        {v.voterCode}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {v.isActive ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/35 bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-300">
                          <XCircle className="h-3.5 w-3.5" />
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {v.votesCast > 0 ? (
                        <div>
                          <span className="text-xs font-semibold text-gold-300">
                            {v.votesCast} / {totalCategories} categories voted
                          </span>
                          <p className="mt-0.5 max-w-xs truncate text-[11px] text-slate-500">
                            {(v.votedCategories || []).map((c) => c.categoryTitle).join(', ')}
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500">Not voted yet</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(v)}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                            v.isActive
                              ? 'border-amber-500/30 text-amber-300 hover:bg-amber-500/10'
                              : 'border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10'
                          }`}
                          title={v.isActive ? 'Deactivate voter' : 'Activate voter'}
                        >
                          <Power className="inline h-3.5 w-3.5 mr-1" />
                          {v.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(v)}
                          className="rounded-lg border border-slate-700 p-1.5 text-slate-300 transition hover:border-gold-400/40 hover:text-gold-200"
                          title="Edit voter"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(v)}
                          className="rounded-lg border border-slate-700 p-1.5 text-slate-400 transition hover:border-red-500/40 hover:text-red-300"
                          title="Remove voter"
                        >
                          <Trash2 className="h-4 w-4" />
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

      {/* Add Voters Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Eligible Voters"
        subtitle="Add an individual voter or paste multiple names at once."
      >
        <div className="mb-4 inline-flex rounded-xl border border-slate-800 bg-obsidian-950 p-1">
          <button
            type="button"
            onClick={() => setAddMode('single')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
              addMode === 'single' ? 'bg-gold-500 text-obsidian-950' : 'text-slate-400'
            }`}
          >
            Single Voter
          </button>
          <button
            type="button"
            onClick={() => setAddMode('batch')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
              addMode === 'batch' ? 'bg-gold-500 text-obsidian-950' : 'text-slate-400'
            }`}
          >
            Multiple Voters
          </button>
        </div>

        <form onSubmit={handleAddSubmit} className="space-y-4">
          {addError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-200">
              {addError}
            </div>
          )}

          {addMode === 'single' ? (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={singleName}
                  onChange={(e) => setSingleName(e.target.value)}
                  placeholder="e.g., Naveen Kumar"
                  maxLength={80}
                  className="gala-input"
                  required
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Unique Voting Code (Optional — auto-generated if blank)
                </label>
                <input
                  type="text"
                  value={singleCode}
                  onChange={(e) => setSingleCode(e.target.value.toUpperCase())}
                  placeholder="e.g., GP-2045"
                  maxLength={24}
                  className="gala-input font-mono uppercase"
                />
              </div>
            </>
          ) : (
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Enter One Name Per Line (Optional: Name, VotingCode)
              </label>
              <textarea
                rows={6}
                value={batchText}
                onChange={(e) => setBatchText(e.target.value)}
                placeholder={'Naveen Kumar\nAnanya Rao, GP-3002\nRohan Verma'}
                className="gala-input font-mono text-xs"
                required
              />
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setAddModalOpen(false)} className="gold-outline-btn">
              Cancel
            </button>
            <button type="submit" disabled={savingAdd} className="gold-btn">
              {savingAdd ? 'Adding...' : 'Register Voters'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Voter Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit Eligible Voter"
        subtitle="Update voter name, unique voting code, or eligibility status."
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          {editError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-200">
              {editError}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Voter Name *
            </label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              maxLength={80}
              className="gala-input"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Unique Voting Code *
            </label>
            <input
              type="text"
              value={editCode}
              onChange={(e) => setEditCode(e.target.value.toUpperCase())}
              maxLength={24}
              className="gala-input font-mono uppercase"
              required
            />
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-obsidian-950/70 px-4 py-3">
            <span className="text-sm font-medium text-slate-200">Voting Eligibility Active</span>
            <input
              type="checkbox"
              checked={editActive}
              onChange={(e) => setEditActive(e.target.checked)}
              className="h-4 w-4 accent-amber-400"
            />
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setEditTarget(null)} className="gold-outline-btn">
              Cancel
            </button>
            <button type="submit" disabled={savingEdit} className="gold-btn">
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Bulk CSV / Excel Upload Modal */}
      <Modal
        open={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
        title="Bulk Upload Eligible Voters"
        subtitle="Upload a CSV or Excel (.xlsx / .xls) spreadsheet containing voter names and optional voting codes."
      >
        <form onSubmit={handleBulkUpload} className="space-y-4">
          {bulkError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-200">
              {bulkError}
            </div>
          )}

          <div className="rounded-xl border border-slate-800 bg-obsidian-950/70 p-4 text-xs text-slate-400 space-y-2">
            <p>
              Supported columns: <strong className="text-slate-200">Name</strong> (required),{' '}
              <strong className="text-slate-200">Voting Code</strong> (optional),{' '}
              <strong className="text-slate-200">Status</strong> (optional: active/inactive).
            </p>
            <button
              type="button"
              onClick={downloadSampleCsv}
              className="inline-flex items-center gap-1.5 font-semibold text-gold-300 hover:underline"
            >
              <Download className="h-3.5 w-3.5" />
              Download Sample CSV Template
            </button>
          </div>

          <label className="flex cursor-pointer items-center gap-4 rounded-xl border border-dashed border-gold-500/35 bg-obsidian-950/70 p-5 transition hover:border-gold-400">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gold-500/10 text-gold-400">
              <FileSpreadsheet className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-200">
                {sheetFile ? sheetFile.name : 'Choose a .csv, .xlsx, or .xls file'}
              </p>
              <p className="text-xs text-slate-500">Maximum file size: 5 MB</p>
            </div>
            <input
              type="file"
              accept=".csv,.xlsx,.xls,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={(e) => setSheetFile(e.target.files?.[0] || null)}
              className="sr-only"
            />
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setBulkModalOpen(false)} className="gold-outline-btn">
              Cancel
            </button>
            <button type="submit" disabled={uploadingBulk} className="gold-btn">
              {uploadingBulk ? 'Importing...' : 'Import Voters'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Remove Eligible Voter"
        message={`Removing "${deleteTarget?.name}" (${deleteTarget?.voterCode}) will revoke their portal access and delete their ${deleteTarget?.votesCast ?? 0} cast vote(s).`}
        confirmLabel="Remove Voter"
      />
    </div>
  );
}
