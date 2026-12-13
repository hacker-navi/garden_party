import { useCallback, useEffect, useState } from 'react';
import { Award, Edit3, FolderPlus, Trash2, Users, Vote } from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/client';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

export function ManageCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [displayOrder, setDisplayOrder] = useState(0);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/categories');
      setCategories(data.categories || []);
      setError('');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openCreateModal = () => {
    setEditingCategory(null);
    setTitle('');
    setDescription('');
    setDisplayOrder(categories.length + 1);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (cat) => {
    setEditingCategory(cat);
    setTitle(cat.title);
    setDescription(cat.description || '');
    setDisplayOrder(cat.displayOrder ?? 0);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      if (editingCategory) {
        await api.put(`/admin/categories/${editingCategory._id}`, {
          title,
          description,
          displayOrder: Number(displayOrder) || 0,
        });
      } else {
        await api.post('/admin/categories', {
          title,
          description,
          displayOrder: Number(displayOrder) || 0,
        });
      }
      setModalOpen(false);
      await loadCategories();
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
      await api.delete(`/admin/categories/${deleteTarget._id}`);
      setDeleteTarget(null);
      await loadCategories();
    } catch (err) {
      setError(getApiErrorMessage(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading award categories..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
            Awards Setup
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold gold-gradient-text sm:text-4xl">
            Manage Award Categories
          </h1>
        </div>
        <button type="button" onClick={openCreateModal} className="gold-btn self-start">
          <FolderPlus className="h-4 w-4" />
          Add Award Category
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {categories.length === 0 ? (
        <div className="gala-card p-12 text-center">
          <Award className="mx-auto h-12 w-12 text-gold-500/50" />
          <h2 className="mt-4 font-display text-2xl font-bold text-slate-200">
            No Award Categories Created
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Create your first award title (for example, Best Student or Best Performer).
          </p>
          <button type="button" onClick={openCreateModal} className="gold-btn mt-6">
            <FolderPlus className="h-4 w-4" />
            Create First Category
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {categories.map((cat) => (
            <div key={cat._id} className="gala-card flex flex-col justify-between p-6">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-gold-500/30 bg-gold-500/10">
                    <Award className="h-5 w-5 text-gold-400" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(cat)}
                      className="rounded-lg border border-slate-800 p-2 text-slate-400 transition hover:border-gold-400/40 hover:text-gold-200"
                      title="Edit category"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(cat)}
                      className="rounded-lg border border-slate-800 p-2 text-slate-400 transition hover:border-red-500/40 hover:text-red-300"
                      title="Delete category"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <h2 className="mt-4 font-display text-2xl font-bold text-slate-100">{cat.title}</h2>
                <p className="mt-2 text-sm text-slate-400">
                  {cat.description || 'No description provided.'}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-slate-800/80 pt-4 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-gold-400" />
                  {cat.nomineeCount} nominees
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Vote className="h-3.5 w-3.5 text-gold-400" />
                  {cat.voteCount} votes
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCategory ? 'Edit Award Category' : 'Create Award Category'}
        subtitle="Define the award title and an optional description shown to voters."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-200">
              {formError}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Award Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Most Stylish Person"
              maxLength={100}
              className="gala-input"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Description (Optional)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what makes a nominee stand out for this award..."
              maxLength={500}
              className="gala-input"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Display Order
            </label>
            <input
              type="number"
              value={displayOrder}
              onChange={(e) => setDisplayOrder(e.target.value)}
              className="gala-input"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <button type="button" onClick={() => setModalOpen(false)} className="gold-outline-btn">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="gold-btn">
              {saving ? 'Saving...' : editingCategory ? 'Save Changes' : 'Create Category'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Award Category"
        message={`Deleting "${deleteTarget?.title}" will permanently remove this category along with its ${deleteTarget?.nomineeCount ?? 0} nominees and ${deleteTarget?.voteCount ?? 0} votes.`}
        confirmLabel="Delete Category"
      />
    </div>
  );
}
