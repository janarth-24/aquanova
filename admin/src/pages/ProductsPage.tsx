import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type { Category, Product } from '@shared/types';
import {
  bulkImportProductsFromCsv,
  createProduct,
  deleteProduct,
  fetchAllCategories,
  fetchAllProducts,
  formatINR,
  linkSequentialProductImages,
  updateProductFields,
} from '../services/adminService';
import {
  isCloudinaryConfigured,
  uploadImageToCloudinary,
} from '../services/cloudinaryService';

export function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [retailPrice, setRetailPrice] = useState('14999');
  const [wholesalePrice, setWholesalePrice] = useState('11999');
  const [minBulkQuantity, setMinBulkQuantity] = useState('5');
  const [stock, setStock] = useState('25');
  const [imageUrl, setImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [importingCsv, setImportingCsv] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRetail, setEditRetail] = useState('');
  const [editWholesale, setEditWholesale] = useState('');
  const [editStock, setEditStock] = useState('');

  const handleCsvFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setImportMessage(null);
    setCsvText('');
    setImportingCsv(true);
    try {
      const content = await file.text();
      const res = await bulkImportProductsFromCsv(content);
      setImportMessage(
        `Imported ${res.productsAdded} products, created ${res.categoriesCreated} categories (${res.duplicatesSkipped} duplicates skipped)!`
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CSV import failed.');
    } finally {
      setImportingCsv(false);
    }
  };

  const handleCsvPasteImport = async () => {
    setError(null);
    setImportMessage(null);
    setImportingCsv(true);
    try {
      const res = await bulkImportProductsFromCsv(csvText);
      setCsvText('');
      setImportMessage(
        `Imported ${res.productsAdded} products, created ${res.categoriesCreated} categories (${res.duplicatesSkipped} duplicates skipped)!`
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CSV import failed.');
    } finally {
      setImportingCsv(false);
    }
  };

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadingImage(true);
    try {
      const uploadedUrl = await uploadImageToCloudinary(file);
      setImageUrl(uploadedUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingImage(false);
    }
  };

  const load = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const [prods, cats] = await Promise.all([fetchAllProducts(), fetchAllCategories()]);
      setProducts(prods);
      setCategories(cats);
      if (!categoryId && cats[0]) {
        setCategoryId(cats[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load products.');
    } finally {
      setLoading(false);
    }
  }, [categoryId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await createProduct({
        name,
        categoryId,
        description,
        retailPrice: Number(retailPrice),
        wholesalePrice: Number(wholesalePrice),
        minBulkQuantity: Number(minBulkQuantity),
        stock: Number(stock),
        imageUrl,
      });
      setName('');
      setDescription('');
      setImageUrl('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-head">
        <h2>Product & Wholesale Pricing Management</h2>
        <p className="subtitle">Manage purifiers, stock levels, and retail/dealer prices</p>
      </div>

      {error && <div className="error-box">{error}</div>}
      {importMessage && <div className="status-pill">{importMessage}</div>}

      <div className="panel-card form-grid">
        <h3>Bulk Import 50+ Products (CSV)</h3>
        <p className="subtitle">
          Upload a <code>.csv</code> file or paste CSV rows (automatically creates missing categories).
        </p>
        <label className="field">
          <span>Choose CSV File</span>
          <input
            type="file"
            accept=".csv,text/csv"
            disabled={importingCsv}
            onChange={(e) => void handleCsvFileChange(e)}
          />
        </label>
        <label className="field">
          <span>Or Paste CSV Content</span>
          <textarea
            rows={4}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="name,categoryId,description,retailPrice,wholesalePrice,minBulkQuantity,stock,imageUrl"
            style={{
              padding: '0.6rem 0.75rem',
              border: '1px solid #cbd5e1',
              borderRadius: 8,
              fontFamily: 'monospace',
              fontSize: '0.82rem',
            }}
          />
        </label>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="primary-btn"
            disabled={importingCsv || !csvText.trim()}
            onClick={() => void handleCsvPasteImport()}
          >
            {importingCsv ? 'Importing...' : 'Import Pasted CSV'}
          </button>
          <button
            type="button"
            className="secondary-btn"
            disabled={importingCsv}
            onClick={() => {
              setError(null);
              setImportMessage(null);
              setImportingCsv(true);
              void linkSequentialProductImages()
                .then(async (count) => {
                  setImportMessage(`Linked local images to ${count} products!`);
                  await load();
                })
                .catch((err) => setError(err instanceof Error ? err.message : 'Failed to link images.'))
                .finally(() => setImportingCsv(false));
            }}
          >
            Link Local Images (WP001–WP050)
          </button>
        </div>
      </div>

      <form className="panel-card form-grid" onSubmit={handleCreate}>
        <h3>Add Water Purifier</h3>
        <div className="form-row">
          <label className="field">
            <span>Product Name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Califnco AquaPure RO+UV 12L"
              required
            />
          </label>
          <label className="field">
            <span>Category</span>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              required
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="field">
          <span>Description</span>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="8-stage RO + UV + Alkaline purification with 12L tank"
            required
          />
        </label>

        <div className="form-row">
          <label className="field">
            <span>Retail Price (₹)</span>
            <input
              type="number"
              min="0"
              value={retailPrice}
              onChange={(e) => setRetailPrice(e.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>Wholesale Price (₹)</span>
            <input
              type="number"
              min="0"
              value={wholesalePrice}
              onChange={(e) => setWholesalePrice(e.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>Min Bulk Qty</span>
            <input
              type="number"
              min="1"
              value={minBulkQuantity}
              onChange={(e) => setMinBulkQuantity(e.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>Stock</span>
            <input
              type="number"
              min="0"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              required
            />
          </label>
        </div>

        <div className="form-row">
          <label className="field">
            <span>Upload Product Image (Cloudinary)</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => void handleImageFileChange(e)}
              disabled={uploadingImage}
            />
            {!isCloudinaryConfigured && (
              <span className="subtitle">
                Add Cloudinary keys to <code>admin/.env</code> for file upload, or paste a URL below.
              </span>
            )}
          </label>

          <label className="field">
            <span>Image URL (Cloudinary / HTTPS)</span>
            <input
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://res.cloudinary.com/..."
            />
          </label>
        </div>

        {imageUrl && (
          <img
            src={imageUrl}
            alt="Product preview"
            style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 10, border: '1px solid #e2e8f0' }}
          />
        )}

        <button type="submit" className="primary-btn" disabled={saving || uploadingImage}>
          {uploadingImage ? 'Uploading image...' : saving ? 'Adding...' : 'Add Product'}
        </button>
      </form>

      <div className="panel-card">
        <h3>Product Catalog ({products.length})</h3>
        {loading ? (
          <p className="subtitle">Loading products...</p>
        ) : products.length === 0 ? (
          <p className="subtitle">No products yet. Create a category first, then add a purifier.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Retail</th>
                <th>Wholesale</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const isEditing = editingId === p.id;
                return (
                  <tr key={p.id}>
                    <td><strong>{p.name}</strong></td>
                    <td>
                      {isEditing ? (
                        <input
                          type="number"
                          style={{ width: 90 }}
                          value={editRetail}
                          onChange={(e) => setEditRetail(e.target.value)}
                        />
                      ) : (
                        formatINR(p.retailPrice)
                      )}
                    </td>
                    <td>
                      {isEditing ? (
                        <input
                          type="number"
                          style={{ width: 90 }}
                          value={editWholesale}
                          onChange={(e) => setEditWholesale(e.target.value)}
                        />
                      ) : (
                        `${formatINR(p.wholesalePrice)} (Min ${p.minBulkQuantity})`
                      )}
                    </td>
                    <td>
                      {isEditing ? (
                        <input
                          type="number"
                          style={{ width: 70 }}
                          value={editStock}
                          onChange={(e) => setEditStock(e.target.value)}
                        />
                      ) : (
                        p.stock
                      )}
                    </td>
                    <td>
                      <span className={p.isActive ? 'pill-green' : 'pill-gray'}>
                        {p.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            className="primary-btn"
                            onClick={() =>
                              void updateProductFields(p.id, {
                                retailPrice: Number(editRetail) || 0,
                                wholesalePrice: Number(editWholesale) || 0,
                                stock: Number(editStock) || 0,
                              }).then(() => {
                                setEditingId(null);
                                return load();
                              })
                            }
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            className="secondary-btn"
                            onClick={() => setEditingId(null)}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="secondary-btn"
                            onClick={() => {
                              setEditingId(p.id);
                              setEditRetail(String(p.retailPrice));
                              setEditWholesale(String(p.wholesalePrice));
                              setEditStock(String(p.stock));
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="secondary-btn"
                            onClick={() =>
                              void updateProductFields(p.id, { isActive: !p.isActive }).then(() => load())
                            }
                          >
                            {p.isActive ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            type="button"
                            className="secondary-btn"
                            onClick={() => void deleteProduct(p.id).then(() => load())}
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
