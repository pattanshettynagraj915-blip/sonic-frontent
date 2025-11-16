import React, { useState } from 'react';
import { 
  Search, 
  Filter, 
  Download, 
  Plus, 
  Eye, 
  Edit, 
  Send,
  FileText,
  Calendar,
  IndianRupee,
  Clock,
  CheckCircle,
  XCircle
} from 'lucide-react';
import './Invoices.css';

const Invoices = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);

  const invoices = [
    {
      id: 'INV-001',
      supplier: 'Fresh Foods Ltd',
      amount: 1250.00,
      date: '2024-01-15',
      dueDate: '2024-02-15',
      status: 'Pending',
      items: 15,
      description: 'Organic fruits and vegetables delivery'
    },
    {
      id: 'INV-002',
      supplier: 'Dairy Co.',
      amount: 850.50,
      date: '2024-01-14',
      dueDate: '2024-02-14',
      status: 'Paid',
      items: 8,
      description: 'Fresh dairy products weekly order'
    },
    {
      id: 'INV-003',
      supplier: 'Bakery Supply',
      amount: 675.25,
      date: '2024-01-13',
      dueDate: '2024-02-13',
      status: 'Overdue',
      items: 12,
      description: 'Bread and pastry supplies'
    },
    {
      id: 'INV-004',
      supplier: 'Green Valley',
      amount: 2100.75,
      date: '2024-01-12',
      dueDate: '2024-02-12',
      status: 'Pending',
      items: 25,
      description: 'Organic vegetables bulk order'
    },
    {
      id: 'INV-005',
      supplier: 'Premium Meats',
      amount: 1850.00,
      date: '2024-01-11',
      dueDate: '2024-02-11',
      status: 'Paid',
      items: 18,
      description: 'Premium meat products'
    },
    {
      id: 'INV-006',
      supplier: 'Farm Fresh',
      amount: 950.30,
      date: '2024-01-10',
      dueDate: '2024-02-10',
      status: 'Pending',
      items: 10,
      description: 'Farm fresh eggs and poultry'
    }
  ];

  const getStatusBadge = (status) => {
    const statusClasses = {
      'Pending': 'status-pending',
      'Paid': 'status-paid',
      'Overdue': 'status-overdue',
      'Draft': 'status-draft'
    };
    return statusClasses[status] || 'status-default';
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Paid':
        return <CheckCircle size={16} />;
      case 'Pending':
        return <Clock size={16} />;
      case 'Overdue':
        return <XCircle size={16} />;
      default:
        return <FileText size={16} />;
    }
  };

  const filteredInvoices = invoices.filter(invoice => {
    const matchesSearch = invoice.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          invoice.supplier.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          invoice.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === 'all' || invoice.status.toLowerCase() === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const handleView = (id) => {
    console.log('View invoice:', id);
  };

  const handleEdit = (id) => {
    console.log('Edit invoice:', id);
  };

  const handleSend = (id) => {
    console.log('Send invoice:', id);
  };

  const handleDownload = (id) => {
    console.log('Download invoice:', id);
  };

  const handleAddInvoice = () => {
    setShowAddModal(true);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  const getDaysUntilDue = (dueDate) => {
    const today = new Date();
    const due = new Date(dueDate);
    const diffTime = due - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  return (
    <div className="invoices">
      <div className="page-header">
        <div className="header-content">
          <h1>Invoices</h1>
          <p>Manage supplier invoices, track payments, and monitor outstanding balances.</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-primary" onClick={handleAddInvoice}>
            <Plus size={16} />
            Create Invoice
          </button>
        </div>
      </div>

      <div className="filters-section">
        <div className="search-box">
          <Search size={20} className="search-icon" />
          <input
            type="text"
            placeholder="Search invoices, suppliers, or descriptions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        <div className="filter-dropdown">
          <Filter size={16} />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="overdue">Overdue</option>
            <option value="draft">Draft</option>
          </select>
        </div>
      </div>

      <div className="invoices-grid">
        {filteredInvoices.map((invoice) => {
          const daysUntilDue = getDaysUntilDue(invoice.dueDate);
          return (
            <div key={invoice.id} className="invoice-card">
              <div className="invoice-header">
                <div className="invoice-info">
                  <div className="invoice-id">
                    <FileText size={20} />
                    <h3>{invoice.id}</h3>
                  </div>
                  <div className="invoice-amount">
                    <IndianRupee size={16} />
                    <span>{formatCurrency(invoice.amount)}</span>
                  </div>
                </div>
                <div className="invoice-status">
                  <span className={`status-badge ${getStatusBadge(invoice.status)}`}>
                    {getStatusIcon(invoice.status)}
                    {invoice.status}
                  </span>
                </div>
              </div>

              <div className="invoice-details">
                <div className="supplier-info">
                  <h4>{invoice.supplier}</h4>
                  <p>{invoice.description}</p>
                </div>
                
                <div className="invoice-meta">
                  <div className="meta-item">
                    <Calendar size={16} />
                    <div>
                      <span className="meta-label">Date</span>
                      <span className="meta-value">{invoice.date}</span>
                    </div>
                  </div>
                  <div className="meta-item">
                    <Calendar size={16} />
                    <div>
                      <span className="meta-label">Due Date</span>
                      <span className={`meta-value ${daysUntilDue < 0 ? 'overdue' : daysUntilDue < 7 ? 'warning' : ''}`}>
                        {invoice.dueDate}
                      </span>
                    </div>
                  </div>
                  <div className="meta-item">
                    <FileText size={16} />
                    <div>
                      <span className="meta-label">Items</span>
                      <span className="meta-value">{invoice.items}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="invoice-actions">
                <button 
                  className="btn btn-sm btn-secondary"
                  onClick={() => handleView(invoice.id)}
                >
                  <Eye size={14} />
                  View
                </button>
                <button 
                  className="btn btn-sm btn-primary"
                  onClick={() => handleEdit(invoice.id)}
                >
                  <Edit size={14} />
                  Edit
                </button>
                {invoice.status === 'Pending' && (
                  <button 
                    className="btn btn-sm btn-success"
                    onClick={() => handleSend(invoice.id)}
                  >
                    <Send size={14} />
                    Send
                  </button>
                )}
                <button 
                  className="btn btn-sm btn-secondary"
                  onClick={() => handleDownload(invoice.id)}
                >
                  <Download size={14} />
                  Download
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredInvoices.length === 0 && (
        <div className="no-results">
          <FileText size={48} />
          <h3>No invoices found</h3>
          <p>Try adjusting your search or filter criteria.</p>
        </div>
      )}

      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2>Create New Invoice</h2>
              <button 
                className="modal-close"
                onClick={() => setShowAddModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <p>Invoice creation form would go here...</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Invoices;
