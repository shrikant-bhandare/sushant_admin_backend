const AddressModel = require("../models/Address");

exports.createAddress = async (req, res) => {
  try {
    const { userId, addressLine1, city, state, pincode } = req.body;

    // Validate required fields
    if (!userId ) {
      return res.status(400).json({
        statusCode: 400,
        status: "Error",
        message: "Missing required fields.",
        data: null,
      });
    }

    const address = await AddressModel.create(req.body);
    res.status(201).json({
      statusCode: 201,
      status: "Success",
      message: "Address created successfully.",
      data: address,
    });
  } catch (error) {
    res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message },
    });
  }
};

exports.listAddresses = async (req, res) => {
  try {
    const { userId, page = 1, limit = 10 } = req.query;

    // Build the query object
    const query = {};
    if (userId) {
      query.userId = userId;
    }

    // Pagination options
    const skip = (page - 1) * limit;

    // Fetch addresses with pagination and filtering
    const addresses = await AddressModel.find(query)
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count for pagination metadata
    const total = await AddressModel.countDocuments(query);

    res.status(200).json({
      statusCode: 200,
      status: "Success",
      message: "Addresses retrieved successfully.",
      data: {
        addresses,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message },
    });
  }
};

exports.getAddressById = async (req, res) => {
  try {
    const address = await AddressModel.findById(req.params.id);
    if (!address) {
      return res.status(404).json({
        statusCode: 404,
        status: "Error",
        message: "Address not found.",
        data: null,
      });
    }
    res.status(200).json({
      statusCode: 200,
      status: "Success",
      message: "Address retrieved successfully.",
      data: address,
    });
  } catch (error) {
    res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message },
    });
  }
};

exports.updateAddress = async (req, res) => {
  try {
    const address = await AddressModel.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!address) {
      return res.status(404).json({
        statusCode: 404,
        status: "Error",
        message: "Address not found.",
        data: null,
      });
    }
    res.status(200).json({
      statusCode: 200,
      status: "Success",
      message: "Address updated successfully.",
      data: address,
    });
  } catch (error) {
    res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message },
    });
  }
};

exports.deleteAddress = async (req, res) => {
  try {
    const address = await AddressModel.findByIdAndDelete(req.params.id);
    if (!address) {
      return res.status(404).json({
        statusCode: 404,
        status: "Error",
        message: "Address not found.",
        data: null,
      });
    }
    res.status(200).json({
      statusCode: 200,
      status: "Success",
      message: "Address deleted successfully.",
      data: address,
    });
  } catch (error) {
    res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message },
    });
  }
};