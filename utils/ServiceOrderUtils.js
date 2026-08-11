/**
 * ServiceOrderUtils.js
 * Utility functions for service order operations
 * Matches frontend ServiceOrder.jsx utility functions
 */

const path = require('path');
const fs = require('fs').promises;
const ServiceOrderComponent = require('../components/ServiceOrderComponent');

class ServiceOrderUtils {
  
  /**
   * Calculate GST amount based on total and tax rate
   */
  static calculateGST(amount, taxRate) {
    return (amount || 0) * (taxRate || 0) / 100;
  }

  /**
   * Format currency in Indian Rupees
   */
  static formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount || 0);
  }

  /**
   * Format date in user-friendly format
   */
  static formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  /**
   * Format time in user-friendly format
   */
  static formatTime(dateString) {
    return new Date(dateString).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  }

  /**
   * Get status badge configuration (matches frontend)
   */
  static getStatusBadge(status) {
    const statusConfig = {
      pending: {
        class: 'bg-yellow-100 text-yellow-800',
        color: '#f59e0b',
        text: 'Pending'
      },
      completed: {
        class: 'bg-green-100 text-green-800',
        color: '#10b981',
        text: 'Completed'
      },
      cancelled: {
        class: 'bg-red-100 text-red-800',
        color: '#ef4444',
        text: 'Cancelled'
      },
      processing: {
        class: 'bg-blue-100 text-blue-800',
        color: '#3b82f6',
        text: 'Processing'
      },
      'in-progress': {
        class: 'bg-blue-100 text-blue-800',
        color: '#3b82f6',
        text: 'In Progress'
      }
    };
    return statusConfig[status?.toLowerCase()] || {
      class: 'bg-gray-100 text-gray-800',
      color: '#6b7280',
      text: 'Unknown'
    };
  }

  /**
   * Validate service order data (matches frontend validation)
   */
  static validateServiceOrder(orderData) {
    const errors = [];
    
    if (!orderData) {
      errors.push('Order data is required');
      return { isValid: false, errors };
    }

    // Required fields validation
    if (!orderData.ticketNumber && !orderData.orderNumber) {
      errors.push('Ticket number or order number is required');
    }

    if (!orderData.customerName) {
      errors.push('Customer name is required');
    }

    if (!orderData.phone && !orderData.customerPhone) {
      errors.push('Customer phone number is required');
    }

    if (!orderData.deviceModel && !orderData.model?.name) {
      errors.push('Device model is required');
    }

    if (!orderData.items || !Array.isArray(orderData.items) || orderData.items.length === 0) {
      errors.push('At least one service item is required');
    }

    // Validate items
    if (orderData.items && Array.isArray(orderData.items)) {
      orderData.items.forEach((item, index) => {
        if (!item.issue && !item.description) {
          errors.push(`Item ${index + 1}: Issue or description is required`);
        }
        if (typeof item.pricePerUnit !== 'number' || item.pricePerUnit < 0) {
          errors.push(`Item ${index + 1}: Valid price is required`);
        }
      });
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Calculate order totals (matches frontend calculation)
   */
  static calculateOrderTotals(orderData) {
    if (!orderData.items || !Array.isArray(orderData.items)) {
      return {
        subTotal: 0,
        gstAmount: 0,
        advance: 0,
        grandTotal: 0,
        balance: 0
      };
    }

    // Calculate subtotal from items
    const subTotal = orderData.items.reduce((total, item) => {
      return total + (parseFloat(item.amount) || parseFloat(item.pricePerUnit) || 0);
    }, 0);

    const gstAmount = this.calculateGST(subTotal, orderData.tax || 0);
    const advance = parseFloat(orderData.advance) || 0;
    const grandTotal = subTotal + gstAmount;
    const balance = grandTotal - advance;

    return {
      subTotal: parseFloat(subTotal.toFixed(2)),
      gstAmount: parseFloat(gstAmount.toFixed(2)),
      advance: parseFloat(advance.toFixed(2)),
      grandTotal: parseFloat(grandTotal.toFixed(2)),
      balance: parseFloat(balance.toFixed(2))
    };
  }

  /**
   * Generate service order summary (matches frontend summary)
   */
  static generateServiceOrderSummary(orderData) {
    const totals = this.calculateOrderTotals(orderData);
    const status = this.getStatusBadge(orderData.status);
    
    return {
      orderNumber: orderData.ticketNumber || orderData.orderNumber || 'N/A',
      customerName: ServiceOrderComponent.formatName(orderData.customerName),
      customerPhone: orderData.phone || orderData.customerPhone || 'N/A',
      deviceInfo: `${orderData.deviceBrand?.name || ''} ${orderData.deviceModel || orderData.model?.name || ''}`.trim(),
      status: status,
      totals: totals,
      createdAt: orderData.createdAt,
      formattedDate: this.formatDate(orderData.createdAt),
      formattedTime: this.formatTime(orderData.createdAt)
    };
  }

  /**
   * Generate WhatsApp message for service order (matches frontend message)
   */
  static generateWhatsAppMessage(orderData, type = 'service-order') {
    const customerName = ServiceOrderComponent.formatName(orderData.customerName || 'Valued Customer');
    const orderNumber = orderData.ticketNumber || orderData.orderNumber || 'N/A';
    const deviceInfo = `${orderData.deviceBrand?.name || ''} ${orderData.deviceModel || orderData.model?.name || ''}`.trim();
    const totals = this.calculateOrderTotals(orderData);

    switch (type) {
      case 'service-order':
        return `Hello ${customerName},

Your service order is ready. Please find the details attached.

Service Order #: ${orderNumber}
Date: ${this.formatDate(orderData.createdAt)}
Device: ${deviceInfo}
Total Amount: ${this.formatCurrency(totals.grandTotal)}

Thank you for choosing our services!

Best regards,
Sushant Computerized Mobile Repaire Center Team`;

      case 'status-update':
        return `Hello ${customerName},

Your service order status has been updated.

Service Order #: ${orderNumber}
New Status: ${(orderData.status || 'pending').toUpperCase()}
Device: ${deviceInfo}
Date: ${this.formatDate(new Date())}

Thank you for choosing our services!

Best regards,
Sushant Computerized Mobile Repaire Center Team`;

      case 'diagnosis-complete':
        return `Hello ${customerName},

Your device diagnosis is complete. Please find the service order with estimated costs attached.

Service Order #: ${orderNumber}
Device: ${deviceInfo}
Estimated Cost: ${this.formatCurrency(totals.grandTotal)}

Please review and let us know if you'd like to proceed with the repair.

Thank you for choosing our services!

Best regards,
Sushant Computerized Mobile Repaire Center Team`;

      default:
        return `Hello ${customerName},

Your service order update is available.

Service Order #: ${orderNumber}
Date: ${this.formatDate(new Date())}

Thank you for choosing our services!

Best regards,
Sushant Computerized Mobile Repaire Center Team`;
    }
  }

  /**
   * Prepare file upload data (matches frontend file handling)
   */
  static async prepareFileUpload(filePath, orderData) {
    try {
      const stats = await fs.stat(filePath);
      const fileName = path.basename(filePath);
      const ticketNumber = orderData.ticketNumber || 'unknown';
      
      // Create organized folder structure
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const folderPath = `public/service-orders/${year}/${month}/${day}/`;
      
      return {
        originalPath: filePath,
        fileName: fileName,
        fileSize: stats.size,
        folderPath: folderPath,
        targetFileName: `${ticketNumber}-service-order.pdf`,
        relativePath: `service-orders/${year}/${month}/${day}/${ticketNumber}-service-order.pdf`
      };
    } catch (error) {
      throw new Error(`Error preparing file upload: ${error.message}`);
    }
  }

  /**
   * Generate accessible public URL (matches frontend URL generation)
   */
  static generatePublicURL(relativePath, baseURL) {
    // Remove leading slash if present
    const cleanPath = relativePath.startsWith('/') ? relativePath.substring(1) : relativePath;
    
    // Remove public prefix if present (for internal paths)
    const publicPath = cleanPath.startsWith('public/') ? cleanPath.substring(7) : cleanPath;
    
    // Ensure path starts with slash
    const finalPath = publicPath.startsWith('/') ? publicPath : `/${publicPath}`;
    
    return `${baseURL}${finalPath}`;
  }

  /**
   * Format diagnostics data for display (matches frontend formatting)
   */
  static formatDiagnosticsForDisplay(diagnosticsData) {
    if (!diagnosticsData || !diagnosticsData.checks) {
      return [];
    }

    return Object.entries(diagnosticsData.checks).map(([component, data]) => ({
      component: component
        ?.replace(/([A-Z])/g, ' $1')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, l => l.toUpperCase())
        .trim(),
      originalComponent: component,
      status: data.working ? '✅' : '❌',
      statusText: data.working ? 'Working' : 'Not Working',
      working: data.working,
      details: data.details || '',
      color: data.working ? '#10b981' : '#ef4444'
    }));
  }

  /**
   * Generate terms and conditions HTML (matches frontend terms)
   */
  static generateTermsAndConditionsHTML() {
    return `
      <div class="terms-conditions">
        <h3>Terms & Conditions:</h3>
        <ol>
          <li><strong>Data Backup:</strong> Customer is responsible for backing up all data. We are not liable for any data loss.</li>
          <li><strong>Repair Approval:</strong> Repair commences only after customer approval of estimated costs.</li>
          <li><strong>Warranty:</strong> 90-day limited warranty on repaired parts and labor only. Voided by physical damage, liquid contact, or unauthorized tampering.</li>
          <li><strong>No Full Restoration:</strong> Full device functionality is not guaranteed, especially for severely damaged items.</li>
          <li><strong>Water Damage (Specific):</strong>
            <ul>
              <li>No guarantee of full recovery or data.</li>
              <li>Increased risk of further damage during repair.</li>
              <li>Warranty is severely limited or void due to ongoing corrosion.</li>
              <li>Diagnostic fee may apply regardless of repair success.</li>
            </ul>
          </li>
          <li><strong>Unclaimed Devices:</strong> Devices not collected within 45 days will be considered abandoned and may be disposed of.</li>
          <li><strong>Liability:</strong> Our liability is limited to the cost of the repair service.</li>
        </ol>
      </div>
    `;
  }

  /**
   * Get printer-friendly CSS (matches frontend print styles)
   */
  static getPrintCSS() {
    return `
      <style>
        @media print {
          body { margin: 0; padding: 20px; font-family: Arial, sans-serif; }
          .no-print { display: none !important; }
          .print-only { display: block !important; }
          .page-break { page-break-before: always; }
          table { border-collapse: collapse; width: 100%; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f5f5f5; }
          .status-badge { border: 1px solid; padding: 2px 8px; border-radius: 4px; }
          .footer { position: fixed; bottom: 0; width: 100%; }
        }
      </style>
    `;
  }

  /**
   * Log service order activity (for audit trail)
   */
  static async logActivity(orderData, action, userId = null, details = {}) {
    try {
      const logEntry = {
        orderId: orderData._id || orderData.id,
        orderNumber: orderData.ticketNumber || orderData.orderNumber,
        action: action,
        userId: userId,
        timestamp: new Date().toISOString(),
        details: details,
        customerName: orderData.customerName,
        status: orderData.status
      };

      // Here you could save to a dedicated audit log collection
      console.log('Service Order Activity:', logEntry);
      
      return logEntry;
    } catch (error) {
      console.error('Error logging service order activity:', error);
    }
  }
}

module.exports = ServiceOrderUtils;
