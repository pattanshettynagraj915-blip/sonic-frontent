import React, { useState } from 'react';
import { Search, Filter, MoreVertical, Eye, Check, X, UserPlus } from 'lucide-react';
import './Vendors.css';

const Vendors = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [selectedVendors, setSelectedVendors] = useState([]);

  const vendors = [
    { 
      id: 1, 
      name: 'Fresh Foods Co.', 
      email: 'contact@freshfoods.com', 
      phone: '+1 (555) 123-4567',
      status: 'Active', 
      joinDate: '2024-01-15',
      products: 45,
      orders: 234,
      revenue: '$12,450'
    },
    { 
      id: 2, 
      name: 'Tech Gadgets Ltd.', 
      email: 'info@techgadgets.com', 
      phone: '+1 (555) 234-5678',
      status: 'Pending', 
      joinDate: '2024-01-14',
      products: 0,
      orders: 0,
      revenue: '$0'
    },
    { 
      id: 3, 
      name: 'Fashion Store', 
      email: 'hello@fashionstore.com', 
      phone: '+1 (555) 345-6789',
      status: 'Active', 
      joinDate: '2024-01-13',
      products: 78,
      orders: 156,
      revenue: '$8,920'
    },
    { 
      id: 4, 
      name: 'Home Decor Plus', 
      email: 'support@homedecor.com', 
      phone: '+1 (555) 456-7890',
      status: 'Blocked', 
      joinDate: '2024-01-12',
      products: 23,
      orders: 12,
      revenue: '$1,200'
    },
    { 
      id: 5, 
      name: 'Sports Equipment', 
      email: 'sales@sportseq.com', 
      phone: '+1 (555) 567-8901',
      status: 'Active', 
      joinDate: '2024-01-11',
      products: 34,
      orders: 89,
      revenue: '$5,670'
    },
    { 
      id: 6, 
      name: 'Beauty Products Inc.', 
      email: 'info@beautyproducts.com', 
      phone: '+1 (555) 678-9012',
      status: 'Pending', 
      joinDate: '2024-01-10',
      products: 0,
      orders: 0,
      revenue: '$0'
    },
    { 
      id: 7, 
      name: 'Electronics Hub', 
      email: 'contact@electronicshub.com', 
      phone: '+1 (555) 789-0123',
      status: 'Active', 
      joinDate: '2024-01-09',
      products: 67,
      orders: 198,
      revenue: '$15,230'
    },
    { 
      id: 8, 
      name: 'Book Store', 
      email: 'hello@bookstore.com', 
      phone: '+1 (555) 890-1234',
      status: 'Active', 
      joinDate: '2024-01-08',
      products: 123,
      orders: 67,
      revenue: '$3,450'
    }
  ];

  const filteredVendors = vendors
    .filter(vendor => {
      const matchesSearch = vendor.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           vendor.email.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || vendor.status.toLowerCase() === statusFilter.toLowerCase();
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];
      
      if (sortBy === 'joinDate') {
        aValue = new Date(aValue);
        bValue = new Date(bValue);
      }
      
      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

  const handleSelectVendor = (vendorId) => {
    setSelectedVendors(prev => 
      prev.includes(vendorId) 
        ? prev.filter(id => id !== vendorId)
        : [...prev, vendorId]
    );
  };

  const handleSelectAll = () => {
    if (selectedVendors.length === filteredVendors.length) {
      setSelectedVendors([]);
    } else {
      setSelectedVendors(filteredVendors.map(v => v.id));
    }
  };

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
  };

  const getStatusBadge = (status) => {
    const statusClasses = {
      'Active': 'status-active',
      'Pending': 'status-pending',
      'Blocked': 'status-blocked'
    };
    return statusClasses[status] || 'status-default';
  };

  const handleApprove = (vendorId) => {
    console.log('Approving vendor:', vendorId);
    // Add approval logic here
  };

  const handleBlock = (vendorId) => {
    console.log('Blocking vendor:', vendorId);
    // Add block logic here
  };

  const handleView = (vendorId) => {
    console.log('Viewing vendor:', vendorId);
    // Add view logic here
  };

  return (
    <div className="vendors">
      <div className="vendors-header">
        <div className="header-content">
          <h1>Vendor Management</h1>
          <p>Manage and monitor all your vendors in one place</p>
        </div>
        <button className="btn btn-primary">
          <UserPlus size={20} />
          Add New Vendor
        </button>
      </div>

      <div className="vendors-filters">
        <div className="filters-left">
          <div className="search-container">
            <Search size={20} className="search-icon" />
            <input
              type="text"
              placeholder="Search vendors..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </div>
          
          <div className="filter-group">
            <Filter size={20} />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="filter-select"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="blocked">Blocked</option>
            </select>
          </div>
        </div>

        <div className="filters-right">
          <div className="results-count">
            {filteredVendors.length} of {vendors.length} vendors
          </div>
        </div>
      </div>

      <div className="vendors-table-container">
        <table className="vendors-table">
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  checked={selectedVendors.length === filteredVendors.length && filteredVendors.length > 0}
                  onChange={handleSelectAll}
                  className="checkbox"
                />
              </th>
              <th 
                className="sortable"
                onClick={() => handleSort('name')}
              >
                Vendor Name
                {sortBy === 'name' && (
                  <span className="sort-indicator">
                    {sortOrder === 'asc' ? '↑' : '↓'}
                  </span>
                )}
              </th>
              <th>Contact Info</th>
              <th 
                className="sortable"
                onClick={() => handleSort('status')}
              >
                Status
                {sortBy === 'status' && (
                  <span className="sort-indicator">
                    {sortOrder === 'asc' ? '↑' : '↓'}
                  </span>
                )}
              </th>
              <th 
                className="sortable"
                onClick={() => handleSort('joinDate')}
              >
                Join Date
                {sortBy === 'joinDate' && (
                  <span className="sort-indicator">
                    {sortOrder === 'asc' ? '↑' : '↓'}
                  </span>
                )}
              </th>
              <th>Products</th>
              <th>Orders</th>
              <th>Revenue</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredVendors.map((vendor) => (
              <tr key={vendor.id}>
                <td>
                  <input
                    type="checkbox"
                    checked={selectedVendors.includes(vendor.id)}
                    onChange={() => handleSelectVendor(vendor.id)}
                    className="checkbox"
                  />
                </td>
                <td>
                  <div className="vendor-info">
                    <div className="vendor-avatar">
                      {vendor.name.charAt(0)}
                    </div>
                    <div className="vendor-details">
                      <div className="vendor-name">{vendor.name}</div>
                      <div className="vendor-id">ID: {vendor.id}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <div className="contact-info">
                    <div className="contact-email">{vendor.email}</div>
                    <div className="contact-phone">{vendor.phone}</div>
                  </div>
                </td>
                <td>
                  <span className={`status-badge ${getStatusBadge(vendor.status)}`}>
                    {vendor.status}
                  </span>
                </td>
                <td>{vendor.joinDate}</td>
                <td className="number-cell">{vendor.products}</td>
                <td className="number-cell">{vendor.orders}</td>
                <td className="revenue-cell">{vendor.revenue}</td>
                <td>
                  <div className="action-buttons">
                    <button 
                      className="action-btn"
                      onClick={() => handleView(vendor.id)}
                      title="View Details"
                    >
                      <Eye size={16} />
                    </button>
                    {vendor.status === 'Pending' && (
                      <button 
                        className="action-btn approve"
                        onClick={() => handleApprove(vendor.id)}
                        title="Approve"
                      >
                        <Check size={16} />
                      </button>
                    )}
                    {vendor.status === 'Active' && (
                      <button 
                        className="action-btn block"
                        onClick={() => handleBlock(vendor.id)}
                        title="Block"
                      >
                        <X size={16} />
                      </button>
                    )}
                    <button className="action-btn more">
                      <MoreVertical size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedVendors.length > 0 && (
        <div className="bulk-actions">
          <div className="bulk-actions-content">
            <span>{selectedVendors.length} vendor(s) selected</span>
            <div className="bulk-buttons">
              <button className="btn btn-sm btn-success">
                <Check size={16} />
                Approve Selected
              </button>
              <button className="btn btn-sm btn-danger">
                <X size={16} />
                Block Selected
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Vendors;
