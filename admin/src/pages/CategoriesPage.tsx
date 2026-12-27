import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Category } from '@shared/types';
import {
  createCategory,
  fetchAllCategories,
  toggleCategoryActive,
} from '../services/adminService';

export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      setCategories(await fetchAllCategories());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load categories.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await createCategory({ name, description });
      setName('');
      setDescription('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create category.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (cat: Category) => {
    try {
      await toggleCategoryActive(cat.id, !cat.isActive);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update category.');
    }
  };

  return (
    <div className="page-stack">
      <div className="page-head">
        <h2>Category Management</h2>
        <p className="subtitle">Organize RO, UV, Alkaline, and Commercial purifiers</p>
      </div>

      {error && <div className="error-box">{error}</div>}

      <form className="panel-card form-grid" onSubmit={handleCreate}>
        <h3>Add Category</h3>
        <div className="form-row">
          <label className="field">
            <span>Category Name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., RO + UV Purifiers"
              required
            />
          </label>
          <label className="field">
            <span>Description</span>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description"
            />
          </label>
        </div>
        <button type="submit" className="primary-btn" disabled={saving}>
          {saving ? 'Saving...' : 'Create Category'}
        </button>
      </form>

      <div className="panel-card">
        <h3>All Categories ({categories.length})</h3>
        {loading ? (
          <p className="subtitle">Loading categories...</p>
        ) : categories.length === 0 ? (
          <p className="subtitle">No categories yet. Add your first category above.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Slug</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat.id}>
                  <td><strong>{cat.name}</strong></td>
                  <td><code>{cat.slug}</code></td>
                  <td>
                    <span className={cat.isActive ? 'pill-green' : 'pill-gray'}>
                      {cat.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => void handleToggle(cat)}
                    >
                      {cat.isActive ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
