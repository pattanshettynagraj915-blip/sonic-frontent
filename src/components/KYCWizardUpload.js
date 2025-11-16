import React, { useState, useRef } from 'react';
import { 
  Upload, 
  X, 
  CheckCircle, 
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  FileText,
  Image,
  Shield,
  Camera
} from 'lucide-react';
import { uploadClient, endpoints } from '../api';
import './KYCWizardUpload.css';

const KYCWizardUpload = ({ vendorId, onUploadComplete, onClose }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [uploadedDocuments, setUploadedDocuments] = useState({});
  const [currentFile, setCurrentFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const documentSteps = [
    {
      id: 'pan',
      title: 'PAN Card',
      description: 'Upload your Permanent Account Number card',
      icon: <FileText size={24} />,
      required: true,
      formats: ['JPG', 'PNG', 'PDF'],
      maxSize: '2MB',
      tips: [
        'Ensure all text is clearly visible',
        'Upload both front and back if needed',
        'Make sure the image is not blurry'
      ]
    },
    {
      id: 'aadhaar',
      title: 'Aadhaar Card',
      description: 'Upload your Aadhaar card (first 8 digits must be masked)',
      icon: <Shield size={24} />,
      required: true,
      formats: ['JPG', 'PNG', 'PDF'],
      maxSize: '2MB',
      tips: [
        'IMPORTANT: Mask the first 8 digits for security',
        'Only last 4 digits should be visible',
        'Upload both front and back'
      ]
    },
    {
      id: 'gst',
      title: 'GST Certificate',
      description: 'Upload your GST registration certificate',
      icon: <FileText size={24} />,
      required: true,
      formats: ['JPG', 'PNG', 'PDF'],
      maxSize: '5MB',
      tips: [
        'Upload the official GST certificate',
        'Ensure GSTIN is clearly visible',
        'Check that the document is not expired'
      ]
    },
    {
      id: 'bankProof',
      title: 'Bank Account Proof',
      description: 'Upload bank statement or cancelled cheque',
      icon: <FileText size={24} />,
      required: true,
      formats: ['JPG', 'PNG', 'PDF'],
      maxSize: '5MB',
      tips: [
        'Upload cancelled cheque or bank statement',
        'Ensure account details are visible',
        'Statement should be recent (within 3 months)'
      ]
    },
    {
      id: 'shopLicense',
      title: 'Shop/Trade License',
      description: 'Upload your municipal trade license',
      icon: <FileText size={24} />,
      required: true,
      formats: ['JPG', 'PNG', 'PDF'],
      maxSize: '5MB',
      tips: [
        'Upload municipal trade license',
        'Ensure license is current and valid',
        'All text should be clearly readable'
      ]
    },
    {
      id: 'fssai',
      title: 'FSSAI License',
      description: 'Upload FSSAI license (for food businesses)',
      icon: <FileText size={24} />,
      required: false,
      formats: ['JPG', 'PNG', 'PDF'],
      maxSize: '5MB',
      tips: [
        'Required only for food-related businesses',
        'Upload the complete license document',
        'Check expiry date before uploading'
      ]
    }
  ];

  const currentDocument = documentSteps[currentStep];

  const validateFile = (file) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    const maxSizeBytes = parseInt(currentDocument.maxSize) * 1024 * 1024;

    if (!allowedTypes.includes(file.type)) {
      return `Please upload ${currentDocument.formats.join(', ')} files only`;
    }

    if (file.size > maxSizeBytes) {
      return `File size must be less than ${currentDocument.maxSize}`;
    }

    return null;
  };

  const handleFileSelect = async (file) => {
    setError('');
    
    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    // Special validation for Aadhaar
    if (currentDocument.id === 'aadhaar') {
      const confirmed = window.confirm(
        '🔒 SECURITY CHECK\n\nPlease confirm that your Aadhaar document has the first 8 digits masked/hidden for your privacy and security.\n\nOnly the last 4 digits should be visible.\n\nClick OK to confirm.'
      );
      if (!confirmed) {
        setError('Please mask your Aadhaar number before uploading for security.');
        return;
      }
    }

    setCurrentFile(file);
    await uploadDocument(file);
  };

  const uploadDocument = async (file) => {
    setUploading(true);
    setUploadProgress(0);

    try {
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + Math.random() * 15 + 5;
        });
      }, 200);

      // Create FormData
      const formData = new FormData();
      formData.append(currentDocument.id, file);

      const response = await uploadClient.post(endpoints.kycUpload(vendorId), formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      if (response.data.success) {
        setUploadedDocuments(prev => ({
          ...prev,
          [currentDocument.id]: {
            file,
            name: file.name,
            size: file.size,
            uploadedAt: new Date().toISOString(),
            url: URL.createObjectURL(file)
          }
        }));

        // Auto-advance to next step after a brief delay
        setTimeout(() => {
          if (currentStep < documentSteps.length - 1) {
            handleNext();
          }
        }, 1500);
      } else {
        throw new Error(response.data.message || 'Upload failed');
      }
    } catch (error) {
      console.error('Upload error:', error);
      setError(error.response?.data?.message || 'Upload failed. Please try again.');
      setUploadProgress(0);
    } finally {
      setUploading(false);
    }
  };

  const handleFileInputChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const openFileDialog = () => {
    fileInputRef.current?.click();
  };

  const handleNext = () => {
    if (currentStep < documentSteps.length - 1) {
      setCurrentStep(currentStep + 1);
      setCurrentFile(null);
      setError('');
      setUploadProgress(0);
    } else {
      handleComplete();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      setCurrentFile(null);
      setError('');
      setUploadProgress(0);
    }
  };

  const handleSkip = () => {
    if (!currentDocument.required) {
      handleNext();
    }
  };

  const handleComplete = async () => {
    try {
      const uploadedCount = Object.keys(uploadedDocuments).length;
      const requiredCount = documentSteps.filter(doc => doc.required).length;
      
      if (uploadedCount >= requiredCount) {
        onUploadComplete({
          documents: uploadedDocuments,
          totalUploaded: uploadedCount,
          completedAt: new Date().toISOString()
        });
        onClose();
      } else {
        setError('Please upload all required documents before completing.');
      }
    } catch (error) {
      console.error('Completion error:', error);
      setError('Failed to complete upload. Please try again.');
    }
  };

  const isDocumentUploaded = (docId) => {
    return uploadedDocuments[docId] !== undefined;
  };

  const getCompletionPercentage = () => {
    const uploadedCount = Object.keys(uploadedDocuments).length;
    return Math.round((uploadedCount / documentSteps.length) * 100);
  };

  return (
    <div className="kyc-wizard-modal">
      <div className="modal-overlay" onClick={onClose}></div>
      <div className="wizard-content">
        {/* Header */}
        <div className="wizard-header">
          <div className="header-info">
            <Shield size={28} />
            <div>
              <h2>KYC Document Upload</h2>
              <p>Step {currentStep + 1} of {documentSteps.length}</p>
            </div>
          </div>
          <button onClick={onClose} className="close-btn">
            <X size={20} />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="wizard-progress">
          <div className="progress-track">
            <div 
              className="progress-fill" 
              style={{ width: `${((currentStep + 1) / documentSteps.length) * 100}%` }}
            />
          </div>
          <div className="progress-info">
            <span>{Object.keys(uploadedDocuments).length} of {documentSteps.length} completed</span>
            <span>{getCompletionPercentage()}% done</span>
          </div>
        </div>

        {/* Document Steps Navigation */}
        <div className="steps-navigation">
          {documentSteps.map((step, index) => (
            <div 
              key={step.id}
              className={`step-indicator ${index === currentStep ? 'active' : ''} ${isDocumentUploaded(step.id) ? 'completed' : ''}`}
            >
              {isDocumentUploaded(step.id) ? (
                <CheckCircle size={20} />
              ) : (
                <span>{index + 1}</span>
              )}
              <span className="step-label">{step.title}</span>
            </div>
          ))}
        </div>

        {/* Current Document Upload */}
        <div className="document-upload-section">
          <div className="document-header">
            <div className="document-icon">
              {currentDocument.icon}
            </div>
            <div className="document-info">
              <h3>{currentDocument.title}</h3>
              <p>{currentDocument.description}</p>
              <div className="document-meta">
                <span className={`requirement-badge ${currentDocument.required ? 'required' : 'optional'}`}>
                  {currentDocument.required ? 'Required' : 'Optional'}
                </span>
                <span className="format-info">
                  {currentDocument.formats.join(', ')} • Max {currentDocument.maxSize}
                </span>
              </div>
            </div>
          </div>

          {/* Upload Area */}
          {!isDocumentUploaded(currentDocument.id) ? (
            <div 
              className={`upload-zone ${uploading ? 'uploading' : ''}`}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onClick={openFileDialog}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileInputChange}
                accept={currentDocument.formats.map(f => `.${f.toLowerCase()}`).join(',')}
                style={{ display: 'none' }}
              />

              {uploading ? (
                <div className="upload-progress-section">
                  <div className="upload-spinner">
                    <Camera size={32} />
                  </div>
                  <h4>Uploading {currentDocument.title}...</h4>
                  <div className="progress-bar">
                    <div 
                      className="progress-fill" 
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <span className="progress-text">{Math.round(uploadProgress)}%</span>
                </div>
              ) : (
                <div className="upload-content">
                  <div className="upload-icon">
                    <Upload size={48} />
                  </div>
                  <h4>Drop your {currentDocument.title} here</h4>
                  <p>or click to browse files</p>
                  <button className="browse-btn">
                    Choose File
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="uploaded-document">
              <div className="success-icon">
                <CheckCircle size={48} />
              </div>
              <h4>✅ {currentDocument.title} uploaded successfully!</h4>
              <p>{uploadedDocuments[currentDocument.id]?.name}</p>
              <div className="uploaded-actions">
                <button 
                  className="replace-btn"
                  onClick={() => {
                    setUploadedDocuments(prev => {
                      const newDocs = { ...prev };
                      delete newDocs[currentDocument.id];
                      return newDocs;
                    });
                  }}
                >
                  Replace File
                </button>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="error-alert">
              <AlertCircle size={20} />
              <span>{error}</span>
            </div>
          )}

          {/* Tips */}
          <div className="document-tips">
            <h4>📋 Upload Tips:</h4>
            <ul>
              {currentDocument.tips.map((tip, index) => (
                <li key={index}>{tip}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Navigation Buttons */}
        <div className="wizard-actions">
          <div className="actions-left">
            <button 
              onClick={handlePrevious}
              disabled={currentStep === 0}
              className="nav-btn secondary"
            >
              <ArrowLeft size={16} />
              Previous
            </button>
          </div>

          <div className="actions-right">
            {!currentDocument.required && !isDocumentUploaded(currentDocument.id) && (
              <button onClick={handleSkip} className="skip-btn">
                Skip (Optional)
              </button>
            )}
            
            {currentStep === documentSteps.length - 1 ? (
              <button 
                onClick={handleComplete}
                className="complete-btn"
                disabled={Object.keys(uploadedDocuments).length < documentSteps.filter(d => d.required).length}
              >
                Complete KYC Upload
              </button>
            ) : (
              <button 
                onClick={handleNext}
                disabled={currentDocument.required && !isDocumentUploaded(currentDocument.id)}
                className="nav-btn primary"
              >
                Next
                <ArrowRight size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default KYCWizardUpload;
