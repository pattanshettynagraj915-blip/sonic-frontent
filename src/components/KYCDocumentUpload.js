import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, 
  X, 
  FileText, 
  Image, 
  CheckCircle, 
  AlertCircle,
  Eye,
  Trash2,
  Camera,
  Paperclip,
  Shield,
  Info,
  RefreshCw
} from 'lucide-react';
import { uploadClient, endpoints } from '../api';
import './KYCDocumentUpload.css';

const KYCDocumentUpload = ({ vendorId, onUploadComplete, onClose, existingDocuments = [] }) => {
  const [documents, setDocuments] = useState({});
  const [uploadProgress, setUploadProgress] = useState({});
  const [errors, setErrors] = useState({});
  const [isUploading, setIsUploading] = useState(false);
  const [dragOver, setDragOver] = useState({});
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [showPreview, setShowPreview] = useState(null);
  const fileInputRefs = useRef({});

  // Document templates with enhanced validation
  const defaultTemplates = [
    {
      document_type: 'pan',
      display_name: 'PAN Card',
      description: 'Permanent Account Number card issued by Income Tax Department',
      is_required: true,
      max_file_size_mb: 2,
      allowed_formats: ['image/jpeg', 'image/png', 'application/pdf'],
      validation_rules: { pan_format: '^[A-Z]{5}[0-9]{4}[A-Z]{1}$' },
      expiry_tracking: false,
      display_order: 1,
      tips: [
        'Ensure all text is clearly visible',
        'Upload both front and back if applicable',
        'File should be less than 2MB'
      ]
    },
    {
      document_type: 'aadhaar',
      display_name: 'Aadhaar Card',
      description: 'Unique identification document (ensure first 8 digits are masked)',
      is_required: true,
      max_file_size_mb: 2,
      allowed_formats: ['image/jpeg', 'image/png', 'application/pdf'],
      validation_rules: { masked_required: true },
      expiry_tracking: false,
      display_order: 2,
      tips: [
        'IMPORTANT: First 8 digits must be masked/hidden',
        'Only last 4 digits should be visible',
        'Upload both front and back',
        'Ensure document is not expired'
      ]
    },
    {
      document_type: 'gst',
      display_name: 'GST Certificate',
      description: 'Goods and Services Tax registration certificate',
      is_required: true,
      max_file_size_mb: 5,
      allowed_formats: ['image/jpeg', 'image/png', 'application/pdf'],
      validation_rules: { gstin_format: '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$' },
      expiry_tracking: true,
      display_order: 3,
      tips: [
        'Upload the official GST registration certificate',
        'Ensure GSTIN is clearly visible',
        'Check validity date if applicable'
      ]
    },
    {
      document_type: 'fssai',
      display_name: 'FSSAI License',
      description: 'Food Safety and Standards Authority of India license',
      is_required: false,
      max_file_size_mb: 5,
      allowed_formats: ['image/jpeg', 'image/png', 'application/pdf'],
      validation_rules: null,
      expiry_tracking: true,
      display_order: 4,
      tips: [
        'Required for food-related businesses',
        'Upload the complete license document',
        'Check expiry date before uploading'
      ]
    },
    {
      document_type: 'shopLicense',
      display_name: 'Shop/Trade License',
      description: 'Municipal corporation issued shop or trade license',
      is_required: true,
      max_file_size_mb: 5,
      allowed_formats: ['image/jpeg', 'image/png', 'application/pdf'],
      validation_rules: null,
      expiry_tracking: true,
      display_order: 5,
      tips: [
        'Upload municipal trade license',
        'Ensure license is current and valid',
        'All text should be clearly readable'
      ]
    },
    {
      document_type: 'bankProof',
      display_name: 'Bank Account Proof',
      description: 'Bank statement or cancelled cheque for account verification',
      is_required: true,
      max_file_size_mb: 5,
      allowed_formats: ['image/jpeg', 'image/png', 'application/pdf'],
      validation_rules: null,
      expiry_tracking: false,
      display_order: 6,
      tips: [
        'Upload cancelled cheque or bank statement',
        'Ensure account details are clearly visible',
        'Statement should be recent (within 3 months)'
      ]
    }
  ];

  useEffect(() => {
    // Load templates (in real app, fetch from API)
    setTemplates(defaultTemplates);
    
    // Pre-populate existing documents
    existingDocuments.forEach(doc => {
      setDocuments(prev => ({
        ...prev,
        [doc.document_type]: {
          file: null,
          name: doc.original_name,
          size: doc.file_size,
          type: doc.mime_type,
          url: null,
          uploadedAt: doc.uploaded_at,
          status: 'existing',
          id: doc.id
        }
      }));
    });
  }, [existingDocuments]);

  const validateFile = (file, template) => {
    const errors = [];

    // Check file type
    if (!template.allowed_formats.includes(file.type)) {
      errors.push(`Invalid file type. Allowed: ${template.allowed_formats.join(', ')}`);
    }

    // Check file size
    const maxSizeBytes = template.max_file_size_mb * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      errors.push(`File size must be less than ${template.max_file_size_mb}MB`);
    }

    // Check image dimensions for image files
    if (file.type.startsWith('image/')) {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          if (img.width < 300 || img.height < 300) {
            errors.push('Image resolution too low. Minimum 300x300 pixels required.');
          }
          resolve(errors);
        };
        img.onerror = () => {
          errors.push('Invalid image file.');
          resolve(errors);
        };
        img.src = URL.createObjectURL(file);
      });
    }

    return Promise.resolve(errors);
  };

  const handleFileSelect = async (docType, file) => {
    const template = templates.find(t => t.document_type === docType);
    if (!template) {
      console.error(`Template not found for document type: ${docType}`);
      return;
    }

    // Clear previous errors
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[docType];
      return newErrors;
    });

    // Validate file
    const validationErrors = await validateFile(file, template);
    if (validationErrors.length > 0) {
      setErrors(prev => ({
        ...prev,
        [docType]: validationErrors[0]
      }));
      return;
    }

    // Special validation for Aadhaar
    if (docType === 'aadhaar') {
      const confirmed = window.confirm(
        '⚠️ SECURITY NOTICE\n\nFor your privacy and security, please ensure your Aadhaar document has the first 8 digits masked/hidden. Only the last 4 digits should be visible.\n\nClick OK to confirm your document is properly masked.'
      );
      if (!confirmed) {
        setErrors(prev => ({
          ...prev,
          aadhaar: 'Please mask your Aadhaar number (first 8 digits) before uploading for security.'
        }));
        return;
      }
    }

    // Start upload simulation with better progress tracking
    setUploadProgress(prev => ({ ...prev, [docType]: 0 }));
    
    let progress = 0;
    const progressInterval = setInterval(() => {
      progress += Math.random() * 10 + 5; // More realistic progress increments
      if (progress >= 95) {
        progress = 95; // Stop at 95% until completion
        clearInterval(progressInterval);
      }
      setUploadProgress(prev => ({ ...prev, [docType]: Math.min(progress, 95) }));
    }, 200);

    // Simulate upload completion
    setTimeout(() => {
      clearInterval(progressInterval);
      
      // Create object URL for preview
      const fileURL = URL.createObjectURL(file);
      
      setDocuments(prev => ({
        ...prev,
        [docType]: {
          file,
          name: file.name,
          size: file.size,
          type: file.type,
          url: fileURL,
          uploadedAt: new Date().toISOString(),
          status: 'uploaded'
        }
      }));
      
      // Complete the progress
      setUploadProgress(prev => ({ ...prev, [docType]: 100 }));
      
      // Show success feedback
      const toast = document.createElement('div');
      toast.className = 'toast toast-success';
      toast.innerHTML = `
        <div class="toast-content">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="20,6 9,17 4,12"></polyline>
          </svg>
          <span>${template.display_name} uploaded successfully!</span>
        </div>
      `;
      document.body.appendChild(toast);
      
      requestAnimationFrame(() => {
        toast.classList.add('toast-show');
      });
      
      setTimeout(() => {
        toast.classList.remove('toast-show');
        setTimeout(() => {
          if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
          }
        }, 300);
      }, 2000);
      
    }, 1500 + Math.random() * 500); // Slightly faster completion
  };

  const handleFileInputChange = (docType, event) => {
    const file = event.target.files[0];
    if (file) {
      handleFileSelect(docType, file);
    }
  };

  const handleDragOver = (docType, e) => {
    e.preventDefault();
    setDragOver(prev => ({ ...prev, [docType]: true }));
  };

  const handleDragLeave = (docType, e) => {
    e.preventDefault();
    setDragOver(prev => ({ ...prev, [docType]: false }));
  };

  const handleDrop = (docType, e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(prev => ({ ...prev, [docType]: false }));
    
    const files = e.dataTransfer?.files;
    if (!files || files.length === 0) {
      return;
    }
    
    const file = files[0];
    
    // Additional validation for drag and drop
    const template = templates.find(t => t.document_type === docType);
    if (!template) {
      console.error(`Template not found for document type: ${docType}`);
      return;
    }
    
    // Check if file type is allowed
    if (!template.allowed_formats.includes(file.type)) {
      setErrors(prev => ({
        ...prev,
        [docType]: `Invalid file type. Please upload: ${template.allowed_formats.map(format => format.split('/')[1].toUpperCase()).join(', ')}`
      }));
      return;
    }
    
    handleFileSelect(docType, file);
  };

  const removeDocument = (docType) => {
    setDocuments(prev => {
      const newDocs = { ...prev };
      delete newDocs[docType];
      return newDocs;
    });
    setUploadProgress(prev => {
      const newProgress = { ...prev };
      delete newProgress[docType];
      return newProgress;
    });
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[docType];
      return newErrors;
    });
  };

  const openFileDialog = (docType) => {
    try {
      const fileInput = fileInputRefs.current[docType];
      if (fileInput) {
        // Reset the input value to allow selecting the same file again
        fileInput.value = '';
        fileInput.click();
      } else {
        console.error(`File input not found for document type: ${docType}`);
        setErrors(prev => ({
          ...prev,
          [docType]: 'Unable to open file dialog. Please refresh and try again.'
        }));
      }
    } catch (error) {
      console.error('Error opening file dialog:', error);
      setErrors(prev => ({
        ...prev,
        [docType]: 'Unable to open file dialog. Please try again.'
      }));
    }
  };

  const previewDocument = (docType) => {
    const doc = documents[docType];
    if (doc && doc.url) {
      setShowPreview({ docType, doc });
    }
  };

  const validateAllDocuments = () => {
    const newErrors = {};
    let hasErrors = false;

    templates.forEach(template => {
      if (template.is_required && !documents[template.document_type]) {
        newErrors[template.document_type] = `${template.display_name} is required`;
        hasErrors = true;
      }
    });

    setErrors(newErrors);
    return !hasErrors;
  };

  const handleSubmit = async () => {
    if (!validateAllDocuments()) {
      return;
    }

    setIsUploading(true);
    setErrors({ general: '' }); // Clear previous errors

    try {
      const formData = new FormData();
      let hasFiles = false;
      
      Object.keys(documents).forEach(docType => {
        const doc = documents[docType];
        if (doc && doc.file && doc.status === 'uploaded') {
          formData.append(docType, doc.file);
          hasFiles = true;
        }
      });

      if (!hasFiles) {
        setErrors({ general: 'Please select at least one document to upload.' });
        return;
      }

      const response = await uploadClient.post(endpoints.kycUpload(vendorId), formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          console.log('Upload progress:', percentCompleted);
        }
      });

      if (response.data.success) {
        // Show success message
        const successToast = document.createElement('div');
        successToast.className = 'toast toast-success';
        successToast.innerHTML = `
          <div class="toast-content">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="20,6 9,17 4,12"></polyline>
            </svg>
            <span>Documents uploaded successfully!</span>
          </div>
        `;
        document.body.appendChild(successToast);
        
        requestAnimationFrame(() => {
          successToast.classList.add('toast-show');
        });
        
        setTimeout(() => {
          successToast.classList.remove('toast-show');
          setTimeout(() => {
            if (successToast.parentNode) {
              successToast.parentNode.removeChild(successToast);
            }
          }, 300);
        }, 3000);

        onUploadComplete(response.data.data);
        onClose();
      } else {
        setErrors({ general: response.data.message || 'Upload failed. Please try again.' });
      }
    } catch (error) {
      console.error('Upload error:', error);
      
      let errorMessage = 'Upload failed. Please check your connection and try again.';
      
      if (error.response) {
        // Server responded with error status
        if (error.response.status === 413) {
          errorMessage = 'File size too large. Please reduce file sizes and try again.';
        } else if (error.response.status === 400) {
          errorMessage = error.response.data?.message || 'Invalid file format or data.';
        } else if (error.response.status === 401) {
          errorMessage = 'Authentication failed. Please log in again.';
        } else if (error.response.status >= 500) {
          errorMessage = 'Server error. Please try again later.';
        }
      } else if (error.request) {
        // Network error
        errorMessage = 'Network error. Please check your internet connection.';
      }
      
      setErrors({ general: errorMessage });
    } finally {
      setIsUploading(false);
    }
  };

  const getFileIcon = (fileType) => {
    if (fileType?.startsWith('image/')) {
      return <Image size={20} />;
    }
    return <FileText size={20} />;
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getUploadedCount = () => {
    return Object.keys(documents).filter(key => documents[key]).length;
  };

  const getRequiredCount = () => {
    return templates.filter(t => t.is_required).length;
  };

  const getCompletionPercentage = () => {
    const uploaded = getUploadedCount();
    const total = templates.length;
    return total > 0 ? Math.round((uploaded / total) * 100) : 0;
  };

  return (
    <div className="kyc-upload-modal">
      <div className="modal-overlay" onClick={onClose}></div>
      <div className="modal-content">
        <div className="modal-header">
          <div className="header-title">
            <Shield size={24} />
            <h2>Upload KYC Documents</h2>
          </div>
          <button onClick={onClose} className="close-btn">
            <X size={20} />
          </button>
        </div>

        <div className="upload-progress-summary">
          <div className="progress-info">
            <div className="progress-header">
              <h3>Upload Progress</h3>
              <span className="completion-badge">{getCompletionPercentage()}% Complete</span>
            </div>
            <div className="progress-stats">
              <div className="stat-item">
                <span className="stat-number">{getUploadedCount()}</span>
                <span className="stat-label">Uploaded</span>
              </div>
              <div className="stat-divider">of</div>
              <div className="stat-item">
                <span className="stat-number">{templates.length}</span>
                <span className="stat-label">Total</span>
              </div>
            </div>
            <div className="overall-progress-bar">
              <div 
                className="overall-progress-fill" 
                style={{ width: `${getCompletionPercentage()}%` }}
              />
            </div>
          </div>
        </div>

        {errors.general && (
          <div className="error-banner">
            <AlertCircle size={16} />
            <span>{errors.general}</span>
          </div>
        )}

        <div className="documents-grid">
          {templates.map((template) => {
            const doc = documents[template.document_type];
            const progress = uploadProgress[template.document_type] || 0;
            const isUploading = progress > 0 && progress < 100;
            const isComplete = progress === 100 || doc?.status === 'existing';
            const hasError = errors[template.document_type];

            return (
              <div key={template.document_type} className={`document-upload-card ${hasError ? 'error' : ''}`}>
                <div className="card-header">
                  <div className="document-info">
                    <div className="document-title">
                      {getFileIcon(doc?.type)}
                      <div>
                        <h4>{template.display_name}</h4>
                        <p className="document-description">{template.description}</p>
                      </div>
                    </div>
                    <div className="document-badges">
                      {template.is_required && (
                        <span className="required-badge">Required</span>
                      )}
                      {template.expiry_tracking && (
                        <span className="expiry-badge">Expires</span>
                      )}
                    </div>
                  </div>
                  {isComplete && (
                    <CheckCircle size={20} className="success-icon" />
                  )}
                </div>

                  {!doc ? (
                    <div 
                      className={`upload-area ${dragOver[template.document_type] ? 'drag-over' : ''} ${hasError ? 'error' : ''}`}
                      onDragOver={(e) => handleDragOver(template.document_type, e)}
                      onDragLeave={(e) => handleDragLeave(template.document_type, e)}
                      onDrop={(e) => handleDrop(template.document_type, e)}
                      onClick={() => openFileDialog(template.document_type)}
                    >
                      <input
                        type="file"
                        ref={el => fileInputRefs.current[template.document_type] = el}
                        onChange={(e) => handleFileInputChange(template.document_type, e)}
                        accept={template.allowed_formats.join(',')}
                        style={{ display: 'none' }}
                      />
                      
                      <div className="upload-content">
                        <div className="upload-icon-wrapper">
                          <div className="upload-icon">
                            <Upload size={40} />
                          </div>
                        </div>
                        
                        <div className="upload-text">
                          <h4 className="upload-title">
                            Click to upload or drag and drop
                          </h4>
                          <p className="upload-subtitle">
                            {template.allowed_formats.map(format => format.split('/')[1].toUpperCase()).join(', ')} files up to {template.max_file_size_mb}MB
                          </p>
                        </div>
                      </div>

                      <div className="upload-actions">
                        <button
                          type="button"
                          className="upload-btn-primary"
                          onClick={(e) => {
                            e.stopPropagation();
                            openFileDialog(template.document_type);
                          }}
                        >
                          <Paperclip size={16} />
                          Select File
                        </button>
                        <button
                          type="button"
                          className="upload-btn-secondary"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedTemplate(template);
                          }}
                        >
                          <Info size={16} />
                          Requirements
                        </button>
                      </div>
                    </div>
                ) : (
                  <div className="document-preview">
                    <div className="preview-header">
                      <div className="file-info">
                        <div className="file-icon">
                          {getFileIcon(doc.type)}
                        </div>
                        <div className="file-details">
                          <h4 className="file-name">{doc.name}</h4>
                          <div className="file-meta">
                            <span className="file-size">{formatFileSize(doc.size)}</span>
                            <span className="file-status">
                              {doc.status === 'existing' ? 'Previously uploaded' : 'Ready to upload'}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="preview-actions">
                        {doc.url && (
                          <button
                            type="button"
                            className="preview-btn"
                            onClick={() => previewDocument(template.document_type)}
                            title="Preview document"
                          >
                            <Eye size={16} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="remove-btn"
                          onClick={() => removeDocument(template.document_type)}
                          title="Remove document"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    {isUploading && (
                      <div className="upload-progress">
                        <div className="progress-container">
                          <div className="progress-bar">
                            <div 
                              className="progress-fill" 
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <span className="progress-text">{Math.round(progress)}%</span>
                        </div>
                        <p className="progress-label">Uploading document...</p>
                      </div>
                    )}
                  </div>
                )}

                {hasError && (
                  <div className="error-message">
                    <AlertCircle size={14} />
                    <span>{hasError}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="modal-actions">
          <div className="actions-left">
            {errors.general && !isUploading && (
              <button
                type="button"
                className="btn retry"
                onClick={() => setErrors({ general: '' })}
                title="Clear error and try again"
              >
                <RefreshCw size={16} />
                Clear Error
              </button>
            )}
          </div>
          
          <div className="actions-right">
            <button
              type="button"
              className="btn secondary"
              onClick={onClose}
              disabled={isUploading}
            >
              Cancel
            </button>
            <button
              type="button"
              className={`btn primary ${getUploadedCount() === 0 ? 'disabled' : ''}`}
              onClick={handleSubmit}
              disabled={isUploading || getUploadedCount() === 0}
              title={getUploadedCount() === 0 ? 'Please select documents to upload' : 'Submit KYC documents for verification'}
            >
              {isUploading ? (
                <>
                  <div className="spinner"></div>
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <Shield size={16} />
                  <span>Submit KYC Documents</span>
                  {getUploadedCount() > 0 && (
                    <span className="upload-count">({getUploadedCount()})</span>
                  )}
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Document Tips Modal */}
      {selectedTemplate && (
        <div className="tips-modal">
          <div className="modal-overlay" onClick={() => setSelectedTemplate(null)}></div>
          <div className="tips-content">
            <div className="tips-header">
              <h3>{selectedTemplate.display_name} - Upload Tips</h3>
              <button onClick={() => setSelectedTemplate(null)} className="close-btn">
                <X size={20} />
              </button>
            </div>
            <div className="tips-body">
              <p>{selectedTemplate.description}</p>
              <ul>
                {selectedTemplate.tips.map((tip, index) => (
                  <li key={index}>{tip}</li>
                ))}
              </ul>
              <div className="tips-specs">
                <p><strong>File Requirements:</strong></p>
                <ul>
                  <li>Maximum size: {selectedTemplate.max_file_size_mb}MB</li>
                  <li>Allowed formats: {selectedTemplate.allowed_formats.map(f => f.split('/')[1].toUpperCase()).join(', ')}</li>
                  <li>Status: {selectedTemplate.is_required ? 'Required' : 'Optional'}</li>
                </ul>
              </div>
            </div>
            <div className="tips-actions">
              <button 
                className="btn primary"
                onClick={() => {
                  setSelectedTemplate(null);
                  openFileDialog(selectedTemplate.document_type);
                }}
              >
                Upload {selectedTemplate.display_name}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      {showPreview && (
        <div className="preview-modal">
          <div className="modal-overlay" onClick={() => setShowPreview(null)}></div>
          <div className="preview-content">
            <div className="preview-header">
              <h3>Preview: {showPreview.doc.name}</h3>
              <button onClick={() => setShowPreview(null)} className="close-btn">
                <X size={20} />
              </button>
            </div>
            <div className="preview-body">
              {showPreview.doc.type.startsWith('image/') ? (
                <img src={showPreview.doc.url} alt="Document preview" />
              ) : (
                <div className="file-preview">
                  <FileText size={64} />
                  <p>Preview not available for this file type</p>
                  <p>{showPreview.doc.name}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default KYCDocumentUpload;
