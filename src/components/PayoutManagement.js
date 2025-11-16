import React, { useEffect, useState } from 'react';
import { 
  IndianRupee, Clock, CheckCircle, XCircle, TrendingUp, Download, 
  Calendar, CreditCard, Settings, Banknote, Plus, Edit3, Trash2,
  AlertTriangle, Bell, Eye, Filter, Search, RefreshCw
} from 'lucide-react';
import './PayoutManagement.css';

const PayoutManagement = () => {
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
  const [paymentMethodForm, setPaymentMethodForm] = useState({
    method_type: 'bank_account',
    account_holder_name: '',
    account_number: '',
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
    category: '',
    page: 1,
    limit: 20
  });

  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const API_BASE = '/api/payouts';
  const vendorId = localStorage.getItem('vendorId') || '1'; // Get from auth context

  const fetchData = async () => {
    try {
      setLoading(true);
      const headers = { 'vendor-id': vendorId };

      const [summaryRes, methodsRes, notificationsRes] = await Promise.all([
        fetch(`${API_BASE}/vendor/summary`, { headers }),
        fetch(`${API_BASE}/vendor/payment-methods`, { headers }),
        fetch(`${API_BASE}/vendor/notifications`, { headers })
      ]);

      if (summaryRes.ok) setSummary(await summaryRes.json());
      if (methodsRes.ok) setPaymentMethods(await methodsRes.json());
      if (notificationsRes.ok) setNotifications(await notificationsRes.json());

      // Fetch history and wallet transactions based on current tab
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
        headers: { 'vendor-id': vendorId }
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
      const response = await fetch(`${API_BASE}/vendor/wallet/transactions?${params}`, {
        headers: { 'vendor-id': vendorId }
      });
      if (response.ok) {
        const data = await response.json();
        setWalletTransactions(data.transactions || []);
      }
    } catch (error) {
      console.error('Error fetching wallet transactions:', error);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'history') {
      fetchPayoutHistory();
    }
  }, [historyFilters]);

  useEffect(() => {
    if (activeTab === 'wallet') {
      fetchWalletTransactions();
    }
  }, [walletFilters]);

  const formatCurrency = (amount) => 
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount || 0);

  const formatDate = (dateString) => 
    new Date(dateString).toLocaleString('en-IN');

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const handleAddPaymentMethod = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const response = await fetch(`${API_BASE}/vendor/payment-methods`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'vendor-id': vendorId
        },
        body: JSON.stringify(paymentMethodForm)
      });

      if (response.ok) {
        setShowPaymentMethodForm(false);
        setPaymentMethodForm({
          method_type: 'bank_account',
          account_holder_name: '',
          account_number: '',
          ifsc_code: '',
          bank_name: '',
          branch_name: '',
          upi_id: '',
          upi_provider: '',
          is_default: false
        });
        await fetchData();
        alert('Payment method added successfully!');
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to add payment method');
      }
    } catch (error) {
      console.error('Error adding payment method:', error);
      alert('Error adding payment method');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestPayout = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const response = await fetch(`${API_BASE}/vendor/request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'vendor-id': vendorId
        },
        body: JSON.stringify({
          ...payoutRequestForm,
          amount: parseFloat(payoutRequestForm.amount),
          payment_method_id: parseInt(payoutRequestForm.payment_method_id)
        })
      });

      if (response.ok) {
        const result = await response.json();
        setShowPayoutRequestForm(false);
        setPayoutRequestForm({
          amount: '',
          payment_method_id: '',
          vendor_notes: ''
        });
        await fetchData();
        alert(`Payout request submitted successfully! Final amount: ${formatCurrency(result.final_amount)}`);
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to request payout');
      }
    } catch (error) {
      console.error('Error requesting payout:', error);
      alert('Error requesting payout');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetDefaultPaymentMethod = async (methodId) => {
    try {
      const response = await fetch(`${API_BASE}/vendor/payment-methods/${methodId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'vendor-id': vendorId
        },
        body: JSON.stringify({ is_default: true })
      });

      if (response.ok) {
        await fetchData();
        alert('Default payment method updated!');
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to update payment method');
      }
    } catch (error) {
      console.error('Error updating payment method:', error);
      alert('Error updating payment method');
    }
  };

  const markNotificationAsRead = async (notificationId) => {
    try {
      await fetch(`${API_BASE}/vendor/notifications/${notificationId}/read`, {
        method: 'PUT',
        headers: { 'vendor-id': vendorId }
      });
      await fetchData();
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const StatusIcon = ({ status }) => {
    switch (status) {
      case 'paid':
      case 'verified':
        return <CheckCircle size={16} className="status-icon status-success" />;
      case 'pending':
      case 'approved':
        return <Clock size={16} className="status-icon status-pending" />;
      case 'processing':
        return <RefreshCw size={16} className="status-icon status-processing" />;
      case 'rejected':
      case 'failed':
        return <XCircle size={16} className="status-icon status-error" />;
      default:
        return <AlertTriangle size={16} className="status-icon status-warning" />;
    }
  };

  const renderDashboard = () => (
    <div className="dashboard-content">
      {/* Summary Cards */}
      {summary && (
        <div className="summary-grid">
          <div className="summary-card total-earnings">
            <div className="summary-icon">
              <TrendingUp size={24} />
            </div>
            <div className="summary-content">
              <div className="summary-label">Total Earnings</div>
              <div className="summary-value">{formatCurrency(summary.total_earnings)}</div>
            </div>
          </div>
          
          <div className="summary-card available-balance">
            <div className="summary-icon">
              <IndianRupee size={24} />
            </div>
            <div className="summary-content">
              <div className="summary-label">Available Balance</div>
              <div className="summary-value">{formatCurrency(summary.available_balance)}</div>
            </div>
          </div>
          
          <div className="summary-card pending-payouts">
            <div className="summary-icon">
              <Clock size={24} />
            </div>
            <div className="summary-content">
              <div className="summary-label">Pending Payouts</div>
              <div className="summary-value">{formatCurrency(summary.pending_amount)}</div>
              <div className="summary-subtext">{summary.pending_requests} requests</div>
            </div>
          </div>
          
          <div className="summary-card total-paid">
            <div className="summary-icon">
              <CheckCircle size={24} />
            </div>
            <div className="summary-content">
              <div className="summary-label">Total Paid</div>
              <div className="summary-value">{formatCurrency(summary.total_payouts)}</div>
              <div className="summary-subtext">{summary.paid_requests} payouts</div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="quick-actions">
        <button 
          className="action-btn primary"
          onClick={() => setShowPayoutRequestForm(true)}
          disabled={!summary || summary.available_balance <= 0}
        >
          <Banknote size={20} />
          Request Payout
        </button>
        
        <button 
          className="action-btn secondary"
          onClick={() => setShowPaymentMethodForm(true)}
        >
          <Plus size={20} />
          Add Payment Method
        </button>
        
        <button 
          className="action-btn secondary"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          <RefreshCw size={20} className={refreshing ? 'spinning' : ''} />
          Refresh
        </button>
      </div>

      {/* Recent Notifications */}
      {notifications.length > 0 && (
        <div className="notifications-section">
          <h3 className="section-title">
            <Bell size={20} />
            Recent Notifications
          </h3>
          <div className="notifications-list">
            {notifications.slice(0, 5).map(notification => (
              <div 
                key={notification.id} 
                className={`notification-item ${notification.is_read ? 'read' : 'unread'}`}
                onClick={() => !notification.is_read && markNotificationAsRead(notification.id)}
              >
                <div className="notification-content">
                  <div className="notification-title">{notification.title}</div>
                  <div className="notification-message">{notification.message}</div>
                  <div className="notification-time">{formatDate(notification.created_at)}</div>
                </div>
                {!notification.is_read && <div className="notification-dot"></div>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderPaymentMethods = () => (
    <div className="payment-methods-content">
      <div className="section-header">
        <h3 className="section-title">
          <CreditCard size={20} />
          Payment Methods
        </h3>
        <button 
          className="action-btn primary"
          onClick={() => setShowPaymentMethodForm(true)}
        >
          <Plus size={20} />
          Add Method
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
                  <IndianRupee size={20} />
                )}
                <span>{method.method_type === 'bank_account' ? 'Bank Account' : 'UPI'}</span>
              </div>
              <div className="method-status">
                <StatusIcon status={method.verification_status} />
                <span className={`status-text ${method.verification_status}`}>
                  {method.verification_status}
                </span>
              </div>
            </div>

            <div className="method-details">
              {method.method_type === 'bank_account' ? (
                <>
                  <div className="detail-row">
                    <span className="detail-label">Account Holder</span>
                    <span className="detail-value">{method.account_holder_name}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Bank</span>
                    <span className="detail-value">{method.bank_name}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Account Number</span>
                    <span className="detail-value">{method.masked_account_number}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">IFSC</span>
                    <span className="detail-value">{method.ifsc_code}</span>
                  </div>
                </>
              ) : (
                <div className="detail-row">
                  <span className="detail-label">UPI ID</span>
                  <span className="detail-value">{method.upi_id}</span>
                </div>
              )}
            </div>

            <div className="method-actions">
              {!method.is_default && method.verification_status === 'verified' && (
                <button 
                  className="action-btn small secondary"
                  onClick={() => handleSetDefaultPaymentMethod(method.id)}
                >
                  Set as Default
                </button>
              )}
              {method.is_default && (
                <span className="default-badge">Default</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {paymentMethods.length === 0 && (
        <div className="empty-state">
          <CreditCard size={48} />
          <h4>No Payment Methods</h4>
          <p>Add a payment method to start receiving payouts</p>
          <button 
            className="action-btn primary"
            onClick={() => setShowPaymentMethodForm(true)}
          >
            Add Payment Method
          </button>
        </div>
      )}
    </div>
  );

  const renderPayoutHistory = () => (
    <div className="history-content">
      <div className="section-header">
        <h3 className="section-title">
          <Download size={20} />
          Payout History
        </h3>
        <div className="filters">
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
          <input
            type="date"
            value={historyFilters.start_date}
            onChange={(e) => setHistoryFilters(prev => ({ ...prev, start_date: e.target.value, page: 1 }))}
            placeholder="Start Date"
          />
          <input
            type="date"
            value={historyFilters.end_date}
            onChange={(e) => setHistoryFilters(prev => ({ ...prev, end_date: e.target.value, page: 1 }))}
            placeholder="End Date"
          />
        </div>
      </div>

      <div className="history-table-container">
        <table className="history-table">
          <thead>
            <tr>
              <th>Payout ID</th>
              <th>Requested Amount</th>
              <th>Final Amount</th>
              <th>Status</th>
              <th>Method</th>
              <th>Transaction ID</th>
              <th>Requested At</th>
              <th>Processed At</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {payoutHistory.map(payout => (
              <tr key={payout.id}>
                <td className="payout-id">#{payout.id}</td>
                <td className="amount">{formatCurrency(payout.requested_amount)}</td>
                <td className="amount">{formatCurrency(payout.final_amount)}</td>
                <td className="status">
                  <div className="status-badge">
                    <StatusIcon status={payout.status} />
                    <span className={`status-text ${payout.status}`}>
                      {payout.status}
                    </span>
                  </div>
                </td>
                <td className="method">{payout.payment_method?.replace('_', ' ')}</td>
                <td className="transaction-id">{payout.transaction_id || '-'}</td>
                <td className="date">{formatDate(payout.requested_at)}</td>
                <td className="date">{payout.paid_at ? formatDate(payout.paid_at) : '-'}</td>
                <td className="notes">
                  {payout.rejection_reason || payout.vendor_notes || '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {payoutHistory.length === 0 && (
          <div className="empty-state">
            <Download size={48} />
            <h4>No Payout History</h4>
            <p>Your payout requests will appear here</p>
          </div>
        )}
      </div>
    </div>
  );

  const renderWalletTransactions = () => (
    <div className="wallet-content">
      <div className="section-header">
        <h3 className="section-title">
          <IndianRupee size={20} />
          Wallet Transactions
        </h3>
        <div className="filters">
          <select 
            value={walletFilters.type}
            onChange={(e) => setWalletFilters(prev => ({ ...prev, type: e.target.value, page: 1 }))}
          >
            <option value="">All Types</option>
            <option value="credit">Credit</option>
            <option value="debit">Debit</option>
          </select>
          <select 
            value={walletFilters.category}
            onChange={(e) => setWalletFilters(prev => ({ ...prev, category: e.target.value, page: 1 }))}
          >
            <option value="">All Categories</option>
            <option value="order_settlement">Order Settlement</option>
            <option value="payout">Payout</option>
            <option value="adjustment">Adjustment</option>
            <option value="fee">Fee</option>
            <option value="refund">Refund</option>
            <option value="commission">Commission</option>
          </select>
        </div>
      </div>

      <div className="wallet-table-container">
        <table className="wallet-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th>Category</th>
              <th>Amount</th>
              <th>Balance Before</th>
              <th>Balance After</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            {walletTransactions.map(transaction => (
              <tr key={transaction.id}>
                <td className="date">{formatDate(transaction.created_at)}</td>
                <td className={`type ${transaction.transaction_type}`}>
                  {transaction.transaction_type === 'credit' ? '+' : '-'}
                  {transaction.transaction_type}
                </td>
                <td className="category">{transaction.category.replace('_', ' ')}</td>
                <td className={`amount ${transaction.transaction_type}`}>
                  {transaction.transaction_type === 'credit' ? '+' : '-'}
                  {formatCurrency(transaction.amount)}
                </td>
                <td className="balance">{formatCurrency(transaction.balance_before)}</td>
                <td className="balance">{formatCurrency(transaction.balance_after)}</td>
                <td className="description">{transaction.description}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {walletTransactions.length === 0 && (
          <div className="empty-state">
            <IndianRupee size={48} />
            <h4>No Transactions</h4>
            <p>Your wallet transactions will appear here</p>
          </div>
        )}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="payout-management loading">
        <div className="loading-spinner">
          <RefreshCw size={32} className="spinning" />
          <p>Loading payout data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="payout-management">
      <div className="payout-header">
        <div className="header-content">
          <h1 className="page-title">
            <IndianRupee size={28} />
            Payout Management
          </h1>
          <p className="page-subtitle">Manage your earnings, payouts, and payment methods</p>
        </div>
      </div>

      <div className="payout-tabs">
        <button 
          className={`tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          <TrendingUp size={16} />
          Dashboard
        </button>
        <button 
          className={`tab-btn ${activeTab === 'methods' ? 'active' : ''}`}
          onClick={() => setActiveTab('methods')}
        >
          <CreditCard size={16} />
          Payment Methods
        </button>
        <button 
          className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <Download size={16} />
          Payout History
        </button>
        <button 
          className={`tab-btn ${activeTab === 'wallet' ? 'active' : ''}`}
          onClick={() => setActiveTab('wallet')}
        >
          <IndianRupee size={16} />
          Wallet
        </button>
      </div>

      <div className="tab-content">
        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'methods' && renderPaymentMethods()}
        {activeTab === 'history' && renderPayoutHistory()}
        {activeTab === 'wallet' && renderWalletTransactions()}
      </div>

      {/* Payment Method Form Modal */}
      {showPaymentMethodForm && (
        <div className="modal-overlay" onClick={() => setShowPaymentMethodForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add Payment Method</h3>
              <button className="close-btn" onClick={() => setShowPaymentMethodForm(false)}>
                <XCircle size={20} />
              </button>
            </div>
            
            <form onSubmit={handleAddPaymentMethod} className="payment-method-form">
              <div className="form-group">
                <label>Method Type</label>
                <select
                  value={paymentMethodForm.method_type}
                  onChange={(e) => setPaymentMethodForm(prev => ({ ...prev, method_type: e.target.value }))}
                  required
                >
                  <option value="bank_account">Bank Account</option>
                  <option value="upi">UPI</option>
                </select>
              </div>

              {paymentMethodForm.method_type === 'bank_account' ? (
                <>
                  <div className="form-group">
                    <label>Account Holder Name</label>
                    <input
                      type="text"
                      value={paymentMethodForm.account_holder_name}
                      onChange={(e) => setPaymentMethodForm(prev => ({ ...prev, account_holder_name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Account Number</label>
                    <input
                      type="text"
                      value={paymentMethodForm.account_number}
                      onChange={(e) => setPaymentMethodForm(prev => ({ ...prev, account_number: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>IFSC Code</label>
                    <input
                      type="text"
                      value={paymentMethodForm.ifsc_code}
                      onChange={(e) => setPaymentMethodForm(prev => ({ ...prev, ifsc_code: e.target.value.toUpperCase() }))}
                      pattern="[A-Z]{4}0[A-Z0-9]{6}"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Bank Name</label>
                    <input
                      type="text"
                      value={paymentMethodForm.bank_name}
                      onChange={(e) => setPaymentMethodForm(prev => ({ ...prev, bank_name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Branch Name (Optional)</label>
                    <input
                      type="text"
                      value={paymentMethodForm.branch_name}
                      onChange={(e) => setPaymentMethodForm(prev => ({ ...prev, branch_name: e.target.value }))}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="form-group">
                    <label>UPI ID</label>
                    <input
                      type="text"
                      value={paymentMethodForm.upi_id}
                      onChange={(e) => setPaymentMethodForm(prev => ({ ...prev, upi_id: e.target.value }))}
                      pattern="[\w.-]+@[\w.-]+"
                      placeholder="example@upi"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>UPI Provider (Optional)</label>
                    <input
                      type="text"
                      value={paymentMethodForm.upi_provider}
                      onChange={(e) => setPaymentMethodForm(prev => ({ ...prev, upi_provider: e.target.value }))}
                      placeholder="e.g., PhonePe, GPay, Paytm"
                    />
                  </div>
                </>
              )}

              <div className="form-group checkbox">
                <label>
                  <input
                    type="checkbox"
                    checked={paymentMethodForm.is_default}
                    onChange={(e) => setPaymentMethodForm(prev => ({ ...prev, is_default: e.target.checked }))}
                  />
                  Set as default payment method
                </label>
              </div>

              <div className="form-actions">
                <button type="button" className="action-btn secondary" onClick={() => setShowPaymentMethodForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="action-btn primary" disabled={submitting}>
                  {submitting ? 'Adding...' : 'Add Payment Method'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payout Request Form Modal */}
      {showPayoutRequestForm && (
        <div className="modal-overlay" onClick={() => setShowPayoutRequestForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Request Payout</h3>
              <button className="close-btn" onClick={() => setShowPayoutRequestForm(false)}>
                <XCircle size={20} />
              </button>
            </div>
            
            <form onSubmit={handleRequestPayout} className="payout-request-form">
              <div className="balance-info">
                <div className="balance-item">
                  <span className="balance-label">Available Balance</span>
                  <span className="balance-value">{formatCurrency(summary?.available_balance || 0)}</span>
                </div>
              </div>

              <div className="form-group">
                <label>Amount</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max={summary?.available_balance || 0}
                  value={payoutRequestForm.amount}
                  onChange={(e) => setPayoutRequestForm(prev => ({ ...prev, amount: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label>Payment Method</label>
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
                          ? `${method.bank_name} - ${method.masked_account_number}`
                          : `UPI - ${method.upi_id}`
                        }
                        {method.is_default ? ' (Default)' : ''}
                      </option>
                    ))
                  }
                </select>
              </div>

              <div className="form-group">
                <label>Notes (Optional)</label>
                <textarea
                  value={payoutRequestForm.vendor_notes}
                  onChange={(e) => setPayoutRequestForm(prev => ({ ...prev, vendor_notes: e.target.value }))}
                  placeholder="Add any notes for this payout request"
                  rows="3"
                />
              </div>

              <div className="form-actions">
                <button type="button" className="action-btn secondary" onClick={() => setShowPayoutRequestForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="action-btn primary" disabled={submitting}>
                  {submitting ? 'Requesting...' : 'Request Payout'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PayoutManagement;
