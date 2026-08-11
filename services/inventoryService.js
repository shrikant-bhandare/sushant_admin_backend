const iPhonePart = require("../models/Part");
const DeviceType = require("../models/deviceType");
const DeviceModel = require("../models/deviceModel");

exports.getPaginatedDeviceParts = async (page, pageSize, sortBy, order) => {
  page = parseInt(page, 10);
  pageSize = parseInt(pageSize, 10);
  const sortOrder = order.toLowerCase() === "desc" ? -1 : 1;
  const sortOptions = { [sortBy]: sortOrder };

  if (isNaN(page) || isNaN(pageSize) || page < 1 || pageSize < 1) {
    throw new Error("Invalid pagination parameters");
  }
 
  const totalRecords = await iPhonePart.countDocuments();
  const totalPages = Math.ceil(totalRecords / pageSize);

  if (page > totalPages && totalRecords > 0) {
    throw new Error("Page not found");
  }

  const IPhoneParts = await iPhonePart
    .find()
    .sort(sortOptions)
    .skip((page - 1) * pageSize)
    .limit(pageSize);

  return {
    IPhoneParts,
    pagination: {
      currentPage: page,
      pageSize,
      totalPages,
      totalRecords,
    },
  };
};

exports.updateItem = async (id, updatedData) => {
  try {
    const existingItem = await iPhonePart.findById(id);
    if (!existingItem) {
        console.log("Item not found");
        }
    const item = await iPhonePart.findByIdAndUpdate(id, updatedData, {
      new: true,
      runValidators: true,
    });

    return item;
  } catch (error) {
    console.error("Update Service Error:", error);
    throw new Error("Failed to update item");
  }
};

// Delete inventory item
exports.deleteItem = async (id) => {
  try {
    const item = await iPhonePart.findByIdAndDelete(id);
    return item;
  } catch (error) {
    console.error("Delete Service Error:", error);
    throw new Error("Failed to delete item");
  }
};

exports.addDeviceType = async (name) => {
  const existingType = await DeviceType.findOne({ name });
  if (existingType) {
    throw new Error("Device type already exists");
  }
  return await new DeviceType({ name }).save();
};

exports.getAllDeviceTypes = async () => {
  return await DeviceType.find();
};

exports.addDeviceModel = async (name, deviceType) => {
  const typeExists = await DeviceType.findById(deviceType);
  if (!typeExists) {
    throw new Error("Device type not found");
  }
  return await new DeviceModel({ name, deviceType }).save();
};

exports.getModelsByDeviceType = async (deviceTypeId) => {
  return await DeviceModel.find({ deviceType: deviceTypeId });
};

exports.searchInventoryByName = async (query) => {
  // if (!query) return [];

  return await iPhonePart.find({
    name: { $regex: query, $options: "i" },
  });
};

