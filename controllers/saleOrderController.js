const SaleOrder = require("../models/SaleOrder");
const Customer = require("../models/customer");
const AuditLog = require("../models/AuditLog");
const Counter = require("../models/Counter");
const mongoose = require("mongoose");
const { getTicketNumberStats } = require("../utils/ticketNumberUtils");
const {
    getNextAvailableTicketNumber,
    getTicketNumberAnalysis,
} = require("../utils/ticketRecoveryUtils");
const {
    sendWelcomeMessage,
    sendServiceOrderMessage,
    sendStatusUpdateMessage,
} = require("../services/messageService"); // Import message service
const {
    sendNotificationToUser,
    sendNotificationToAdmin,
    sendNotificationBasedOnStatus,
} = require("../utils/notificationUtils"); // Import notification utils
const SaleOrderNotificationIntegration = require("../utils/SaleOrderNotificationIntegration"); // WhatsApp notifications

exports.createSaleOrder = async (req, res) => {
    try {
        const {
            phone,
            customerName,
            devices,
            ticketNumber,
            address,
            gstNumber,
            userId,
        } = req.body;
        
        let finalTicketNumber = ticketNumber;
        
        // If no ticket number provided (new order), generate serially starting from 10001
        if (!ticketNumber) {
            console.log("🎯 No ticket number provided, generating sequential number starting from 10001...");
            
            try {
                // Use transaction to ensure atomic sequential generation
                const session = await mongoose.startSession();
                
                await session.withTransaction(async () => {
                    // Find or create counter starting from 10000 (so next is 10001)
                    let counter = await Counter.findOne({ name: "ticketNumber" }).session(session);
                    
                    if (!counter) {
                        console.log("Creating new counter starting from 10000 (next: 10001)");
                        counter = await Counter.create([{ 
                            name: "ticketNumber", 
                            value: 10000 // Next will be 10001
                        }], { session });
                        counter = counter[0];
                    }

                    // Ensure counter is at least 10000 (so next is at least 10001)
                    if (counter.value < 10000) {
                        console.log(`Counter value too low (${counter.value}), resetting to 10000`);
                        counter = await Counter.findOneAndUpdate(
                            { name: "ticketNumber" },
                            { $set: { value: 10000 } },
                            { new: true, session }
                        );
                    }

                    // Simply increment counter for next sequential number
                    const updatedCounter = await Counter.findOneAndUpdate(
                        { name: "ticketNumber" },
                        { $inc: { value: 1 } },
                        { new: true, session }
                    );
                    
                    const nextSequentialNumber = updatedCounter.value;
                    finalTicketNumber = `TC-${nextSequentialNumber}`;
                    
                    console.log(`✅ Generated sequential ticket: ${finalTicketNumber} (number: ${nextSequentialNumber})`);
                });
                
                await session.endSession();
                
            } catch (error) {
                console.error("Error generating sequential ticket number:", error);
                // Fallback: Get current counter and add 1 (still sequential)
                try {
                    const counter = await Counter.findOne({ name: "ticketNumber" });
                    const nextNum = counter ? counter.value + 1 : 10001;
                    
                    // Update counter
                    await Counter.findOneAndUpdate(
                        { name: "ticketNumber" },
                        { $set: { value: nextNum } },
                        { upsert: true }
                    );
                    
                    finalTicketNumber = `TC-${nextNum}`;
                    console.log(`Using fallback sequential ticket: ${finalTicketNumber}`);
                } catch (fallbackError) {
                    console.error("Fallback also failed:", fallbackError);
                    return res.status(500).json({ 
                        success: false, 
                        message: "Failed to generate sequential ticket number" 
                    });
                }
            }
        } else {
            // Validate existing ticket number for updates
            console.log(`Using provided ticket number: ${ticketNumber}`);
        }

        // Validate that we have a ticket number
        if (!finalTicketNumber) {
            return res.status(400).json({ 
                success: false, 
                message: "Failed to generate ticket number" 
            });
        }

        console.log(`🎯 Final ticket number: ${finalTicketNumber}`);

        // Update request body with the final ticket number
        req.body.ticketNumber = finalTicketNumber;

        // Check if the customer already exists
        let customer = await Customer.findOne({ phoneNumber: phone });
        let isNewCustomer = false;

        if (!customer) {
            // Create a new customer if not found
            customer = await Customer.create({
                name: customerName,
                phoneNumber: phone,
                userId: userId,
                alternativePhoneNumber: req.body.alternatePhone || "",
                address: address || "", // Include address if provided
                gstNumber: gstNumber || "", // Include GST number if provided
                devices: devices
                    ? devices.map((device) => ({
                          imei: device.imei || "",
                          serialNumber: device.serialNumber || "",
                          deviceType: device.deviceType,
                          deviceModel: device.deviceModel || device.model,
                      }))
                    : [],
            });
            isNewCustomer = true;
        }

        // Update customer devices
        // const updatedDevices = devices.map((device) => ({
        //   imei: device.imei,
        //   serialNumber: device.serialNumber,
        //   deviceType: device.deviceType,
        //   deviceModel: device.deviceModel,
        // }));
        // customer.devices = [...customer.devices, ...updatedDevices];
        // await customer.save();

        // Create the sale order
        // Handle both 'advanced' and 'advance' field names for compatibility
        const orderData = { ...req.body, userId: userId };
        if (orderData.advanced !== undefined && orderData.advance === undefined) {
            orderData.advance = orderData.advanced;
        }
        const saleOrder = new SaleOrder(orderData);
        
        await saleOrder.save();
        let sale_order_data = await SaleOrder.findById(saleOrder._id).populate("model", "name").populate("deviceBrand", "name");

        console.log("saleOrder:", saleOrder);
        console.log("sale_order_data:", sale_order_data);
        // 📲 Send WhatsApp notification for order creation
        try {
            // Safely handle devices array

            const whatsappResult = await SaleOrderNotificationIntegration.triggerOrderCreatedNotification({
                ticketNumber: sale_order_data.ticketNumber,
                customerName: customerName,
                customerPhone: phone,
                deviceModel: sale_order_data.model.name || deviceModel,
                issueDescription: sale_order_data?.items[0].issue || "",
                estimatedTime: '2-3 business days'
            });
            
            if (whatsappResult.success) {
                console.log('✅ WhatsApp notification sent successfully for order:', saleOrder.ticketNumber);
            } else {
                console.log('⚠️ WhatsApp notification failed:', whatsappResult.reason || whatsappResult.error);
            }
        } catch (whatsappError) {
            console.error('❌ WhatsApp notification error:', whatsappError.message);
            // Don't fail the order creation if WhatsApp fails
        }

        // Log the creation in the audit log
        await AuditLog.create({
            action: "CREATE",
            entity: "SaleOrder",
            entityId: saleOrder._id,
            performedBy: req.user?._id,
            changes: saleOrder,
        });

        // Link sale order to customer
        customer.saleOrders.push(saleOrder._id); // Add the service order ID to the customer's saleOrders array
        await customer.save();

        // Prepare and send messages
        if (isNewCustomer) {
            await sendWelcomeMessage(phone, customerName);
        }

        await sendServiceOrderMessage(
            phone,
            customerName,
            saleOrder.ticketNumber
        );

        // Send notification to current user
        // if (userId) {
        //   await sendNotificationToUser(
        //     userId,
        //     'Sale Order Created',
        //     `Sale order ${saleOrder.ticketNumber} created successfully.`
        //   );
        // }

        // // Send notification to admin(s)
        // await sendNotificationToAdmin(
        //   'New Sale Order',
        //   `A new sale order (${saleOrder.ticketNumber}) has been created by ${customerName}.`
        // );

        sendNotificationBasedOnStatus("TICKET_CREATED", {
            userId: userId,
            ticketNumber: saleOrder.ticketNumber,
            triggeredUserId: req.user?._id || userId || '684aec5344640fb1bcc99b69', // Use actual user ID or fallback to admin
            triggeredUserName: req.user?.name || 'System',
            triggeredUserRole: req.user?.role || 'admin'
        });

        res.status(201).json({
            success: true,
            message: "Sale order created successfully",
            data: saleOrder,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to create sale order",
            error: error.message,
        });
    }
};

exports.getSaleOrders = async (req, res) => {
    try {
        // Extract pagination parameters from query string
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        // Calculate skip value for pagination
        const skip = (page - 1) * limit;

        const { department, status, from, to, paidFrom, paidTo } = req.query;
        const filter = { is_delete: false };
        if (department) filter.department = department;
        if (status) filter.status = status;
        
        // Handle date filtering - distinguish between order date and paid date
        if (paidFrom || paidTo) {
            // Filter by paidAt field (payment received date) for paid orders
            // Only applies when explicitly requesting paid date range
            filter.paidAt = {};
            if (paidFrom) {
                filter.paidAt.$gte = new Date(paidFrom);
                // Set to start of day
                const startDate = new Date(paidFrom);
                startDate.setHours(0, 0, 0, 0);
                filter.paidAt.$gte = startDate;
            }
            if (paidTo) {
                // Set to end of day for paidTo
                const endDate = new Date(paidTo);
                endDate.setHours(23, 59, 59, 999);
                filter.paidAt.$lte = endDate;
            }
            // IMPORTANT: When filtering by paid date, also ensure paidAt field exists (order is paid)
            filter.paidAt = { ...filter.paidAt, $exists: true, $ne: null };
        } else if (from || to) {
            // Filter by order date field (when service was ordered) for other filters
            filter.date = {};
            if (from) {
                const startDate = new Date(from);
                startDate.setHours(0, 0, 0, 0);
                filter.date.$gte = startDate;
            }
            if (to) {
                // Set to end of day for to date
                const endDate = new Date(to);
                endDate.setHours(23, 59, 59, 999);
                filter.date.$lte = endDate;
            }
        }

        // Get total count AFTER applying filters - this was the issue
        const totalCount = await SaleOrder.countDocuments(filter);

        const orders = await SaleOrder.find(filter)
            .populate("model", "name") // Populate model with its name
            .populate("deviceBrand", "name") // Populate deviceBrand with its name
            .sort({ updatedAt: -1 })
            .skip(skip)
            .limit(limit);

        // Calculate pagination metadata
        const totalPages = Math.ceil(totalCount / limit);
        const hasMore = page < totalPages;

        res.status(200).json({
            success: true,
            message: "Sale orders retrieved successfully",
            data: orders,
            pagination: {
                currentPage: page,
                totalPages,
                totalCount,
                hasMore,
                itemsPerPage: limit,
                itemsInCurrentPage: orders.length,
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch sale orders",
            error: error.message,
        });
    }
};

exports.updateSaleOrder = async (req, res) => {
    try {
        const order = await SaleOrder.findById(req.params.id).populate(['deviceBrand', 'model']);
        if (!order)
            return res
                .status(404)
                .json({ success: false, message: "Sale order not found" });

        const previousStatus = order.status;
        // Store the previous status
        if (previousStatus === "ConvertToSale") {
            order.status = "Completed";
        }
        
        const changes = { ...req.body };
        // Handle both 'advanced' and 'advance' field names for compatibility
        if (changes.advanced !== undefined && changes.advance === undefined) {
            changes.advance = changes.advanced;
        }
        
        // Track completion and paid timestamps
        if (changes.status === "Completed" && previousStatus !== "Completed") {
            changes.completedAt = new Date();
        }
        if (changes.status === "Paid" && previousStatus !== "Paid") {
            changes.paidAt = new Date();
        }
        
        Object.assign(order, changes);
        await order.save();

        sendNotificationBasedOnStatus("TICKET_UPDATED", {
            userId: order.userId,
            ticketNumber: order.ticketNumber,
            status: order.status,
        });

        await AuditLog.create({
            action: "UPDATE",
            entity: "SaleOrder",
            entityId: order._id,
            performedBy: req.user?._id,
            changes,
        });

        // Trigger message if the status has changed
        if (previousStatus !== order.status) {
            await sendStatusUpdateMessage(
                process.env.SMS_API_URL,
                order.phone,
                order.customerName,
                order.ticketNumber,
                order.status
            );

            // 📲 Send WhatsApp notification for status change
            try {
                // Build proper device information
                let deviceInfo = 'Your device';
                if (order.deviceBrand && order.model) {
                    // If we have populated references
                    if (order.deviceBrand.name && order.model.name) {
                        deviceInfo = `${order.deviceBrand.name} ${order.model.name}`;
                    } else {
                        // If references aren't populated, we need to populate them
                        await order.populate(['deviceBrand', 'model']);
                        if (order.deviceBrand?.name && order.model?.name) {
                            deviceInfo = `${order.deviceBrand.name} ${order.model.name}`;
                        }
                    }
                } else if (order.deviceBrand?.name) {
                    deviceInfo = order.deviceBrand.name;
                } else if (order.model?.name) {
                    deviceInfo = order.model.name;
                }

                const whatsappResult = await SaleOrderNotificationIntegration.autoTriggerBasedOnStatus({
                    _id: order._id,
                    ticketNumber: order.ticketNumber,
                    customerName: order.customerName,
                    customerPhone: order.phone,
                    phone: order.phone,
                    deviceModel: deviceInfo,
                    deviceType: order.deviceBrand?.name || 'Device',
                    status: order.status,
                    progress: order.progress || 50,
                    estimatedCompletionTime: order.estimatedCompletionDate || '2-3 business days',
                    total: order.total,
                    totalAmount: order.totalAmount,
                    estimatedCost: order.estimatedCost,
                    serviceOrderPdfPath: order.serviceOrderPdfPath,
                    invoicePdfPath: order.invoicePdfPath,
                    pickupAddress: order.pickupAddress
                }, req.body); // Pass additional data from request body
                
                if (whatsappResult.success) {
                    console.log('✅ WhatsApp status notification sent for order:', order.ticketNumber, 'Status:', order.status);
                } else {
                    console.log('⚠️ WhatsApp status notification failed:', whatsappResult.reason || whatsappResult.error);
                }
            } catch (whatsappError) {
                console.error('❌ WhatsApp status notification error:', whatsappError.message);
                // Don't fail the update if WhatsApp fails
            }
        }

        res.status(200).json({
            success: true,
            message: "Sale order updated successfully",
            data: order,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to update sale order",
            error: error.message,
        });
    }
};

exports.deleteSaleOrder = async (req, res) => {
    try {
        const { reason, note } = req.body;
        const order = await SaleOrder.findById(req.params.id);
        if (!order)
            return res
                .status(404)
                .json({ success: false, message: "Sale order not found" });

        order.is_delete = true;
        order.status = "deleted";
        order.deletedAt = new Date();
        order.deleteReason = reason || "";
        order.deleteNote = note || "";
        await order.save();

        await AuditLog.create({
            action: "DELETE",
            entity: "SaleOrder",
            entityId: order._id,
            performedBy: req.user?._id,
            changes: {
                is_delete: true,
                status: "deleted",
                deletedAt: order.deletedAt,
                deleteReason: reason,
                deleteNote: note,
            },
        });

        res.status(200).json({
            success: true,
            message: "Sale order soft deleted successfully",
            data: order,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to delete sale order",
            error: error.message,
        });
    }
};

exports.filterSaleOrders = async (req, res) => {
    try {
        const {
            customerName,
            phone,
            model,
            status,
            dateFrom,
            dateTo,
            ticketNumber,
            showDeleted = false,
            page = 1,
            pageSize = 10,
        } = req.body;

        // Debug logging
        console.log("Filter request body:", req.body);
        console.log("Extracted status:", status);
        console.log("ShowDeleted:", showDeleted);
        console.log("Page:", page, "PageSize:", pageSize);

        // Base filter - only exclude deleted orders if showDeleted is false
        const filter = showDeleted ? {} : { is_delete: false };

        if (customerName)
            filter.customerName = { $regex: customerName, $options: "i" };
        if (phone) filter.phone = { $regex: phone, $options: "i" };
        if (model) filter.model = { $regex: model, $options: "i" };
        if (status && Array.isArray(status) && status.length > 0) {
            console.log("Applying status filter:", status);
            // If status includes 'deleted', ensure we're showing deleted orders
            if (status.includes("deleted")) {
                delete filter.is_delete; // Remove the is_delete filter to show deleted orders
                console.log("Removed is_delete filter to show deleted orders");
            }
            filter.status = { $in: status };
        }
        if (ticketNumber)
            filter.ticketNumber = { $regex: ticketNumber, $options: "i" }; // Add ticketNumber filter
        if (dateFrom || dateTo) {
            filter.createdAt = {};
            if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
            if (dateTo) filter.createdAt.$lte = new Date(dateTo);
        }

        console.log("Final filter object:", JSON.stringify(filter, null, 2));

        const skip = (page - 1) * pageSize;
        const totalRecords = await SaleOrder.countDocuments(filter);
        console.log("Total records matching filter:", totalRecords);

        const orders = await SaleOrder.find(filter)
            .populate("model", "name") // Populate model with its name
            .populate("deviceBrand", "name") // Populate deviceBrand with its name
            .sort({ updatedAt: -1 })
            .skip(skip)
            .limit(pageSize);

        console.log("Orders returned:", orders.length);
        console.log("First order status:", orders[0]?.status);

        res.status(200).json({
            success: true,
            message: "Filtered sale orders retrieved successfully",
            data: orders,
            pagination: {
                currentPage: page,
                pageSize,
                totalPages: Math.ceil(totalRecords / pageSize),
                totalRecords,
            },
        });
    } catch (error) {
        console.error("Filter error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to filter sale orders",
            error: error.message,
        });
    }
};

exports.getSaleOrderById = async (req, res) => {
    try {
        const order = await SaleOrder.findById(req.params.id)
            .populate("model", "name") // Populate model with its name
            .populate("deviceBrand", "name"); // Populate deviceBrand with its name

        if (!order || order.is_delete) {
            return res.status(404).json({
                success: false,
                message: "Sale order not found",
            });
        }

        res.status(200).json({
            success: true,
            message: "Sale order retrieved successfully",
            data: order,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve sale order",
            error: error.message,
        });
    }
};

// Controller function for orders with tax > 0
exports.getTaxableOrders = async (req, res) => {
    try {
        // Extract pagination parameters from query string
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        // Calculate skip value for pagination
        const skip = (page - 1) * limit;

        const { department, status, from, to, paidFrom, paidTo } = req.query;
        const filter = {
            is_delete: false,
            "items.tax": { $gt: 0 }, // Filter for orders with items having tax > 0

        };
        
        if (department) filter.department = department;
        if (status) filter.status = status;
        if (!status) filter.status = "Paid"; // Default to 'Paid' status if none provided
        
        // Use paid date range if paidFrom/paidTo are provided (for paid status)
        if (paidFrom || paidTo) {
            filter.paidAt = {};
            if (paidFrom) {
                const startDate = new Date(paidFrom);
                startDate.setHours(0, 0, 0, 0);
                filter.paidAt.$gte = startDate;
            }
            if (paidTo) {
                const endDate = new Date(paidTo);
                endDate.setHours(23, 59, 59, 999);
                filter.paidAt.$lte = endDate;
            }
            // Ensure paidAt field exists (order is paid)
            filter.paidAt = { ...filter.paidAt, $exists: true, $ne: null };
        } else if (from || to) {
            filter.date = {};
            if (from) {
                const startDate = new Date(from);
                startDate.setHours(0, 0, 0, 0);
                filter.date.$gte = startDate;
            }
            if (to) {
                const endDate = new Date(to);
                endDate.setHours(23, 59, 59, 999);
                filter.date.$lte = endDate;
            }
        }

        // Get total count AFTER applying filters
        const totalCount = await SaleOrder.countDocuments(filter);

        const orders = await SaleOrder.find(filter)
            .populate("model", "name") // Populate model with its name
            .populate("deviceBrand", "name") // Populate deviceBrand with its name
            .sort({ updatedAt: -1 })
            .skip(skip)
            .limit(limit);

        // Calculate pagination metadata
        const totalPages = Math.ceil(totalCount / limit);
        const hasMore = page < totalPages;

        res.status(200).json({
            success: true,
            message: "Taxable sale orders retrieved successfully",
            data: orders,
            pagination: {
                currentPage: page,
                totalPages,
                totalCount,
                hasMore,
                itemsPerPage: limit,
                itemsInCurrentPage: orders.length,
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch taxable sale orders",
            error: error.message,
        });
    }
};

// Controller function for orders with tax = 0
exports.getNonTaxableOrders = async (req, res) => {
    try {
        // Extract pagination parameters from query string
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        // Calculate skip value for pagination
        const skip = (page - 1) * limit;

        const { department, status, from, to, paidFrom, paidTo } = req.query;
        const filter = {
            is_delete: false,
            $or: [
                { "items.tax": { $eq: 0 } }, // Items with tax = 0
                { "items.tax": { $exists: false } }, // Items where tax field doesn't exist
                { "items.tax": null }, // Items where tax is null
            ],
        };

        if (department) filter.department = department;
        if (status) filter.status = status;
        
        // Use paid date range if paidFrom/paidTo are provided (for paid status)
        if (paidFrom || paidTo) {
            filter.paidAt = {};
            if (paidFrom) filter.paidAt.$gte = new Date(paidFrom);
            if (paidTo) filter.paidAt.$lte = new Date(paidTo);
        } else if (from || to) {
            filter.createdAt = {};
            if (from) filter.createdAt.$gte = new Date(from);
            if (to) filter.createdAt.$lte = new Date(to);
        }

        // Get total count AFTER applying filters
        const totalCount = await SaleOrder.countDocuments(filter);

        const orders = await SaleOrder.find(filter)
            .populate("model", "name") // Populate model with its name
            .populate("deviceBrand", "name") // Populate deviceBrand with its name
            .sort({ updatedAt: -1 })
            .skip(skip)
            .limit(limit);

        // Calculate pagination metadata
        const totalPages = Math.ceil(totalCount / limit);
        const hasMore = page < totalPages;

        res.status(200).json({
            success: true,
            message: "Non-taxable sale orders retrieved successfully",
            data: orders,
            pagination: {
                currentPage: page,
                totalPages,
                totalCount,
                hasMore,
                itemsPerPage: limit,
                itemsInCurrentPage: orders.length,
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch non-taxable sale orders",
            error: error.message,
        });
    }
};

// Get next ticket number with guaranteed sequential generation from 10000
exports.getNextTicketNumber = async (req, res) => {
    try {
        console.log("=== Getting next sequential ticket number ===");
        console.log("Request URL:", req.originalUrl);
        console.log("Request method:", req.method);

        // Use MongoDB session for transaction
        const session = await mongoose.startSession();
        let finalTicketNumber;
        
        try {
            await session.withTransaction(async () => {
                // Find or create counter starting from 10000
                let counter = await Counter.findOne({ name: "ticketNumber" }).session(session);
                
                if (!counter) {
                    console.log("Creating new counter starting from 10000");
                    counter = await Counter.create([{ 
                        name: "ticketNumber", 
                        value: 9999 // Will be incremented to 10000
                    }], { session });
                    counter = counter[0];
                }

                // Ensure counter starts from at least 10000
                if (counter.value < 9999) {
                    console.log(`Counter value too low (${counter.value}), resetting to 9999`);
                    counter = await Counter.findOneAndUpdate(
                        { name: "ticketNumber" },
                        { $set: { value: 9999 } },
                        { new: true, session }
                    );
                }

                // Find next available sequential number
                let attempts = 0;
                const maxAttempts = 100; // Allow more attempts for safety
                
                while (attempts < maxAttempts) {
                    // Increment counter
                    const updatedCounter = await Counter.findOneAndUpdate(
                        { name: "ticketNumber" },
                        { $inc: { value: 1 } },
                        { new: true, session }
                    );
                    
                    const candidateNumber = updatedCounter.value;
                    
                    // Ensure we're at least at 10000
                    if (candidateNumber < 10000) {
                        console.log(`Skipping ${candidateNumber}, too low`);
                        continue;
                    }
                    
                    console.log(`Checking if ticket TC-${candidateNumber} is available...`);
                    
                    // Check if this ticket number already exists
                    const existingOrder = await SaleOrder.findOne({
                        ticketNumber: `TC-${candidateNumber}`,
                        is_delete: { $ne: true }
                    }).session(session);

                    if (!existingOrder) {
                        finalTicketNumber = candidateNumber;
                        console.log(`✅ Ticket TC-${finalTicketNumber} is available and reserved`);
                        break;
                    }

                    console.log(`❌ Ticket TC-${candidateNumber} already exists, trying next...`);
                    attempts++;
                }

                if (attempts >= maxAttempts) {
                    throw new Error(`Could not find available ticket number after ${maxAttempts} attempts`);
                }
            });
        } finally {
            await session.endSession();
        }

        console.log(`🎯 Successfully generated sequential ticket number: TC-${finalTicketNumber}`);

        res.json({
            success: true,
            ticketNumber: finalTicketNumber,
            recovered: false,
        });

    } catch (error) {
        console.error("=== Error generating sequential ticket number ===");
        console.error("Error details:", error);
        console.error("Error stack:", error.stack);

        // Enhanced fallback with better logic
        try {
            // Try to get current counter value for better fallback
            const counter = await Counter.findOne({ name: "ticketNumber" });
            const currentValue = counter ? counter.value : 10000;
            const fallbackNumber = Math.max(currentValue + 1, 10000);
            
            console.log(`Using intelligent fallback ticket number: ${fallbackNumber}`);
            
            res.json({
                success: true,
                ticketNumber: fallbackNumber,
                recovered: false,
                fallback: true,
                error: error.message,
            });
        } catch (fallbackError) {
            // Ultimate fallback
            const ultimateFallback = 10000 + Math.floor(Math.random() * 90000);
            console.log(`Using ultimate fallback ticket number: ${ultimateFallback}`);
            
            res.json({
                success: true,
                ticketNumber: ultimateFallback,
                recovered: false,
                fallback: true,
                error: error.message,
            });
        }
    }
};

// Get ticket number statistics
exports.getTicketNumberStats = async (req, res) => {
    try {
        const stats = await getTicketNumberStats();
        res.json({
            success: true,
            data: stats,
        });
    } catch (error) {
        console.error("Error getting ticket number stats:", error);
        res.status(500).json({
            success: false,
            message: "Error getting ticket number statistics",
            error: error.message,
        });
    }
};

// Get detailed ticket number analysis including wasted numbers
exports.getTicketNumberAnalysis = async (req, res) => {
    try {
        const analysis = await getTicketNumberAnalysis();
        res.json({
            success: true,
            data: analysis,
        });
    } catch (error) {
        console.error("Error getting ticket number analysis:", error);
        res.status(500).json({
            success: false,
            message: "Error getting ticket number analysis",
            error: error.message,
        });
    }
};

// Process return for completed/paid orders
exports.processReturnOrder = async (req, res) => {
    try {
        const { id } = req.params;
        const { returnReason, returnNote, returnedAt } = req.body;

        // Validation
        if (!returnReason || !returnNote) {
            return res.status(400).json({
                success: false,
                message: "Return reason and note are required"
            });
        }

        const order = await SaleOrder.findById(id).populate(['deviceBrand', 'model']);
        if (!order) {
            return res.status(404).json({ 
                success: false, 
                message: "Sale order not found" 
            });
        }

        // Check if order can be returned (must be Completed or Paid)
        if (order.status !== "Completed" && order.status !== "Paid") {
            return res.status(400).json({
                success: false,
                message: "Only completed or paid orders can be returned"
            });
        }

        // Add return entry
        const returnEntry = {
            returnedAt: returnedAt || new Date(),
            returnReason,
            returnNote,
            returnHandledBy: req.user?.name || req.user?.email || "System"
        };

        order.returns.push(returnEntry);
        order.returnCount = (order.returnCount || 0) + 1;
        
        await order.save();

        // Log the return action
        await AuditLog.create({
            action: "RETURN",
            entity: "SaleOrder",
            entityId: order._id,
            performedBy: req.user?._id,
            changes: {
                returnReason,
                returnNote,
                returnCount: order.returnCount
            },
        });

        // Send notification about return
        try {
            await sendNotificationBasedOnStatus("TICKET_RETURNED", {
                userId: order.userId,
                ticketNumber: order.ticketNumber,
                returnReason,
                returnCount: order.returnCount
            });
        } catch (notifError) {
            console.error("Error sending return notification:", notifError);
            // Don't fail the return process if notification fails
        }

        res.status(200).json({
            success: true,
            message: "Return processed successfully",
            data: order
        });

    } catch (error) {
        console.error("Error processing return:", error);
        res.status(500).json({
            success: false,
            message: "Failed to process return",
            error: error.message,
        });
    }
};

exports.updateSaleOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'Status is required'
      });
    }

    const allowedStatuses = [
      'open',
      'new',
      'in-progress',
      'completed',
      'paid',
      'deleted'
    ];

    const normalizedStatus = status.toLowerCase();

    if (!allowedStatuses.includes(normalizedStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status value'
      });
    }

    const order = await SaleOrder.findById(id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Sale order not found'
      });
    }

    // ✅ Update status
    order.status = normalizedStatus;

    // ✅ Handle timestamps based on status
    if (normalizedStatus === 'completed') {
      order.completedAt = new Date();
    }

    if (normalizedStatus === 'paid') {
      order.paidAt = new Date();
    }

    // ✅ Soft delete handling
    if (normalizedStatus === 'deleted') {
      order.is_delete = true;
      order.deletedAt = new Date();
    } else {
      order.is_delete = false;
    }

    await order.save();

    res.status(200).json({
      success: true,
      message: 'Status updated successfully',
      data: order
    });

  } catch (error) {
    console.error('Update Status Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// Get audit/change logs for a specific sale order
exports.getOrderAuditLogs = async (req, res) => {
  try {
    const { id } = req.params;
    const logs = await AuditLog.find({ entity: 'SaleOrder', entityId: id })
      .sort({ timestamp: -1 })
      .limit(50)
      .lean();

    res.status(200).json({
      success: true,
      data: logs,
      message: 'Audit logs retrieved successfully'
    });
  } catch (error) {
    console.error('Get audit logs error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve audit logs',
      error: error.message
    });
  }
};
