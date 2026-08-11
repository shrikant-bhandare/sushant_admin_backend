const SaleOrder = require('../models/SaleOrder');

exports.createSaleOrder = async (req, res) => {
  try {
    const saleOrder = new SaleOrder(req.body);
    await saleOrder.save();
    res.status(201).json(saleOrder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getSaleOrders = async (req, res) => {
    try {
      const { department, status, from, to } = req.query;
      const filter = { is_delete: false };
      if (department) filter.department = department;
      if (status) filter.status = status;
      if (from || to) {
        filter.createdAt = {};
        if (from) filter.createdAt.$gte = new Date(from);
        if (to) filter.createdAt.$lte = new Date(to);
      }
      const orders = await SaleOrder.find(filter).sort({ createdAt: -1 });
      res.status(200).json(orders);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

exports.updateSaleOrder = async (req, res) => {
  try {
    const order = await SaleOrder.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.status(200).json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteSaleOrder = async (req, res) => {
  try {
    const order = await SaleOrder.findByIdAndUpdate(req.params.id, {
      is_delete: true,
      deletedAt: new Date()
    }, { new: true });
    res.status(200).json({ message: 'Sale order soft deleted', order });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};


