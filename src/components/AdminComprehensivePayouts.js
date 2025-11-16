import React, { useEffect, useState } from 'react';
import { 
  IndianRupee, Clock, CheckCircle, XCircle, TrendingUp, Download, 
  Calendar, CreditCard, Settings, Banknote, Plus, Edit3, Trash2,
  AlertTriangle, Bell, Eye, Filter, Search, RefreshCw, Upload,
  ArrowUpRight, ArrowDownLeft, Wallet, PiggyBank, Receipt,
  ExternalLink, Copy, Check, AlertCircle, Info, Users, FileText,
  DollarSign, Activity, BarChart3, Shield, UserCheck, UserX
} from 'lucide-react';
import './AdminComprehensivePayouts.css';

const AdminComprehensivePayouts = () => {
  const [dashboardStats, setDashboardStats] = useState(null);
  const [payoutQueue, setPayoutQueue] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [payoutConfig, setPayoutConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Form states
  const [selectedPayout, setSelectedPayout] = useState(null);
  const [showPayoutDetails, setShowPayoutDetails] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [showRejectionModal, setShowRejectionModal] = useState(false);
  
  const [approvalForm, setApprovalForm] = useState({
    approved_amount: '',
    admin_notes: ''
  });
  
  const [rejectionForm, setRejectionForm] = useState({
    rejection_reason: ''
  });
  
  const [configForm, setConfigForm] = useState({
    min_payout_amount: '',
    max_payout_amount: '',
    daily_payout_limit: '',
    monthly_payout_limit: '',
    processing_fee_percentage: '',
    processing_fee_fixed: '',
    tds_percentage: '',
    auto_approval_limit: ''
  });
  
  // Filter states
  const [queueFilters, setQueueFilters] = useState({
    status: 'pending',
    page: 1,
    limit: 20,
    sort: 'date_desc'
  });
  
  const [methodFilters, setMethodFilters] = useState({
    page: 1,
    limit: 20
  });

  // UI states
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [processingPayout, setProcessingPayout] = useState(null);

  const API_BASE = '/api/admin/payouts';
  
  // Get auth headers
  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  };

  // Fetch dashboard data
  const fetchDashboardStats = async () => {
    try {
      const response = await fetch(`${API_BASE}/dashboard/stats`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setDashboardStats(data);
      }
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    }
  };

  // Fetch payout queue
  const fetchPayoutQueue = async () => {
    try {
      const params = new URLSearchParams(queueFilters);
      const response = await fetch(`${API_BASE}/payouts/queue?${params}`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setPayoutQueue(data.payouts || []);
      }
    } catch (error) {
      console.error('Error fetching payout queue:', error);
    }
  };

  // Fetch payment methods for verification
  const fetchPaymentMethods = async () => {
    try {
      const params = new URLSearchParams(methodFilters);
      const response = await fetch(`${API_BASE}/payment-methods/pending?${params}`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setPaymentMethods(data.methods || []);
      }
    } catch (error) {
      console.error('Error fetching payment methods:', error);
    }
  };

  // Fetch payout configuration
  const fetchPayoutConfig = async () => {
    try {
      const response = await fetch(`${API_BASE}/config`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setPayoutConfig(data);
        setConfigForm({
          min_payout_amount: data.min_payout_amount || '',
          max_payout_amount: data.max_payout_amount || '',
          daily_payout_limit: data.daily_payout_limit || '',
          monthly_payout_limit: data.monthly_payout_limit || '',
          processing_fee_percentage: (data.processing_fee_percentage * 100) || '',
          processing_fee_fixed: data.processing_fee_fixed || '',
          tds_percentage: (data.tds_percentage * 100) || '',
          auto_approval_limit: data.auto_approval_limit || ''
        });
      }
    } catch (error) {
      console.error('Error fetching payout config:', error);
    }
  };

  // Fetch all data
  const fetchData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        fetchDashboardStats(),
        fetchPayoutConfig()
      ]);

      // Fetch tab-specific data
      if (activeTab === 'queue') {
        await fetchPayoutQueue();
      } else if (activeTab === 'verification') {
        await fetchPaymentMethods();
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Get payout details
  const fetchPayoutDetails = async (payoutId) => {
    try {
      const response = await fetch(`${API_BASE}/payouts/${payoutId}`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setSelectedPayout(data);
        setShowPayoutDetails(true);
      }
    } catch (error) {
      console.error('Error fetching payout details:', error);
    }
  };

  // Approve payout
  const handleApprovePayout = async (e) => {
    e.preventDefault();
    if (!selectedPayout) return;

    try {
      setSubmitting(true);
      const response = await fetch(`${API_BASE}/payouts/${selectedPayout.id}/approve`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          approved_amount: approvalForm.approved_amount ? parseFloat(approvalForm.approved_amount) : undefined,
          admin_notes: approvalForm.admin_notes
        })
      });

      if (response.ok) {
        setShowApprovalModal(false);
        setShowPayoutDetails(false);
        resetApprovalForm();
        await fetchData();
        alert('Payout approved successfully');
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to approve payout');
      }
    } catch (error) {
      console.error('Error approving payout:', error);
      alert('Failed to approve payout');
    } finally {
      setSubmitting(false);
    }
  };

  // Reject payout
  const handleRejectPayout = async (e) => {
    e.preventDefault();
    if (!selectedPayout) return;

    try {
      setSubmitting(true);
      const response = await fetch(`${API_BASE}/payouts/${selectedPayout.id}/reject`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          rejection_reason: rejectionForm.rejection_reason
        })
      });

      if (response.ok) {
        setShowRejectionModal(false);
        setShowPayoutDetails(false);
        resetRejectionForm();
        await fetchData();
        alert('Payout rejected successfully');
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to reject payout');
      }
    } catch (error) {
      console.error('Error rejecting payout:', error);
      alert('Failed to reject payout');
    } finally {
      setSubmitting(false);
    }
  };

  // Process payout
  const handleProcessPayout = async (payoutId) => {
    try {
      setProcessingPayout(payoutId);
      const response = await fetch(`${API_BASE}/payouts/${payoutId}/process`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          admin_notes: 'Processing payout'
        })
      });

      if (response.ok) {
        await fetchData();
        alert('Payout marked as processing');
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to process payout');
      }
    } catch (error) {
      console.error('Error processing payout:', error);
      alert('Failed to process payout');
    } finally {
      setProcessingPayout(null);
    }
  };

  // Mark payout as paid
  const handleMarkAsPaid = async (payoutId, transactionId, referenceNumber) => {
    try {
      const response = await fetch(`${API_BASE}/payouts/${payoutId}/paid`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          transaction_id: transactionId,
          reference_number: referenceNumber,
          admin_notes: 'Payment completed'
        })
      });

      if (response.ok) {
        await fetchData();
        alert('Payout marked as paid');
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to mark payout as paid');
      }
    } catch (error) {
      console.error('Error marking payout as paid:', error);
      alert('Failed to mark payout as paid');
    }
  };

  // Verify payment method
  const handleVerifyPaymentMethod = async (methodId, status, notes) => {
    try {
      const response = await fetch(`${API_BASE}/payment-methods/${methodId}/verify`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          verification_status: status,
          verification_notes: notes
        })
      });

      if (response.ok) {
        await fetchPaymentMethods();
        alert(`Payment method ${status} successfully`);
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to verify payment method');
      }
    } catch (error) {
      console.error('Error verifying payment method:', error);
      alert('Failed to verify payment method');
    }
  };

  // Update payout configuration
  const handleUpdateConfig = async (e) => {
    e.preventDefault();
    
    try {
      setSubmitting(true);
      const response = await fetch(`${API_BASE}/config`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          min_payout_amount: parseFloat(configForm.min_payout_amount),
          max_payout_amount: parseFloat(configForm.max_payout_amount),
          daily_payout_limit: parseFloat(configForm.daily_payout_limit),
          monthly_payout_limit: parseFloat(configForm.monthly_payout_limit),
          processing_fee_percentage: parseFloat(configForm.processing_fee_percentage) / 100,
          processing_fee_fixed: parseFloat(configForm.processing_fee_fixed),
          tds_percentage: parseFloat(configForm.tds_percentage) / 100,
          auto_approval_limit: parseFloat(configForm.auto_approval_limit)
        })
      });

      if (response.ok) {
        setShowConfigModal(false);
        await fetchPayoutConfig();
        alert('Configuration updated successfully');
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to update configuration');
      }
    } catch (error) {
      console.error('Error updating config:', error);
      alert('Failed to update configuration');
    } finally {
      setSubmitting(false);
    }
  };

  // Export reports
  const exportReports = async (format = 'excel') => {
    try {
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 1);
      const endDate = new Date();
      
      const params = new URLSearchParams({
        start_date: startDate.toISOString().split('T')[0],
        end_date: endDate.toISOString().split('T')[0],
        export: format
      });

      const response = await fetch(`${API_BASE}/reports/payouts?${params}`, {
        headers: getAuthHeaders()
      });
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `payout-report-${startDate.toISOString().split('T')[0]}-${endDate.toISOString().split('T')[0]}.${format === 'excel' ? 'xlsx' : 'csv'}`;
        a.click();
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Error exporting reports:', error);
    }
  };

  // Reset forms
  const resetApprovalForm = () => {
    setApprovalForm({
      approved_amount: '',
      admin_notes: ''
    });
  };

  const resetRejectionForm = () => {
    setRejectionForm({
      rejection_reason: ''
    });
  };

  // Format currency
  const formatCurrency = (amount) => {
    if (amount === null || amount === undefined) return '₹0.00';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    }).format(amount);
  };

  // Format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Get status info
  const getStatusInfo = (status) => {
    const statusMap = {
      pending: { label: 'Pending Review', color: 'orange', icon: Clock },
      approved: { label: 'Approved', color: 'blue', icon: CheckCircle },
      processing: { label: 'Processing', color: 'purple', icon: RefreshCw },
      paid: { label: 'Paid', color: 'green', icon: CheckCircle },
      rejected: { label: 'Rejected', color: 'red', icon: XCircle },
      failed: { label: 'Failed', color: 'red', icon: AlertTriangle }
    };
    return statusMap[status] || { label: status, color: 'gray', icon: AlertCircle };
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'queue') {
      fetchPayoutQueue();
    } else if (activeTab === 'verification') {
      fetchPaymentMethods();
    }
  }, [queueFilters, methodFilters]);

  if (loading) {
    return (
      <div className="admin-comprehensive-payouts loading">
        <div className="loading-spinner">
          <RefreshCw className="spin" size={24} />
          <p>Loading admin payout data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-comprehensive-payouts">
      {/* Header */}
      <div className="admin-payouts-header">
        <div className="header-content">
          <h1>
            <Shield size={28} />
            Payout Management
          </h1>
          <p>Manage vendor payouts, verify payment methods, and configure system settings</p>
        </div>
        
        <div className="header-actions">
          <button 
            className="btn btn-secondary"
            onClick={() => setRefreshing(true) || fetchData()}
            disabled={refreshing}
          >
            <RefreshCw size={16} className={refreshing ? 'spin' : ''} />
            Refresh
          </button>
          
          <button 
            className="btn btn-secondary"
            onClick={() => exportReports('excel')}
          >
            <Download size={16} />
            Export Report
          </button>
          
          <button 
            className="btn btn-primary"
            onClick={() => setShowConfigModal(true)}
          >
            <Settings size={16} />
            Configuration
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="admin-payouts-nav">
        <button 
          className={`nav-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          <BarChart3 size={16} />
          Dashboard
        </button>
        <button 
          className={`nav-tab ${activeTab === 'queue' ? 'active' : ''}`}
          onClick={() => setActiveTab('queue')}
        >
          <Clock size={16} />
          Payout Queue
          {dashboardStats?.payout_stats?.pending_payouts > 0 && (
            <span className="badge">{dashboardStats.payout_stats.pending_payouts}</span>
          )}
        </button>
        <button 
          className={`nav-tab ${activeTab === 'verification' ? 'active' : ''}`}
          onClick={() => setActiveTab('verification')}
        >
          <UserCheck size={16} />
          Payment Verification
          {dashboardStats?.method_stats?.pending_verification > 0 && (
            <span className="badge">{dashboardStats.method_stats.pending_verification}</span>
          )}
        </button>
        <button 
          className={`nav-tab ${activeTab === 'reports' ? 'active' : ''}`}
          onClick={() => setActiveTab('reports')}
        >
          <FileText size={16} />
          Reports
        </button>
      </div>

      {/* Dashboard Tab */}
      {activeTab === 'dashboard' && dashboardStats && (
        <div className="dashboard-content">
          {/* Stats Grid */}
          <div className="stats-grid">
            <div className="stat-card pending">
              <div className="stat-header">
                <h3>Pending Payouts</h3>
                <Clock size={20} />
              </div>
              <div className="stat-value">
                {dashboardStats.payout_stats.pending_payouts}
              </div>
              <div className="stat-amount">
                {formatCurrency(dashboardStats.payout_stats.pending_amount)}
              </div>
            </div>

            <div className="stat-card approved">
              <div className="stat-header">
                <h3>Approved Payouts</h3>
                <CheckCircle size={20} />
              </div>
              <div className="stat-value">
                {dashboardStats.payout_stats.approved_payouts}
              </div>
              <div className="stat-subtitle">Ready for processing</div>
            </div>

            <div className="stat-card processing">
              <div className="stat-header">
                <h3>Processing</h3>
                <RefreshCw size={20} />
              </div>
              <div className="stat-value">
                {dashboardStats.payout_stats.processing_payouts}
              </div>
              <div className="stat-subtitle">In progress</div>
            </div>

            <div className="stat-card paid">
              <div className="stat-header">
                <h3>Paid This Month</h3>
                <DollarSign size={20} />
              </div>
              <div className="stat-value">
                {dashboardStats.payout_stats.paid_payouts}
              </div>
              <div className="stat-amount">
                {formatCurrency(dashboardStats.payout_stats.paid_amount)}
              </div>
            </div>
          </div>

          {/* Payment Methods Stats */}
          <div className="methods-stats">
            <h3>Payment Method Verification</h3>
            <div className="methods-grid">
              <div className="method-stat">
                <div className="method-stat-header">
                  <span>Pending Verification</span>
                  <UserX size={16} />
                </div>
                <div className="method-stat-value">
                  {dashboardStats.method_stats.pending_verification}
                </div>
              </div>

              <div className="method-stat">
                <div className="method-stat-header">
                  <span>Verified Methods</span>
                  <UserCheck size={16} />
                </div>
                <div className="method-stat-value">
                  {dashboardStats.method_stats.verified_methods}
                </div>
              </div>

              <div className="method-stat">
                <div className="method-stat-header">
                  <span>Rejected Methods</span>
                  <XCircle size={16} />
                </div>
                <div className="method-stat-value">
                  {dashboardStats.method_stats.rejected_methods}
                </div>
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          {dashboardStats.recent_activity && dashboardStats.recent_activity.length > 0 && (
            <div className="recent-activity">
              <h3>Recent Activity</h3>
              <div className="activity-list">
                {dashboardStats.recent_activity.map((activity, index) => (
                  <div key={index} className="activity-item">
                    <div className="activity-icon">
                      {activity.type === 'payout' ? (
                        <ArrowUpRight size={16} />
                      ) : (
                        <CreditCard size={16} />
                      )}
                    </div>
                    <div className="activity-details">
                      <div className="activity-description">
                        {activity.type === 'payout' ? (
                          <>Payout request from <strong>{activity.vendor_name}</strong></>
                        ) : (
                          <>Payment method from <strong>{activity.vendor_name}</strong></>
                        )}
                      </div>
                      <div className="activity-meta">
                        {activity.amount && (
                          <span className="activity-amount">
                            {formatCurrency(activity.amount)}
                          </span>
                        )}
                        <span className="activity-status">
                          {activity.status}
                        </span>
                        <span className="activity-date">
                          {formatDate(activity.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Payout Queue Tab */}
      {activeTab === 'queue' && (
        <div className="queue-content">
          <div className="queue-header">
            <h3>Payout Queue</h3>
            <div className="queue-filters">
              <select 
                value={queueFilters.status}
                onChange={(e) => setQueueFilters(prev => ({ ...prev, status: e.target.value, page: 1 }))}
              >
                <option value="pending">Pending Review</option>
                <option value="approved">Approved</option>
                <option value="processing">Processing</option>
              </select>

              <select 
                value={queueFilters.sort}
                onChange={(e) => setQueueFilters(prev => ({ ...prev, sort: e.target.value, page: 1 }))}
              >
                <option value="date_desc">Newest First</option>
                <option value="date_asc">Oldest First</option>
                <option value="amount_desc">Highest Amount</option>
                <option value="amount_asc">Lowest Amount</option>
              </select>
            </div>
          </div>

          <div className="queue-table-container">
            <table className="queue-table">
              <thead>
                <tr>
                  <th>Payout ID</th>
                  <th>Vendor</th>
                  <th>Requested Amount</th>
                  <th>Final Amount</th>
                  <th>Method</th>
                  <th>Status</th>
                  <th>Requested At</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {payoutQueue.map(payout => {
                  const statusInfo = getStatusInfo(payout.status);
                  const StatusIcon = statusInfo.icon;
                  
                  return (
                    <tr key={payout.id}>
                      <td>
                        <span className="payout-id">#{payout.id}</span>
                      </td>
                      <td>
                        <div className="vendor-info">
                          <strong>{payout.business_name}</strong>
                          <small>{payout.owner_email}</small>
                        </div>
                      </td>
                      <td>{formatCurrency(payout.requested_amount)}</td>
                      <td>{formatCurrency(payout.final_amount)}</td>
                      <td>
                        <div className="payment-method">
                          {payout.method_type === 'bank_account' ? (
                            <>
                              <CreditCard size={14} />
                              {payout.bank_name}
                            </>
                          ) : (
                            <>
                              <Banknote size={14} />
                              UPI
                            </>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className={`status-badge status-${statusInfo.color}`}>
                          <StatusIcon size={14} />
                          {statusInfo.label}
                        </span>
                      </td>
                      <td>{formatDate(payout.requested_at)}</td>
                      <td>
                        <div className="action-buttons">
                          <button 
                            className="btn-icon"
                            onClick={() => fetchPayoutDetails(payout.id)}
                            title="View Details"
                          >
                            <Eye size={14} />
                          </button>
                          
                          {payout.status === 'pending' && (
                            <>
                              <button 
                                className="btn-icon success"
                                onClick={() => {
                                  setSelectedPayout(payout);
                                  setApprovalForm({
                                    approved_amount: payout.requested_amount,
                                    admin_notes: ''
                                  });
                                  setShowApprovalModal(true);
                                }}
                                title="Approve"
                              >
                                <CheckCircle size={14} />
                              </button>
                              
                              <button 
                                className="btn-icon danger"
                                onClick={() => {
                                  setSelectedPayout(payout);
                                  setShowRejectionModal(true);
                                }}
                                title="Reject"
                              >
                                <XCircle size={14} />
                              </button>
                            </>
                          )}
                          
                          {payout.status === 'approved' && (
                            <button 
                              className="btn-icon"
                              onClick={() => handleProcessPayout(payout.id)}
                              disabled={processingPayout === payout.id}
                              title="Mark as Processing"
                            >
                              {processingPayout === payout.id ? (
                                <RefreshCw className="spin" size={14} />
                              ) : (
                                <RefreshCw size={14} />
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {payoutQueue.length === 0 && (
              <div className="empty-state">
                <Clock size={48} />
                <h3>No Payouts in Queue</h3>
                <p>All payouts have been processed or there are no pending requests.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Payment Verification Tab */}
      {activeTab === 'verification' && (
        <div className="verification-content">
          <div className="verification-header">
            <h3>Payment Method Verification</h3>
          </div>

          <div className="verification-grid">
            {paymentMethods.map(method => (
              <div key={method.id} className="verification-card">
                <div className="verification-header-info">
                  <div className="vendor-info">
                    <strong>{method.business_name}</strong>
                    <small>{method.owner_email}</small>
                  </div>
                  <div className="method-type">
                    {method.method_type === 'bank_account' ? (
                      <CreditCard size={20} />
                    ) : (
                      <Banknote size={20} />
                    )}
                  </div>
                </div>

                <div className="method-details">
                  {method.method_type === 'bank_account' ? (
                    <>
                      <div className="detail-row">
                        <span>Account Holder:</span>
                        <span>{method.account_holder_name}</span>
                      </div>
                      <div className="detail-row">
                        <span>Bank:</span>
                        <span>{method.bank_name}</span>
                      </div>
                      <div className="detail-row">
                        <span>Account Number:</span>
                        <span className="account-number">{method.account_number}</span>
                      </div>
                      <div className="detail-row">
                        <span>IFSC Code:</span>
                        <span>{method.ifsc_code}</span>
                      </div>
                    </>
                  ) : (
                    <div className="detail-row">
                      <span>UPI ID:</span>
                      <span>{method.upi_id}</span>
                    </div>
                  )}
                </div>

                <div className="verification-actions">
                  <button 
                    className="btn btn-success"
                    onClick={() => handleVerifyPaymentMethod(method.id, 'verified', 'Verified by admin')}
                  >
                    <CheckCircle size={14} />
                    Verify
                  </button>
                  
                  <button 
                    className="btn btn-danger"
                    onClick={() => {
                      const reason = prompt('Enter rejection reason:');
                      if (reason) {
                        handleVerifyPaymentMethod(method.id, 'rejected', reason);
                      }
                    }}
                  >
                    <XCircle size={14} />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>

          {paymentMethods.length === 0 && (
            <div className="empty-state">
              <UserCheck size={48} />
              <h3>No Pending Verifications</h3>
              <p>All payment methods have been verified or there are no pending requests.</p>
            </div>
          )}
        </div>
      )}

      {/* Reports Tab */}
      {activeTab === 'reports' && (
        <div className="reports-content">
          <div className="reports-header">
            <h3>Payout Reports</h3>
          </div>

          <div className="reports-grid">
            <div className="report-card">
              <div className="report-header">
                <h4>Monthly Payout Report</h4>
                <FileText size={20} />
              </div>
              <p>Comprehensive report of all payouts for the current month</p>
              <button 
                className="btn btn-primary"
                onClick={() => exportReports('excel')}
              >
                <Download size={16} />
                Download Excel
              </button>
            </div>

            <div className="report-card">
              <div className="report-header">
                <h4>Vendor Earnings Summary</h4>
                <Users size={20} />
              </div>
              <p>Summary of vendor earnings and payout statistics</p>
              <button 
                className="btn btn-primary"
                onClick={() => exportReports('csv')}
              >
                <Download size={16} />
                Download CSV
              </button>
            </div>

            <div className="report-card">
              <div className="report-header">
                <h4>Payment Method Analytics</h4>
                <BarChart3 size={20} />
              </div>
              <p>Analysis of payment method usage and verification rates</p>
              <button className="btn btn-primary">
                <Eye size={16} />
                View Analytics
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payout Details Modal */}
      {showPayoutDetails && selectedPayout && (
        <div className="modal-overlay">
          <div className="modal payout-details-modal">
            <div className="modal-header">
              <h3>Payout Details - #{selectedPayout.id}</h3>
              <button 
                className="btn-icon"
                onClick={() => setShowPayoutDetails(false)}
              >
                <XCircle size={20} />
              </button>
            </div>

            <div className="modal-content">
              <div className="payout-details-grid">
                <div className="detail-section">
                  <h4>Vendor Information</h4>
                  <div className="detail-row">
                    <span>Business Name:</span>
                    <span>{selectedPayout.business_name}</span>
                  </div>
                  <div className="detail-row">
                    <span>Owner Name:</span>
                    <span>{selectedPayout.owner_name}</span>
                  </div>
                  <div className="detail-row">
                    <span>Email:</span>
                    <span>{selectedPayout.owner_email}</span>
                  </div>
                  <div className="detail-row">
                    <span>Phone:</span>
                    <span>{selectedPayout.owner_phone}</span>
                  </div>
                </div>

                <div className="detail-section">
                  <h4>Payout Information</h4>
                  <div className="detail-row">
                    <span>Requested Amount:</span>
                    <span>{formatCurrency(selectedPayout.requested_amount)}</span>
                  </div>
                  <div className="detail-row">
                    <span>Processing Fee:</span>
                    <span>{formatCurrency(selectedPayout.processing_fee)}</span>
                  </div>
                  <div className="detail-row">
                    <span>TDS Amount:</span>
                    <span>{formatCurrency(selectedPayout.tds_amount)}</span>
                  </div>
                  <div className="detail-row">
                    <span>Final Amount:</span>
                    <strong>{formatCurrency(selectedPayout.final_amount)}</strong>
                  </div>
                </div>

                <div className="detail-section">
                  <h4>Payment Method</h4>
                  {selectedPayout.method_type === 'bank_account' ? (
                    <>
                      <div className="detail-row">
                        <span>Account Holder:</span>
                        <span>{selectedPayout.account_holder_name}</span>
                      </div>
                      <div className="detail-row">
                        <span>Bank Name:</span>
                        <span>{selectedPayout.bank_name}</span>
                      </div>
                      <div className="detail-row">
                        <span>IFSC Code:</span>
                        <span>{selectedPayout.ifsc_code}</span>
                      </div>
                    </>
                  ) : (
                    <div className="detail-row">
                      <span>UPI ID:</span>
                      <span>{selectedPayout.upi_id}</span>
                    </div>
                  )}
                </div>

                <div className="detail-section">
                  <h4>Vendor Balance</h4>
                  <div className="detail-row">
                    <span>Available Balance:</span>
                    <span>{formatCurrency(selectedPayout.available_balance)}</span>
                  </div>
                  <div className="detail-row">
                    <span>Total Earnings:</span>
                    <span>{formatCurrency(selectedPayout.total_earnings)}</span>
                  </div>
                </div>
              </div>

              {selectedPayout.vendor_notes && (
                <div className="notes-section">
                  <h4>Vendor Notes</h4>
                  <p>{selectedPayout.vendor_notes}</p>
                </div>
              )}

              {selectedPayout.audit_logs && selectedPayout.audit_logs.length > 0 && (
                <div className="audit-section">
                  <h4>Audit Trail</h4>
                  <div className="audit-list">
                    {selectedPayout.audit_logs.map(log => (
                      <div key={log.id} className="audit-item">
                        <div className="audit-action">{log.action}</div>
                        <div className="audit-details">
                          <span>{log.performed_by_username || 'System'}</span>
                          <span>{formatDate(log.created_at)}</span>
                        </div>
                        {log.notes && <div className="audit-notes">{log.notes}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="modal-actions">
              {selectedPayout.status === 'pending' && (
                <>
                  <button 
                    className="btn btn-success"
                    onClick={() => setShowApprovalModal(true)}
                  >
                    <CheckCircle size={16} />
                    Approve
                  </button>
                  <button 
                    className="btn btn-danger"
                    onClick={() => setShowRejectionModal(true)}
                  >
                    <XCircle size={16} />
                    Reject
                  </button>
                </>
              )}
              <button 
                className="btn btn-secondary"
                onClick={() => setShowPayoutDetails(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Approval Modal */}
      {showApprovalModal && (
        <div className="modal-overlay">
          <div className="modal approval-modal">
            <div className="modal-header">
              <h3>Approve Payout</h3>
              <button 
                className="btn-icon"
                onClick={() => setShowApprovalModal(false)}
              >
                <XCircle size={20} />
              </button>
            </div>

            <form onSubmit={handleApprovePayout}>
              <div className="form-group">
                <label>Approved Amount</label>
                <input 
                  type="number"
                  value={approvalForm.approved_amount}
                  onChange={(e) => setApprovalForm(prev => ({ ...prev, approved_amount: e.target.value }))}
                  step="0.01"
                  min="1"
                />
                <small>Leave empty to approve the requested amount</small>
              </div>

              <div className="form-group">
                <label>Admin Notes</label>
                <textarea 
                  value={approvalForm.admin_notes}
                  onChange={(e) => setApprovalForm(prev => ({ ...prev, admin_notes: e.target.value }))}
                  rows={3}
                  placeholder="Optional notes for approval..."
                />
              </div>

              <div className="modal-actions">
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowApprovalModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn btn-success"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="spin" size={16} />
                      Approving...
                    </>
                  ) : (
                    <>
                      <CheckCircle size={16} />
                      Approve Payout
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rejection Modal */}
      {showRejectionModal && (
        <div className="modal-overlay">
          <div className="modal rejection-modal">
            <div className="modal-header">
              <h3>Reject Payout</h3>
              <button 
                className="btn-icon"
                onClick={() => setShowRejectionModal(false)}
              >
                <XCircle size={20} />
              </button>
            </div>

            <form onSubmit={handleRejectPayout}>
              <div className="form-group">
                <label>Rejection Reason *</label>
                <textarea 
                  value={rejectionForm.rejection_reason}
                  onChange={(e) => setRejectionForm(prev => ({ ...prev, rejection_reason: e.target.value }))}
                  rows={4}
                  placeholder="Please provide a clear reason for rejection..."
                  required
                />
              </div>

              <div className="modal-actions">
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowRejectionModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn btn-danger"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="spin" size={16} />
                      Rejecting...
                    </>
                  ) : (
                    <>
                      <XCircle size={16} />
                      Reject Payout
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Configuration Modal */}
      {showConfigModal && (
        <div className="modal-overlay">
          <div className="modal config-modal">
            <div className="modal-header">
              <h3>Payout Configuration</h3>
              <button 
                className="btn-icon"
                onClick={() => setShowConfigModal(false)}
              >
                <XCircle size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateConfig}>
              <div className="config-grid">
                <div className="form-group">
                  <label>Minimum Payout Amount (₹)</label>
                  <input 
                    type="number"
                    value={configForm.min_payout_amount}
                    onChange={(e) => setConfigForm(prev => ({ ...prev, min_payout_amount: e.target.value }))}
                    step="0.01"
                    min="1"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Maximum Payout Amount (₹)</label>
                  <input 
                    type="number"
                    value={configForm.max_payout_amount}
                    onChange={(e) => setConfigForm(prev => ({ ...prev, max_payout_amount: e.target.value }))}
                    step="0.01"
                    min="1"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Daily Payout Limit (₹)</label>
                  <input 
                    type="number"
                    value={configForm.daily_payout_limit}
                    onChange={(e) => setConfigForm(prev => ({ ...prev, daily_payout_limit: e.target.value }))}
                    step="0.01"
                    min="1"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Monthly Payout Limit (₹)</label>
                  <input 
                    type="number"
                    value={configForm.monthly_payout_limit}
                    onChange={(e) => setConfigForm(prev => ({ ...prev, monthly_payout_limit: e.target.value }))}
                    step="0.01"
                    min="1"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Processing Fee (%)</label>
                  <input 
                    type="number"
                    value={configForm.processing_fee_percentage}
                    onChange={(e) => setConfigForm(prev => ({ ...prev, processing_fee_percentage: e.target.value }))}
                    step="0.01"
                    min="0"
                    max="10"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Fixed Processing Fee (₹)</label>
                  <input 
                    type="number"
                    value={configForm.processing_fee_fixed}
                    onChange={(e) => setConfigForm(prev => ({ ...prev, processing_fee_fixed: e.target.value }))}
                    step="0.01"
                    min="0"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>TDS Percentage (%)</label>
                  <input 
                    type="number"
                    value={configForm.tds_percentage}
                    onChange={(e) => setConfigForm(prev => ({ ...prev, tds_percentage: e.target.value }))}
                    step="0.01"
                    min="0"
                    max="30"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Auto Approval Limit (₹)</label>
                  <input 
                    type="number"
                    value={configForm.auto_approval_limit}
                    onChange={(e) => setConfigForm(prev => ({ ...prev, auto_approval_limit: e.target.value }))}
                    step="0.01"
                    min="0"
                    required
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowConfigModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="spin" size={16} />
                      Updating...
                    </>
                  ) : (
                    <>
                      <Settings size={16} />
                      Update Configuration
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminComprehensivePayouts;
