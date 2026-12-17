import { useMemo, useState, type FormEvent } from 'react';
import { assetUrl } from '../utils/asset';
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import ImageInput from '../components/ImageInput';
import Modal from '../components/Modal';
import { useConfirm } from '../context/ConfirmContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import {
  addCategory,
  deleteCategory,
  getCategories,
  getCategoryCount,
  getMachines,
  updateCategory,
} from '../services/machineService';
import type { Category } from '../types';

interface CategoryForm {
  name: string;
  description: string;
  image: string;
}

const EMPTY_FORM: CategoryForm = { name: '', description: '', image: '' };

export default function AdminCategories() {
  usePageTitle('Manage Categories');
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const [version, setVersion] = useState(0);
  const categories = useMemo(() => getCategories(), [version]);
  const machines = useMemo(() => getMachines(), [version]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState<CategoryForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (category: Category) => {
    setEditing(category);
    setForm({ name: category.name, description: category.description, image: category.image });
    setErrors({});
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditing(null);
    setErrors({});
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (form.name.trim().length < 3) next.name = 'Enter a category name (at least 3 characters).';
    if (form.description.trim().length < 15) next.description = 'Write a short description (at least 15 characters).';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setSaving(true);
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 350));
      if (editing) {
        const updated = updateCategory(editing.id, form);
        toast(`${updated.name} has been updated.`);
      } else {
        const created = addCategory(form);
        toast(`${created.name} has been added as a new category.`);
      }
      setModalOpen(false);
      setEditing(null);
      setVersion((value) => value + 1);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The category could not be saved.';
      setErrors({ form: message });
      toast(message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (category: Category) => {
    const ok = await confirm({
      title: `Delete the ${category.name} category?`,
      message:
        'Categories with machines cannot be deleted. Move or delete those machines first. This action cannot be undone.',
      confirmLabel: 'Delete Category',
      cancelLabel: 'Keep Category',
      tone: 'danger',
    });
    if (!ok) return;
    setBusyId(category.id);
    try {
      deleteCategory(category.id);
      toast(`${category.name} has been removed.`, 'info');
      setVersion((value) => value + 1);
    } catch (error) {
      toast(error instanceof Error ? error.message : 'The category could not be deleted.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Catalog</span>
          <h1>Category Management</h1>
          <p>Organise the fleet into clear equipment categories. Renaming a category also updates its machines.</p>
        </div>
        <div className="admin-page-head__actions">
          <button type="button" className="btn btn-brand" onClick={openAdd}>
            <Plus size={17} aria-hidden="true" /> Add Category
          </button>
        </div>
      </div>

      <div className="admin-card">
        {categories.length === 0 ? (
          <EmptyState
            icon={Tags}
            title="No categories yet"
            message="Add your first equipment category so machines can be grouped in the catalog."
            action={
              <button type="button" className="btn btn-brand" onClick={openAdd}>
                Add Category
              </button>
            }
          />
        ) : (
          <div className="table-responsive">
            <table className="table-custom admin-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Machines</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((category) => {
                  const count = getCategoryCount(category.name, machines);
                  return (
                    <tr key={category.id}>
                      <td>
                        <div className="admin-machine-cell">
                          <img src={assetUrl(category.image)} alt="" className="admin-category-thumb" />
                          <div>
                            <strong>{category.name}</strong>
                            <small>
                              {category.id} · /{category.slug}
                            </small>
                          </div>
                        </div>
                      </td>
                      <td className="admin-cell-wrap">{category.description}</td>
                      <td>
                        <strong>{count}</strong>
                        <small>{count === 1 ? 'machine' : 'machines'}</small>
                      </td>
                      <td className="text-end">
                        <div className="admin-row-actions">
                          <button type="button" className="btn btn-outline-ink btn-sm" onClick={() => openEdit(category)}>
                            <Pencil size={14} aria-hidden="true" /> Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-soft btn-sm"
                            onClick={() => handleDelete(category)}
                            disabled={busyId === category.id}
                          >
                            <Trash2 size={14} aria-hidden="true" /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? `Edit ${editing.name}` : 'Add a New Category'}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={closeModal} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="category-form" className="btn btn-brand" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Category'}
            </button>
          </>
        }
      >
        <form id="category-form" onSubmit={handleSave} noValidate>
          {errors.form ? (
            <div className="form-alert form-alert--error" role="alert">
              {errors.form}
            </div>
          ) : null}
          <div className="form-field">
            <label className="form-label" htmlFor="category-name">
              Category name <span className="req">*</span>
            </label>
            <input
              id="category-name"
              className={`form-control${errors.name ? ' is-invalid' : ''}`}
              placeholder="e.g. Pile Drivers"
              value={form.name}
              onChange={(event) => {
                setForm((prev) => ({ ...prev, name: event.target.value }));
                setErrors((prev) => ({ ...prev, name: '', form: '' }));
              }}
            />
            {errors.name ? <span className="field-error">{errors.name}</span> : null}
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="category-description">
              Description <span className="req">*</span>
            </label>
            <textarea
              id="category-description"
              rows={3}
              className={`form-control${errors.description ? ' is-invalid' : ''}`}
              placeholder="What kind of work is this equipment used for?"
              value={form.description}
              onChange={(event) => {
                setForm((prev) => ({ ...prev, description: event.target.value }));
                setErrors((prev) => ({ ...prev, description: '', form: '' }));
              }}
            />
            {errors.description ? <span className="field-error">{errors.description}</span> : null}
          </div>
          <ImageInput
            label="Category image"
            value={form.image}
            onChange={(value) => setForm((prev) => ({ ...prev, image: value }))}
            helper="Optional. If left empty, the service yard photo is used. JPG, PNG or WebP, up to 5 MB."
          />
        </form>
      </Modal>
    </div>
  );
}
