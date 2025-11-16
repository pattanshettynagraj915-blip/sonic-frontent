import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Filter, 
  Download, 
  Edit, 
  Eye, 
  AlertTriangle,
  CheckCircle,
  Clock,
  Package
} from 'lucide-react';
import './StockLevels.css';

const StockLevels = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('token');
        let vendorId = null;
        try {
          const v = JSON.parse(localStorage.getItem('vendorData') || '{}');
          vendorId = v?.id || v?.vendorId || null;
        } catch (_) {}
        const res = await fetch(`/api/inventory/vendor/${vendorId || ''}/summary`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          const mapped = (data?.products || []).map(p => ({
            id: p.product_id || p.id,
            productName: p.product_name || p.name,
            sku: p.sku,
            quantity: p.stock_on_hand,
            minQuantity: p.min_stock_level ?? 0,
            maxQuantity: p.max_stock_level ?? '',
            status: (p.stock_available <= 0) ? 'Out of Stock' : (p.stock_available <= (p.min_stock_level ?? 0)) ? 'Low Stock' : 'In Stock',
            lastUpdated: p.updated_at ? new Date(p.updated_at).toISOString().slice(0,10) : '',
            category: p.category || '',
            supplier: p.vendor_name || '',
            location: ''
          }));
          setItems(mapped);
        }
      } catch (e) {
        console.error('StockLevels load error:', e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const getStatusBadge = (status) => {
    const statusClasses = {
      'In Stock': 'status-in-stock',
      'Low Stock': 'status-low-stock',
      'Out of Stock': 'status-out-of-stock',
      'Critical': 'status-critical'
    };
    return statusClasses[status] || 'status-default';
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'In Stock':
        return <CheckCircle size={16} />;
      case 'Low Stock':
        return <AlertTriangle size={16} />;
      case 'Out of Stock':
        return <Package size={16} />;
      case 'Critical':
        return <AlertTriangle size={16} />;
      default:
        return <Clock size={16} />;
    }
  };

  const filteredData = items.filter(item => {
    const matchesSearch = item.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.sku.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === 'all' || 
                         (filterStatus === 'in-stock' && item.status === 'In Stock') ||
                         (filterStatus === 'low-stock' && item.status === 'Low Stock') ||
                         (filterStatus === 'out-of-stock' && item.status === 'Out of Stock') ||
                         (filterStatus === 'critical' && item.status === 'Critical');
    return matchesSearch && matchesFilter;
  });

  const handleUpdateStock = (id) => {
    // Handle stock update logic
    console.log('Update stock for item:', id);
  };

  const handleGenerateInvoice = (id) => {
    // Handle invoice generation logic
    console.log('Generate invoice for item:', id);
  };

  const handleDownloadReport = () => {
    // Handle report download logic
    console.log('Download stock report');
  };

  return (
    <div className="stock-levels">
      <div className="page-header">
        <div className="header-content">
          <h1>Stock Levels</h1>
          <p>Monitor and manage your inventory levels across all products.</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={handleDownloadReport}>
            <Download size={16} />
            Download Report
          </button>
        </div>
      </div>

      <div className="filters-section">
        <div className="search-box">
          <Search size={20} className="search-icon" />
          <input
            type="text"
            placeholder="Search products or SKU..."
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
            <option value="in-stock">In Stock</option>
            <option value="low-stock">Low Stock</option>
            <option value="out-of-stock">Out of Stock</option>
            <option value="critical">Critical</option>
          </select>
        </div>
      </div>

      <div className="table-container">
        <table className="stock-table">
          <thead>
            <tr>
              <th>Product Name</th>
              <th>SKU</th>
              <th>Quantity</th>
              <th>Min/Max</th>
              <th>Status</th>
              <th>Last Updated</th>
              <th>Category</th>
              <th>Supplier</th>
              <th>Location</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="10" className="loading-cell">Loading...</td>
              </tr>
            ) : filteredData.map((item) => (
              <tr key={item.id}>
                <td className="product-name">{item.productName}</td>
                <td className="sku">{item.sku}</td>
                <td className="quantity">
                  <span className={`quantity-value ${item.status.toLowerCase().replace(' ', '-')}`}>
                    {item.quantity}
                  </span>
                </td>
                <td className="min-max">
                  <span className="min-qty">{item.minQuantity}</span> / 
                  <span className="max-qty">{item.maxQuantity}</span>
                </td>
                <td>
                  <span className={`status-badge ${getStatusBadge(item.status)}`}>
                    {getStatusIcon(item.status)}
                    {item.status}
                  </span>
                </td>
                <td className="last-updated">{item.lastUpdated}</td>
                <td className="category">{item.category}</td>
                <td className="supplier">{item.supplier}</td>
                <td className="location">{item.location}</td>
                <td>
                  <div className="action-buttons">
                    <button 
                      className="btn btn-sm btn-primary"
                      onClick={() => handleUpdateStock(item.id)}
                    >
                      <Edit size={14} />
                      Update
                    </button>
                    <button 
                      className="btn btn-sm btn-secondary"
                      onClick={() => handleGenerateInvoice(item.id)}
                    >
                      <Eye size={14} />
                      Invoice
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredData.length === 0 && (
        <div className="no-results">
          <Package size={48} />
          <h3>No products found</h3>
          <p>Try adjusting your search or filter criteria.</p>
        </div>
      )}
    </div>
  );
};

export default StockLevels;
