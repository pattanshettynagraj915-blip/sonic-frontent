import React, { useState, useEffect } from 'react';
import { Edit2, Trash2, RefreshCw } from 'lucide-react';
import './AdminCategoriesManagement.css';

const AdminCategoriesManagement = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({ 
    name: '', 
    gst_rate: '', 
    hsn_code: ''
  });
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Toast notifications
  const [toasts, setToasts] = useState([]);
  const showToast = (message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  };

  // Get admin headers
  const adminHeaders = () => {
    const adminToken = window.localStorage.getItem('adminToken');
    const vendorToken = window.localStorage.getItem('token');
    const legacyKey = window.localStorage.getItem('ADMIN_API_KEY') || window.localStorage.getItem('adminApiKey');
    const headers = { 'Content-Type': 'application/json' };
    if (adminToken) headers['Authorization'] = `Bearer ${adminToken}`;
    else if (vendorToken) headers['Authorization'] = `Bearer ${vendorToken}`;
    if (legacyKey) headers['x-admin-key'] = legacyKey;
    return headers;
  };

  // Fetch all categories
  const fetchCategories = async () => {
    try {
      setLoading(true);
      setError('');
      console.log('Fetching categories from /api/categories');
      const res = await fetch('/api/categories', { headers: adminHeaders() });
      console.log('Response status:', res.status, res.statusText);
      
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const errorMsg = data.error || data.message || `Failed to fetch categories (${res.status})`;
        console.error('Error response:', data);
        throw new Error(errorMsg);
      }
      const data = await res.json();
      console.log('Categories fetched:', data.categories?.length || 0);
      // Log image paths for debugging
      data.categories?.forEach((cat, index) => {
        if (cat.category_image) {
          console.log(`Category ${index + 1} (${cat.name}): image = ${cat.category_image}`);
        }
      });
      setCategories(data.categories || []);
    } catch (e) {
      console.error('Error in fetchCategories:', e);
      const errorMsg = e.message || 'Failed to fetch categories';
      setError(errorMsg);
      showToast(errorMsg, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // Open edit modal
  const handleEdit = (category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name || '',
      gst_rate: category.gst_rate !== null && category.gst_rate !== undefined ? category.gst_rate : '',
      hsn_code: category.hsn_code || ''
    });
    setSelectedImage(null);
    setImagePreview(category.category_image || null);
    setShowEditModal(true);
  };

  // Handle image file selection
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.match('image.*')) {
        showToast('Please select a valid image file', 'error');
        return;
      }
      
      // Validate file size (5MB)
      if (file.size > 5 * 1024 * 1024) {
        showToast('Image size should be less than 5MB', 'error');
        return;
      }
      
      setSelectedImage(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle update
  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editingCategory) return;

    try {
      setUpdating(true);
      
      // Create FormData for file upload
      const formDataToSend = new FormData();
      formDataToSend.append('name', formData.name);
      formDataToSend.append('gst_rate', formData.gst_rate || '');
      formDataToSend.append('hsn_code', formData.hsn_code || '');
      
      // Add image file if selected
      if (selectedImage) {
        console.log('Adding image to FormData:', selectedImage.name, selectedImage.size, selectedImage.type);
        formDataToSend.append('category_image', selectedImage);
      } else {
        console.log('No image selected for upload');
      }
      
      // Get headers without Content-Type (let browser set it for FormData)
      const headers = {};
      const adminToken = window.localStorage.getItem('adminToken');
      const vendorToken = window.localStorage.getItem('token');
      const legacyKey = window.localStorage.getItem('ADMIN_API_KEY') || window.localStorage.getItem('adminApiKey');
      
      if (adminToken) headers['Authorization'] = `Bearer ${adminToken}`;
      else if (vendorToken) headers['Authorization'] = `Bearer ${vendorToken}`;
      if (legacyKey) headers['x-admin-key'] = legacyKey;
      
      console.log('Sending update request with FormData...');
      const res = await fetch(`/api/categories/${editingCategory.id}`, {
        method: 'PUT',
        headers: headers,
        body: formDataToSend
      });

      console.log('Response status:', res.status);
      
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        console.error('Update failed:', data);
        throw new Error(data.error || data.details || 'Failed to update category');
      }

      const result = await res.json();
      console.log('Update successful:', result);
      
      // Reset form and close modal
      setShowEditModal(false);
      setEditingCategory(null);
      setFormData({ name: '', gst_rate: '', hsn_code: '' });
      setSelectedImage(null);
      setImagePreview(null);
      
      // Reset file input
      const fileInput = document.getElementById('category-image-input');
      if (fileInput) {
        fileInput.value = '';
      }
      
      fetchCategories(); // Refresh list
      showToast('Category updated successfully', 'success');
    } catch (e) {
      console.error('Error in handleUpdate:', e);
      showToast(e.message, 'error');
    } finally {
      setUpdating(false);
    }
  };

  // Handle delete confirmation
  const handleDeleteClick = (category) => {
    console.log('handleDeleteClick called for category:', category);
    setCategoryToDelete(category);
    setShowDeleteConfirm(true);
    console.log('Delete confirmation modal should be visible now');
  };

  // Handle delete
  const handleDelete = async () => {
    if (!categoryToDelete) {
      console.error('No category selected for deletion');
      return;
    }

    try {
      setDeleting(true);
      console.log('Deleting category:', categoryToDelete.id, categoryToDelete.name);
      
      const res = await fetch(`/api/categories/${categoryToDelete.id}`, {
        method: 'DELETE',
        headers: adminHeaders()
      });

      console.log('Delete response status:', res.status, res.statusText);

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        console.error('Delete failed:', data);
        const errorMsg = data.error || data.message || `Failed to delete category (${res.status})`;
        throw new Error(errorMsg);
      }

      const result = await res.json();
      console.log('Delete successful:', result);

      setShowDeleteConfirm(false);
      setCategoryToDelete(null);
      fetchCategories(); // Refresh list
      showToast('Category deleted successfully', 'success');
    } catch (e) {
      console.error('Error in handleDelete:', e);
      showToast(e.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="admin-categories">
      <div className="admin-categories-header">
        <div className="admin-categories-header-content">
          <h1>Categories Management</h1>
          <p>Manage product categories</p>
        </div>
        <button className="btn btn-secondary" onClick={fetchCategories} disabled={loading}>
          <RefreshCw size={20} className={loading ? 'spinning' : ''} />
          Refresh
        </button>
      </div>

      {/* Toast notifications */}
      {!!toasts.length && (
        <div className="toast-container">
          {toasts.map(t => (
            <div key={t.id} className={`toast toast-${t.type}`}>
              {t.message}
            </div>
          ))}
        </div>
      )}

      {error && <div className="error-message">{error}</div>}

      <div className="admin-categories-table-container">
        <table className="admin-categories-table">
          <thead>
            <tr>
              <th>Category Name</th>
              <th>GST (%)</th>
              <th>HSN Code</th>
              <th>Category Image</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={5} style={{ padding: 24, textAlign: 'center' }}>
                  Loading...
                </td>
              </tr>
            )}
            {!loading && categories.length === 0 && (
              <tr>
                <td colSpan={5} style={{ padding: 24, textAlign: 'center' }}>
                  No categories found
                </td>
              </tr>
            )}
            {!loading && categories.map(category => (
              <tr key={category.id}>
                <td>
                  <div className="category-name-cell">
                    <strong>{category.name || 'N/A'}</strong>
                    {category.description && (
                      <div className="category-description">{category.description}</div>
                    )}
                  </div>
                </td>
                <td>{category.gst_rate !== null && category.gst_rate !== undefined ? `${category.gst_rate}%` : '-'}</td>
                <td>{category.hsn_code || '-'}</td>
                <td>
                  {category.category_image && category.category_image.trim() !== '' ? (
                    <img 
                      src={category.category_image} 
                      alt={category.name}
                      className="category-image"
                      onError={(e) => {
                        console.error('Image load error for:', category.category_image);
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                      onLoad={() => {
                        console.log('Image loaded successfully:', category.category_image);
                      }}
                    />
                  ) : null}
                  <div className="no-image-placeholder" style={{ display: (category.category_image && category.category_image.trim() !== '') ? 'none' : 'flex' }}>
                    <span>No Image</span>
                  </div>
                </td>
                <td>
                  <div className="admin-category-actions">
                    <button 
                      type="button"
                      className="admin-action-btn edit" 
                      title="Edit" 
                      onClick={() => handleEdit(category)}
                    >
                      <Edit2 size={16} />
                    </button>
                    <button 
                      type="button"
                      className="admin-action-btn delete" 
                      title="Delete" 
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        console.log('Delete button clicked for category:', category.id, category.name);
                        handleDeleteClick(category);
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => !updating && setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Category</h2>
              <button 
                className="close-btn" 
                onClick={() => {
                  if (!updating) {
                    setShowEditModal(false);
                    setSelectedImage(null);
                    setImagePreview(null);
                    const fileInput = document.getElementById('category-image-input');
                    if (fileInput) {
                      fileInput.value = '';
                    }
                  }
                }}
                disabled={updating}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleUpdate} className="category-form">
              <div className="form-group">
                <label>Category Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  disabled={updating}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>GST Rate (%) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="28"
                    value={formData.gst_rate}
                    onChange={(e) => setFormData({ ...formData, gst_rate: e.target.value })}
                    required
                    disabled={updating}
                    placeholder="e.g., 5, 12, 18"
                  />
                </div>
                <div className="form-group">
                  <label>HSN Code</label>
                  <input
                    type="text"
                    value={formData.hsn_code}
                    onChange={(e) => {
                      const value = e.target.value.replace(/[^0-9]/g, ''); // Only allow digits
                      if (value.length <= 8) { // Limit to 8 digits
                        setFormData({ ...formData, hsn_code: value });
                      }
                    }}
                    maxLength="8"
                    disabled={updating}
                    placeholder="Enter HSN code"
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Category Image</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  disabled={updating}
                  className="file-input"
                  id="category-image-input"
                />
                <small className="file-hint">Select an image file (JPG, PNG, GIF, WEBP - Max 5MB)</small>
                {imagePreview && (
                  <div className="image-preview">
                    <img 
                      src={imagePreview} 
                      alt="Preview"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'block';
                      }}
                    />
                    <div className="preview-error" style={{ display: 'none' }}>
                      Invalid image
                    </div>
                    {selectedImage && (
                      <div className="preview-info">
                        New image selected: {selectedImage.name} ({(selectedImage.size / 1024).toFixed(2)} KB)
                      </div>
                    )}
                    {!selectedImage && editingCategory?.category_image && (
                      <div className="preview-info" style={{ background: '#f3f4f6', color: '#6b7280' }}>
                        Current image (no change)
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="modal-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedImage(null);
                    setImagePreview(null);
                    const fileInput = document.getElementById('category-image-input');
                    if (fileInput) {
                      fileInput.value = '';
                    }
                  }}
                  disabled={updating}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  disabled={updating}
                >
                  {updating ? 'Updating...' : 'Update Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="modal-overlay" onClick={() => !deleting && setShowDeleteConfirm(false)}>
          <div className="modal delete-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Delete Category</h2>
              <button 
                className="close-btn" 
                onClick={() => !deleting && setShowDeleteConfirm(false)}
                disabled={deleting}
              >
                ✕
              </button>
            </div>
            <div className="delete-confirm-content">
              <p>Are you sure you want to delete the category <strong>"{categoryToDelete?.name}"</strong>?</p>
              <p className="warning-text">This action cannot be undone.</p>
            </div>
            <div className="modal-actions">
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button 
                type="button" 
                className="btn btn-danger" 
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Delete Category'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCategoriesManagement;

