const mongoose = require("mongoose");
const PartRequest = require("../models/PartRequest");
const Part = require("../models/Part");
const User = require("../models/users");
const Task = require("../models/task");
const Ticket = require("../models/ticket");
const SaleOrder = require("../models/SaleOrder"); // Import SaleOrder model
const deviceModel = require("../models/deviceModel");
const DeviceType = require("../models/deviceType");

const { sendNotificationBasedOnStatus } = require("../utils/notificationUtils");

exports.createPartRequest = async (req, res) => {
    try {
        const { parts, requestedBy, orderStatus } = req.body;

        // Validate required fields
        if (!parts || !Array.isArray(parts) || parts.length === 0) {
            return res
                .status(400)
                .json({
                    message: "Parts array is required and cannot be empty",
                });
        }
        if (!requestedBy) {
            return res.status(400).json({ message: "RequestedBy is required" });
        }

        // Validate ObjectId for requestedBy
        if (!mongoose.Types.ObjectId.isValid(requestedBy)) {
            return res.status(400).json({ message: "Invalid requestedBy ID" });
        }

        // Check if the user exists
        const user = await User.findById(requestedBy);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const partRequests = [];

        for (const partRequest of parts) {
            const { part, quantity, taskId, ticketNumber } = partRequest;

            // Validate individual part request fields
            if (!part || !quantity || !taskId || !ticketNumber) {
                return res
                    .status(400)
                    .json({
                        message:
                            "Part, quantity, taskId, and ticketNumber are required for each part request",
                    });
            }

            // Validate ObjectIds
            if (!mongoose.Types.ObjectId.isValid(part)) {
                return res
                    .status(400)
                    .json({ message: `Invalid part ID: ${part}` });
            }
            if (!mongoose.Types.ObjectId.isValid(taskId)) {
                return res
                    .status(400)
                    .json({ message: `Invalid task ID: ${taskId}` });
            }

            // Validate ticketNumber
            const saleOrder = await SaleOrder.findOne({ ticketNumber });
            if (!saleOrder) {
                return res
                    .status(404)
                    .json({
                        message: `SaleOrder with ticketNumber ${ticketNumber} not found`,
                    });
            }

            // Check if the part exists
            const partData = await Part.findById(part);
            if (!partData) {
                return res
                    .status(404)
                    .json({ message: `Part not found: ${part}` });
            }

            // Create the part request
            const newPartRequest = new PartRequest({
                part,
                quantity,
                requestedBy,
                taskId,
                ticketNumber,
            });

            await newPartRequest.save();
            partRequests.push(newPartRequest);

            // Add the part to the associated task with status "Pending"
            const task = await Task.findById(taskId);
            if (!task) {
                return res
                    .status(404)
                    .json({ message: `Task not found: ${taskId}` });
            }

            const existingPart = task.parts.find(
                (p) => p.partId.toString() === partData._id.toString()
            );

            if (existingPart) {
                // Update quantity if part already exists
                existingPart.quantity += quantity;
            } else {
                // Add new part entry with all required fields
                task.parts.push({
                    deviceType: partData.deviceType, // Assuming `deviceType` is a field in the `Part` model
                    deviceModel: partData.deviceModel, // Assuming `deviceModel` is a field in the `Part` model
                    partType: partData.partType, // Assuming `partType` is a field in the `Part` model
                    partId: partData._id,
                    quantity,
                    orderStatus: orderStatus || "Pending",
                });
            }

            await task.save();
            // Send notification based on part request creation
            const partsWithName = await Promise.all(
                partRequests.map(async (pr) => {
                    const part = await Part.findById(pr.part);
                    const model = await deviceModel
                        .findById(part.deviceModel)
                        .select("name");
                    const d_type = await DeviceType.findById(
                        part.deviceType
                    ).select("name");
                    return {
                        partId: part._id,
                        quantity: pr.quantity,
                        partName: part.name,
                        deviceModel: model.name,
                        deviceType: d_type.name,
                    };
                })
            );

            await sendNotificationBasedOnStatus("PART_REQUEST_CREATED", {
                ticketNumber: saleOrder.ticketNumber,
                userId: requestedBy,
                parts: partsWithName,
            });
        }

        res.status(201).json({
            message: "Part requests created successfully",
            partRequests,
        });
    } catch (error) {
        res.status(500).json({
            message: "Error creating part requests",
            error,
        });
    }
};

exports.getPartRequests = async (req, res) => {
    try {
        const partRequests = await PartRequest.find()
            .populate({
                path: "part",
                populate: [
                    { path: "deviceType", select: "name" }, // Populate deviceType with its name
                    { path: "deviceModel", select: "name" }, // Populate deviceModel with its name
                    { path: "partType", select: "type" }, // Populate partType with its name
                ],
            })
            .populate("requestedBy", "name email") // Populate requestedBy with name and email
            .populate("taskId", "taskName taskDescription priorityLevel")
            .sort({ createdAt: -1 }); // Populate taskId with title and description

        res.status(200).json(partRequests);
    } catch (error) {
        res.status(500).json({
            message: "Error fetching part requests",
            error,
        });
    }
};

exports.updatePartRequestStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, userId } = req.body;

        const partRequest = await PartRequest.findById(id);

        if (!partRequest) {
            return res.status(404).json({ message: "Part request not found" });
        }

        if (status === "Approved" && partRequest.status !== "Approved") {
            const part = await Part.findById(partRequest.part);

            if (!part) {
                return res.status(404).json({ message: "Part not found" });
            }

            if (part.stock < partRequest.quantity) {
                return res
                    .status(400)
                    .json({ message: "Insufficient stock for the part" });
            }

            // Deduct stock
            part.stock -= partRequest.quantity;
            await part.save();

            // Add or update part in the associated task
            const task = await Task.findById(partRequest.taskId);
            if (!task) {
                return res.status(404).json({ message: "Task not found" });
            }

            const existingPart = task.parts.find(
                (p) => p.partId.toString() === part._id.toString()
            );

            if (existingPart) {
                existingPart.orderStatus = "Approved"; // Update order status
            }

            await task.save();
        }

        partRequest.status = status;
        await partRequest.save();
        const part = await Part.findById(partRequest.part);
        const dtype = await DeviceType.findById(part.deviceType).select("name");
        const dModel = await deviceModel.findById(part.deviceModel).select("name");
        const partWithName = part
            ? [
                  {
                      partId: part._id,
                      partName: part.name,
                      quantity: partRequest.quantity,
                      deviceModel: dModel.name,
                      deviceType: dtype.name,
                      orderStatus: partRequest.status,
                  },
              ]
            : [];

        await sendNotificationBasedOnStatus("PART_REQUEST_UPDATED", {
            ticketNumber: partRequest.ticketNumber,
            requestedBy: partRequest.requestedBy,
            userId,
            parts: partWithName,
        });

        res.status(200).json({
            message: "Part request updated successfully",
            partRequest,
        });
    } catch (error) {
        res.status(500).json({ message: "Error updating part request", error });
    }
};
