/**
 * ServiceOrderComponent.js
 * Backend Service Order Component for generating service order structure
 * Matches frontend ServiceOrder.jsx design and functionality
 */

const ServiceOrderComponent = {
  /**
   * Generate service order header structure
   */
  generateHeader(orderData) {
    return {
      companyInfo: {
        name: "Sushant Computerized Mobile Repaire Center",
        tagline: "The Iphone Technician",
        address: {
          line1: "Shop no.10, Mount Unique Residency, Pashan - Sus Rd,",
          line2: "Near Pratham Wine, Mohan Nagar Co-Op Society,",
          line3: "Baner, Pune, Maharashtra 411045"
        },
        contact: {
          phone: "9579682717",
          email: "sushantnangrepatil@gmail.com",
          gstin: "27AIJPL3296J1ZR"
        },
        openingHours: "(Open Time : 11AM to 11PM MONDAY CLOSED !!)",
        logo: "/logo.png"
      },
      orderInfo: {
        orderNumber: orderData.ticketNumber || orderData.orderNumber || 'N/A',
        date: new Date(orderData.createdAt).toLocaleDateString(),
        time: new Date(orderData.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    };
  },

  /**
   * Generate customer information structure
   */
  generateCustomerInfo(orderData) {
    return {
      name: this.formatName(orderData.customerName || 'Unknown'),
      phone: orderData.phone || orderData.customerPhone || 'N/A',
      alternatePhone: orderData.alternatePhone || '-',
      address: orderData.address || ''
    };
  },

  /**
   * Generate device information structure
   */
  generateDeviceInfo(orderData) {
    return {
      brand: orderData.deviceBrand?.name || orderData.deviceBrand || 'N/A',
      model: orderData.model?.name || orderData.deviceModel || orderData.model || 'N/A',
      color: orderData.color || '-',
      imei: orderData.imeiNumber || '-',
      type: orderData.deviceType || orderData.device?.type || ''
    };
  },

  /**
   * Generate diagnostics report structure
   */
  generateDiagnosticsReport(diagnosticsData) {
    if (!diagnosticsData || !diagnosticsData.checks) {
      console.log('⚠️ ServiceOrderComponent: No diagnostics data or checks found');
      return [];
    }

    try {
      const checks = Object.entries(diagnosticsData.checks)
        .filter(([component, data]) => {
          if (!data || typeof data !== 'object') {
            console.log(`⚠️ ServiceOrderComponent: Invalid data for component ${component}:`, data);
            return false;
          }
          return true;
        })
        .map(([component, data]) => ({
          component: this.formatComponentName(component),
          status: data.working === true ? '✅' : '❌',
          statusText: data.working === true ? 'Working' : 'Not Working',
          working: data.working === true,
          description: data.description || ''
        }));

      console.log(`✅ ServiceOrderComponent: Generated ${checks.length} diagnostic checks`);
      return checks;
    } catch (error) {
      console.error('❌ ServiceOrderComponent: Error generating diagnostics report:', error);
      return [];
    }
  },

  /**
   * Generate items/estimated cost structure
   */
  generateEstimatedCost(orderData) {
    if (!orderData.items || !Array.isArray(orderData.items)) {
      return {
        items: [],
        summary: {
          totalItems: 0,
          totalCost: 0
        }
      };
    }

    const items = orderData.items.map((item, index) => ({
      srNo: index + 1,
      issue: this.formatIssue(item.issue),
      reportedIssue: this.formatIssue(item.issue),
      description: item.descriptions || '-',
      remark: item.descriptions || '-',
      price: parseFloat(item.pricePerUnit || 0),
      pricePerUnit: parseFloat(item.pricePerUnit || 0),
      gst: this.calculateGST(item.pricePerUnit || 0, item.tax || 0),
      total: parseFloat(item.amount || 0),
      amount: parseFloat(item.amount || 0),
      tax: item.tax || 0
    }));

    const totalCost = items.reduce((sum, item) => sum + (item.amount || 0), 0);

    return {
      items: items,
      summary: {
        totalItems: items.length,
        totalCost: totalCost
      }
    };
  },

  /**
   * Generate payment and totals structure
   */
  generateTotals(orderData) {
    const subTotal = parseFloat(orderData.total || 0);
    const gstAmount = this.calculateGST(subTotal, orderData.tax || 0);
    const advance = parseFloat(orderData.advance || 0);
    const grandTotal = subTotal + gstAmount;

    return {
      subTotal: subTotal,
      gstRate: orderData.tax || 0,
      gstAmount: gstAmount,
      advance: advance,
      grandTotal: grandTotal,
      balance: grandTotal - advance
    };
  },

  /**
   * Generate status badge configuration
   */
  getStatusBadge(status) {
    const statusConfig = {
      pending: { class: 'bg-yellow-100 text-yellow-800', color: '#f59e0b' },
      completed: { class: 'bg-green-100 text-green-800', color: '#10b981' },
      cancelled: { class: 'bg-red-100 text-red-800', color: '#ef4444' },
      processing: { class: 'bg-blue-100 text-blue-800', color: '#3b82f6' },
      'in-progress': { class: 'bg-blue-100 text-blue-800', color: '#3b82f6' }
    };
    return statusConfig[status?.toLowerCase()] || { class: 'bg-gray-100 text-gray-800', color: '#6b7280' };
  },

  /**
   * Generate terms and conditions
   */
  generateTermsAndConditions() {
    return [
      "1. Data Backup: Customer is responsible for backing up all data. We are not liable for any data loss.",
      "2. Repair Approval: Repair commences only after customer approval of estimated costs.",
      "3. Warranty: 90-day limited warranty on repaired parts and labor only. Voided by physical damage, liquid contact, or unauthorized tampering.",
      "4. No Full Restoration: Full device functionality is not guaranteed, especially for severely damaged items.",
      {
        title: "Water Damage (Specific):",
        items: [
          "No guarantee of full recovery or data.",
          "Increased risk of further damage during repair.",
          "Warranty is severely limited or void due to ongoing corrosion.",
          "Diagnostic fee may apply regardless of repair success."
        ]
      },
      "Unclaimed Devices: Devices not collected within 45 days will be considered abandoned and may be disposed of.",
      "Liability: Our liability is limited to the cost of the repair service."
    ];
  },

  /**
   * Generate complete service order structure
   */
  generateCompleteServiceOrder(orderData, diagnosticsData = null) {
    try {
      console.log('🔧 ServiceOrderComponent: Generating complete service order');
      console.log('📋 Order data keys:', Object.keys(orderData || {}));
      
      if (diagnosticsData) {
        console.log('🔍 Diagnostics data keys:', Object.keys(diagnosticsData || {}));
        console.log('🔍 Diagnostics checks:', diagnosticsData.checks ? Object.keys(diagnosticsData.checks) : 'No checks');
      }

      const serviceOrder = {
        header: this.generateHeader(orderData),
        customer: this.generateCustomerInfo(orderData),
        device: this.generateDeviceInfo(orderData),
        diagnostics: diagnosticsData ? this.generateDiagnosticsReport(diagnosticsData) : [],
        estimatedCost: this.generateEstimatedCost(orderData),
        totals: this.generateTotals(orderData),
        status: {
          current: orderData.status || 'pending',
          badge: this.getStatusBadge(orderData.status)
        },
        termsAndConditions: this.generateTermsAndConditions(),
        footer: {
          thankYouMessage: "Thank you for your business!",
          contactInfo: "For any queries, contact us at sushantnangrepatil@gmail.com or call 9579682717."
        },
        metadata: {
          generatedAt: new Date().toISOString(),
          orderType: 'service-order',
          version: '1.0'
        }
      };

      console.log('✅ ServiceOrderComponent: Service order generated successfully');
      return serviceOrder;
    } catch (error) {
      console.error('❌ ServiceOrderComponent: Error generating complete service order:', error);
      console.error('📋 Order data:', JSON.stringify(orderData, null, 2));
      console.error('🔍 Diagnostics data:', JSON.stringify(diagnosticsData, null, 2));
      throw error;
    }
  },

  /**
   * Generate service order table structure for listing
   */
  generateServiceOrderTable(orders = [], pagination = {}) {
    const formattedOrders = orders.map(order => ({
      id: order._id,
      ticketNumber: order.ticketNumber || order.orderNumber || 'N/A',
      customer: {
        name: this.formatName(order.customerName || order.customer?.name || 'Unknown'),
        phone: order.customerPhone || order.customer?.phone || 'No phone'
      },
      device: {
        model: order.deviceModel || order.device?.model || order.model?.name || 'N/A',
        type: order.deviceType || order.device?.type || ''
      },
      amount: this.formatCurrency(order.totalAmount || order.amount || order.total),
      status: {
        current: order.status || 'pending',
        badge: this.getStatusBadge(order.status)
      },
      date: this.formatDate(order.createdAt || order.date),
      rawData: order
    }));

    return {
      orders: formattedOrders,
      pagination: {
        currentPage: pagination.currentPage || 1,
        pageSize: pagination.pageSize || 10,
        totalPages: pagination.totalPages || 1,
        totalRecords: pagination.totalRecords || 0
      },
      summary: {
        totalOrders: formattedOrders.length,
        statusCounts: this.getStatusCounts(orders)
      }
    };
  },

  /**
   * Helper Functions
   */

  formatName(name) {
    if (!name) return 'Unknown';
    return name
      .toLowerCase()
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  },

  formatComponentName(component) {
    return component
      ?.replace(/([A-Z])/g, ' $1')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, l => l.toUpperCase())
      .trim();
  },

  formatIssue(issue) {
    if (!issue) return 'N/A';
    return issue.replace(/_/g, " ").toUpperCase();
  },

  formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount || 0);
  },

  formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  },

  calculateGST(amount, taxRate) {
    return (amount || 0) * (taxRate || 0) / 100;
  },

  getStatusCounts(orders) {
    const counts = {};
    orders.forEach(order => {
      const status = order.status || 'pending';
      counts[status] = (counts[status] || 0) + 1;
    });
    return counts;
  },

  /**
   * Validation functions
   */
  validateOrderData(orderData) {
    const errors = [];
    
    if (!orderData) {
      errors.push('Order data is required');
      return { isValid: false, errors };
    }

    if (!orderData.ticketNumber && !orderData.orderNumber) {
      errors.push('Ticket number or order number is required');
    }

    if (!orderData.customerName) {
      errors.push('Customer name is required');
    }

    if (!orderData.items || !Array.isArray(orderData.items) || orderData.items.length === 0) {
      errors.push('At least one item is required');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  },

  /**
   * Search and filter functions
   */
  filterOrders(orders, filters = {}) {
    let filteredOrders = [...orders];

    if (filters.status) {
      filteredOrders = filteredOrders.filter(order => 
        order.status?.toLowerCase() === filters.status.toLowerCase()
      );
    }

    if (filters.dateFrom) {
      const fromDate = new Date(filters.dateFrom);
      filteredOrders = filteredOrders.filter(order => 
        new Date(order.createdAt) >= fromDate
      );
    }

    if (filters.dateTo) {
      const toDate = new Date(filters.dateTo);
      filteredOrders = filteredOrders.filter(order => 
        new Date(order.createdAt) <= toDate
      );
    }

    if (filters.customerName) {
      filteredOrders = filteredOrders.filter(order => 
        order.customerName?.toLowerCase().includes(filters.customerName.toLowerCase())
      );
    }

    if (filters.ticketNumber) {
      filteredOrders = filteredOrders.filter(order => 
        order.ticketNumber?.toLowerCase().includes(filters.ticketNumber.toLowerCase())
      );
    }

    return filteredOrders;
  },

  /**
   * Pagination helper
   */
  paginateOrders(orders, page = 1, pageSize = 10) {
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedOrders = orders.slice(startIndex, endIndex);

    return {
      orders: paginatedOrders,
      pagination: {
        currentPage: page,
        pageSize: pageSize,
        totalPages: Math.ceil(orders.length / pageSize),
        totalRecords: orders.length,
        hasNext: endIndex < orders.length,
        hasPrevious: page > 1
      }
    };
  }
};

module.exports = ServiceOrderComponent;
