import React, { useState, useRef } from 'react';
import { 
  Upload, 
  X, 
  CheckCircle, 
  AlertCircle,
  FileText,
  Shield,
  Building,
  CreditCard,
  Banknote,
  Award
} from 'lucide-react';
import { uploadClient, endpoints } from '../api';
import './SimpleKYCForm.css';

const SimpleKYCForm = ({ vendorId, onUploadComplete, onClose }) => {
  const [documents, setDocuments] = useState({
    pan: null,
    aadhaar: null,
    gst: null,
    bankProof: null,
    shopLicense: null,
    fssai: null
  });
  
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState({});
  const [dragOver, setDragOver] = useState('');
  const fileInputRefs = useRef({});

  const documentTypes = {
    pan: {
      label: 'PAN Card',
      icon: <CreditCard size={20} />,
      required: true,
      formats: 'JPG, PNG, PDF',
      maxSize: '2MB',
      accept: '.jpg,.jpeg,.png,.pdf'
    },
    aadhaar: {
      label: 'Aadhaar Card',
      icon: <Shield size={20} />,
      required: true,
      formats: 'JPG, PNG, PDF',
      maxSize: '2MB',
      accept: '.jpg,.jpeg,.png,.pdf',
      note: 'First 8 digits must be masked'
    },
    gst: {
      label: 'GST Certificate',
      icon: <FileText size={20} />,
      required: true,
      formats: 'JPG, PNG, PDF',
      maxSize: '5MB',
      accept: '.jpg,.jpeg,.png,.pdf'
    },
    bankProof: {
      label: 'Bank Account Proof',
      icon: <Banknote size={20} />,
      required: true,
      formats: 'JPG, PNG, PDF',
      maxSize: '5MB',
      accept: '.jpg,.jpeg,.png,.pdf'
    },
    shopLicense: {
      label: 'Shop/Trade License',
      icon: <Building size={20} />,
      required: true,
      formats: 'JPG, PNG, PDF',
      maxSize: '5MB',
      accept: '.jpg,.jpeg,.png,.pdf'
    },
    fssai: {
      label: 'FSSAI License',
      icon: <Award size={20} />,
      required: false,
      formats: 'JPG, PNG, PDF',
      maxSize: '5MB',
      accept: '.jpg,.jpeg,.png,.pdf',
      note: 'Optional - for food businesses only'
    }
  };

  const validateFile = (file, docType) => {
    const doc = documentTypes[docType];
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    const maxSizeBytes = parseInt(doc.maxSize) * 1024 * 1024;

    if (!allowedTypes.includes(file.type)) {
      return `Please upload ${doc.formats} files only`;
    }

    if (file.size > maxSizeBytes) {
      return `File size must be less than ${doc.maxSize}`;
    }

    return null;
  };

  const handleFileSelect = (docType, file) => {
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[docType];
      return newErrors;
    });

    const validationError = validateFile(file, docType);
    if (validationError) {
      setErrors(prev => ({ ...prev, [docType]: validationError }));
      return;
    }

    // Special validation for Aadhaar
    if (docType === 'aadhaar') {
      const confirmed = window.confirm(
        'SECURITY NOTICE:\n\nPlease confirm that your Aadhaar document has the first 8 digits masked/hidden for your privacy and security.\n\nOnly the last 4 digits should be visible.\n\nClick OK to confirm.'
      );
      if (!confirmed) {
        setErrors(prev => ({ ...prev, aadhaar: 'Please mask your Aadhaar number before uploading.' }));
        return;
      }
    }

    setDocuments(prev => ({
      ...prev,
      [docType]: file
    }));
  };

  const handleFileInputChange = (docType, event) => {
    const file = event.target.files[0];
    if (file) {
      handleFileSelect(docType, file);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDragEnter = (docType, e) => {
    e.preventDefault();
    setDragOver(docType);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver('');
  };

  const handleDrop = (docType, e) => {
    e.preventDefault();
    setDragOver('');
    
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      handleFileSelect(docType, file);
    }
  };

  const openFileDialog = (docType) => {
    fileInputRefs.current[docType]?.click();
  };

  const removeDocument = (docType) => {
    setDocuments(prev => ({
      ...prev,
      [docType]: null
    }));
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[docType];
      return newErrors;
    });
  };

  const validateForm = () => {
    const newErrors = {};
    
    Object.keys(documentTypes).forEach(docType => {
      if (documentTypes[docType].required && !documents[docType]) {
        newErrors[docType] = `${documentTypes[docType].label} is required`;
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      
      Object.keys(documents).forEach(docType => {
        if (documents[docType]) {
          formData.append(docType, documents[docType]);
        }
      });

      const response = await uploadClient.post(endpoints.kycUpload(vendorId), formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (response.data.success) {
        onUploadComplete({
          documents,
          totalUploaded: Object.keys(documents).filter(key => documents[key]).length,
          completedAt: new Date().toISOString()
        });
        onClose();
      } else {
        setErrors({ general: response.data.message || 'Upload failed. Please try again.' });
      }
    } catch (error) {
      console.error('Upload error:', error);
      setErrors({ general: 'Upload failed. Please check your connection and try again.' });
    } finally {
      setUploading(false);
    }
  };

  const getUploadedCount = () => {
    return Object.keys(documents).filter(key => documents[key]).length;
  };

  const getRequiredCount = () => {
    return Object.keys(documentTypes).filter(key => documentTypes[key].required).length;
  };

  return (
    <div className="simple-kyc-modal">
      <div className="modal-overlay" onClick={onClose}></div>
      <div className="simple-kyc-content">
        {/* Header */}
        <div className="simple-kyc-header">
          <h2>KYC Document Upload</h2>
          <p>Please upload all required documents for verification</p>
          <button onClick={onClose} className="close-button">
            <X size={20} />
          </button>
        </div>

        {/* Progress */}
        <div className="upload-progress-info">
          <div className="progress-stats">
            <span className="uploaded-count">{getUploadedCount()}</span>
            <span className="total-count">/ {Object.keys(documentTypes).length}</span>
            <span className="progress-label">documents uploaded</span>
          </div>
          <div className="progress-bar-container">
            <div 
              className="progress-bar-fill" 
              style={{ width: `${(getUploadedCount() / Object.keys(documentTypes).length) * 100}%` }}
            />
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="kyc-form">
          <div className="documents-grid">
            {Object.entries(documentTypes).map(([docType, config]) => (
              <div key={docType} className="document-field">
                <div className="field-header">
                  <div className="field-label">
                    {config.icon}
                    <span>{config.label}</span>
                    {config.required && <span className="required-asterisk">*</span>}
                  </div>
                  <div className="field-info">
                    <span className="file-formats">{config.formats}</span>
                    <span className="file-size">Max {config.maxSize}</span>
                  </div>
                </div>

                {config.note && (
                  <div className="field-note">
                    <AlertCircle size={14} />
                    <span>{config.note}</span>
                  </div>
                )}

                <div 
                  className={`file-upload-area ${dragOver === docType ? 'drag-over' : ''} ${documents[docType] ? 'has-file' : ''} ${errors[docType] ? 'error' : ''}`}
                  onDragOver={handleDragOver}
                  onDragEnter={(e) => handleDragEnter(docType, e)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(docType, e)}
                  onClick={() => !documents[docType] && openFileDialog(docType)}
                >
                  <input
                    type="file"
                    ref={el => fileInputRefs.current[docType] = el}
                    onChange={(e) => handleFileInputChange(docType, e)}
                    accept={config.accept}
                    style={{ display: 'none' }}
                  />

                  {documents[docType] ? (
                    <div className="uploaded-file">
                      <div className="file-info">
                        <CheckCircle size={20} className="success-icon" />
                        <div className="file-details">
                          <span className="file-name">{documents[docType].name}</span>
                          <span className="file-size">{Math.round(documents[docType].size / 1024)}KB</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeDocument(docType);
                        }}
                        className="remove-file-btn"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <div className="upload-placeholder">
                      <Upload size={24} />
                      <span className="upload-text">
                        Click to upload or drag & drop
                      </span>
                    </div>
                  )}
                </div>

                {errors[docType] && (
                  <div className="field-error">
                    <AlertCircle size={14} />
                    <span>{errors[docType]}</span>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* General Error */}
          {errors.general && (
            <div className="general-error">
              <AlertCircle size={16} />
              <span>{errors.general}</span>
            </div>
          )}

          {/* Submit Button */}
          <div className="form-actions">
            <button type="button" onClick={onClose} className="cancel-btn" disabled={uploading}>
              Cancel
            </button>
            <button 
              type="submit" 
              className="submit-btn" 
              disabled={uploading || getUploadedCount() < getRequiredCount()}
            >
              {uploading ? (
                <>
                  <div className="spinner"></div>
                  Uploading...
                </>
              ) : (
                `Submit ${getUploadedCount()} Documents`
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SimpleKYCForm;
