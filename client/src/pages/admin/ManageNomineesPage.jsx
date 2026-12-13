import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  Edit3,
  Globe,
  ImagePlus,
  Search,
  Square,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/client';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

export function ManageNomineesPage() {
  const [nominees, setNominees] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingNominee, setEditingNominee] = useState(null);
  const [fullName, setFullName] = useState('');
  const [isGlobal, setIsGlobal] = useState(false);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState([]);
  const [description, setDescription] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [nomRes, catRes] = await Promise.all([
        api.get('/admin/nominees'),
        api.get('/admin/categories'),
      ]);
      setNominees(nomRes.data.nominees || []);
      setCategories(catRes.data.categories || []);
      setError('');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredNominees = useMemo(() => {
    return nominees.filter((n) => {
      const catIds = (n.categories || []).map((c) => String(c?._id || c));
      const matchesCat =
        !selectedCategoryFilter || n.isGlobal || catIds.includes(selectedCategoryFilter);
      const matchesQuery =
        !searchQuery.trim() ||
        n.fullName.toLowerCase().includes(searchQuery.trim().toLowerCase());
      return matchesCat && matchesQuery;
    });
  }, [nominees, selectedCategoryFilter, searchQuery]);

  const openCreateModal = () => {
    setEditingNominee(null);
    setFullName('');
    setIsGlobal(false);
    setSelectedCategoryIds(categories[0]?._id ? [categories[0]._id] : []);
    setDescription('');
    setPhotoFile(null);
    setPhotoPreview('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (nom) => {
    setEditingNominee(nom);
    setFullName(nom.fullName);
    setIsGlobal(Boolean(nom.isGlobal));
    setSelectedCategoryIds((nom.categories || []).map((c) => String(c?._id || c)));
    setDescription(nom.description || '');
    setPhotoFile(null);
    setPhotoPreview(nom.photoUrl || '');
    setFormError('');
    setModalOpen(true);
  };

  const toggleCategorySelection = (catId) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!editingNominee && !photoFile) {
      setFormError('Please upload a nominee profile photograph.');
      return;
    }

    if (!isGlobal && selectedCategoryIds.length === 0) {
      setFormError(
        'Please select at least one award category or enable "Add to All Award Categories".'
      );
      return;
    }

    const formData = new FormData();
    formData.append('fullName', fullName.trim());
    formData.append('isGlobal', String(isGlobal));
    formData.append('categoryIds', JSON.stringify(isGlobal ? [] : selectedCategoryIds));
    formData.append('description', description.trim());
    if (photoFile) {
      formData.append('photo', photoFile);
    }

    setSaving(true);
    try {
      if (editingNominee) {
        await api.put(`/admin/nominees/${editingNominee._id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await api.post('/admin/nominees', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/nominees/${deleteTarget._id}`);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setError(getApiErrorMessage(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading nominees..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
            Participants
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold gold-gradient-text sm:text-4xl">
            Manage Nominees
          </h1>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="gold-btn self-start"
        >
          <UserPlus className="h-4 w-4" />
          Add Nominee
        </button>
      </div>

      {categories.length === 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          No award categories created yet. You can still add a Global Nominee, who will
          automatically appear in every category you create later.
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="gala-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search nominees by name..."
            className="gala-input pl-10"
          />
        </div>

        <select
          value={selectedCategoryFilter}
          onChange={(e) => setSelectedCategoryFilter(e.target.value)}
          className="gala-input sm:w-64"
        >
          <option value="">All Award Categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat._id}>
              {cat.title}
            </option>
          ))}
        </select>
      </div>

      {filteredNominees.length === 0 ? (
        <div className="gala-card p-12 text-center">
          <Users className="mx-auto h-12 w-12 text-gold-500/50" />
          <h2 className="mt-4 font-display text-2xl font-bold text-slate-200">
            No Nominees Found
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            {nominees.length === 0
              ? 'Add nominees and assign them to one, multiple, or all award categories.'
              : 'Try adjusting your category filter or search term.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredNominees.map((nom) => {
            const assignedCats = nom.categories || [];

            return (
              <div key={nom._id} className="gala-card overflow-hidden flex flex-col">
                <div className="relative aspect-[4/3.6] bg-obsidian-950">
                  <img
                    src={nom.photoUrl}
                    alt={nom.fullName}
                    className="h-full w-full object-cover"
                  />
                  {nom.isGlobal ? (
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-gold-400/60 bg-obsidian-950/90 px-3 py-1 text-[11px] font-semibold text-gold-200 backdrop-blur">
                      <Globe className="h-3 w-3 text-gold-400" />
                      All Categories (Global)
                    </span>
                  ) : (
                    <span className="absolute left-3 top-3 rounded-full border border-gold-400/40 bg-obsidian-950/90 px-3 py-1 text-[11px] font-semibold text-gold-200 backdrop-blur">
                      {assignedCats.length}{' '}
                      {assignedCats.length === 1 ? 'Category' : 'Categories'}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-slate-100">
                      {nom.fullName}
                    </h2>
                    <p className="mt-1.5 line-clamp-2 text-sm text-slate-400">
                      {nom.description || 'No description provided.'}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {nom.isGlobal ? (
                        <span className="rounded-lg border border-gold-500/30 bg-gold-500/10 px-2.5 py-0.5 text-[11px] text-gold-200">
                          Included in every award category
                        </span>
                      ) : assignedCats.length > 0 ? (
                        assignedCats.map((cat) => (
                          <span
                            key={cat._id || cat}
                            className="rounded-lg border border-slate-700 bg-obsidian-950 px-2.5 py-0.5 text-[11px] text-slate-300"
                          >
                            {cat.title || 'Category'}
                          </span>
                        ))
                      ) : (
                        <span className="text-[11px] text-amber-300">No categories assigned</span>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-4">
                    <span className="text-xs font-semibold text-gold-300">
                      {nom.voteCount ?? 0} total {nom.voteCount === 1 ? 'vote' : 'votes'}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(nom)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-gold-400/40 hover:text-gold-200"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(nom)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-400 transition hover:border-red-500/40 hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingNominee ? 'Edit Nominee Profile' : 'Add New Nominee'}
        subtitle="Create one profile & photograph and assign it to all categories or specific categories."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-5">
          {formError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-200">
              {formError}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Full Name *
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Naveen"
              maxLength={120}
              className="gala-input"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Profile Photograph {editingNominee ? '(Optional to replace)' : '*'}
            </label>
            <label className="flex cursor-pointer items-center gap-4 rounded-xl border border-dashed border-gold-500/35 bg-obsidian-950/70 p-4 transition hover:border-gold-400">
              {photoPreview ? (
                <img
                  src={photoPreview}
                  alt="Preview"
                  className="h-16 w-16 rounded-xl object-cover border border-gold-500/30"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-gold-500/10 text-gold-400">
                  <ImagePlus className="h-6 w-6" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-200">
                  {photoFile ? photoFile.name : 'Choose a portrait image'}
                </p>
                <p className="text-xs text-slate-500">JPG, PNG, WEBP, or GIF up to 5 MB</p>
              </div>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          {/* Category Assignment Mode */}
          <div className="rounded-2xl border border-gold-500/20 bg-obsidian-950/70 p-4 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gold-300">
                  Category Assignment
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Assign to every category automatically or pick specific categories.
                </p>
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-gold-400/30 bg-gold-500/10 px-4 py-3 transition hover:border-gold-400/60">
              <div className="flex items-center gap-3">
                <Globe className="h-5 w-5 text-gold-400 shrink-0" />
                <div>
                  <span className="block text-sm font-semibold text-gold-100">
                    Add to All Award Categories
                  </span>
                  <span className="block text-xs text-slate-400">
                    Automatically includes {fullName.trim() || 'this nominee'} in all current &
                    future categories.
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={isGlobal}
                onChange={(e) => setIsGlobal(e.target.checked)}
                className="h-5 w-5 accent-amber-400 cursor-pointer"
              />
            </label>

            {!isGlobal && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-300">
                    Select Award Categories ({selectedCategoryIds.length} selected)
                  </span>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedCategoryIds(categories.map((c) => c._id))}
                      className="text-gold-300 hover:underline"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedCategoryIds([])}
                      className="text-slate-400 hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {categories.length === 0 ? (
                  <p className="text-xs text-amber-300">
                    No categories exist yet. Enable "Add to All Award Categories" or create a
                    category first.
                  </p>
                ) : (
                  <div className="grid max-h-48 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                    {categories.map((cat) => {
                      const checked = selectedCategoryIds.includes(cat._id);
                      return (
                        <button
                          key={cat._id}
                          type="button"
                          onClick={() => toggleCategorySelection(cat._id)}
                          className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                            checked
                              ? 'border-gold-400/50 bg-gold-500/15 text-gold-100'
                              : 'border-slate-800 bg-obsidian-900 text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          {checked ? (
                            <CheckSquare className="h-4 w-4 shrink-0 text-gold-400" />
                          ) : (
                            <Square className="h-4 w-4 shrink-0 text-slate-600" />
                          )}
                          <span className="truncate">{cat.title}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Description (Optional)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short bio, highlights, or nomination reason..."
              maxLength={600}
              className="gala-input"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="gold-outline-btn">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="gold-btn">
              {saving ? 'Saving...' : editingNominee ? 'Save Changes' : 'Add Nominee'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Remove Nominee"
        message={`Remove "${deleteTarget?.fullName}"? Their ${deleteTarget?.voteCount ?? 0} recorded votes will also be deleted.`}
        confirmLabel="Remove Nominee"
      />
    </div>
  );
}
