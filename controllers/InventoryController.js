const deviceModel = require("../models/deviceModel");
const partType = require("../models/PartType");
const iPhonePart = require("../models/devicePart");
const inventoryService = require("../services/inventoryService");
const Part = require("../models/Part");
const deviceType = require("../models/deviceType");
const {
  sendLowStockAlert,
  sendInventoryUpdateNotification,
  sendNotificationToAdmin
} = require('../utils/notificationUtils'); // Import notification utilities
// const DeviceModel = require("../models/deviceModel");

exports.addDeviceModel = async (req, res) => {
    try {
        const newDeviceModel = await deviceModel.create(req.body);
        res.status(201).json({
            statusCode: 201,
            status: "Success",
            message: "IPhone model added successfully.",
            data: { DeviceModels: newDeviceModel },
        });
    } catch (error) {
        res.status(500).json({
            statusCode: 500,
            status: "Success",
            message: "Something went wrong.",
            data: { error: error.message },
        });
    }
};

exports.addPartType = async (req, res) => {
    try {
        const newPartType = await partType.create(req.body);
        return res.status(201).json({
            statusCode: 201,
            status: "Success",
            message: "IPhone model added successfully.",
            data: { PartType: newPartType },
        });
    } catch (error) {
        res.status(500).json({
            statusCode: 500,
            status: "Success",
            message: "Something went wrong.",
            data: { error: error.message },
        });
    }
};

exports.getDeviceModels = async (req, res) => {
    try {
        const DeviceModels = await deviceModel.find();
        return res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Retrieved Successfully.",
            data: { DeviceModels: DeviceModels },
        });
    } catch (error) {}
};

exports.getPartTypes = async (req, res) => {
    try {
        const DeviceModels = await partType.find();
        return res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Retrieved Successfully.",
            data: DeviceModels,
        });
    } catch (error) {}
};

exports.createDevicePart = async (req, res) => {
    try {
        const newIPhonePart = await iPhonePart.create(req.body);
        res.status(201).json({
            statusCode: 201,
            status: "Success",
            message: "IPhone part added successfully.",
            data: { DeviceModels: newIPhonePart },
        });
    } catch (error) {
        res.status(500).json({
            statusCode: 500,
            status: "Success",
            message: "Something went wrong.",
            data: { error: error.message },
        });
    }
};

exports.getDeviceParts = async (req, res) => {
    try {
        const {
            page = 1,
            pageSize = 10,
            sortBy = "name",
            order = "asc",
        } = req.query;

        const { IPhoneParts, pagination } =
            await inventoryService.getPaginatedDeviceParts(
                page,
                pageSize,
                sortBy,
                order
            );

        res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Retrieved Successfully.",
            data: { IPhoneParts, ...pagination },
        });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
};

//refactored
exports.addDeviceType = async (req, res) => {
    try {
        const { name } = req.body;
        const deviceType = await inventoryService.addDeviceType(name);
        return res.status(201).json({
            statusCode: 201,
            status: "Success",
            message: "Device type added successfully.",
            data: { deviceType },
        });
    } catch (error) {
        return res.status(400).json({
            statusCode: 400,
            status: "Error",
            message: error.message,
        });
    }
};

exports.getAllDeviceTypes = async (req, res) => {
    try {
        const deviceTypes = await inventoryService.getAllDeviceTypes();
        return res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Retrieved successfully.",
            data: { deviceTypes },
        });
    } catch (error) {
        return res.status(500).json({
            statusCode: 500,
            status: "Error",
            message: "Error fetching device types.",
        });
    }
};

exports.addDeviceModel = async (req, res) => {
    try {
        const { name, deviceType } = req.body;
        const deviceModel = await inventoryService.addDeviceModel(
            name,
            deviceType
        );
        return res.status(201).json({
            statusCode: 201,
            status: "Success",
            message: "Device model added successfully.",
            data: { deviceModel },
        });
    } catch (error) {
        return res.status(400).json({
            statusCode: 400,
            status: "Error",
            message: error.message,
        });
    }
};

exports.getModelsByDeviceType = async (req, res) => {
    try {
        const { deviceTypeId } = req.params;
        const deviceModels = await inventoryService.getModelsByDeviceType(
            deviceTypeId
        );
        return res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Retrieved successfully.",
            data: { deviceModels },
        });
    } catch (error) {
        return res.status(500).json({
            statusCode: 500,
            status: "Error",
            message: "Error fetching device models.",
        });
    }
};

// Update inventory item
exports.updateInventoryItem = async (req, res) => {
    try {
        const { id } = req.params;
        const updatedData = req.body;

        const updatedItem = await inventoryService.updateItem(id, updatedData);

        if (!updatedItem) {
            return res.status(404).json({
                statusCode: 404,
                status: "Error",
                message: "Item not found",
            });
        }

        res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Item updated successfully",
            data: updatedItem,
        });
    } catch (error) {
        console.error("Update Error:", error);
        res.status(500).json({
            statusCode: 500,
            status: "Error",
            message: "Failed to update item",
        });
    }
};

// Delete inventory item
exports.deleteInventoryItem = async (req, res) => {
    try {
        const { id } = req.params;

        const deletedItem = await inventoryService.deleteItem(id);

        if (!deletedItem) {
            return res.status(404).json({
                statusCode: 404,
                status: "Error",
                message: "Item not found",
            });
        }

        res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Item deleted successfully",
        });
    } catch (error) {
        console.error("Delete Error:", error);
        res.status(500).json({
            statusCode: 500,
            status: "Error",
            message: "Failed to delete item",
        });
    }
};

const InventoryService = require("../services/inventoryService");

exports.searchInventory = async (req, res) => {
    try {
        const query = req.query.q || "";
        const results = await InventoryService.searchInventoryByName(query);
        res.status(200).json({ success: true, data: results });
    } catch (error) {
        console.error("Error searching inventory:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

/**
 * Create a new part name
 */
exports.updatePartNameById = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;

        const updatedPartName = await PartName.findByIdAndUpdate(id, updates, {
            new: true,
        });

        if (!updatedPartName) {
            return res.status(404).json({
                statusCode: 404,
                status: "Error",
                message: "Part name not found",
            });
        }

        res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Part name updated successfully",
            data: { partName: updatedPartName },
        });
    } catch (error) {
        res.status(500).json({
            statusCode: 500,
            status: "Error",
            message: "Failed to update part name",
            error: error.message,
        });
    }
};

exports.getPartNameById = async (req, res) => {
    try {
        const { id } = req.params;
        const partName = await PartName.findById(id);

        if (!partName) {
            return res.status(404).json({
                statusCode: 404,
                status: "Error",
                message: "Part name not found",
            });
        }

        res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Part name retrieved successfully",
            data: { partName },
        });
    } catch (error) {
        res.status(500).json({
            statusCode: 500,
            status: "Error",
            message: "Failed to retrieve part name",
            error: error.message,
        });
    }
};

exports.getAllPartNames = async (req, res) => {
    try {
        const { page = 1, pageSize = 10 } = req.query; // Default values for page and pageSize

        const skip = (page - 1) * pageSize; // Calculate the number of documents to skip
        const limit = parseInt(pageSize); // Convert pageSize to an integer

        const partNames = await PartName.find()
            .populate("deviceType") // Populate deviceType field
            .populate("deviceModel") // Populate deviceModel field
            .populate("partType") // Populate partType field
            .skip(skip) // Skip documents for pagination
            .limit(limit); // Limit the number of documents returned

        const totalDocuments = await PartName.countDocuments(); // Get the total number of documents
        const totalPages = Math.ceil(totalDocuments / pageSize); // Calculate the total number of pages

        res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Part names retrieved successfully",
            data: {
                partNames,
                pagination: {
                    currentPage: parseInt(page),
                    pageSize: parseInt(pageSize),
                    totalPages,
                    totalDocuments,
                },
            },
        });
    } catch (error) {
        res.status(500).json({
            statusCode: 500,
            status: "Error",
            message: "Failed to retrieve part names",
            error: error.message,
        });
    }
};
/**
 * Update a part name by ID
 */
exports.updatePartNameById = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;

        const updatedPartName = await PartName.findByIdAndUpdate(id, updates, {
            new: true,
        });

        if (!updatedPartName) {
            return res.status(404).json({
                statusCode: 404,
                status: "Error",
                message: "Part name not found",
            });
        }

        res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Part name updated successfully",
            data: { partName: updatedPartName },
        });
    } catch (error) {
        res.status(500).json({
            statusCode: 500,
            status: "Error",
            message: "Failed to update part name",
            error: error.message,
        });
    }
};

/**
 * Delete a part name by ID
 */
exports.deletePartNameById = async (req, res) => {
    try {
        const { id } = req.params;

        const deletedPartName = await PartName.findByIdAndDelete(id);

        if (!deletedPartName) {
            return res.status(404).json({
                statusCode: 404,
                status: "Error",
                message: "Part name not found",
            });
        }

        res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Part name deleted successfully",
        });
    } catch (error) {
        res.status(500).json({
            statusCode: 500,
            status: "Error",
            message: "Failed to delete part name",
            error: error.message,
        });
    }
};

exports.createPartName = async (req, res) => {
    try {
        const { name, deviceType, deviceModel, partType, stock, price } =
            req.body;

        const newPartName = await PartName.create({
            name,
            deviceType,
            deviceModel,
            partType,
            stock,
            price,
        });

        res.status(201).json({
            statusCode: 201,
            status: "Success",
            message: "Part name created successfully",
            data: { partName: newPartName },
        });
    } catch (error) {
        res.status(500).json({
            statusCode: 500,
            status: "Error",
            message: "Failed to create part name",
            error: error.message,
        });
    }
};

exports.updatePartById = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;

        const updatedPart = await Part.findByIdAndUpdate(id, updates, {
            new: true,
        });

        if (!updatedPart) {
            return res.status(404).json({
                statusCode: 404,
                status: "Error",
                message: "Part not found",
            });
        }

        res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Part updated successfully",
            data: { part: updatedPart },
        });
    } catch (error) {
        res.status(500).json({
            statusCode: 500,
            status: "Error",
            message: "Failed to update part",
            error: error.message,
        });
    }
};

exports.getPartById = async (req, res) => {
    try {
        const { id } = req.params;
        const part = await Part.findById(id);

        if (!part) {
            return res.status(404).json({
                statusCode: 404,
                status: "Error",
                message: "Part not found",
            });
        }

        res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Part retrieved successfully",
            data: { part },
        });
    } catch (error) {
        res.status(500).json({
            statusCode: 500,
            status: "Error",
            message: "Failed to retrieve part",
            error: error.message,
        });
    }
};

exports.getAllParts = async (req, res) => {
    try {
        let {
            page = 1,
            pageSize = 10,
            deviceType,
            deviceModel,
            partType,
            search,
        } = req.query;

        // Validate and parse pagination params
        page = parseInt(page);
        pageSize = parseInt(pageSize);
        if (isNaN(page) || page < 1) page = 1;
        if (isNaN(pageSize) || pageSize < 1) pageSize = 10;

        // Build search filter
        const searchFilter = {};
        if (search) {
            searchFilter.name = { $regex: search, $options: "i" };
        }
        if (deviceType) {
            if (!deviceType.match(/^[0-9a-fA-F]{24}$/)) {
                return res.status(400).json({
                    statusCode: 400,
                    status: "Error",
                    message: "Invalid deviceType ObjectId",
                });
            }
            searchFilter.deviceType = deviceType;
        }
        if (deviceModel) {
            if (!deviceModel.match(/^[0-9a-fA-F]{24}$/)) {
                return res.status(400).json({
                    statusCode: 400,
                    status: "Error",
                    message: "Invalid deviceModel ObjectId",
                });
            }
            searchFilter.deviceModel = deviceModel;
        }
        if (partType) {
            if (!partType.match(/^[0-9a-fA-F]{24}$/)) {
                return res.status(400).json({
                    statusCode: 400,
                    status: "Error",
                    message: "Invalid partType ObjectId",
                });
            }
            searchFilter.partType = partType;
        }

        const skip = (page - 1) * pageSize;
        const limit = pageSize;

        const parts = await Part.find(searchFilter)
            .populate("deviceType")
            .populate("deviceModel")
            .populate("partType name")
            .sort({ _id: -1 }) // Sort by name in ascending order
            .skip(skip)
            .limit(limit);

        const totalDocuments = await Part.countDocuments(searchFilter);
        const totalPages = Math.ceil(totalDocuments / pageSize);

        res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Parts retrieved successfully",
            data: {
                parts,
                pagination: {
                    currentPage: page,
                    pageSize,
                    totalPages,
                    totalDocuments,
                },
            },
        });
    } catch (error) {
        console.error("Error in getAllParts:", error);
        res.status(500).json({
            statusCode: 500,
            status: "Error",
            message: "Failed to retrieve parts",
            error: error.message,
        });
    }
};

exports.deletePartById = async (req, res) => {
    try {
        const { id } = req.params;

        const deletedPart = await Part.findByIdAndDelete(id);

        if (!deletedPart) {
            return res.status(404).json({
                statusCode: 404,
                status: "Error",
                message: "Part not found",
            });
        }

        res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Part deleted successfully",
        });
    } catch (error) {
        res.status(500).json({
            statusCode: 500,
            status: "Error",
            message: "Failed to delete part",
            error: error.message,
        });
    }
};

exports.createPart = async (req, res) => {
    try {
        const { name, deviceType, deviceModel, partType, stock, price } =
            req.body;

        const newPart = await Part.create({
            name,
            deviceType,
            deviceModel,
            partType,
            stock,
            price,
        });

        res.status(201).json({
            statusCode: 201,
            status: "Success",
            message: "Part created successfully",
            data: { part: newPart },
        });
    } catch (error) {
        res.status(500).json({
            statusCode: 500,
            status: "Error",
            message: "Failed to create part",
            error: error.message,
        });
    }
};

exports.updatePartStock = async (req, res) => {
    try {
        const { id } = req.params;
        const { stock } = req.body;

        if (stock === undefined || stock < 0) {
            return res.status(400).json({
                statusCode: 400,
                status: "Error",
                message: "Invalid stock value",
            });
        }

        // Fetch the current part
        const part = await Part.findById(id);

        if (!part) {
            return res.status(404).json({
                statusCode: 404,
                status: "Error",
                message: "Part not found",
            });
        }

        // Calculate the new stock
        const newStock = part.stock - stock;

        if (newStock < 0) {
            return res.status(400).json({
                statusCode: 400,
                status: "Error",
                message: "Insufficient stock",
            });
        }

        // Update the stock
        const updatedPart = await Part.findByIdAndUpdate(
            id,
            { stock: newStock },
            { new: true }
        );

        // Send notifications for stock updates
        try {
          // Notify about stock update
          await sendInventoryUpdateNotification(
            {
              partName: part.name,
              oldStock: part.stock,
              newStock: newStock,
              partId: part._id,
              changeType: 'reduced'
            },
            {
              userId: req.user._id,
              userName: req.user.name,
              userRole: req.user.role
            }
          );

          // Check for low stock and send alert if needed
          const minStock = part.minStock || 10; // Assuming there's a minStock field
          if (newStock <= minStock) {
            await sendLowStockAlert(
              {
                partName: part.name,
                currentStock: newStock,
                minStock: minStock,
                partId: part._id
              },
              {
                userId: req.user._id,
                userName: req.user.name,
                userRole: req.user.role
              }
            );
          }
        } catch (notificationError) {
          console.error('Failed to send inventory update notification:', notificationError);
          // Don't fail the request if notification fails
        }

        res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Stock updated successfully",
            data: { part: updatedPart },
        });
    } catch (error) {
        res.status(500).json({
            statusCode: 500,
            status: "Error",
            message: "Failed to update stock",
            error: error.message,
        });
    }
};

// Get all device models
exports.getAllDeviceModels = async (req, res) => {
    try {
        const deviceModels = await deviceModel
            .find()
            .populate({
                path: "deviceType",
                select: "name _id", // Select only the 'name' field and exclude '_id'
            })
            .sort({ _id: -1 }); // Sort by name in ascending order
        res.status(200).json({ success: true, data: deviceModels });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch device models",
            error: error.message,
        });
    }
};

// Update a device type
exports.updateDeviceType = async (req, res) => {
    try {
        console.log("Update Device Type Request Body:", req.body); // Log the request body
        console.log("Update Device Type Request Params:", req.params); // Log the request parameters
        const { id } = req.params;
        const updatedDeviceType = await deviceType.findByIdAndUpdate(
            id,
            req.body,
            { new: true }
        );
        console.log("Updated Device Type:", updatedDeviceType); // Log the updated device type
        if (!updatedDeviceType) {
            return res
                .status(404)
                .json({ success: false, message: "Device type not found" });
        }
        res.status(200).json({ success: true, data: updatedDeviceType });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to update device type",
            error: error.message,
        });
    }
};

// Update a device model
exports.updateDeviceModel = async (req, res) => {
    try {
        console.log("Update Device Model Request Body:", req.body); // Log the request body
        console.log("Update Device Model Request Params:", req.params); // Log the request parameters
        const { id } = req.params;
        const updatedDeviceModel = await deviceModel.findByIdAndUpdate(
            id,
            req.body,
            { new: true }
        );
        console.log("Updated Device Model:", updatedDeviceModel); // Log the updated device model
        if (!updatedDeviceModel) {
            return res
                .status(404)
                .json({ success: false, message: "Device model not found" });
        }
        res.status(200).json({ success: true, data: updatedDeviceModel });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to update device model",
            error: error.message,
        });
    }
};
