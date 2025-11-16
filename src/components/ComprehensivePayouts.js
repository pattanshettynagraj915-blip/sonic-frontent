import React, { useEffect, useState } from 'react';
import { 
  IndianRupee, Clock, CheckCircle, XCircle, TrendingUp, Download, 
  Calendar, CreditCard, Settings, Banknote, Plus, Edit3, Trash2,
  AlertTriangle, Bell, Eye, Filter, Search, RefreshCw, Upload,
  ArrowUpRight, ArrowDownLeft, Wallet, PiggyBank, Receipt,
  ExternalLink, Copy, Check, AlertCircle, Info
} from 'lucide-react';
import './ComprehensivePayouts.css';

const ComprehensivePayouts = () => {
  const [summary, setSummary] = useState(null);
  const [payoutHistory, setPayoutHistory] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [walletTransactions, setWalletTransactions] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Form states
  const [showPaymentMethodForm, setShowPaymentMethodForm] = useState(false);
  const [showPayoutRequestForm, setShowPayoutRequestForm] = useState(false);
  const [editingPaymentMethod, setEditingPaymentMethod] = useState(null);
  
  const [paymentMethodForm, setPaymentMethodForm] = useState({
    method_type: 'bank_account',
    account_holder_name: '',
    account_number: '',
    account_number_confirm: '',
    ifsc_code: '',
    bank_name: '',
    branch_name: '',
    upi_id: '',
    upi_provider: '',
    is_default: false
  });
  
  const [payoutRequestForm, setPayoutRequestForm] = useState({
    amount: '',
    payment_method_id: '',
    vendor_notes: ''
  });
  
  // Filter states
  const [historyFilters, setHistoryFilters] = useState({
    status: '',
    start_date: '',
    end_date: '',
    page: 1,
    limit: 20
  });
  
  const [walletFilters, setWalletFilters] = useState({
    type: '',
    start_date: '',
    end_date: '',
    page: 1,
    limit: 50
  });

  // UI states
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [validatingIFSC, setValidatingIFSC] = useState(false);
  const [ifscValidation, setIfscValidation] = useState(null);
  const [payoutConfig, setPayoutConfig] = useState(null);
  const [calculatedFees, setCalculatedFees] = useState(null);
  const [copiedText, setCopiedText] = useState('');

  const API_BASE = '/api/payouts';
  
  // Get auth token
  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  };

  // Fetch all data
  const fetchData = async () => {
    try {
      setLoading(true);
      const headers = getAuthHeaders();

      const [summaryRes, methodsRes, notificationsRes] = await Promise.all([
        fetch(`${API_BASE}/vendor/summary`, { headers }),
        fetch(`${API_BASE}/vendor/payment-methods`, { headers }),
        fetch(`${API_BASE}/vendor/notifications?unread_only=true`, { headers })
      ]);

      if (summaryRes.ok) {
        const data = await summaryRes.json();
        setSummary(data.summary);
        setPayoutConfig(data.payout_config);
      }
      if (methodsRes.ok) setPaymentMethods(await methodsRes.json());
      if (notificationsRes.ok) {
        const data = await notificationsRes.json();
        setNotifications(data.notifications);
      }

      // Fetch tab-specific data
      if (activeTab === 'history') {
        await fetchPayoutHistory();
      } else if (activeTab === 'wallet') {
        await fetchWalletTransactions();
      }

    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPayoutHistory = async () => {
    try {
      const params = new URLSearchParams(historyFilters);
      const response = await fetch(`${API_BASE}/vendor/history?${params}`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setPayoutHistory(data.payouts || []);
      }
    } catch (error) {
      console.error('Error fetching payout history:', error);
    }
  };

  const fetchWalletTransactions = async () => {
    try {
      const params = new URLSearchParams(walletFilters);
      const response = await fetch(`${API_BASE}/vendor/transactions?${params}`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setWalletTransactions(data.transactions || []);
      }
    } catch (error) {
      console.error('Error fetching wallet transactions:', error);
    }
  };

  // Validate IFSC code
  const validateIFSC = async (ifscCode) => {
    if (!ifscCode || ifscCode.length !== 11) {
      setIfscValidation(null);
      return;
    }

    try {
      setValidatingIFSC(true);
      const response = await fetch(`https://ifsc.razorpay.com/${ifscCode}`);
      if (response.ok) {
        const data = await response.json();
        setIfscValidation({
          valid: true,
          bankName: data.BANK,
          branchName: data.BRANCH,
          city: data.CITY
        });
        setPaymentMethodForm(prev => ({
          ...prev,
          bank_name: data.BANK,
          branch_name: data.BRANCH
        }));
      } else {
        setIfscValidation({ valid: false, error: 'Invalid IFSC code' });
      }
    } catch (error) {
      setIfscValidation({ valid: false, error: 'Unable to validate IFSC' });
    } finally {
      setValidatingIFSC(false);
    }
  };

  // Calculate payout fees
  const calculateFees = (amount) => {
    if (!amount || !payoutConfig) return null;

    const processingFee = Math.max(
      amount * (payoutConfig.processing_fee_percentage || 0.005),
      payoutConfig.processing_fee_fixed || 5
    );
    const tdsAmount = amount * (payoutConfig.tds_percentage || 0.01);
    const finalAmount = amount - processingFee - tdsAmount;

    return {
      requestedAmount: amount,
      processingFee: Math.round(processingFee * 100) / 100,
      tdsAmount: Math.round(tdsAmount * 100) / 100,
      finalAmount: Math.round(finalAmount * 100) / 100
    };
  };

  // Handle payment method form submission
  const handlePaymentMethodSubmit = async (e) => {
    e.preventDefault();
    
    if (paymentMethodForm.method_type === 'bank_account') {
      if (paymentMethodForm.account_number !== paymentMethodForm.account_number_confirm) {
        alert('Account numbers do not match');
        return;
      }
      if (!ifscValidation?.valid) {
        alert('Please enter a valid IFSC code');
        return;
      }
    }

    try {
      setSubmitting(true);
      
      const formData = new FormData();
      Object.keys(paymentMethodForm).forEach(key => {
        if (key !== 'account_number_confirm' && paymentMethodForm[key]) {
          formData.append(key, paymentMethodForm[key]);
        }
      });

      const response = await fetch(`${API_BASE}/vendor/payment-methods`, {
        method: 'POST',
        headers: { 'Authorization': getAuthHeaders().Authorization },
        body: formData
      });

      if (response.ok) {
        setShowPaymentMethodForm(false);
        resetPaymentMethodForm();
        await fetchData();
        alert('Payment method added successfully');
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to add payment method');
      }
    } catch (error) {
      console.error('Error adding payment method:', error);
      alert('Failed to add payment method');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle payout request submission
  const handlePayoutRequestSubmit = async (e) => {
    e.preventDefault();
    
    if (!payoutRequestForm.payment_method_id) {
      alert('Please select a payment method');
      return;
    }

    const amount = parseFloat(payoutRequestForm.amount);
    if (!amount || amount <= 0) {
      alert('Please enter a valid amount');
      return;
    }

    if (amount > summary?.available_balance) {
      alert('Insufficient balance');
      return;
    }

    try {
      setSubmitting(true);
      
      const response = await fetch(`${API_BASE}/vendor/request`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          amount: amount,
          payment_method_id: parseInt(payoutRequestForm.payment_method_id),
          vendor_notes: payoutRequestForm.vendor_notes
        })
      });

      if (response.ok) {
        const result = await response.json();
        setShowPayoutRequestForm(false);
        resetPayoutRequestForm();
        await fetchData();
        alert(`Payout request submitted successfully. Status: ${result.status}`);
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to submit payout request');
      }
    } catch (error) {
      console.error('Error submitting payout request:', error);
      alert('Failed to submit payout request');
    } finally {
      setSubmitting(false);
    }
  };

  // Reset forms
  const resetPaymentMethodForm = () => {
    setPaymentMethodForm({
      method_type: 'bank_account',
      account_holder_name: '',
      account_number: '',
      account_number_confirm: '',
      ifsc_code: '',
      bank_name: '',
      branch_name: '',
      upi_id: '',
      upi_provider: '',
      is_default: false
    });
    setIfscValidation(null);
  };

  const resetPayoutRequestForm = () => {
    setPayoutRequestForm({
      amount: '',
      payment_method_id: '',
      vendor_notes: ''
    });
    setCalculatedFees(null);
  };

  // Copy to clipboard
  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(''), 2000);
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

  // Mark notification as read
  const markNotificationAsRead = async (notificationId) => {
    try {
      await fetch(`${API_BASE}/vendor/notifications/${notificationId}/read`, {
        method: 'PUT',
        headers: getAuthHeaders()
      });
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  // Export payout history
  const exportPayoutHistory = async (format = 'csv') => {
    try {
      const params = new URLSearchParams({ ...historyFilters, export: format });
      const response = await fetch(`${API_BASE}/vendor/history?${params}`, {
        headers: getAuthHeaders()
      });
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `payout-history.${format}`;
        a.click();
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Error exporting payout history:', error);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'history') {
      fetchPayoutHistory();
    } else if (activeTab === 'wallet') {
      fetchWalletTransactions();
    }
  }, [historyFilters, walletFilters]);

  useEffect(() => {
    if (payoutRequestForm.amount) {
      const fees = calculateFees(parseFloat(payoutRequestForm.amount));
      setCalculatedFees(fees);
    } else {
      setCalculatedFees(null);
    }
  }, [payoutRequestForm.amount, payoutConfig]);

  useEffect(() => {
    if (paymentMethodForm.ifsc_code && paymentMethodForm.ifsc_code.length === 11) {
      validateIFSC(paymentMethodForm.ifsc_code);
    }
  }, [paymentMethodForm.ifsc_code]);

  if (loading) {
    return (
      <div className="comprehensive-payouts loading">
        <div className="loading-spinner">
          <RefreshCw className="spin" size={24} />
          <p>Loading payout data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="comprehensive-payouts">
      {/* Header */}
      <div className="payouts-header">
        <div className="header-content">
          <h1>
            <Wallet size={28} />
            Payout Management
          </h1>
          <p>Manage your earnings, request payouts, and track payment history</p>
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
            className="btn btn-primary"
            onClick={() => setShowPayoutRequestForm(true)}
            disabled={!summary?.available_balance || summary.available_balance <= 0}
          >
            <ArrowUpRight size={16} />
            Request Payout
          </button>
        </div>
      </div>

      {/* Notifications */}
      {notifications.length > 0 && (
        <div className="notifications-bar">
          <div className="notifications-content">
            <Bell size={16} />
            <span>You have {notifications.length} unread notification{notifications.length > 1 ? 's' : ''}</span>
          </div>
          <div className="notifications-list">
            {notifications.slice(0, 3).map(notification => (
              <div key={notification.id} className="notification-item">
                <div className="notification-content">
                  <strong>{notification.title}</strong>
                  <p>{notification.message}</p>
                  <small>{formatDate(notification.created_at)}</small>
                </div>
                <button 
                  className="btn-icon"
                  onClick={() => markNotificationAsRead(notification.id)}
                >
                  <Check size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="payouts-nav">
        <button 
          className={`nav-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          <PiggyBank size={16} />
          Dashboard
        </button>
        <button 
          className={`nav-tab ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <Receipt size={16} />
          Payout History
        </button>
        <button 
          className={`nav-tab ${activeTab === 'payment-methods' ? 'active' : ''}`}
          onClick={() => setActiveTab('payment-methods')}
        >
          <CreditCard size={16} />
          Payment Methods
        </button>
        <button 
          className={`nav-tab ${activeTab === 'wallet' ? 'active' : ''}`}
          onClick={() => setActiveTab('wallet')}
        >
          <Wallet size={16} />
          Wallet Ledger
        </button>
      </div>

      {/* Dashboard Tab */}
      {activeTab === 'dashboard' && (
        <div className="dashboard-content">
          {/* Summary Cards */}
          <div className="summary-grid">
            <div className="summary-card earnings">
              <div className="card-header">
                <h3>Total Earnings</h3>
                <TrendingUp size={20} />
              </div>
              <div className="card-value">
                {formatCurrency(summary?.total_earnings)}
              </div>
              <div className="card-subtitle">Lifetime earnings</div>
            </div>

            <div className="summary-card available">
              <div className="card-header">
                <h3>Available Balance</h3>
                <Banknote size={20} />
              </div>
              <div className="card-value">
                {formatCurrency(summary?.available_balance)}
              </div>
              <div className="card-subtitle">Ready for payout</div>
            </div>

            <div className="summary-card pending">
              <div className="card-header">
                <h3>Pending Payouts</h3>
                <Clock size={20} />
              </div>
              <div className="card-value">
                {formatCurrency(summary?.pending_payouts?.amount)}
              </div>
              <div className="card-subtitle">
                {summary?.pending_payouts?.count} request{summary?.pending_payouts?.count !== 1 ? 's' : ''}
              </div>
            </div>

            <div className="summary-card paid">
              <div className="card-header">
                <h3>Total Paid</h3>
                <CheckCircle size={20} />
              </div>
              <div className="card-value">
                {formatCurrency(summary?.total_paid)}
              </div>
              <div className="card-subtitle">Successfully paid out</div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="quick-actions">
            <h3>Quick Actions</h3>
            <div className="actions-grid">
              <button 
                className="action-card"
                onClick={() => setShowPayoutRequestForm(true)}
                disabled={!summary?.available_balance || summary.available_balance <= 0}
              >
                <ArrowUpRight size={24} />
                <span>Request Payout</span>
                <small>Withdraw your earnings</small>
              </button>

              <button 
                className="action-card"
                onClick={() => setShowPaymentMethodForm(true)}
              >
                <Plus size={24} />
                <span>Add Payment Method</span>
                <small>Bank account or UPI</small>
              </button>

              <button 
                className="action-card"
                onClick={() => setActiveTab('history')}
              >
                <Receipt size={24} />
                <span>View History</span>
                <small>Track all payouts</small>
              </button>

              <button 
                className="action-card"
                onClick={() => exportPayoutHistory('csv')}
              >
                <Download size={24} />
                <span>Export Data</span>
                <small>Download reports</small>
              </button>
            </div>
          </div>

          {/* Recent Transactions */}
          {summary?.recent_transactions && summary.recent_transactions.length > 0 && (
            <div className="recent-transactions">
              <h3>Recent Transactions</h3>
              <div className="transactions-list">
                {summary.recent_transactions.map(transaction => (
                  <div key={transaction.id} className="transaction-item">
                    <div className="transaction-icon">
                      {transaction.transaction_type === 'credit' ? (
                        <ArrowDownLeft className="credit" size={16} />
                      ) : (
                        <ArrowUpRight className="debit" size={16} />
                      )}
                    </div>
                    <div className="transaction-details">
                      <div className="transaction-description">
                        {transaction.description}
                      </div>
                      <div className="transaction-date">
                        {formatDate(transaction.created_at)}
                      </div>
                    </div>
                    <div className={`transaction-amount ${transaction.transaction_type}`}>
                      {transaction.transaction_type === 'credit' ? '+' : '-'}
                      {formatCurrency(transaction.amount)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Payout History Tab */}
      {activeTab === 'history' && (
        <div className="history-content">
          <div className="history-header">
            <h3>Payout History</h3>
            <div className="history-actions">
              <button 
                className="btn btn-secondary"
                onClick={() => exportPayoutHistory('csv')}
              >
                <Download size={16} />
                Export CSV
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="history-filters">
            <div className="filter-group">
              <label>Status</label>
              <select 
                value={historyFilters.status}
                onChange={(e) => setHistoryFilters(prev => ({ ...prev, status: e.target.value, page: 1 }))}
              >
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="processing">Processing</option>
                <option value="paid">Paid</option>
                <option value="rejected">Rejected</option>
                <option value="failed">Failed</option>
              </select>
            </div>

            <div className="filter-group">
              <label>From Date</label>
              <input 
                type="date"
                value={historyFilters.start_date}
                onChange={(e) => setHistoryFilters(prev => ({ ...prev, start_date: e.target.value, page: 1 }))}
              />
            </div>

            <div className="filter-group">
              <label>To Date</label>
              <input 
                type="date"
                value={historyFilters.end_date}
                onChange={(e) => setHistoryFilters(prev => ({ ...prev, end_date: e.target.value, page: 1 }))}
              />
            </div>

            <button 
              className="btn btn-secondary"
              onClick={() => setHistoryFilters({ status: '', start_date: '', end_date: '', page: 1, limit: 20 })}
            >
              Clear Filters
            </button>
          </div>

          {/* Payout History Table */}
          <div className="history-table-container">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Payout ID</th>
                  <th>Requested Amount</th>
                  <th>Final Amount</th>
                  <th>Method</th>
                  <th>Status</th>
                  <th>Transaction ID</th>
                  <th>Requested At</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {payoutHistory.map(payout => {
                  const statusInfo = getStatusInfo(payout.status);
                  const StatusIcon = statusInfo.icon;
                  
                  return (
                    <tr key={payout.id}>
                      <td>
                        <span className="payout-id">#{payout.id}</span>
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
                      <td>
                        {payout.transaction_id ? (
                          <div className="transaction-id">
                            <span>{payout.transaction_id}</span>
                            <button 
                              className="btn-icon"
                              onClick={() => copyToClipboard(payout.transaction_id, 'Transaction ID')}
                              title="Copy Transaction ID"
                            >
                              {copiedText === 'Transaction ID' ? <Check size={12} /> : <Copy size={12} />}
                            </button>
                          </div>
                        ) : (
                          <span className="text-muted">-</span>
                        )}
                      </td>
                      <td>{formatDate(payout.requested_at)}</td>
                      <td>
                        <button className="btn-icon" title="View Details">
                          <Eye size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {payoutHistory.length === 0 && (
              <div className="empty-state">
                <Receipt size={48} />
                <h3>No Payout History</h3>
                <p>You haven't made any payout requests yet.</p>
                <button 
                  className="btn btn-primary"
                  onClick={() => setShowPayoutRequestForm(true)}
                >
                  Request Your First Payout
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Payment Methods Tab */}
      {activeTab === 'payment-methods' && (
        <div className="payment-methods-content">
          <div className="methods-header">
            <h3>Payment Methods</h3>
            <button 
              className="btn btn-primary"
              onClick={() => setShowPaymentMethodForm(true)}
            >
              <Plus size={16} />
              Add Payment Method
            </button>
          </div>

          <div className="payment-methods-grid">
            {paymentMethods.map(method => (
              <div key={method.id} className={`payment-method-card ${method.is_default ? 'default' : ''}`}>
                <div className="method-header">
                  <div className="method-type">
                    {method.method_type === 'bank_account' ? (
                      <CreditCard size={20} />
                    ) : (
                      <Banknote size={20} />
                    )}
                    <span>{method.method_type === 'bank_account' ? 'Bank Account' : 'UPI'}</span>
                  </div>
                  
                  <div className="method-status">
                    {method.verification_status === 'verified' && (
                      <span className="status-badge status-green">
                        <CheckCircle size={14} />
                        Verified
                      </span>
                    )}
                    {method.verification_status === 'pending' && (
                      <span className="status-badge status-orange">
                        <Clock size={14} />
                        Pending
                      </span>
                    )}
                    {method.verification_status === 'rejected' && (
                      <span className="status-badge status-red">
                        <XCircle size={14} />
                        Rejected
                      </span>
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
                        <span>{method.account_number_masked}</span>
                      </div>
                    </>
                  ) : (
                    <div className="detail-row">
                      <span>UPI ID:</span>
                      <span>{method.upi_id}</span>
                    </div>
                  )}
                </div>

                {method.is_default && (
                  <div className="default-badge">
                    <CheckCircle size={14} />
                    Default Method
                  </div>
                )}

                <div className="method-actions">
                  <button className="btn-icon" title="Edit">
                    <Edit3 size={14} />
                  </button>
                  <button className="btn-icon text-danger" title="Delete">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {paymentMethods.length === 0 && (
            <div className="empty-state">
              <CreditCard size={48} />
              <h3>No Payment Methods</h3>
              <p>Add a bank account or UPI ID to receive payouts.</p>
              <button 
                className="btn btn-primary"
                onClick={() => setShowPaymentMethodForm(true)}
              >
                Add Payment Method
              </button>
            </div>
          )}
        </div>
      )}

      {/* Wallet Ledger Tab */}
      {activeTab === 'wallet' && (
        <div className="wallet-content">
          <div className="wallet-header">
            <h3>Wallet Ledger</h3>
            <div className="wallet-balance">
              <span>Current Balance: </span>
              <strong>{formatCurrency(summary?.available_balance)}</strong>
            </div>
          </div>

          {/* Wallet Filters */}
          <div className="wallet-filters">
            <div className="filter-group">
              <label>Transaction Type</label>
              <select 
                value={walletFilters.type}
                onChange={(e) => setWalletFilters(prev => ({ ...prev, type: e.target.value, page: 1 }))}
              >
                <option value="">All Transactions</option>
                <option value="credit">Credits</option>
                <option value="debit">Debits</option>
              </select>
            </div>

            <div className="filter-group">
              <label>From Date</label>
              <input 
                type="date"
                value={walletFilters.start_date}
                onChange={(e) => setWalletFilters(prev => ({ ...prev, start_date: e.target.value, page: 1 }))}
              />
            </div>

            <div className="filter-group">
              <label>To Date</label>
              <input 
                type="date"
                value={walletFilters.end_date}
                onChange={(e) => setWalletFilters(prev => ({ ...prev, end_date: e.target.value, page: 1 }))}
              />
            </div>
          </div>

          {/* Wallet Transactions */}
          <div className="wallet-transactions">
            {walletTransactions.map(transaction => (
              <div key={transaction.id} className="wallet-transaction-item">
                <div className="transaction-icon">
                  {transaction.transaction_type === 'credit' ? (
                    <ArrowDownLeft className="credit" size={20} />
                  ) : (
                    <ArrowUpRight className="debit" size={20} />
                  )}
                </div>
                
                <div className="transaction-details">
                  <div className="transaction-description">
                    {transaction.description}
                  </div>
                  <div className="transaction-meta">
                    <span className="transaction-type">
                      {transaction.reference_type.replace('_', ' ').toUpperCase()}
                    </span>
                    <span className="transaction-date">
                      {formatDate(transaction.created_at)}
                    </span>
                  </div>
                </div>
                
                <div className="transaction-amounts">
                  <div className={`transaction-amount ${transaction.transaction_type}`}>
                    {transaction.transaction_type === 'credit' ? '+' : '-'}
                    {formatCurrency(transaction.amount)}
                  </div>
                  <div className="balance-after">
                    Balance: {formatCurrency(transaction.balance_after)}
                  </div>
                </div>
              </div>
            ))}

            {walletTransactions.length === 0 && (
              <div className="empty-state">
                <Wallet size={48} />
                <h3>No Transactions</h3>
                <p>Your wallet transaction history will appear here.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Payment Method Form Modal */}
      {showPaymentMethodForm && (
        <div className="modal-overlay">
          <div className="modal payment-method-modal">
            <div className="modal-header">
              <h3>Add Payment Method</h3>
              <button 
                className="btn-icon"
                onClick={() => setShowPaymentMethodForm(false)}
              >
                <XCircle size={20} />
              </button>
            </div>

            <form onSubmit={handlePaymentMethodSubmit}>
              <div className="form-group">
                <label>Payment Method Type</label>
                <div className="method-type-selector">
                  <button 
                    type="button"
                    className={`method-type-btn ${paymentMethodForm.method_type === 'bank_account' ? 'active' : ''}`}
                    onClick={() => setPaymentMethodForm(prev => ({ ...prev, method_type: 'bank_account' }))}
                  >
                    <CreditCard size={20} />
                    Bank Account
                  </button>
                  <button 
                    type="button"
                    className={`method-type-btn ${paymentMethodForm.method_type === 'upi' ? 'active' : ''}`}
                    onClick={() => setPaymentMethodForm(prev => ({ ...prev, method_type: 'upi' }))}
                  >
                    <Banknote size={20} />
                    UPI
                  </button>
                </div>
              </div>

              {paymentMethodForm.method_type === 'bank_account' && (
                <>
                  <div className="form-group">
                    <label>Account Holder Name *</label>
                    <input 
                      type="text"
                      value={paymentMethodForm.account_holder_name}
                      onChange={(e) => setPaymentMethodForm(prev => ({ ...prev, account_holder_name: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Account Number *</label>
                    <input 
                      type="text"
                      value={paymentMethodForm.account_number}
                      onChange={(e) => setPaymentMethodForm(prev => ({ ...prev, account_number: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Confirm Account Number *</label>
                    <input 
                      type="text"
                      value={paymentMethodForm.account_number_confirm}
                      onChange={(e) => setPaymentMethodForm(prev => ({ ...prev, account_number_confirm: e.target.value }))}
                      required
                    />
                    {paymentMethodForm.account_number && 
                     paymentMethodForm.account_number_confirm && 
                     paymentMethodForm.account_number !== paymentMethodForm.account_number_confirm && (
                      <div className="form-error">Account numbers do not match</div>
                    )}
                  </div>

                  <div className="form-group">
                    <label>IFSC Code *</label>
                    <input 
                      type="text"
                      value={paymentMethodForm.ifsc_code}
                      onChange={(e) => setPaymentMethodForm(prev => ({ ...prev, ifsc_code: e.target.value.toUpperCase() }))}
                      maxLength={11}
                      required
                    />
                    {validatingIFSC && (
                      <div className="form-info">
                        <RefreshCw className="spin" size={14} />
                        Validating IFSC...
                      </div>
                    )}
                    {ifscValidation?.valid && (
                      <div className="form-success">
                        <CheckCircle size={14} />
                        {ifscValidation.bankName} - {ifscValidation.branchName}
                      </div>
                    )}
                    {ifscValidation?.valid === false && (
                      <div className="form-error">
                        <XCircle size={14} />
                        {ifscValidation.error}
                      </div>
                    )}
                  </div>
                </>
              )}

              {paymentMethodForm.method_type === 'upi' && (
                <>
                  <div className="form-group">
                    <label>UPI ID *</label>
                    <input 
                      type="text"
                      value={paymentMethodForm.upi_id}
                      onChange={(e) => setPaymentMethodForm(prev => ({ ...prev, upi_id: e.target.value }))}
                      placeholder="yourname@paytm"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>UPI Provider</label>
                    <select 
                      value={paymentMethodForm.upi_provider}
                      onChange={(e) => setPaymentMethodForm(prev => ({ ...prev, upi_provider: e.target.value }))}
                    >
                      <option value="">Select Provider</option>
                      <option value="paytm">Paytm</option>
                      <option value="phonepe">PhonePe</option>
                      <option value="googlepay">Google Pay</option>
                      <option value="bhim">BHIM</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </>
              )}

              <div className="form-group">
                <label className="checkbox-label">
                  <input 
                    type="checkbox"
                    checked={paymentMethodForm.is_default}
                    onChange={(e) => setPaymentMethodForm(prev => ({ ...prev, is_default: e.target.checked }))}
                  />
                  Set as default payment method
                </label>
              </div>

              <div className="modal-actions">
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowPaymentMethodForm(false)}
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
                      Adding...
                    </>
                  ) : (
                    'Add Payment Method'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payout Request Form Modal */}
      {showPayoutRequestForm && (
        <div className="modal-overlay">
          <div className="modal payout-request-modal">
            <div className="modal-header">
              <h3>Request Payout</h3>
              <button 
                className="btn-icon"
                onClick={() => setShowPayoutRequestForm(false)}
              >
                <XCircle size={20} />
              </button>
            </div>

            <form onSubmit={handlePayoutRequestSubmit}>
              <div className="payout-summary">
                <div className="summary-item">
                  <span>Available Balance:</span>
                  <strong>{formatCurrency(summary?.available_balance)}</strong>
                </div>
                {payoutConfig && (
                  <>
                    <div className="summary-item">
                      <span>Minimum Payout:</span>
                      <span>{formatCurrency(payoutConfig.min_payout_amount)}</span>
                    </div>
                    <div className="summary-item">
                      <span>Maximum Payout:</span>
                      <span>{formatCurrency(payoutConfig.max_payout_amount)}</span>
                    </div>
                  </>
                )}
              </div>

              <div className="form-group">
                <label>Payout Amount *</label>
                <input 
                  type="number"
                  value={payoutRequestForm.amount}
                  onChange={(e) => setPayoutRequestForm(prev => ({ ...prev, amount: e.target.value }))}
                  min={payoutConfig?.min_payout_amount || 1}
                  max={Math.min(summary?.available_balance || 0, payoutConfig?.max_payout_amount || 100000)}
                  step="0.01"
                  required
                />
                {calculatedFees && (
                  <div className="fee-breakdown">
                    <div className="fee-item">
                      <span>Requested Amount:</span>
                      <span>{formatCurrency(calculatedFees.requestedAmount)}</span>
                    </div>
                    <div className="fee-item">
                      <span>Processing Fee:</span>
                      <span>-{formatCurrency(calculatedFees.processingFee)}</span>
                    </div>
                    <div className="fee-item">
                      <span>TDS (1%):</span>
                      <span>-{formatCurrency(calculatedFees.tdsAmount)}</span>
                    </div>
                    <div className="fee-item total">
                      <span>Final Amount:</span>
                      <strong>{formatCurrency(calculatedFees.finalAmount)}</strong>
                    </div>
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>Payment Method *</label>
                <select 
                  value={payoutRequestForm.payment_method_id}
                  onChange={(e) => setPayoutRequestForm(prev => ({ ...prev, payment_method_id: e.target.value }))}
                  required
                >
                  <option value="">Select Payment Method</option>
                  {paymentMethods
                    .filter(method => method.verification_status === 'verified')
                    .map(method => (
                      <option key={method.id} value={method.id}>
                        {method.method_type === 'bank_account' 
                          ? `${method.bank_name} - ${method.account_number_masked}`
                          : `UPI - ${method.upi_id}`
                        }
                        {method.is_default && ' (Default)'}
                      </option>
                    ))
                  }
                </select>
                {paymentMethods.filter(m => m.verification_status === 'verified').length === 0 && (
                  <div className="form-info">
                    <Info size={14} />
                    No verified payment methods available. Please add and verify a payment method first.
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>Notes (Optional)</label>
                <textarea 
                  value={payoutRequestForm.vendor_notes}
                  onChange={(e) => setPayoutRequestForm(prev => ({ ...prev, vendor_notes: e.target.value }))}
                  maxLength={500}
                  rows={3}
                  placeholder="Any additional notes for this payout request..."
                />
                <small>{payoutRequestForm.vendor_notes.length}/500 characters</small>
              </div>

              <div className="modal-actions">
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowPayoutRequestForm(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting || !payoutRequestForm.payment_method_id || !payoutRequestForm.amount}
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="spin" size={16} />
                      Submitting...
                    </>
                  ) : (
                    'Submit Payout Request'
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

export default ComprehensivePayouts;
