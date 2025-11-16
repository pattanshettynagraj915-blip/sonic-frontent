import React, { useState } from 'react';
import { 
  Download, 
  Calendar, 
  TrendingUp, 
  TrendingDown,
  BarChart3,
  PieChart,
  FileText,
  Filter,
  RefreshCw
} from 'lucide-react';
import './InventoryReports.css';

const InventoryReports = () => {
  const [selectedReport, setSelectedReport] = useState('stock-levels');
  const [dateRange, setDateRange] = useState('30-days');

  const reportTypes = [
    {
      id: 'stock-levels',
      name: 'Stock Levels Report',
      description: 'Current inventory levels and stock status',
      icon: BarChart3,
      color: 'blue'
    },
    {
      id: 'low-stock',
      name: 'Low Stock Alert',
      description: 'Products below minimum threshold',
      icon: TrendingDown,
      color: 'red'
    },
    {
      id: 'expired-items',
      name: 'Expired Items Report',
      description: 'Items past expiration date',
      icon: TrendingDown,
      color: 'orange'
    },
    {
      id: 'supplier-performance',
      name: 'Supplier Performance',
      description: 'Supplier delivery and quality metrics',
      icon: PieChart,
      color: 'green'
    },
    {
      id: 'inventory-movement',
      name: 'Inventory Movement',
      description: 'Stock in/out movements and trends',
      icon: TrendingUp,
      color: 'purple'
    },
    {
      id: 'cost-analysis',
      name: 'Cost Analysis',
      description: 'Inventory costs and valuation',
      icon: FileText,
      color: 'indigo'
    }
  ];

  const sampleData = {
    'stock-levels': {
      totalProducts: 1247,
      inStock: 1156,
      lowStock: 67,
      outOfStock: 24,
      totalValue: 125000
    },
    'low-stock': {
      criticalItems: 8,
      lowStockItems: 15,
      totalValue: 25000,
      topCategories: ['Dairy', 'Fruits', 'Vegetables']
    },
    'expired-items': {
      expiredToday: 3,
      expiringThisWeek: 12,
      totalLoss: 1500,
      topProducts: ['Yogurt', 'Cheese', 'Butter']
    },
    'supplier-performance': {
      totalSuppliers: 12,
      onTimeDelivery: 89,
      qualityScore: 4.6,
      topSupplier: 'Fresh Foods Ltd'
    },
    'inventory-movement': {
      stockIn: 2500,
      stockOut: 1800,
      netMovement: 700,
      turnoverRate: 2.3
    },
    'cost-analysis': {
      totalCost: 125000,
      averageCost: 100.32,
      costVariance: 5.2,
      topExpense: 'Fresh Produce'
    }
  };

  const handleGenerateReport = () => {
    console.log('Generating report:', selectedReport, 'for period:', dateRange);
  };

  const handleDownloadReport = () => {
    console.log('Downloading report:', selectedReport);
  };

  const handleRefreshData = () => {
    console.log('Refreshing data for report:', selectedReport);
  };

  const renderReportPreview = () => {
    const data = sampleData[selectedReport];
    
    switch (selectedReport) {
      case 'stock-levels':
        return (
          <div className="report-preview">
            <h3>Stock Levels Overview</h3>
            <div className="metrics-grid">
              <div className="metric-card">
                <h4>Total Products</h4>
                <p className="metric-value">{data.totalProducts}</p>
              </div>
              <div className="metric-card">
                <h4>In Stock</h4>
                <p className="metric-value success">{data.inStock}</p>
              </div>
              <div className="metric-card">
                <h4>Low Stock</h4>
                <p className="metric-value warning">{data.lowStock}</p>
              </div>
              <div className="metric-card">
                <h4>Out of Stock</h4>
                <p className="metric-value danger">{data.outOfStock}</p>
              </div>
            </div>
            <div className="chart-placeholder">
              <BarChart3 size={48} />
              <p>Stock levels chart would be displayed here</p>
            </div>
          </div>
        );
      
      case 'low-stock':
        return (
          <div className="report-preview">
            <h3>Low Stock Analysis</h3>
            <div className="metrics-grid">
              <div className="metric-card">
                <h4>Critical Items</h4>
                <p className="metric-value danger">{data.criticalItems}</p>
              </div>
              <div className="metric-card">
                <h4>Low Stock Items</h4>
                <p className="metric-value warning">{data.lowStockItems}</p>
              </div>
              <div className="metric-card">
                <h4>Total Value at Risk</h4>
                <p className="metric-value">${data.totalValue.toLocaleString()}</p>
              </div>
            </div>
            <div className="chart-placeholder">
              <TrendingDown size={48} />
              <p>Low stock trends chart would be displayed here</p>
            </div>
          </div>
        );
      
      default:
        return (
          <div className="report-preview">
            <h3>Report Preview</h3>
            <div className="chart-placeholder">
              <FileText size={48} />
              <p>Report data and charts would be displayed here</p>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="inventory-reports">
      <div className="page-header">
        <div className="header-content">
          <h1>Inventory Reports</h1>
          <p>Generate comprehensive reports on your inventory performance and analytics.</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={handleRefreshData}>
            <RefreshCw size={16} />
            Refresh Data
          </button>
        </div>
      </div>

      <div className="reports-section">
        <div className="report-types">
          <h2>Report Types</h2>
          <div className="report-grid">
            {reportTypes.map((report) => {
              const Icon = report.icon;
              return (
                <div
                  key={report.id}
                  className={`report-card ${selectedReport === report.id ? 'selected' : ''}`}
                  onClick={() => setSelectedReport(report.id)}
                >
                  <div className={`report-icon report-icon-${report.color}`}>
                    <Icon size={24} />
                  </div>
                  <div className="report-info">
                    <h3>{report.name}</h3>
                    <p>{report.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="report-controls">
          <div className="control-group">
            <label>Date Range</label>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="date-select"
            >
              <option value="7-days">Last 7 days</option>
              <option value="30-days">Last 30 days</option>
              <option value="90-days">Last 90 days</option>
              <option value="1-year">Last year</option>
              <option value="custom">Custom range</option>
            </select>
          </div>
          
          <div className="control-actions">
            <button className="btn btn-primary" onClick={handleGenerateReport}>
              <BarChart3 size={16} />
              Generate Report
            </button>
            <button className="btn btn-secondary" onClick={handleDownloadReport}>
              <Download size={16} />
              Download
            </button>
          </div>
        </div>

        <div className="report-preview-section">
          {renderReportPreview()}
        </div>
      </div>

      <div className="recent-reports">
        <h2>Recent Reports</h2>
        <div className="reports-list">
          <div className="report-item">
            <div className="report-item-info">
              <FileText size={20} />
              <div>
                <h4>Stock Levels Report - January 2024</h4>
                <p>Generated on Jan 15, 2024</p>
              </div>
            </div>
            <div className="report-item-actions">
              <button className="btn btn-sm btn-secondary">
                <Download size={14} />
                Download
              </button>
            </div>
          </div>
          
          <div className="report-item">
            <div className="report-item-info">
              <FileText size={20} />
              <div>
                <h4>Low Stock Alert - January 2024</h4>
                <p>Generated on Jan 14, 2024</p>
              </div>
            </div>
            <div className="report-item-actions">
              <button className="btn btn-sm btn-secondary">
                <Download size={14} />
                Download
              </button>
            </div>
          </div>
          
          <div className="report-item">
            <div className="report-item-info">
              <FileText size={20} />
              <div>
                <h4>Supplier Performance - Q4 2023</h4>
                <p>Generated on Jan 10, 2024</p>
              </div>
            </div>
            <div className="report-item-actions">
              <button className="btn btn-sm btn-secondary">
                <Download size={14} />
                Download
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InventoryReports;
