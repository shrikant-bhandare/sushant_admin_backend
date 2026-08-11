const customerModel = require("../models/customer");
const Customer = require("../models/customer"); // Add this import at the top

exports.addCustomer = async (req, res) => {
  try {
    const { userName,email,phoneNumber, alternativePhoneNumber, userId, devices } = req.body;

    // Validate devices array to ensure deviceType and deviceModel are provided
    if (devices && devices.length > 0) {
      for (const device of devices) {
        if (!device.deviceType || !device.deviceModel) {
          return res.status(400).json({
            statusCode: 400,
            status: 'Error',
            message: "Each device must include deviceType and deviceModel.",
          });
        }
      }
    }
  
    const newCustomer = await customerModel.create({ userName,email, phoneNumber, alternativePhoneNumber, userId, devices });
    res.status(201).json({
      statusCode: 201,
      status: 'Success',
      message: "Customer added successfully.",
      data: { customer: newCustomer },
    });
  } catch (error) {
    res.status(500).json({
      statusCode: 500,
      status: 'Error',
      message: "Something went wrong.",
      data: { error: error.message },
    });
  }
};
exports.createOrUpdateCustomer = async (req, res) => {
  try {
    console.log("Received request body:", req.body); // Debug log
    
    const { userId, name, phoneNumber, alternativePhoneNumber, email, address, gstNumber, devices } = req.body;

    // Validate required fields
    if (!name || !phoneNumber) {
      return res.status(400).json({
        success: false,
        message: "Name and phone number are required.",
      });
    }

    // Validate devices array if provided
    if (devices && devices.length > 0) {
      for (const device of devices) {
        if (device.deviceType && !device.deviceModel) {
          return res.status(400).json({
            success: false,
            message: "Device model is required when device type is specified.",
          });
        }
        if (device.deviceModel && !device.deviceType) {
          return res.status(400).json({
            success: false,
            message: "Device type is required when device model is specified.",
          });
        }
      }
    }

    let customer;

    if (userId) {
      // Check if a customer with the provided userId exists
      customer = await Customer.findOne({ userId })
        .populate("userId", "email name")
        .populate("devices.deviceType")
        .populate("devices.deviceModel");

      if (customer) {
        // Update customer details if userId exists
        if (devices && devices.length > 0) {
          // Filter out invalid devices (those without both deviceType and deviceModel)
          const validDevices = devices.filter(device => device.deviceType && device.deviceModel);
          
          validDevices.forEach((device) => {
            const isDeviceExists = customer.devices.some(
              (existingDevice) =>
                existingDevice.imei === device.imei ||
                existingDevice.serialNumber === device.serialNumber
            );

            if (!isDeviceExists) {
              customer.devices.push(device);
            }
          });
        }

        // Update other details if provided
        if (name) customer.name = name;
        if (phoneNumber) customer.phoneNumber = phoneNumber;
        if (alternativePhoneNumber) customer.alternativePhoneNumber = alternativePhoneNumber;
        if (email) customer.email = email;
        if (address) customer.address = address;
        if (gstNumber) customer.gstNumber = gstNumber;

        await customer.save();

        return res.status(200).json({
          success: true,
          message: "Customer profile updated successfully.",
          data: customer,
        });
      }
    }

    // If userId is not provided or customer does not exist, check for existing customer by phone number
    customer = await Customer.findOne({
      $or: [
        { phoneNumber: phoneNumber },
        { alternativePhoneNumber: phoneNumber },
      ],
    })
      .populate("devices.deviceType")
      .populate("devices.deviceModel");

    console.log("Found existing customer:", customer ? customer._id : "None");

    if (customer) {
      // If customer exists, update device details
      if (devices && devices.length > 0) {
        // Filter out invalid devices
        const validDevices = devices.filter(device => device.deviceType && device.deviceModel);
        
        validDevices.forEach((device) => {
          const isDeviceExists = customer.devices.some(
            (existingDevice) =>
              existingDevice.imei === device.imei ||
              existingDevice.serialNumber === device.serialNumber
          );

          if (!isDeviceExists) {
            customer.devices.push(device);
          }
        });
      }

      // Update other details if provided
      if (name) customer.name = name;
      if (phoneNumber) customer.phoneNumber = phoneNumber;
      if (alternativePhoneNumber) customer.alternativePhoneNumber = alternativePhoneNumber;
      if (email) customer.email = email;
      if (address) customer.address = address;
      if (gstNumber) customer.gstNumber = gstNumber;
      
      await customer.save();

      return res.status(200).json({
        success: true,
        message: "Customer already exists. Profile updated.",
        data: customer,
      });
    }

    // If no customer exists, create a new one
    const customerData = {
      name,
      phoneNumber,
      alternativePhoneNumber,
      email,
      address,
      gstNumber,
      devices: devices ? devices.filter(device => device.deviceType && device.deviceModel) : []
    };

    customer = new Customer(customerData);
    await customer.save();

    res.status(201).json({
      success: true,
      message: "Customer created successfully.",
      data: customer,
    });
  } catch (error) {
    console.error("Error in createOrUpdateCustomer:", error); // Debug log
    
    // Handle duplicate key error
    if (error.code === 11000) {
      // Extract the field that caused the duplicate error
      const field = Object.keys(error.keyPattern)[0];
      const value = error.keyValue[field];
      
      return res.status(409).json({
        success: false,
        message: `A customer with this ${field} (${value}) already exists.`,
        error: "DUPLICATE_KEY_ERROR",
      });
    }
    
    res.status(500).json({
      success: false,
      message: "Failed to create or update customer.",
      error: error.message,
    });
  }
};
exports.getCustomer = async (req, res) => {
  try {
    const mobileNumber = req.query.mobileNumber;
    const customer = await customerModel.findOne({ phoneNumber: mobileNumber });

    if (!customer) {
      return res.status(404).json({
        statusCode: 404,
        status: 'Error',
        message: "Customer not found.",
        data: null,
      });
    }

    res.status(200).json({
      statusCode: 200,
      status: 'Success',
      message: "Customer retrieved successfully.",
      data: customer,
    });
  } catch (error) {
    res.status(500).json({
      statusCode: 500,
      status: 'Error',
      message: "Something went wrong.",
      data: { error: error.message },
    });
  }
};

exports.updateCustomer = async (req, res) => {
  try {
    console.log("Update customer request body:", req.body); // Debug log
    
    const customerId = req.params.id;
    const { name, email, phoneNumber, alternativePhoneNumber, address, gstNumber, devices } = req.body;

    // Validate devices array if provided
    if (devices && devices.length > 0) {
      for (const device of devices) {
        if (device.deviceType && !device.deviceModel) {
          return res.status(400).json({
            statusCode: 400,
            status: 'Error',
            message: "Device model is required when device type is specified.",
          });
        }
        if (device.deviceModel && !device.deviceType) {
          return res.status(400).json({
            statusCode: 400,
            status: 'Error',
            message: "Device type is required when device model is specified.",
          });
        }
      }
    }

    // Filter out invalid devices before updating
    const validDevices = devices ? devices.filter(device => device.deviceType && device.deviceModel) : [];

    const updateData = {
      name,
      email,
      phoneNumber,
      alternativePhoneNumber,
      address,
      gstNumber,
      devices: validDevices
    };

    // Remove undefined fields
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined) {
        delete updateData[key];
      }
    });

    const updatedCustomer = await customerModel.findByIdAndUpdate(customerId, updateData, {
      new: true,
      runValidators: true,
    });

    if (!updatedCustomer) {
      return res.status(404).json({
        statusCode: 404,
        status: 'Error',
        message: "Customer not found.",
        data: null,
      });
    }

    res.status(200).json({
      statusCode: 200,
      status: 'Success',
      message: "Customer updated successfully.",
      data: updatedCustomer,
    });
  } catch (error) {
    console.error("Error updating customer:", error); // Debug log
    res.status(500).json({
      statusCode: 500,
      status: 'Error',
      message: "Something went wrong.",
      data: { error: error.message },
    });
  }
};

exports.deleteCustomer = async (req, res) => {
  try {
    const customerId = req.params.id;
    const deletedCustomer = await customerModel.findByIdAndDelete(customerId);

    if (!deletedCustomer) {
      return res.status(404).json({
        statusCode: 404,
        status: 'Error',
        message: "Customer not found.",
        data: null,
      });
    }

    res.status(200).json({
      statusCode: 200,
      status: 'Success',
      message: "Customer deleted successfully.",
      data: null,
    });
  } catch (error) {
    res.status(500).json({
      statusCode: 500,
      status: 'Error',
      message: "Something went wrong.",
      data: { error: error.message },
    });
  }
};

exports.listCustomers = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query; // Accept page and limit from query
    const { name, phoneNumber, email, userId } = req.body; // Accept other filters from the body

    const query = userId ? { userId } : {};

    // Add filters for name, phoneNumber, and email
    if (name) {
      query["userId"] = { $exists: true }; // Ensure userId exists
      query["userId.name"] = { $regex: name, $options: "i" }; // Case-insensitive search for name
    }
    if (phoneNumber) {
      query.$or = [
        { phoneNumber: { $regex: phoneNumber, $options: "i" } }, // Match phoneNumber
        { alternativePhoneNumber: { $regex: phoneNumber, $options: "i" } },
        { name: { $regex: phoneNumber, $options: "i" } },
        { email: { $regex: phoneNumber, $options: "i" } }, 
      ];
    }
    if (email) {
      query["userId.email"] = { $regex: email, $options: "i" }; // Case-insensitive search for email
    }

    const skip = (page - 1) * limit;
    const totalRecords = await customerModel.countDocuments(query);
    const customers = await customerModel
      .find(query)
      .populate("userId", "email name") // Populate userId with only the email and name fields
      .skip(skip)
      .limit(parseInt(limit))
      .exec();

    res.status(200).json({
      statusCode: 200,
      status: "Success",
      message: "Customers retrieved successfully.",
      data: customers,
      pagination: {
        currentPage: page,
        pageSize: limit,
        totalPages: Math.ceil(totalRecords / limit),
        totalRecords,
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

exports.customerSearch = async (req, res) => {
  try {
    const { name, phoneNumber } = req.query;

    let query = {};
    if (phoneNumber) {
      query.$or = [
        { phoneNumber: { $regex: phoneNumber, $options: "i" } }, // Partial match for phoneNumber
        { alternativePhoneNumber: { $regex: phoneNumber, $options: "i" } }, // Partial match for alternativePhoneNumber
      ];
    }else{
        query= {name: { $regex: name, $options: "i" }} // Partial match for name    
    }

    let customers;

    if (name) {
      // Search by name in the User model
      customers = await customerModel
        .find(query)
        .populate({
          path: "userId",
          match: { name: { $regex: name, $options: "i" } }, // Case-insensitive search for name
          select: "name email", // Only include name and email from the User model
        })
        .exec();

      // Filter out customers where the populated userId does not match the name query
      customers = customers.filter((customer) => customer.userId !== null);
    } else {
      // If no name is provided, search only by phoneNumber or alternativePhoneNumber
      customers = await customerModel.find(query).populate("userId", "name email").exec();
    }

    if (customers.length === 0) {
      return res.status(404).json({
        statusCode: 404,
        status: 'Error',
        message: "No customers found.",
        data: null,
      });
    }

    res.status(200).json({
      statusCode: 200,
      status: 'Success',
      message: "Customers retrieved successfully.",
      data: customers,
    });
  } catch (error) {
    res.status(500).json({
      statusCode: 500,
      status: 'Error',
      message: "Something went wrong.",
      data: { error: error.message },
    });
  }
};

exports.getMatchingCustomer = async (req, res) => {
  try {
    const { name, phoneNumber } = req.query;

    // Build query to match phoneNumber, alternatePhoneNumber, or name
    const query = {
      $or: [
        { phoneNumber: { $regex: phoneNumber, $options: "i" } }, // Case-insensitive match for phoneNumber
        { alternativePhoneNumber: { $regex: phoneNumber, $options: "i" } }, // Case-insensitive match for alternativePhoneNumber
        { name: { $regex: name, $options: "i" } }, // Case-insensitive match for name
      ],
    };

    const customers = await Customer.find(query)
      .populate("devices.deviceType", "name") // Populate deviceType with its name
      .populate("devices.deviceModel", "name"); // Populate deviceModel with its name

    if (customers.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No matching customers found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Matching customers retrieved successfully.",
      data: customers,
    });
  } catch (error) {
    console.error("Error fetching matching customers:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch matching customers.",
      error: error.message,
    });
  }
};
