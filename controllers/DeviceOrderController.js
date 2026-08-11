const DeviceOrder = require('../models/DeviceOrder');

// Create a new device order (public - from website)
const createDeviceOrder = async (req, res) => {
  try {
    const { deviceId, deviceInfo, customerInfo, status, type } = req.body;

    // Validate required fields
    if (!deviceId || !deviceInfo || !customerInfo) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: deviceId, deviceInfo, and customerInfo are required'
      });
    }

    if (!customerInfo.name || !customerInfo.email || !customerInfo.phone || !customerInfo.address) {
      return res.status(400).json({
        success: false,
        message: 'Missing customer information: name, email, phone, and address are required'
      });
    }

    const newOrder = new DeviceOrder({
      deviceId,
      deviceInfo,
      customerInfo,
      status: status || 'pending',
      type: type || 'device-purchase'
    });

    await newOrder.save();

    res.status(201).json({
      success: true,
      message: 'Order submitted successfully. Our team will contact you soon.',
      data: {
        orderId: newOrder._id,
        status: newOrder.status
      }
    });
  } catch (error) {
    console.error('Error creating device order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create order',
      error: error.message
    });
  }
};

// Get all device orders (admin)
const getAllDeviceOrders = async (req, res) => {
  try {
    const { status, page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

    const query = {};
    if (status) {
      query.status = status;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sortOptions = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

    const [orders, total] = await Promise.all([
      DeviceOrder.find(query)
        .sort(sortOptions)
        .skip(skip)
        .limit(parseInt(limit))
        .populate('assignedTo', 'name email'),
      DeviceOrder.countDocuments(query)
    ]);

    res.status(200).json({
      success: true,
      data: {
        orders,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (error) {
    console.error('Error fetching device orders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch orders',
      error: error.message
    });
  }
};

// Get a single device order by ID
const getDeviceOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const order = await DeviceOrder.findById(id)
      .populate('assignedTo', 'name email')
      .populate('deviceId');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.status(200).json({
      success: true,
      data: order
    });
  } catch (error) {
    console.error('Error fetching device order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch order',
      error: error.message
    });
  }
};

// Update device order status
const updateDeviceOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes, assignedTo, cancellationReason } = req.body;

    const order = await DeviceOrder.findById(id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Update status and related timestamps
    if (status) {
      order.status = status;
      
      switch (status) {
        case 'contacted':
          order.contactedAt = new Date();
          break;
        case 'confirmed':
          order.confirmedAt = new Date();
          break;
        case 'paid':
          order.paidAt = new Date();
          break;
        case 'shipped':
          order.shippedAt = new Date();
          break;
        case 'delivered':
          order.deliveredAt = new Date();
          break;
        case 'cancelled':
          order.cancelledAt = new Date();
          if (cancellationReason) {
            order.cancellationReason = cancellationReason;
          }
          break;
      }
    }

    if (notes !== undefined) {
      order.notes = notes;
    }

    if (assignedTo !== undefined) {
      order.assignedTo = assignedTo;
    }

    await order.save();

    res.status(200).json({
      success: true,
      message: 'Order updated successfully',
      data: order
    });
  } catch (error) {
    console.error('Error updating device order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update order',
      error: error.message
    });
  }
};

// Delete device order
const deleteDeviceOrder = async (req, res) => {
  try {
    const { id } = req.params;
    
    const order = await DeviceOrder.findByIdAndDelete(id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Order deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting device order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete order',
      error: error.message
    });
  }
};

// Get order statistics
const getOrderStatistics = async (req, res) => {
  try {
    const [
      totalOrders,
      pendingOrders,
      contactedOrders,
      confirmedOrders,
      paidOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders
    ] = await Promise.all([
      DeviceOrder.countDocuments(),
      DeviceOrder.countDocuments({ status: 'pending' }),
      DeviceOrder.countDocuments({ status: 'contacted' }),
      DeviceOrder.countDocuments({ status: 'confirmed' }),
      DeviceOrder.countDocuments({ status: 'paid' }),
      DeviceOrder.countDocuments({ status: 'shipped' }),
      DeviceOrder.countDocuments({ status: 'delivered' }),
      DeviceOrder.countDocuments({ status: 'cancelled' })
    ]);

    // Calculate total revenue from delivered orders
    const revenueResult = await DeviceOrder.aggregate([
      { $match: { status: 'delivered' } },
      { $group: { _id: null, totalRevenue: { $sum: '$deviceInfo.price' } } }
    ]);

    const totalRevenue = revenueResult.length > 0 ? revenueResult[0].totalRevenue : 0;

    res.status(200).json({
      success: true,
      data: {
        total: totalOrders,
        pending: pendingOrders,
        contacted: contactedOrders,
        confirmed: confirmedOrders,
        paid: paidOrders,
        shipped: shippedOrders,
        delivered: deliveredOrders,
        cancelled: cancelledOrders,
        totalRevenue
      }
    });
  } catch (error) {
    console.error('Error fetching order statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch statistics',
      error: error.message
    });
  }
};

module.exports = {
  createDeviceOrder,
  getAllDeviceOrders,
  getDeviceOrderById,
  updateDeviceOrderStatus,
  deleteDeviceOrder,
  getOrderStatistics
};
