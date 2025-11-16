import React, { useEffect, useState } from 'react';
import { 
  IndianRupee, Clock, CheckCircle, XCircle, TrendingUp, Download, 
  Calendar, CreditCard, Settings, Users, AlertTriangle, Eye, 
  Filter, Search, RefreshCw, FileText, Check, X, Play,
  MoreHorizontal, Edit3, Trash2, Banknote
} from 'lucide-react';
import './AdminPayoutManagement.css';

const AdminPayoutManagement = () => {
  const [dashboardStats, setDashboardStats] = useState(null);
  const [payoutQueue, setPayoutQueue] = useState([]);
  const [selectedPayout, setSelectedPayout] = useState(null);
  const [payoutConfig, setPayoutConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Filter states
  const [queueFilters, setQueueFilters] = useState({
    status: '',
    priority: '',
    search: '',
    page: 1,
    limit: 20
  });
  
  // Form states
  const [showPayoutDetails, setShowPayoutDetails] = useState(false);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [selectedPayouts, setSelectedPayouts] = useState([]);
  const [actionForm, setActionForm] = useState({
    action: '',
    amount: '',
    notes: '',
    reason: '',
    transaction_id: '',
    reference_number: ''
  });

  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const API_BASE = '/api/admin/payout-management';
  const adminId = localStorage.getItem('adminId') || '1'; // Get from auth context

  const fetchDashboardStats = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`${API_BASE}/dashboard/stats`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        setDashboardStats(await response.json());
      }
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    }
  };

  const fetchPayoutQueue = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const params = new URLSearchParams(queueFilters);
      const response = await fetch(`${API_BASE}/payouts?${params}`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        const data = await response.json();
        setPayoutQueue(data.payouts || []);
      }
    } catch (error) {
      console.error('Error fetching payout queue:', error);
    }
  };

  const fetchPayoutConfig = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`${API_BASE}/config`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        setPayoutConfig(await response.json());
      }
    } catch (error) {
      console.error('Error fetching payout config:', error);
    }
  };

  const fetchPayoutDetails = async (payoutId) => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`${API_BASE}/payouts/${payoutId}`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        setSelectedPayout(await response.json());
        setShowPayoutDetails(true);
      }
    } catch (error) {
      console.error('Error fetching payout details:', error);
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        fetchDashboardStats(),
        fetchPayoutQueue(),
        fetchPayoutConfig()
      ]);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'queue') {
      fetchPayoutQueue();
    }
  }, [queueFilters]);

  const formatCurrency = (amount) => 
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount || 0);

  const formatDate = (dateString) => 
    new Date(dateString).toLocaleString('en-IN');

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const handlePayoutAction = async (payoutId, action, data = {}) => {
    try {
      setSubmitting(true);
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`${API_BASE}/payouts/${payoutId}/${action}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });

      if (response.ok) {
        const result = await response.json();
        alert(result.message);
        await fetchData();
        setShowPayoutDetails(false);
        setActionForm({
          action: '',
          amount: '',
          notes: '',
          reason: '',
          transaction_id: '',
          reference_number: ''
        });
      } else {
        const error = await response.json();
        alert(error.error || `Failed to ${action} payout`);
      }
    } catch (error) {
      console.error(`Error ${action} payout:`, error);
      alert(`Error ${action} payout`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBulkApprove = async () => {
    try {
      setSubmitting(true);
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`${API_BASE}/payouts/bulk/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          payout_ids: selectedPayouts,
          admin_notes: actionForm.notes
        })
      });

      if (response.ok) {
        const result = await response.json();
        alert(result.message);
        await fetchData();
        setSelectedPayouts([]);
        setShowBulkActions(false);
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to bulk approve payouts');
      }
    } catch (error) {
      console.error('Error bulk approving payouts:', error);
      alert('Error bulk approving payouts');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfigUpdate = async (updates) => {
    try {
      setSubmitting(true);
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`${API_BASE}/config`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updates)
      });

      if (response.ok) {
        alert('Configuration updated successfully');
        await fetchPayoutConfig();
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to update configuration');
      }
    } catch (error) {
      console.error('Error updating configuration:', error);
      alert('Error updating configuration');
    } finally {
      setSubmitting(false);
    }
  };

  const StatusIcon = ({ status }) => {
    switch (status) {
      case 'paid':
        return <CheckCircle size={16} className="status-icon status-success" />;
      case 'pending':
        return <Clock size={16} className="status-icon status-pending" />;
      case 'approved':
        return <Check size={16} className="status-icon status-approved" />;
      case 'processing':
        return <RefreshCw size={16} className="status-icon status-processing" />;
      case 'rejected':
      case 'failed':
        return <XCircle size={16} className="status-icon status-error" />;
      default:
        return <AlertTriangle size={16} className="status-icon status-warning" />;
    }
  };

  const PriorityBadge = ({ priority }) => (
    <span className={`priority-badge priority-${priority}`}>
      {priority}
    </span>
  );

  const renderDashboard = () => (
    <div className="admin-dashboard-content">
      {/* Stats Grid */}
      {dashboardStats && (
        <div className="stats-grid">
          <div className="stat-card total-requests">
            <div className="stat-icon">
              <FileText size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-label">Total Payouts</div>
              <div className="stat-value">{dashboardStats.payout_stats?.total_payouts || 0}</div>
              <div className="stat-subtext">Last 30 days</div>
            </div>
          </div>
          
          <div className="stat-card pending-requests">
            <div className="stat-icon">
              <Clock size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-label">Pending Approval</div>
              <div className="stat-value">{dashboardStats.payout_stats?.pending_payouts || 0}</div>
              <div className="stat-subtext">{formatCurrency(dashboardStats.payout_stats?.pending_amount || 0)}</div>
            </div>
          </div>
          
          <div className="stat-card approved-requests">
            <div className="stat-icon">
              <Check size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-label">Approved</div>
              <div className="stat-value">{dashboardStats.payout_stats?.approved_payouts || 0}</div>
              <div className="stat-subtext">{formatCurrency(dashboardStats.payout_stats?.approved_amount || 0)}</div>
            </div>
          </div>
          
          <div className="stat-card processing-requests">
            <div className="stat-icon">
              <RefreshCw size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-label">Processing</div>
              <div className="stat-value">{dashboardStats.payout_stats?.processing_payouts || 0}</div>
              <div className="stat-subtext">{formatCurrency(dashboardStats.payout_stats?.processing_amount || 0)}</div>
            </div>
          </div>
          
          <div className="stat-card paid-requests">
            <div className="stat-icon">
              <CheckCircle size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-label">Completed</div>
              <div className="stat-value">{dashboardStats.payout_stats?.paid_payouts || 0}</div>
              <div className="stat-subtext">{formatCurrency(dashboardStats.payout_stats?.paid_amount || 0)}</div>
            </div>
          </div>
          
          <div className="stat-card rejected-requests">
            <div className="stat-icon">
              <XCircle size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-label">Rejected</div>
              <div className="stat-value">{dashboardStats.payout_stats?.rejected_payouts || 0}</div>
              <div className="stat-subtext">Requires review</div>
            </div>
          </div>
        </div>
      )}

      {/* Charts and Trends */}
      {dashboardStats?.trends && dashboardStats.trends.length > 0 && (
        <div className="trends-section">
          <h3 className="section-title">
            <TrendingUp size={20} />
            Payout Trends (Last 7 Days)
          </h3>
          <div className="trends-chart">
            <div className="chart-placeholder">
              <div className="chart-bars">
                {dashboardStats.trends.map((day, index) => (
                  <div key={index} className="chart-bar">
                    <div 
                      className="bar-fill" 
                      style={{ 
                        height: `${Math.max(10, (day.payout_count / Math.max(...dashboardStats.trends.map(d => d.payout_count))) * 100)}%` 
                      }}
                    ></div>
                    <div className="bar-label">{new Date(day.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</div>
                    <div className="bar-value">{day.payout_count}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payment Method Distribution */}
      {dashboardStats?.method_stats && dashboardStats.method_stats.length > 0 && (
        <div className="method-stats-section">
          <h3 className="section-title">
            <CreditCard size={20} />
            Payment Method Distribution
          </h3>
          <div className="method-stats-grid">
            {dashboardStats.method_stats.map((method, index) => (
              <div key={index} className="method-stat-card">
                <div className="method-icon">
                  {method.payment_method === 'bank_transfer' ? <Banknote size={24} /> : <CreditCard size={24} />}
                </div>
                <div className="method-content">
                  <div className="method-name">{method.payment_method.replace('_', ' ').toUpperCase()}</div>
                  <div className="method-count">{method.count} payouts</div>
                  <div className="method-amount">{formatCurrency(method.total_amount)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Vendors */}
      {dashboardStats?.top_vendors && dashboardStats.top_vendors.length > 0 && (
        <div className="top-vendors-section">
          <h3 className="section-title">
            <Users size={20} />
            Top Vendors by Payout Volume
          </h3>
          <div className="top-vendors-list">
            {dashboardStats.top_vendors.slice(0, 5).map((vendor, index) => (
              <div key={index} className="vendor-item">
                <div className="vendor-rank">#{index + 1}</div>
                <div className="vendor-info">
                  <div className="vendor-name">{vendor.shop_name}</div>
                  <div className="vendor-owner">{vendor.owner_name}</div>
                </div>
                <div className="vendor-stats">
                  <div className="vendor-count">{vendor.payout_count} payouts</div>
                  <div className="vendor-amount">{formatCurrency(vendor.total_paid)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="quick-actions">
        <button 
          className="action-btn primary"
          onClick={() => setActiveTab('queue')}
        >
          <Eye size={20} />
          View Queue
        </button>
        
        <button 
          className="action-btn secondary"
          onClick={() => setActiveTab('config')}
        >
          <Settings size={20} />
          Configuration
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

      {/* Recent Activity */}
      {dashboardStats?.recent_activity && (
        <div className="recent-activity">
          <h3 className="section-title">
            <TrendingUp size={20} />
            Recent Activity
          </h3>
          <div className="activity-list">
            {dashboardStats.recent_activity.map((activity, index) => (
              <div key={index} className="activity-item">
                <div className="activity-content">
                  <div className="activity-action">{activity.action}</div>
                  <div className="activity-details">
                    Payout #{activity.payout_id} - {formatCurrency(activity.requested_amount)}
                    <br />
                    <span className="activity-vendor">{activity.vendor_name}</span>
                  </div>
                </div>
                <div className="activity-meta">
                  <div className="activity-admin">{activity.username}</div>
                  <div className="activity-time">{formatDate(activity.created_at)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderPayoutQueue = () => (
    <div className="queue-content">
      <div className="queue-header">
        <h3 className="section-title">
          <Users size={20} />
          Payout Queue
        </h3>
        <div className="queue-actions">
          {selectedPayouts.length > 0 && (
            <button 
              className="action-btn primary"
              onClick={() => setShowBulkActions(true)}
            >
              Bulk Actions ({selectedPayouts.length})
            </button>
          )}
          <button 
            className="action-btn secondary"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw size={20} className={refreshing ? 'spinning' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="queue-filters">
        <div className="filter-group">
          <input
            type="text"
            placeholder="Search vendor or payout ID..."
            value={queueFilters.search}
            onChange={(e) => setQueueFilters(prev => ({ ...prev, search: e.target.value, page: 1 }))}
          />
          <Search size={16} className="search-icon" />
        </div>
        
        <select 
          value={queueFilters.status}
          onChange={(e) => setQueueFilters(prev => ({ ...prev, status: e.target.value, page: 1 }))}
        >
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="processing">Processing</option>
        </select>
        
        <select 
          value={queueFilters.priority}
          onChange={(e) => setQueueFilters(prev => ({ ...prev, priority: e.target.value, page: 1 }))}
        >
          <option value="">All Priority</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="normal">Normal</option>
          <option value="low">Low</option>
        </select>
      </div>

      {/* Queue Table */}
      <div className="queue-table-container">
        <table className="queue-table">
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  checked={selectedPayouts.length === payoutQueue.length && payoutQueue.length > 0}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedPayouts(payoutQueue.map(p => p.id));
                    } else {
                      setSelectedPayouts([]);
                    }
                  }}
                />
              </th>
              <th>Payout ID</th>
              <th>Vendor</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Priority</th>
              <th>Method</th>
              <th>Requested</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {payoutQueue.map(payout => (
              <tr key={payout.id} className={`priority-${payout.priority}`}>
                <td>
                  <input
                    type="checkbox"
                    checked={selectedPayouts.includes(payout.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedPayouts(prev => [...prev, payout.id]);
                      } else {
                        setSelectedPayouts(prev => prev.filter(id => id !== payout.id));
                      }
                    }}
                  />
                </td>
                <td className="payout-id">#{payout.id}</td>
                <td className="vendor-info">
                  <div className="vendor-name">{payout.vendor_name}</div>
                  <div className="vendor-contact">{payout.owner_email}</div>
                </td>
                <td className="amount">
                  <div className="requested-amount">{formatCurrency(payout.requested_amount)}</div>
                  {payout.approved_amount && payout.approved_amount !== payout.requested_amount && (
                    <div className="approved-amount">Approved: {formatCurrency(payout.approved_amount)}</div>
                  )}
                </td>
                <td className="status">
                  <div className="status-badge">
                    <StatusIcon status={payout.status} />
                    <span className={`status-text ${payout.status}`}>
                      {payout.status}
                    </span>
                  </div>
                </td>
                <td className="priority">
                  <PriorityBadge priority={payout.priority} />
                </td>
                <td className="method">
                  <div className="method-type">{payout.method_type}</div>
                  <div className="method-details">
                    {payout.method_type === 'bank_account' 
                      ? payout.bank_name 
                      : payout.upi_id
                    }
                  </div>
                </td>
                <td className="date">{formatDate(payout.requested_at)}</td>
                <td className="actions">
                  <button 
                    className="action-btn small secondary"
                    onClick={() => fetchPayoutDetails(payout.id)}
                  >
                    <Eye size={14} />
                    View
                  </button>
                  {payout.status === 'pending' && (
                    <>
                      <button 
                        className="action-btn small success"
                        onClick={() => handlePayoutAction(payout.id, 'approve')}
                      >
                        <Check size={14} />
                        Approve
                      </button>
                      <button 
                        className="action-btn small danger"
                        onClick={() => {
                          const reason = prompt('Rejection reason:');
                          if (reason) {
                            handlePayoutAction(payout.id, 'reject', { rejection_reason: reason });
                          }
                        }}
                      >
                        <X size={14} />
                        Reject
                      </button>
                    </>
                  )}
                  {payout.status === 'approved' && (
                    <button 
                      className="action-btn small primary"
                      onClick={() => handlePayoutAction(payout.id, 'processing')}
                    >
                      <Play size={14} />
                      Process
                    </button>
                  )}
                  {payout.status === 'processing' && (
                    <button 
                      className="action-btn small success"
                      onClick={() => {
                        const transactionId = prompt('Transaction ID:');
                        if (transactionId) {
                          handlePayoutAction(payout.id, 'paid', { transaction_id: transactionId });
                        }
                      }}
                    >
                      <CheckCircle size={14} />
                      Mark Paid
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {payoutQueue.length === 0 && (
          <div className="empty-state">
            <Users size={48} />
            <h4>No Payouts in Queue</h4>
            <p>All payout requests have been processed</p>
          </div>
        )}
      </div>
    </div>
  );

  const renderConfiguration = () => (
    <div className="config-content">
      <div className="section-header">
        <h3 className="section-title">
          <Settings size={20} />
          Payout Configuration
        </h3>
      </div>

      {payoutConfig && (
        <div className="config-form">
          <div className="config-section">
            <h4>Amount Limits</h4>
            <div className="config-grid">
              <div className="config-field">
                <label>Minimum Payout Amount</label>
                <input
                  type="number"
                  step="0.01"
                  value={payoutConfig.min_payout_amount}
                  onChange={(e) => setPayoutConfig(prev => ({ ...prev, min_payout_amount: e.target.value }))}
                />
              </div>
              <div className="config-field">
                <label>Maximum Payout Amount</label>
                <input
                  type="number"
                  step="0.01"
                  value={payoutConfig.max_payout_amount}
                  onChange={(e) => setPayoutConfig(prev => ({ ...prev, max_payout_amount: e.target.value }))}
                />
              </div>
              <div className="config-field">
                <label>Auto Approval Limit</label>
                <input
                  type="number"
                  step="0.01"
                  value={payoutConfig.auto_approval_limit}
                  onChange={(e) => setPayoutConfig(prev => ({ ...prev, auto_approval_limit: e.target.value }))}
                />
              </div>
            </div>
          </div>

          <div className="config-section">
            <h4>Fees & Charges</h4>
            <div className="config-grid">
              <div className="config-field">
                <label>Processing Fee (%)</label>
                <input
                  type="number"
                  step="0.0001"
                  value={payoutConfig.processing_fee_percentage}
                  onChange={(e) => setPayoutConfig(prev => ({ ...prev, processing_fee_percentage: e.target.value }))}
                />
              </div>
              <div className="config-field">
                <label>Fixed Processing Fee</label>
                <input
                  type="number"
                  step="0.01"
                  value={payoutConfig.processing_fee_fixed}
                  onChange={(e) => setPayoutConfig(prev => ({ ...prev, processing_fee_fixed: e.target.value }))}
                />
              </div>
              <div className="config-field">
                <label>TDS Percentage (%)</label>
                <input
                  type="number"
                  step="0.0001"
                  value={payoutConfig.tds_percentage}
                  onChange={(e) => setPayoutConfig(prev => ({ ...prev, tds_percentage: e.target.value }))}
                />
              </div>
            </div>
          </div>

          <div className="config-section">
            <h4>Daily & Monthly Limits</h4>
            <div className="config-grid">
              <div className="config-field">
                <label>Daily Payout Limit</label>
                <input
                  type="number"
                  step="0.01"
                  value={payoutConfig.daily_payout_limit}
                  onChange={(e) => setPayoutConfig(prev => ({ ...prev, daily_payout_limit: e.target.value }))}
                />
              </div>
              <div className="config-field">
                <label>Monthly Payout Limit</label>
                <input
                  type="number"
                  step="0.01"
                  value={payoutConfig.monthly_payout_limit}
                  onChange={(e) => setPayoutConfig(prev => ({ ...prev, monthly_payout_limit: e.target.value }))}
                />
              </div>
            </div>
          </div>

          <div className="config-actions">
            <button 
              className="action-btn primary"
              onClick={() => handleConfigUpdate(payoutConfig)}
              disabled={submitting}
            >
              {submitting ? 'Saving...' : 'Save Configuration'}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  if (loading) {
    return (
      <div className="admin-payout-management loading">
        <div className="loading-spinner">
          <RefreshCw size={32} className="spinning" />
          <p>Loading admin payout data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-payout-management">
      <div className="admin-header">
        <div className="header-content">
          <h1 className="page-title">
            <IndianRupee size={28} />
            Admin Payout Management
          </h1>
          <p className="page-subtitle">Manage vendor payouts, approvals, and system configuration</p>
        </div>
      </div>

      <div className="admin-tabs">
        <button 
          className={`tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          <TrendingUp size={16} />
          Dashboard
        </button>
        <button 
          className={`tab-btn ${activeTab === 'queue' ? 'active' : ''}`}
          onClick={() => setActiveTab('queue')}
        >
          <Users size={16} />
          Payout Queue
        </button>
        <button 
          className={`tab-btn ${activeTab === 'config' ? 'active' : ''}`}
          onClick={() => setActiveTab('config')}
        >
          <Settings size={16} />
          Configuration
        </button>
      </div>

      <div className="tab-content">
        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'queue' && renderPayoutQueue()}
        {activeTab === 'config' && renderConfiguration()}
      </div>

      {/* Payout Details Modal */}
      {showPayoutDetails && selectedPayout && (
        <div className="modal-overlay" onClick={() => setShowPayoutDetails(false)}>
          <div className="modal-content large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Payout Details - #{selectedPayout.id}</h3>
              <button className="close-btn" onClick={() => setShowPayoutDetails(false)}>
                <XCircle size={20} />
              </button>
            </div>
            
            <div className="payout-details">
              <div className="details-grid">
                <div className="detail-section">
                  <h4>Vendor Information</h4>
                  <div className="detail-item">
                    <span className="detail-label">Business Name</span>
                    <span className="detail-value">{selectedPayout.vendor_name}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Owner</span>
                    <span className="detail-value">{selectedPayout.owner_name}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Email</span>
                    <span className="detail-value">{selectedPayout.owner_email}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Phone</span>
                    <span className="detail-value">{selectedPayout.owner_phone}</span>
                  </div>
                </div>

                <div className="detail-section">
                  <h4>Payout Information</h4>
                  <div className="detail-item">
                    <span className="detail-label">Requested Amount</span>
                    <span className="detail-value">{formatCurrency(selectedPayout.requested_amount)}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Final Amount</span>
                    <span className="detail-value">{formatCurrency(selectedPayout.final_amount)}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Processing Fee</span>
                    <span className="detail-value">{formatCurrency(selectedPayout.processing_fee)}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">TDS Amount</span>
                    <span className="detail-value">{formatCurrency(selectedPayout.tds_amount)}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Status</span>
                    <span className="detail-value">
                      <div className="status-badge">
                        <StatusIcon status={selectedPayout.status} />
                        {selectedPayout.status}
                      </div>
                    </span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Priority</span>
                    <span className="detail-value">
                      <PriorityBadge priority={selectedPayout.priority} />
                    </span>
                  </div>
                </div>

                <div className="detail-section">
                  <h4>Payment Method</h4>
                  <div className="detail-item">
                    <span className="detail-label">Type</span>
                    <span className="detail-value">{selectedPayout.method_type}</span>
                  </div>
                  {selectedPayout.method_type === 'bank_account' ? (
                    <>
                      <div className="detail-item">
                        <span className="detail-label">Account Holder</span>
                        <span className="detail-value">{selectedPayout.account_holder_name}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">Bank</span>
                        <span className="detail-value">{selectedPayout.bank_name}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">IFSC</span>
                        <span className="detail-value">{selectedPayout.ifsc_code}</span>
                      </div>
                    </>
                  ) : (
                    <div className="detail-item">
                      <span className="detail-label">UPI ID</span>
                      <span className="detail-value">{selectedPayout.upi_id}</span>
                    </div>
                  )}
                </div>

                <div className="detail-section">
                  <h4>Timeline</h4>
                  <div className="detail-item">
                    <span className="detail-label">Requested At</span>
                    <span className="detail-value">{formatDate(selectedPayout.requested_at)}</span>
                  </div>
                  {selectedPayout.approved_at && (
                    <div className="detail-item">
                      <span className="detail-label">Approved At</span>
                      <span className="detail-value">{formatDate(selectedPayout.approved_at)}</span>
                    </div>
                  )}
                  {selectedPayout.processing_at && (
                    <div className="detail-item">
                      <span className="detail-label">Processing At</span>
                      <span className="detail-value">{formatDate(selectedPayout.processing_at)}</span>
                    </div>
                  )}
                  {selectedPayout.paid_at && (
                    <div className="detail-item">
                      <span className="detail-label">Paid At</span>
                      <span className="detail-value">{formatDate(selectedPayout.paid_at)}</span>
                    </div>
                  )}
                </div>
              </div>

              {selectedPayout.vendor_notes && (
                <div className="notes-section">
                  <h4>Vendor Notes</h4>
                  <p>{selectedPayout.vendor_notes}</p>
                </div>
              )}

              {selectedPayout.admin_notes && (
                <div className="notes-section">
                  <h4>Admin Notes</h4>
                  <p>{selectedPayout.admin_notes}</p>
                </div>
              )}

              {selectedPayout.rejection_reason && (
                <div className="notes-section">
                  <h4>Rejection Reason</h4>
                  <p>{selectedPayout.rejection_reason}</p>
                </div>
              )}

              {/* Audit Logs */}
              {selectedPayout.audit_logs && selectedPayout.audit_logs.length > 0 && (
                <div className="audit-section">
                  <h4>Audit Trail</h4>
                  <div className="audit-logs">
                    {selectedPayout.audit_logs.map(log => (
                      <div key={log.id} className="audit-item">
                        <div className="audit-action">{log.action}</div>
                        <div className="audit-details">
                          {log.performed_by_username && (
                            <span>by {log.performed_by_username}</span>
                          )}
                          <span>{formatDate(log.created_at)}</span>
                        </div>
                        {log.notes && <div className="audit-notes">{log.notes}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="detail-actions">
                {selectedPayout.status === 'pending' && (
                  <>
                    <button 
                      className="action-btn success"
                      onClick={() => handlePayoutAction(selectedPayout.id, 'approve')}
                      disabled={submitting}
                    >
                      <Check size={16} />
                      Approve
                    </button>
                    <button 
                      className="action-btn danger"
                      onClick={() => {
                        const reason = prompt('Rejection reason:');
                        if (reason) {
                          handlePayoutAction(selectedPayout.id, 'reject', { rejection_reason: reason });
                        }
                      }}
                      disabled={submitting}
                    >
                      <X size={16} />
                      Reject
                    </button>
                  </>
                )}
                {selectedPayout.status === 'approved' && (
                  <button 
                    className="action-btn primary"
                    onClick={() => handlePayoutAction(selectedPayout.id, 'processing')}
                    disabled={submitting}
                  >
                    <Play size={16} />
                    Mark as Processing
                  </button>
                )}
                {selectedPayout.status === 'processing' && (
                  <button 
                    className="action-btn success"
                    onClick={() => {
                      const transactionId = prompt('Transaction ID:');
                      if (transactionId) {
                        handlePayoutAction(selectedPayout.id, 'paid', { transaction_id: transactionId });
                      }
                    }}
                    disabled={submitting}
                  >
                    <CheckCircle size={16} />
                    Mark as Paid
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Actions Modal */}
      {showBulkActions && (
        <div className="modal-overlay" onClick={() => setShowBulkActions(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Bulk Actions ({selectedPayouts.length} payouts)</h3>
              <button className="close-btn" onClick={() => setShowBulkActions(false)}>
                <XCircle size={20} />
              </button>
            </div>
            
            <div className="bulk-actions-form">
              <div className="form-group">
                <label>Action</label>
                <select
                  value={actionForm.action}
                  onChange={(e) => setActionForm(prev => ({ ...prev, action: e.target.value }))}
                >
                  <option value="">Select Action</option>
                  <option value="approve">Bulk Approve</option>
                </select>
              </div>

              <div className="form-group">
                <label>Notes</label>
                <textarea
                  value={actionForm.notes}
                  onChange={(e) => setActionForm(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Add notes for this bulk action"
                  rows="3"
                />
              </div>

              <div className="form-actions">
                <button 
                  type="button" 
                  className="action-btn secondary" 
                  onClick={() => setShowBulkActions(false)}
                >
                  Cancel
                </button>
                <button 
                  className="action-btn primary" 
                  onClick={handleBulkApprove}
                  disabled={submitting || !actionForm.action}
                >
                  {submitting ? 'Processing...' : 'Execute Action'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPayoutManagement;
