// Get Part Used History with filters
const PartRequest = require("../models/PartRequest");
const Task = require("../models/task");
const mongoose = require("mongoose");
const Ticket = require("../models/ticket");
const NotificationService = require("../services/NotificationService");
const CustomerNotificationService = require("../services/whatsapp/CustomerNotificationService");
const SaleOrder = require("../models/SaleOrder");
const {
    sendNotificationToUser,
    sendNotificationBasedOnStatus,
} = require("../utils/notificationUtils");

exports.getPartUsedHistory = async (req, res) => {
    try {
        const { technician, fromDate, toDate, ticketNumber, status, page = 1, pageSize = 20 } = req.query;
        const filter = {};
        if (technician) filter.requestedBy = technician;
        if (ticketNumber) filter.ticketNumber = ticketNumber;
        if (status) filter.status = status;
        if (fromDate || toDate) {
            filter.createdAt = {};
            if (fromDate) filter.createdAt.$gte = new Date(fromDate);
            if (toDate) filter.createdAt.$lte = new Date(toDate);
        }

        const skip = (parseInt(page) - 1) * parseInt(pageSize);
        const totalRecords = await PartRequest.countDocuments(filter);
        const partRequests = await PartRequest.find(filter)
            .populate('part')
            .populate('requestedBy', 'name email role')
            .populate({
                path: 'taskId',
                select: 'technician',
                populate: { path: 'technician', select: 'name email role' }
            })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(pageSize));

        // Map to include approvedBy if status is Approved (for demo, assuming approvedBy is technician on task)
        const data = partRequests.map(pr => ({
            _id: pr._id,
            part: pr.part,
            quantity: pr.quantity,
            status: pr.status,
            requestedBy: pr.requestedBy,
            approvedBy: pr.status === 'Approved' && pr.taskId && pr.taskId.technician ? pr.taskId.technician : null,
            ticketNumber: pr.ticketNumber,
            createdAt: pr.createdAt
        }));

        res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Part used history retrieved successfully.",
            data,
            pagination: {
                totalRecords,
                currentPage: Number(page),
                pageSize: Number(pageSize),
                totalPages: Math.ceil(totalRecords / pageSize),
            },
        });
    } catch (error) {
        res.status(500).json({
            statusCode: 500,
            status: "Error",
            message: "Failed to retrieve part used history.",
            data: { error: error.message },
        });
    }
};

// List all tasks
exports.listTasks = async (req, res) => {
    try {
        const { status, priorityLevel, technician } = req.query; // Extract filters from query parameters
        const filter = {};
        if (status) filter.status = status;
        if (priorityLevel) filter.priorityLevel = priorityLevel;
        if (technician) filter.technician = technician; // Add technician filter

        const tasks = await Task.find(filter)
            .populate("technician")
            .populate("parts.deviceType")
            .populate("parts.deviceModel")
            .populate("parts.partType")
            .populate("parts.partId")
            .populate("saleOrder.model") // Populate model name
            .populate({
                path: "saleOrder",
                populate: [
                    { path: "model" }, // DeviceModel
                    { path: "deviceBrand" }, // DeviceType
                ],
            })
            .sort({ createdAt: -1 }); // Sort by latest first

        res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Tasks retrieved successfully.",
            data: tasks,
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

// Get a task by ID
exports.getTaskById = async (req, res) => {
    try {
        const taskId = req.params.id;
        const task = await Task.findById(taskId)
            .populate("technician")
            .populate("parts.deviceType")
            .populate("parts.deviceModel")
            .populate("parts.partType")
            .populate("parts.partId");

        if (!task) {
            return res.status(404).json({
                statusCode: 404,
                status: "Error",
                message: "Task not found.",
                data: null,
            });
        }

        res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Task retrieved successfully.",
            data: task,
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

// Create a new task
exports.createTask = async (req, res) => {
    try {
        if (!req.body.priorityLevel) {
            req.body.priorityLevel = "Medium"; // Set default priority level
        }
        const taskData = req.body;


        // Ensure orderStatus defaults to "Pending" if not provided
        if (taskData.parts) {
            taskData.parts = taskData.parts.map((part) => ({
                ...part,
                orderStatus: part.orderStatus || "Pending",
            }));
        }

        const task = new Task(taskData);
        await task.save();

        // Send notification based on status (existing notification system)
        await sendNotificationBasedOnStatus("TASK_CREATED", {
            ticketNumber: taskData.ticketNumber,
            technician: taskData.technician,
            userId: taskData.userId,
            taskName : taskData.taskName
        });

        // Send WhatsApp message to customer when repair work starts (only for first task)
        try {
            if (taskData.saleOrder && taskData.ticketNumber) {
                // Check if this is the first task for this ticket number
                const existingTasksCount = await Task.countDocuments({ 
                    ticketNumber: taskData.ticketNumber,
                    _id: { $ne: task._id } // Exclude the current task we just created
                });

                console.log(`📊 Existing tasks for ticket ${taskData.ticketNumber}: ${existingTasksCount}`);

                if (existingTasksCount === 0) {
                    // This is the first task, send WhatsApp message
                    console.log('🎯 First task for this ticket - sending repair started WhatsApp message');
                    
                    // Fetch the sale order to get customer details
                    const saleOrder = await SaleOrder.findById(taskData.saleOrder)
                        .populate('model', 'name')
                        .populate('deviceBrand', 'name');

                    if (saleOrder && saleOrder.phone && saleOrder.customerName) {
                        console.log('📤 Sending repair started WhatsApp message for task:', taskData.ticketNumber);
                        
                        const repairData = {
                            customerPhone: saleOrder.phone,
                            customerName: saleOrder.customerName,
                            orderId: saleOrder.ticketNumber || taskData.ticketNumber,
                            deviceModel: `${saleOrder.deviceBrand?.name || 'Device'} ${saleOrder.model?.name || 'Model'}`,
                            supportPhone: "+91 9763636381"
                        };

                        const whatsappResult = await CustomerNotificationService.sendRepairStartedMessage(repairData);
                        
                        if (whatsappResult.success) {
                            console.log('✅ Repair started WhatsApp message sent successfully to:', saleOrder.phone);
                        } else {
                            console.error('❌ Failed to send repair started WhatsApp message:', whatsappResult.error);
                        }
                    } else {
                        console.log('⚠️ Missing customer phone or name in sale order, skipping WhatsApp message');
                    }
                } else {
                    console.log(`⚠️ Not the first task for ticket ${taskData.ticketNumber} (${existingTasksCount} existing tasks), skipping WhatsApp message`);
                }
            } else {
                console.log('⚠️ No sale order or ticket number associated with task, skipping WhatsApp message');
            }
        } catch (whatsappError) {
            console.error('❌ Error sending repair started WhatsApp message:', whatsappError);
            // Don't fail the task creation if WhatsApp fails
        }

        res.status(201).json({
            statusCode: 201,
            status: "Success",
            message: "Task created successfully.",
            data: task,
        });
    } catch (error) {
        res.status(400).json({
            statusCode: 400,
            status: "Error",
            message: "Failed to create task.",
            data: { error: error.message },
        });
    }
};

// Update a task by ID
exports.updateTask = async (req, res) => {
    try {
        const taskId = req.params.id;
        const updateData = req.body;
        console.log("Update Data:", updateData);
        // Ensure orderStatus defaults to "Pending" if not provided
        if (updateData.parts) {
            updateData.parts = updateData.parts.map((part) => ({
                ...part,
                orderStatus: part.orderStatus || "Pending",
            }));
        }

        const task = await Task.findByIdAndUpdate(taskId, updateData, {
            new: true,
            runValidators: true,
        });

        if (!task) {
            return res.status(404).json({
                statusCode: 404,
                status: "Error",
                message: "Task not found.",
                data: null,
            });
        }
        await sendNotificationBasedOnStatus("TASK_UPDATED", {
            ticketNumber: task.ticketNumber,
            technician: task.technician,
            userId: updateData.userId,
            taskName: task.taskName,
            status: task.status
        });

        res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Task updated successfully.",
            data: task,
        });
    } catch (error) {
        res.status(400).json({
            statusCode: 400,
            status: "Error",
            message: "Failed to update task.",
            data: { error: error.message },
        });
    }
};

// Delete a task by ID
exports.deleteTask = async (req, res) => {
    try {
        const taskId = req.params.id;
        const task = await Task.findByIdAndDelete(taskId);

        if (!task) {
            return res.status(404).json({
                statusCode: 404,
                status: "Error",
                message: "Task not found.",
                data: null,
            });
        }

        res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Task deleted successfully.",
            data: null,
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

exports.getTasksByTicketNumber = async (req, res) => {
    try {
        const { ticketNumber } = req.query;

        if (!ticketNumber) {
            return res.status(400).json({
                statusCode: 400,
                status: "Error",
                message: "Ticket number is required.",
            });
        }

        const tasks = await Task.find({ ticketNumber })
            .populate("technician")
            .populate("parts.deviceType")
            .populate("parts.deviceModel")
            .populate("parts.partType")
            .populate("parts.partId");

        if (tasks.length === 0) {
            return res.status(404).json({
                statusCode: 404,
                status: "Error",
                message: "No tasks found with the specified ticket number.",
                data: [],
            });
        }

        res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Tasks retrieved successfully.",
            data: tasks,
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

// Get all tasks with filters and pagination
exports.getFilteredTasks = async (req, res) => {
    try {
        var {
            status,
            priorityLevel,
            technician,
            ticketNumber,
            fromDate,
            toDate,
            page = 1,
            pageSize = 10,
        } = req.query;
        status = req.body.status || status;
        priorityLevel = req.body.priorityLevel || priorityLevel;
        technician = req.body.technician || technician;
        ticketNumber = req.body.ticketNumber || ticketNumber;
        fromDate = req.body.fromDate || fromDate;
        toDate = req.body.toDate || toDate;
        page = req.body.page || page;
        pageSize = req.body.pageSize || pageSize;

        const filter = {};
        if (status) filter.status = status;
        if (priorityLevel) filter.priorityLevel = priorityLevel;
        if (technician) filter.technician = technician;
        if (ticketNumber) filter.ticketNumber = ticketNumber;
        if (fromDate || toDate) {
            filter.createdAt = {};
            if (fromDate) filter.createdAt.$gte = new Date(fromDate);
            if (toDate) filter.createdAt.$lte = new Date(toDate);
        }

        console.log({ filter });

        const skip = (page - 1) * pageSize;
        const totalRecords = await Task.countDocuments(filter);
        const tasks = await Task.find(filter)
            .populate("technician")
            .populate("parts.deviceType")
            .populate("parts.deviceModel")
            .populate("parts.partType")
            .populate("parts.partId")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(Number(pageSize));

        res.status(200).json({
            statusCode: 200,
            status: "Success",
            message: "Filtered tasks retrieved successfully.",
            data: tasks,
            pagination: {
                totalRecords,
                currentPage: Number(page),
                pageSize: Number(pageSize),
                totalPages: Math.ceil(totalRecords / pageSize),
            },
        });
    } catch (error) {
        res.status(500).json({
            statusCode: 500,
            status: "Error",
            message: "Failed to retrieve tasks.",
            data: { error: error.message },
        });
    }
};

exports.filterTasks = async (req, res) => {
    try {
        const { page = 1, pageSize = 10, ...filters } = req.body;
        const skip = (page - 1) * pageSize;

        const totalRecords = await Task.countDocuments(filters);
        const tasks = await Task.find(filters).skip(skip).limit(pageSize);

        res.status(200).json({
            statusCode: 200,
            message: "Filtered tasks retrieved successfully.",
            data: tasks,
            pagination: {
                currentPage: page,
                pageSize,
                totalPages: Math.ceil(totalRecords / pageSize),
                totalRecords,
            },
        });
    } catch (error) {
        res.status(500).json({
            message: "Error fetching tasks",
            error: error.message,
        });
    }
};
