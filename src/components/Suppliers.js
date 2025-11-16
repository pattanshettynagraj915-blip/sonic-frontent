import React, { useState } from 'react';
import { 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  Phone, 
  Mail, 
  MapPin,
  Star,
  Building,
  User
} from 'lucide-react';
import './Suppliers.css';

const Suppliers = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  const suppliers = [
    {
      id: 1,
      name: 'Fresh Foods Ltd',
      contactPerson: 'John Smith',
      email: 'john@freshfoods.com',
      phone: '+1 (555) 123-4567',
      address: '123 Farm Road, Green Valley, CA 90210',
      rating: 4.8,
      totalOrders: 156,
      lastOrder: '2024-01-10',
      status: 'Active',
      category: 'Fruits & Vegetables'
    },
    {
      id: 2,
      name: 'Dairy Co.',
      contactPerson: 'Sarah Johnson',
      email: 'sarah@dairyco.com',
      phone: '+1 (555) 234-5678',
      address: '456 Milk Street, Dairy Town, CA 90211',
      rating: 4.6,
      totalOrders: 89,
      lastOrder: '2024-01-12',
      status: 'Active',
      category: 'Dairy Products'
    },
    {
      id: 3,
      name: 'Bakery Supply',
      contactPerson: 'Mike Wilson',
      email: 'mike@bakerysupply.com',
      phone: '+1 (555) 345-6789',
      address: '789 Bread Avenue, Flour City, CA 90212',
      rating: 4.4,
      totalOrders: 67,
      lastOrder: '2024-01-08',
      status: 'Active',
      category: 'Bakery Items'
    },
    {
      id: 4,
      name: 'Green Valley',
      contactPerson: 'Lisa Brown',
      email: 'lisa@greenvalley.com',
      phone: '+1 (555) 456-7890',
      address: '321 Organic Lane, Green Hills, CA 90213',
      rating: 4.9,
      totalOrders: 134,
      lastOrder: '2024-01-14',
      status: 'Active',
      category: 'Organic Vegetables'
    },
    {
      id: 5,
      name: 'Premium Meats',
      contactPerson: 'David Lee',
      email: 'david@premiummeats.com',
      phone: '+1 (555) 567-8901',
      address: '654 Meat Street, Butcher Town, CA 90214',
      rating: 4.7,
      totalOrders: 45,
      lastOrder: '2024-01-09',
      status: 'Active',
      category: 'Meat Products'
    },
    {
      id: 6,
      name: 'Farm Fresh',
      contactPerson: 'Emma Davis',
      email: 'emma@farmfresh.com',
      phone: '+1 (555) 678-9012',
      address: '987 Country Road, Farm Land, CA 90215',
      rating: 4.5,
      totalOrders: 78,
      lastOrder: '2024-01-11',
      status: 'Active',
      category: 'Farm Products'
    }
  ];

  const filteredSuppliers = suppliers.filter(supplier =>
    supplier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    supplier.contactPerson.toLowerCase().includes(searchTerm.toLowerCase()) ||
    supplier.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleEdit = (id) => {
    console.log('Edit supplier:', id);
  };

  const handleDelete = (id) => {
    console.log('Delete supplier:', id);
  };

  const handleAddSupplier = () => {
    setShowAddModal(true);
  };

  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;

    for (let i = 0; i < fullStars; i++) {
      stars.push(<Star key={i} size={14} className="star filled" />);
    }

    if (hasHalfStar) {
      stars.push(<Star key="half" size={14} className="star half" />);
    }

    const emptyStars = 5 - Math.ceil(rating);
    for (let i = 0; i < emptyStars; i++) {
      stars.push(<Star key={`empty-${i}`} size={14} className="star empty" />);
    }

    return stars;
  };

  return (
    <div className="suppliers">
      <div className="page-header">
        <div className="header-content">
          <h1>Suppliers</h1>
          <p>Manage your supplier relationships and track performance.</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-primary" onClick={handleAddSupplier}>
            <Plus size={16} />
            Add Supplier
          </button>
        </div>
      </div>

      <div className="search-section">
        <div className="search-box">
          <Search size={20} className="search-icon" />
          <input
            type="text"
            placeholder="Search suppliers, contacts, or categories..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      <div className="suppliers-grid">
        {filteredSuppliers.map((supplier) => (
          <div key={supplier.id} className="supplier-card">
            <div className="supplier-header">
              <div className="supplier-info">
                <div className="supplier-name">
                  <Building size={20} />
                  <h3>{supplier.name}</h3>
                </div>
                <div className="supplier-rating">
                  <div className="stars">
                    {renderStars(supplier.rating)}
                  </div>
                  <span className="rating-text">{supplier.rating}</span>
                </div>
              </div>
              <div className="supplier-actions">
                <button 
                  className="btn btn-sm btn-secondary"
                  onClick={() => handleEdit(supplier.id)}
                >
                  <Edit size={14} />
                </button>
                <button 
                  className="btn btn-sm btn-danger"
                  onClick={() => handleDelete(supplier.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            <div className="supplier-details">
              <div className="contact-info">
                <div className="contact-item">
                  <User size={16} />
                  <span>{supplier.contactPerson}</span>
                </div>
                <div className="contact-item">
                  <Mail size={16} />
                  <span>{supplier.email}</span>
                </div>
                <div className="contact-item">
                  <Phone size={16} />
                  <span>{supplier.phone}</span>
                </div>
                <div className="contact-item">
                  <MapPin size={16} />
                  <span>{supplier.address}</span>
                </div>
              </div>

              <div className="supplier-stats">
                <div className="stat-item">
                  <span className="stat-label">Category</span>
                  <span className="stat-value">{supplier.category}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Total Orders</span>
                  <span className="stat-value">{supplier.totalOrders}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Last Order</span>
                  <span className="stat-value">{supplier.lastOrder}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Status</span>
                  <span className={`status-badge ${supplier.status.toLowerCase()}`}>
                    {supplier.status}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredSuppliers.length === 0 && (
        <div className="no-results">
          <Building size={48} />
          <h3>No suppliers found</h3>
          <p>Try adjusting your search criteria or add a new supplier.</p>
        </div>
      )}

      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2>Add New Supplier</h2>
              <button 
                className="modal-close"
                onClick={() => setShowAddModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <p>Supplier form would go here...</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Suppliers;
