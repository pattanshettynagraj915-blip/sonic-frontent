import React, { useState, useEffect, useRef } from 'react';
import { 
  ShoppingCart, 
  Plus, 
  Search, 
  Filter, 
  CheckCircle, 
  XCircle, 
  Clock,
  Package,
  Eye,
  AlertTriangle,
  Truck,
  CheckCircle2,
  X,
  ArrowRight,
  Bell,
  RefreshCw
} from 'lucide-react';
import io from 'socket.io-client';
import { API_BASE_URL } from '../api';
import './Orders.css';

const formatCurrency = (value) => {
  const numeric = Number(value || 0);
  return `$${numeric.toFixed(2)}`;
};

const formatDateTime = (value) => {
  if (!value) return '';
  try {
    return new Date(value).toLocaleString();
  } catch (err) {
    return value;
  }
};

const formatTitleCase = (value) => {
  if (!value) return '';
  const str = String(value).replace(/_/g, ' ').toLowerCase();
  return str.replace(/\b\w/g, (char) => char.toUpperCase());
};

const ORDER_COLUMNS = [
  { key: 'order_number', label: 'Order #' },
  { key: 'vendor_name', label: 'Vendor' },
  { key: 'customer_name', label: 'Customer' },
  { key: 'customer_phone', label: 'Phone' },
  { key: 'shipping_address', label: 'Address' },
  { key: 'payment_status', label: 'Payment', format: formatTitleCase },
  { key: 'payment_mode', label: 'Payment Mode', format: formatTitleCase },
  { key: 'item_count', label: 'Items', format: (value, order) => Number(value ?? order.items?.length ?? 0) },
  { key: 'total_quantity', label: 'Qty', format: (value) => Number(value || 0) },
  { key: 'total_amount', label: 'Total', format: formatCurrency },
  { key: 'created_at', label: 'Created', format: formatDateTime }
];

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('inbox');
  const [notifications, setNotifications] = useState([]);
  const [orderData, setOrderData] = useState({
    customer_id: '',
    shipping_address: '',
    notes: '',
    items: []
  });
  const [newItem, setNewItem] = useState({
    product_id: '',
    quantity: 1,
    unit_price: 0
  });
  const [statusUpdateModal, setStatusUpdateModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showDetailsFor, setShowDetailsFor] = useState(null);
  const [orderDetailsMap, setOrderDetailsMap] = useState({});
  const [paginationInfo, setPaginationInfo] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const socketRef = useRef(null);
  const filtersInitializedRef = useRef(false);
  const [nowTs, setNowTs] = useState(Date.now());
  const [reassignedIds, setReassignedIds] = useState(new Set());

  const buildAuthHeaders = (options = {}) => {
    const headers = options.json ? { 'Content-Type': 'application/json' } : {};
    let token = localStorage.getItem('token');
    let adminApiKey = localStorage.getItem('adminApiKey');
    const isAdmin = localStorage.getItem('userType') === 'admin' || adminApiKey;
    if (!token && !isAdmin) {
      try {
        const v = JSON.parse(localStorage.getItem('vendorData') || 'null');
        token = v?.token || '';
      } catch (_) {
        // no-op
      }
    }
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (isAdmin && adminApiKey) headers['x-admin-key'] = adminApiKey;
    return headers;
  };

  // Fetch orders and products
  const fetchOrders = async (pageParam = currentPage, options = {}) => {
    try {
      setLoading(true);
      const headers = buildAuthHeaders();

      const params = new URLSearchParams();
      if (filter !== 'all' && filter) params.append('status', filter);
      if (paymentStatusFilter) params.append('payment_status', paymentStatusFilter);
      if (searchQuery) params.append('search', searchQuery);
      if (dateFrom && dateTo) {
        params.append('date_from', dateFrom);
        params.append('date_to', dateTo);
      }
      const pageToFetch = typeof options.page === 'number' ? options.page : (typeof pageParam === 'number' ? pageParam : 1);
      const limitToUse = typeof options.limit === 'number' ? options.limit : rowsPerPage;
      params.append('page', String(pageToFetch));
      params.append('limit', String(limitToUse));

      const response = await fetch(`/api/orders/vendor?${params.toString()}`, { headers });
      
      if (response.ok) {
        const data = await response.json();
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.orders)
            ? data.orders
            : [];
        setOrders(list);
        if (Array.isArray(data)) {
          setPaginationInfo(null);
          setCurrentPage(pageToFetch);
        } else if (data?.pagination) {
          setPaginationInfo(data.pagination);
          const serverPage = parseInt(data.pagination.current_page, 10);
          if (!Number.isNaN(serverPage) && serverPage > 0) {
            setCurrentPage(serverPage);
          } else {
            setCurrentPage(pageToFetch);
          }
        } else {
          setPaginationInfo(null);
          setCurrentPage(pageToFetch);
        }
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const headers = buildAuthHeaders();
      const response = await fetch('/api/products', { headers });
      
      if (response.ok) {
        const data = await response.json();
        setProducts(data.products);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  // WebSocket connection
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      const socketUrl = API_BASE_URL || window.location.origin;
      const newSocket = io(socketUrl, {
        auth: { token }
      });
      
      newSocket.on('connect', () => {
        console.log('Connected to WebSocket');
        const vendorId = JSON.parse(atob(token.split('.')[1])).vendorId;
        newSocket.emit('join-vendor', vendorId);
      });
      
      newSocket.on('order-update', (orderData) => {
        console.log('Order update received:', orderData);
        const isFirstAfterOpen = !!orderData.first_after_open && orderData.action === 'created';
        const message = isFirstAfterOpen
          ? `First live order after opening: ${orderData.order_number}`
          : `Order ${orderData.order_number} ${orderData.action}`;
        setNotifications(prev => [...prev, {
          id: Date.now(),
          type: isFirstAfterOpen ? 'first_live_order' : 'order_update',
          message,
          orderData,
          timestamp: new Date()
        }]);
        
        // Update orders list
        if (orderData.action === 'created') {
          setOrders(prev => [orderData, ...prev]);
        } else if (orderData.action === 'reassigned') {
          setOrders(prev => {
            const exists = prev.some(o => o.id === orderData.id);
            if (exists) {
              return prev.map(order => order.id === orderData.id ? { ...order, ...orderData } : order);
            }
            return [orderData, ...prev];
          });
          setReassignedIds(prev => {
            const next = new Set(prev);
            next.add(orderData.id);
            return next;
          });
          // Auto-clear highlight after 10 minutes
          setTimeout(() => {
            setReassignedIds(prev => {
              const next = new Set(prev);
              next.delete(orderData.id);
              return next;
            });
          }, 10 * 60 * 1000);
        } else {
          setOrders(prev => prev.map(order => 
            order.id === orderData.id ? { ...order, ...orderData } : order
          ));
        }
      });
      
      socketRef.current = newSocket;
    }
    
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  // Polling fallback when socket is not connected
  useEffect(() => {
    const interval = setInterval(() => {
      const connected = !!socketRef.current && socketRef.current.connected;
      if (!connected) {
        fetchOrders(currentPage);
      }
    }, 30 * 1000);
    return () => clearInterval(interval);
  }, [currentPage]);

  // Tick timer to refresh SLA countdowns
  useEffect(() => {
    const interval = setInterval(() => setNowTs(Date.now()), 30 * 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    fetchOrders(1);
    fetchProducts();
  }, []);

  useEffect(() => {
    if (!filtersInitializedRef.current) {
      filtersInitializedRef.current = true;
      return;
    }
    setCurrentPage(1);
    fetchOrders(1);
  }, [filter, paymentStatusFilter, dateFrom, dateTo]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setOrderData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleNewItemChange = (e) => {
    const { name, value } = e.target;
    setNewItem(prev => {
      if (name === 'quantity') {
        const qty = parseInt(value) || 0;
        return { ...prev, quantity: qty };
      }
      if (name === 'unit_price') {
        const price = parseFloat(value) || 0;
        return { ...prev, unit_price: price };
      }
      if (name === 'product_id') {
        const productId = value;
        const product = products.find(p => p.id === parseInt(productId));
        const nextUnitPrice = (prev.unit_price && prev.unit_price > 0)
          ? prev.unit_price
          : (product?.price || 0);
        return { ...prev, product_id: productId, unit_price: nextUnitPrice };
      }
      return { ...prev, [name]: value };
    });
  };

  const addItem = () => {
    if (!newItem.product_id) {
      alert('Please select a product');
      return;
    }
    if (!newItem.quantity || newItem.quantity <= 0) {
      alert('Please enter a valid quantity');
      return;
    }
    const product = products.find(p => p.id === parseInt(newItem.product_id));
    if (!product) {
      alert('Selected product not found');
      return;
    }
    const item = {
      product_id: parseInt(newItem.product_id),
      quantity: parseInt(newItem.quantity),
      unit_price: (typeof newItem.unit_price === 'number' && newItem.unit_price > 0) ? newItem.unit_price : (parseFloat(newItem.unit_price) || product.price || 0)
    };
    
    setOrderData(prev => ({
      ...prev,
      items: [...prev.items, item]
    }));
    
    setNewItem({
      product_id: '',
      quantity: 1,
      unit_price: 0
    });
  };

  const removeItem = (index) => {
    setOrderData(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      let token = localStorage.getItem('token');
      let adminApiKey = localStorage.getItem('adminApiKey');
      const isAdmin = localStorage.getItem('userType') === 'admin' || adminApiKey;
      if (!token && !isAdmin) {
        try {
          const v = JSON.parse(localStorage.getItem('vendorData') || 'null');
          token = v?.token || '';
        } catch (_) {}
      }
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      if (isAdmin && adminApiKey) headers['x-admin-key'] = adminApiKey;

      // Normalize items to ensure proper numeric values and fallback unit_price
      const normalizedItems = orderData.items.map((item) => {
        const product = products.find(p => p.id === item.product_id);
        const quantity = parseInt(item.quantity) || 0;
        const unitPrice = (typeof item.unit_price === 'number' && item.unit_price > 0)
          ? item.unit_price
          : (product?.price || 0);
        return {
          product_id: item.product_id,
          quantity,
          unit_price: unitPrice
        };
      }).filter(i => i.quantity > 0);

      if (normalizedItems.length === 0) {
        alert('Please add at least one valid item');
        return;
      }

      const response = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customer_id: orderData.customer_id,
          shipping_address: orderData.shipping_address,
          notes: orderData.notes,
          items: normalizedItems
        })
      });
      
      if (response.ok) {
        setShowModal(false);
        setOrderData({
          customer_id: '',
          shipping_address: '',
          notes: '',
          items: []
        });
        fetchOrders();
      } else {
        try {
          const err = await response.json();
          alert(err.error || 'Failed to create order');
        } catch (_) {
          alert('Failed to create order');
        }
      }
    } catch (error) {
      console.error('Error creating order:', error);
      alert('Error creating order');
    }
  };

  const acceptOrder = async (orderId) => {
    try {
      const headers = buildAuthHeaders();
      const response = await fetch(`/api/orders/${orderId}/accept`, {
        method: 'PUT',
        headers
      });
      
      if (response.ok) {
        fetchOrders();
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to accept order');
      }
    } catch (error) {
      console.error('Error accepting order:', error);
    }
  };

  const rejectOrder = async (orderId, reason = '') => {
    try {
      const headers = buildAuthHeaders({ json: true });
      const response = await fetch(`/api/orders/${orderId}/reject`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ reason })
      });
      
      if (response.ok) {
        fetchOrders();
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to reject order');
      }
    } catch (error) {
      console.error('Error rejecting order:', error);
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      const headers = buildAuthHeaders({ json: true });
      const response = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ status })
      });
      
      if (response.ok) {
        fetchOrders();
        setStatusUpdateModal(false);
        setSelectedOrder(null);
        setNewStatus('');
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to update order status');
      }
    } catch (error) {
      console.error('Error updating order status:', error);
    }
  };

  const handleStatusUpdate = (order) => {
    setSelectedOrder(order);
    setNewStatus(getNextStatus(order.status));
    setStatusUpdateModal(true);
  };

  const getNextStatus = (currentStatus) => {
    const statusFlow = {
      'confirmed': 'packing',
      'packing': 'ready',
      'ready': 'out_for_delivery',
      'out_for_delivery': 'delivered'
    };
    return statusFlow[currentStatus] || '';
  };

  const dismissNotification = (notificationId) => {
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
  };

  const getStatusBadge = (status, slaStatus) => {
    const statusClasses = {
      'placed': slaStatus === 'sla_breached' ? 'status-sla-breached' : 
               slaStatus === 'sla_warning' ? 'status-sla-warning' : 'status-placed',
      'confirmed': 'status-confirmed',
      'packing': 'status-packing',
      'ready': 'status-ready',
      'out_for_delivery': 'status-out-for-delivery',
      'delivered': 'status-delivered',
      'cancelled': 'status-cancelled',
      'rejected': 'status-rejected',
      'reassigned': 'status-reassigned'
    };
    return statusClasses[status] || 'status-default';
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'placed': return <Clock size={16} />;
      case 'confirmed': return <CheckCircle size={16} />;
      case 'packing': return <Package size={16} />;
      case 'ready': return <CheckCircle2 size={16} />;
      case 'out_for_delivery': return <Truck size={16} />;
      case 'delivered': return <CheckCircle2 size={16} />;
      case 'cancelled': return <XCircle size={16} />;
      case 'rejected': return <X size={16} />;
      default: return <Clock size={16} />;
    }
  };

  const getStatusText = (status) => {
    const statusTexts = {
      'placed': 'Placed',
      'confirmed': 'Confirmed',
      'packing': 'Packing',
      'ready': 'Ready',
      'out_for_delivery': 'Out for Delivery',
      'delivered': 'Delivered',
      'cancelled': 'Cancelled',
      'rejected': 'Rejected',
      'reassigned': 'Reassigned'
    };
    return statusTexts[status] || status;
  };

  const formatRemaining = (deadline) => {
    const ms = new Date(deadline).getTime() - nowTs;
    if (Number.isNaN(ms)) return '';
    if (ms <= 0) return 'SLA Breached';
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `SLA: ${minutes}m ${seconds.toString().padStart(2, '0')}s left`;
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredOrders = orders.filter(order => {
    const orderNumber = String(order.order_number || '').toLowerCase();
    const customerName = String(order.customer_name || '').toLowerCase();
    const address = String(order.shipping_address || '').toLowerCase();
    const matchesSearch = !normalizedQuery || orderNumber.includes(normalizedQuery) || customerName.includes(normalizedQuery) || address.includes(normalizedQuery);
    const matchesFilter = filter === 'all' || order.status === filter;
    const matchesPayment = !paymentStatusFilter || (order.payment_status || '').toLowerCase() === paymentStatusFilter.toLowerCase();
    return matchesSearch && matchesFilter && matchesPayment;
  });

  const fetchOrderDetails = async (orderId) => {
    try {
      const headers = buildAuthHeaders();
      const res = await fetch(`/api/orders/${orderId}`, { headers });
      if (res.ok) {
        const data = await res.json();
        const details = data?.order || data;
        setOrderDetailsMap(prev => ({
          ...prev,
          [orderId]: details
        }));
      }
    } catch (e) {
      console.error('Load order details error', e);
    }
  };

  const exportCsv = () => {
    try {
      const rows = visibleOrders.map(o => ({
        order_number: o.order_number,
        created_at: o.created_at,
        status: o.status,
        total_amount: o.total_amount,
        item_count: o.item_count,
        total_quantity: o.total_quantity,
        payment_status: o.payment_status || ''
      }));
      const header = Object.keys(rows[0] || { order_number: '', created_at: '', status: '', total_amount: '', item_count: '', total_quantity: '', payment_status: '' });
      const csv = [header.join(','), ...rows.map(r => header.map(h => JSON.stringify(r[h] ?? '')).join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `orders-${Date.now()}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Export CSV error', e);
    }
  };

  const exportPdf = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    const rows = visibleOrders;
    const styles = `
      <style>
        body { font-family: Arial, sans-serif; padding: 24px; }
        h2 { margin-top: 0; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid #ddd; padding: 8px; font-size: 12px; }
        th { background: #f3f4f6; text-align: left; }
      </style>`;
    const table = `
      <table>
        <thead>
          <tr>
            <th>Order</th><th>Date</th><th>Status</th><th>Payment</th><th>Items</th><th>Qty</th><th>Total</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(o => `<tr>
            <td>${o.order_number}</td>
            <td>${new Date(o.created_at).toLocaleString()}</td>
            <td>${getStatusText(o.status)}</td>
            <td>${o.payment_status || ''}</td>
            <td>${o.item_count}</td>
            <td>${o.total_quantity}</td>
            <td>${o.total_amount}</td>
          </tr>`).join('')}
        </tbody>
      </table>`;
    w.document.write(`<html><head><title>Orders</title>${styles}</head><body><h2>Orders Export</h2>${table}</body></html>`);
    w.document.close();
    w.focus();
    w.print();
  };

  const inboxOrders = filteredOrders.filter(order => order.status === 'placed');
  const activeOrders = filteredOrders.filter(order => ['confirmed', 'packing', 'ready', 'out_for_delivery'].includes(order.status));
  const completedOrders = filteredOrders.filter(order => ['delivered', 'cancelled', 'rejected'].includes(order.status));
  const visibleOrders = activeTab === 'inbox'
    ? inboxOrders
    : activeTab === 'active'
      ? activeOrders
      : activeTab === 'completed'
        ? completedOrders
        : filteredOrders;
  const totalOrders = paginationInfo?.total_orders ?? orders.length;
  const totalPages = paginationInfo?.total_pages ?? (orders.length > 0 ? 1 : 0);

  return (
    <div className="orders">
      {notifications.length > 0 && (
        <div className="notifications-container">
          {notifications.map(notification => (
            <div key={notification.id} className="notification">
              <Bell size={16} />
              <span>{notification.message}</span>
              <button onClick={() => dismissNotification(notification.id)}>
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="orders-header">
        <div className="header-content">
          <h1>Order Management</h1>
          <p>Track and fulfil your orders with real-time updates</p>
        </div>
        <div className="header-actions">
          <div className="order-stats">
            <div className="stat-item">
              <span className="stat-number">{inboxOrders.length}</span>
              <span className="stat-label">New Orders</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">{activeOrders.length}</span>
              <span className="stat-label">Active</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">{completedOrders.length}</span>
              <span className="stat-label">Completed</span>
            </div>
          </div>
          <div className="header-buttons">
            <button className="btn btn-secondary" onClick={() => fetchOrders(currentPage)}>
              <RefreshCw size={18} />
              Refresh
            </button>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              <Plus size={20} />
              Create Order
            </button>
          </div>
        </div>
      </div>

      <div className="orders-tabs">
        <button 
          className={`tab ${activeTab === 'inbox' ? 'active' : ''}`}
          onClick={() => setActiveTab('inbox')}
        >
          <Bell size={16} />
          Live Inbox ({inboxOrders.length})
        </button>
        <button 
          className={`tab ${activeTab === 'active' ? 'active' : ''}`}
          onClick={() => setActiveTab('active')}
        >
          <Package size={16} />
          Active Orders ({activeOrders.length})
        </button>
        <button 
          className={`tab ${activeTab === 'completed' ? 'active' : ''}`}
          onClick={() => setActiveTab('completed')}
        >
          <CheckCircle size={16} />
          Completed ({completedOrders.length})
        </button>
        <button 
          className={`tab ${activeTab === 'all' ? 'active' : ''}`}
          onClick={() => setActiveTab('all')}
        >
          <Eye size={16} />
          All Orders
        </button>
      </div>

      <div className="orders-filters">
        <div className="filters-left">
          <div className="search-container">
            <Search size={20} className="search-icon" />
            <input
              type="text"
              placeholder="Search orders, customers, addresses..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setCurrentPage(1);
                  fetchOrders(1);
                }
              }}
              className="search-input"
            />
          </div>
          
          <div className="filter-group">
            <Filter size={20} />
            <select
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
              }}
              className="filter-select"
            >
              <option value="all">All Status</option>
              <option value="placed">Placed</option>
              <option value="confirmed">Confirmed</option>
              <option value="packing">Packing</option>
              <option value="ready">Ready</option>
              <option value="out_for_delivery">Out for Delivery</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="filter-group">
            <Filter size={20} />
            <select
              value={paymentStatusFilter}
              onChange={(e) => {
                setPaymentStatusFilter(e.target.value);
              }}
              className="filter-select"
            >
              <option value="">All Payments</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>

          <div className="date-range">
            <input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); }} />
            <span>to</span>
            <input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); }} />
          </div>
        </div>

        <div className="filters-right">
          <div className="results-count">
            {totalOrders > 0
              ? `${visibleOrders.length} of ${totalOrders} orders`
              : '0 orders'}
          </div>
          <div className="filter-actions">
            <button className="btn btn-secondary" onClick={exportCsv}>Export CSV</button>
            <button className="btn btn-secondary" onClick={exportPdf}>Export PDF</button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="loading">Loading orders...</div>
      ) : (
        <div className="orders-table-wrapper">
          <div className="orders-table-container">
            <table className="orders-table">
              <thead>
                <tr>
                  {ORDER_COLUMNS.map(({ key, label }) => (
                    <th key={key}>{label}</th>
                  ))}
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleOrders.length > 0 ? (
                  visibleOrders.map((order) => (
                    <tr key={order.id || order.order_number} className={`orders-table-row ${reassignedIds.has(order.id) ? 'orders-table-row--reassigned' : ''}`}>
                      {ORDER_COLUMNS.map(({ key, format, label }) => (
                        <td key={key} data-label={label}>
                          {format ? format(order[key], order) : (order[key] ?? '')}
                        </td>
                      ))}
                      <td data-label="Status">
                        <div className="order-status-cell">
                          <span className={`status-badge ${getStatusBadge(order.status, order.sla_status)}`}>
                            {getStatusIcon(order.status)}
                            {getStatusText(order.status)}
                          </span>
                          {reassignedIds.has(order.id) && (
                            <span className={`status-badge ${getStatusBadge('reassigned')}`}>
                              <AlertTriangle size={14} />
                              Reassigned
                            </span>
                          )}
                          {order.sla_deadline && order.status === 'placed' && (
                            <div className="sla-info">
                              <Clock size={12} />
                              <span>{formatRemaining(order.sla_deadline)}</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td data-label="Actions">
                        <div className="actions-cell">
                          {order.status === 'placed' && (
                            <>
                              <button 
                                className="btn btn-success btn-sm"
                                onClick={() => acceptOrder(order.id)}
                              >
                                <CheckCircle size={16} />
                                Accept
                              </button>
                              <button 
                                className="btn btn-danger btn-sm"
                                onClick={() => rejectOrder(order.id)}
                              >
                                <XCircle size={16} />
                                Reject
                              </button>
                              <button 
                                className="btn btn-danger btn-sm"
                                onClick={() => rejectOrder(order.id, 'out_of_stock')}
                              >
                                <XCircle size={16} />
                                Reject: Out of Stock
                              </button>
                            </>
                          )}
                          {['confirmed', 'packing', 'ready', 'out_for_delivery'].includes(order.status) && (
                            <button 
                              className="btn btn-primary btn-sm"
                              onClick={() => handleStatusUpdate(order)}
                            >
                              <ArrowRight size={16} />
                              Update Status
                            </button>
                          )}
                          <button 
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setShowDetailsFor(prev => prev === order.id ? null : order.id);
                              if (!orderDetailsMap[order.id]) {
                                fetchOrderDetails(order.id);
                              }
                            }}
                          >
                            <Eye size={16} />
                            Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={ORDER_COLUMNS.length + 2}>
                      <div className="empty-state">
                        <ShoppingCart size={48} />
                        <h3>No orders found</h3>
                        <p>No orders match your current filters</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {showDetailsFor && orderDetailsMap[showDetailsFor] && (
            <div className="order-items-table">
              <div className="items-header">Products Ordered</div>
              {(orderDetailsMap[showDetailsFor].items || []).map((item, idx) => (
                <div key={`${item.id || item.product_id}-${idx}`} className="item-row">
                  <div className="item-name">{item.product_name || item.product_id}</div>
                  <div className="item-qty">x{item.quantity}</div>
                  <div className="item-price">{formatCurrency(item.unit_price)}</div>
                  <div className="item-total">{formatCurrency(Number(item.unit_price) * Number(item.quantity))}</div>
                </div>
              ))}
              {(orderDetailsMap[showDetailsFor].items || []).length === 0 && (
                <div className="empty-items">
                  No product details available for this order.
                </div>
              )}
            </div>
          )}

          {visibleOrders.length > 0 && (
            <div className="pagination-container">
              <div className="pagination-info">
                Showing {visibleOrders.length} of {totalOrders} orders (page {currentPage} of {Math.max(totalPages, 1)})
              </div>
              <div className="pagination-controls">
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    if (currentPage > 1) {
                      const prevPage = currentPage - 1;
                      setCurrentPage(prevPage);
                      fetchOrders(prevPage);
                    }
                  }}
                  disabled={currentPage <= 1}
                >
                  Prev
                </button>
                {(() => {
                  const pages = [];
                  const maxButtons = 7;
                  if (totalPages <= maxButtons) {
                    for (let i = 1; i <= totalPages; i += 1) {
                      pages.push(i);
                    }
                  } else {
                    const setPages = new Set([1, totalPages, currentPage]);
                    for (let i = 1; i <= 2; i += 1) {
                      setPages.add(currentPage - i);
                      setPages.add(currentPage + i);
                    }
                    const sortedPages = Array.from(setPages)
                      .filter(page => page >= 1 && page <= totalPages)
                      .sort((a, b) => a - b);

                    let lastPage = 0;
                    sortedPages.forEach((page) => {
                      if (lastPage && page - lastPage > 1) {
                        pages.push('ellipsis');
                      }
                      pages.push(page);
                      lastPage = page;
                    });
                  }
                  return pages.map((page, index) => {
                    if (page === 'ellipsis') {
                      return (
                        <span key={`ellipsis-${index}`} className="pagination-ellipsis">…</span>
                      );
                    }
                    return (
                      <button
                        key={`page-${page}`}
                        className={`btn btn-secondary btn-sm ${page === currentPage ? 'active' : ''}`}
                        onClick={() => {
                          if (page !== currentPage) {
                            setCurrentPage(page);
                            fetchOrders(page);
                          }
                        }}
                      >
                        {page}
                      </button>
                    );
                  });
                })()}
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    if (currentPage < totalPages) {
                      const nextPage = currentPage + 1;
                      setCurrentPage(nextPage);
                      fetchOrders(nextPage);
                    }
                  }}
                  disabled={currentPage >= totalPages || totalPages === 0}
                >
                  Next
                </button>
              </div>
              <div className="rows-per-page">
                <span>Rows per page</span>
                <select
                  value={rowsPerPage}
                  onChange={(e) => {
                    const newSize = parseInt(e.target.value, 10) || 10;
                    setRowsPerPage(newSize);
                    setCurrentPage(1);
                    fetchOrders(1, { limit: newSize, page: 1 });
                  }}
                >
                  {[10, 20, 50, 100].map(size => (
                    <option key={size} value={size}>{size}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create Order Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2>Create New Order</h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit} className="order-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Customer ID</label>
                  <input
                    type="text"
                    name="customer_id"
                    value={orderData.customer_id}
                    onChange={handleInputChange}
                    placeholder="Enter customer ID"
                  />
                </div>
                <div className="form-group">
                  <label>Shipping Address</label>
                  <input
                    type="text"
                    name="shipping_address"
                    value={orderData.shipping_address}
                    onChange={handleInputChange}
                    placeholder="Enter shipping address"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Notes</label>
                <textarea
                  name="notes"
                  value={orderData.notes}
                  onChange={handleInputChange}
                  rows="3"
                  placeholder="Optional order notes"
                />
              </div>

              <div className="items-section">
                <h3>Order Items</h3>
                
                <div className="add-item">
                  <div className="form-row">
                    <div className="form-group">
                      <label>Product</label>
                      <select
                        name="product_id"
                        value={newItem.product_id}
                        onChange={handleNewItemChange}
                      >
                        <option value="">Select Product</option>
                        {products.map(product => (
                          <option key={product.id} value={product.id}>
                            {product.name} - ${product.price} (Stock: {product.stock_available || 0})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Quantity</label>
                      <input
                        type="number"
                        name="quantity"
                        value={newItem.quantity}
                        onChange={handleNewItemChange}
                        min="1"
                      />
                    </div>
                    <div className="form-group">
                      <label>Unit Price</label>
                      <input
                        type="number"
                        step="0.01"
                        name="unit_price"
                        value={newItem.unit_price}
                        onChange={handleNewItemChange}
                        min="0"
                      />
                    </div>
                    <div className="form-group">
                      <label>&nbsp;</label>
                      <button type="button" className="btn btn-primary" onClick={addItem}>
                        Add Item
                      </button>
                    </div>
                  </div>
                </div>

                {orderData.items.length > 0 && (
                  <div className="items-list">
                    <h4>Added Items</h4>
                    {orderData.items.map((item, index) => {
                      const product = products.find(p => p.id === item.product_id);
                      return (
                        <div key={index} className="item-row">
                          <div className="item-info">
                            <span className="item-name">{product?.name || 'Unknown Product'}</span>
                            <span className="item-details">
                              Qty: {item.quantity} × ${item.unit_price} = ${(item.quantity * item.unit_price).toFixed(2)}
                            </span>
                          </div>
                          <button 
                            type="button" 
                            className="btn btn-danger btn-sm"
                            onClick={() => removeItem(index)}
                          >
                            Remove
                          </button>
                        </div>
                      );
                    })}
                    
                    <div className="order-total">
                      <strong>
                        Total: ${orderData.items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0).toFixed(2)}
                      </strong>
                    </div>
                  </div>
                )}
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={orderData.items.length === 0}>
                  Create Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Status Update Modal */}
      {statusUpdateModal && selectedOrder && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2>Update Order Status</h2>
              <button className="close-btn" onClick={() => setStatusUpdateModal(false)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <p>Order: <strong>{selectedOrder.order_number}</strong></p>
              <p>Current Status: <strong>{getStatusText(selectedOrder.status)}</strong></p>
              <p>Next Status: <strong>{getStatusText(newStatus)}</strong></p>
              
              <div className="status-flow">
                <div className={`flow-step ${selectedOrder.status === 'confirmed' ? 'active' : selectedOrder.status === 'packing' || selectedOrder.status === 'ready' || selectedOrder.status === 'out_for_delivery' || selectedOrder.status === 'delivered' ? 'completed' : ''}`}>
                  <CheckCircle size={20} />
                  <span>Confirmed</span>
                </div>
                <ArrowRight size={16} />
                <div className={`flow-step ${selectedOrder.status === 'packing' ? 'active' : selectedOrder.status === 'ready' || selectedOrder.status === 'out_for_delivery' || selectedOrder.status === 'delivered' ? 'completed' : ''}`}>
                  <Package size={20} />
                  <span>Packing</span>
                </div>
                <ArrowRight size={16} />
                <div className={`flow-step ${selectedOrder.status === 'ready' ? 'active' : selectedOrder.status === 'out_for_delivery' || selectedOrder.status === 'delivered' ? 'completed' : ''}`}>
                  <CheckCircle2 size={20} />
                  <span>Ready</span>
                </div>
                <ArrowRight size={16} />
                <div className={`flow-step ${selectedOrder.status === 'out_for_delivery' ? 'active' : selectedOrder.status === 'delivered' ? 'completed' : ''}`}>
                  <Truck size={20} />
                  <span>Out for Delivery</span>
                </div>
                <ArrowRight size={16} />
                <div className={`flow-step ${selectedOrder.status === 'delivered' ? 'completed' : ''}`}>
                  <CheckCircle2 size={20} />
                  <span>Delivered</span>
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => setStatusUpdateModal(false)}
              >
                Cancel
              </button>
              <button 
                type="button" 
                className="btn btn-primary" 
                onClick={() => updateOrderStatus(selectedOrder.id, newStatus)}
              >
                Update to {getStatusText(newStatus)}
              </button>
            </div>
          </div>
        </div>
      )}

      
    </div>
  );
};

export default Orders;