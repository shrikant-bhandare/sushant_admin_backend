const Notification = require("../models/Notification");
const User = require("../models/users");
const NotificationService = require("../services/NotificationService");
const notificationService = new NotificationService();

// send notification based on task status
async function sendNotificationBasedOnStatus(status, data) {
    switch (status) {
        case "TICKET_CREATED":
            await sendNotificationToRole(
                "admin",
                "Sale Order Created",
                `Dear Admin. A new sale order ${data.ticketNumber} has been created.`,
                { 
                    type: 'sale_order_created', 
                    priority: 'normal',
                    triggeredUserId: data.triggeredUserId,
                    triggeredUserName: data.triggeredUserName,
                    triggeredUserRole: data.triggeredUserRole,
                    relatedData: { ticketNumber: data.ticketNumber }
                }
            );
            await sendNotificationToRole(
                "receptionist",
                "Sale Order Created",
                `Dear Receptionist. A new sale order ${data.ticketNumber} has been created.`,
                { 
                    type: 'sale_order_created', 
                    priority: 'normal',
                    triggeredUserId: data.triggeredUserId,
                    triggeredUserName: data.triggeredUserName,
                    triggeredUserRole: data.triggeredUserRole,
                    relatedData: { ticketNumber: data.ticketNumber }
                }
            );
            // await sendNotificationToUser(
            //     data.userId,
            //     "Sale Order Created",
            //     `Dear User. A new sale order ${data.ticketNumber} has been created successfully.`
            // );
            break;
        case "DIAGNOSTIC_REPORT_CREATED":
            await sendNotificationToRole(
                "admin",
                "Diagnostic Report Created",
                `Dear Admin. A new diagnostic report for ticket ${data.ticketNumber} has been created.`
            );
            await sendNotificationToRole(
                "receptionist",
                "Diagnostic Report Created",
                `Dear Receptionist. A new diagnostic report for ticket ${data.ticketNumber} has been created.`
            );
            // await sendNotificationToUser(
            //     data.userId,
            //     "Diagnostic Report Created",
            //     `Dear User. A new diagnostic report for ticket ${data.ticketNumber} has been created successfully.`
            // );
            await sendNotificationToManager(
                "Diagnostic Report Created",
                `Dear Manager. A new diagnostic report for ticket ${data.ticketNumber} has been created successfully.`
            );
            break;
        case "TASK_CREATED":
            await sendNotificationToRole(
                "admin",
                "Task Created",
                `Dear Admin.  A new task for ${data.ticketNumber} has been created. task is ${data.taskName}`
            );
            await sendNotificationToRole(
                "receptionist",
                "Task Created",
                `Dear Receptionist.  A new task for ${data.ticketNumber} has been created. task is ${data.taskName}`
            );
            await sendNotificationToUser(
                data.technician,
                "Task Created",
                `Dear Technician. A new task for ${data.ticketNumber} has been  assigned to you. task is ${data.taskName}`
            );
            // await sendNotificationToUser(
            //     data.userId,
            //     "Task Created",
            //     `Dear User. A new task for ${data.ticketNumber} has been created successfully. task is ${data.taskName}`
            // );
            break;
        case "TASK_UPDATED":
            await sendNotificationToRole(
                "admin",
                "Task Updated",
                `Dear Admin.  A task for ${data.ticketNumber} has been updated. task is ${data.taskName} with status ${data.status}`
            );
            await sendNotificationToRole(
                "receptionist",
                "Task Updated",
                `Dear Receptionist.  A task for ${data.ticketNumber} has been updated. task is ${data.taskName} with status ${data.status}`
            );
            await sendNotificationToUser(
                data.technician,
                "Task Updated",
                `Dear Technician. A task for ${data.ticketNumber} has been  updated. task is ${data.taskName} with status ${data.status}`
            );
            // await sendNotificationToUser(
            //     data.userId,
            //     "Task Updated",
            //     `Dear User. A task for ${data.ticketNumber} has been updated successfully. task is ${data.taskName} with status ${data.status}`
            // );
            break;
        case "PART_REQUEST_CREATED":
            await sendNotificationToRole(
                "admin",
                "Part Request Created",
                `Dear Admin. A new part request for ticket ${
                    data.ticketNumber
                } has been created. part ${data.parts
                    .map((p) => p.partName)
                    .join(", ")} with device type ${data.parts
                    .map((p) => p.deviceType)
                    .join(", ")} with device model ${data.parts
                    .map((p) => p.deviceModel)
                    .join(", ")} with quantity ${data.parts
                    .map((p) => p.quantity)
                    .join(", ")}`
            );
            await sendNotificationToRole(
                "receptionist",
                "Part Request Created",
                `Dear Receptionist. A new part request for ticket ${
                    data.ticketNumber
                } has been created. part ${data.parts
                    .map((p) => p.partName)
                    .join(", ")} with device type ${data.parts
                    .map((p) => p.deviceType)
                    .join(", ")} with device model ${data.parts
                    .map((p) => p.deviceModel)
                    .join(", ")} with quantity ${data.parts
                    .map((p) => p.quantity)
                    .join(", ")}`
            );
            await sendNotificationToManager(
                "Part Request Created",
                `Dear Manager. A new part request for ticket ${
                    data.ticketNumber
                } has been created. part ${data.parts
                    .map((p) => p.partName)
                    .join(", ")} with device type ${data.parts
                    .map((p) => p.deviceType)
                    .join(", ")} with device model ${data.parts
                    .map((p) => p.deviceModel)
                    .join(", ")} with quantity ${data.parts
                    .map((p) => p.quantity)
                    .join(", ")}`
            );

            await sendNotificationToInventoryManager(
                "Part Request Created",
                `Dear Inventory Manager. A new part request for ticket ${
                    data.ticketNumber
                } has been created. part ${data.parts
                    .map((p) => p.partName)
                    .join(", ")} with device type ${data.parts
                    .map((p) => p.deviceType)
                    .join(", ")} with device model ${data.parts
                    .map((p) => p.deviceModel)
                    .join(", ")} with quantity ${data.parts
                    .map((p) => p.quantity)
                    .join(", ")}`
            );

            // await sendNotificationToUser(
            //     data.userId,
            //     "Part Request Created",
            //     `Dear User. A new part request for ticket ${
            //         data.ticketNumber
            //     } has been created successfully. part ${data.parts
            //         .map((p) => p.partName)
            //         .join(", ")} with device type ${data.parts
            //         .map((p) => p.deviceType)
            //         .join(", ")} with device model ${data.parts
            //         .map((p) => p.deviceModel)
            //         .join(", ")} with quantity ${data.parts
            //         .map((p) => p.quantity)
            //         .join(", ")}`
            // );
            break;
        case "PART_REQUEST_UPDATED":
            await sendNotificationToRole(
                "admin",
                "Part Request Updated",
                `Dear Admin. A part request for ticket ${
                    data.ticketNumber
                } has been updated.  part ${data.parts
                    .map((p) => p.partName)
                    .join(", ")} with device type ${data.parts
                    .map((p) => p.deviceType)
                    .join(", ")} with device model ${data.parts
                    .map((p) => p.deviceModel)

                    .join(", ")} with quantity ${data.parts
                    .map((p) => p.quantity)
                    .join(", ")} and status ${data.parts
                    .map((p) => p.orderStatus)
                    .join(", ")}`
            );
            await sendNotificationToRole(
                "receptionist",
                "Part Request Updated",
                `Dear Receptionist. A part request for ticket ${
                    data.ticketNumber
                } has been updated.  part ${data.parts
                    .map((p) => p.partName)
                    .join(", ")} with device type ${data.parts
                    .map((p) => p.deviceType)
                    .join(", ")} with device model ${data.parts
                    .map((p) => p.deviceModel)

                    .join(", ")} with quantity ${data.parts
                    .map((p) => p.quantity)
                    .join(", ")} and status ${data.parts
                    .map((p) => p.orderStatus)
                    .join(", ")}`
            );
            await sendNotificationToManager(
                "Part Request Updated",
                `Dear Manager. A part request for ticket ${
                    data.ticketNumber
                } has been updated. part ${data.parts
                    .map((p) => p.partName)
                    .join(", ")} with device type ${data.parts
                    .map((p) => p.deviceType)
                    .join(", ")} with device model ${data.parts
                    .map((p) => p.deviceModel)
                    .join(", ")} with quantity ${data.parts
                    .map((p) => p.quantity)
                    .join(", ")} and status ${data.parts
                    .map((p) => p.orderStatus)
                    .join(", ")}`
            );
            
            await sendNotificationToUser(
                data.requestedBy,
                "Part Request Updated",
                `Dear Technician. A part request for ticket ${
                    data.ticketNumber
                } has been updated. part ${data.parts
                    .map((p) => p.partName)
                    .join(", ")} with device type ${data.parts
                    .map((p) => p.deviceType)
                    .join(", ")} with device model ${data.parts
                    .map((p) => p.deviceModel)
                    .join(", ")} with quantity ${data.parts
                    .map((p) => p.quantity)
                    .join(", ")} and status ${data.parts
                    .map((p) => p.orderStatus)
                    .join(", ")}`
            );

            // await sendNotificationToUser(
            //     data.userId,
            //     "Part Request Updated",
            //     `Dear User. A part request for ticket ${
            //         data.ticketNumber
            //     } has been updated successfully. part ${data.parts
            //         .map((p) => p.partName)
            //         .join(", ")} with quantity ${data.parts
            //         .map((p) => p.quantity)
            //         .join(", ")} and status ${data.parts
            //         .map((p) => p.orderStatus)
            //         .join(", ")}`
            // );
            break;

        case "TICKET_UPDATED":
            sendNotificationToAdmin(
                "Ticket Updated",
                `Dear Admin. A ticket ${data.ticketNumber} has been updated. Now status is ${data.status}.`,
                { 
                    type: 'ticket_updated', 
                    priority: 'normal',
                    relatedData: { ticketNumber: data.ticketNumber, status: data.status }
                }
            );
            sendNotificationToRole(
                "manager",
                "Ticket Updated",
                `Dear Manager. A ticket ${data.ticketNumber} has been updated. Now status is ${data.status}.`,
                { 
                    type: 'ticket_updated', 
                    priority: 'normal',
                    relatedData: { ticketNumber: data.ticketNumber, status: data.status }
                }
            );
            sendNotificationToRole(
                "receptionist",
                "Ticket Updated",
                `Dear Receptionist. A ticket ${data.ticketNumber} has been updated. Now status is ${data.status}.`,
                { 
                    type: 'ticket_updated', 
                    priority: 'normal',
                    relatedData: { ticketNumber: data.ticketNumber, status: data.status }
                }
            );
            // sendNotificationToUser(
            //     data.userId,
            //     "Ticket Updated",
            //     `Dear User. A ticket ${data.ticketNumber} has been updated. Now status is ${data.status}.`
            // );
            break;

        case "In Progress":
            await sendNotificationToRole(
                "manager",
                "Task In Progress",
                `Dear Manager. A task is currently in progress.`
            );
            await sendNotificationToRole(
                "receptionist",
                "Task In Progress",
                `Dear Receptionist. A task is currently in progress.`
            );
            break;
        case "Completed":
            await sendNotificationToRole(
                "customer",
                "Task Completed",
                `Dear Customer. Your task has been completed.`
            );
            await sendNotificationToRole(
                "receptionist",
                "Task Completed",
                `Dear Receptionist. Your task has been completed.`
            );
            break;
        default:
            console.log("Unknown task status:", status);
    }
}

// Send notification to a single user by userId
async function sendNotificationToUser(userId, title, body) {
    try {
        const user = await User.findById(userId);
        if (!user || !user.deviceTokens.deviceToken) return;

        // get latest device token
        const tokenObj = user.deviceTokens;
        const response = await notificationService.sendNotification(
            tokenObj.deviceToken,
            title,
            body,
            user.name,
        );

        if (response) {
            await saveNotificationToDatabase(title, body, userId);
        }

        console.log("Notifications sent to user:", userId);
        return response;
    } catch (error) {
        console.error("Error sending notification to user:", error);
    }
}

async function saveNotificationToDatabase(title, body, userId, role, options = {}) {
    try {
        // Find all users with the target role
        const User = require('../models/users');
        const roleUsers = await User.find({ 
            role: role,
            isActive: { $ne: false } // Include users that don't have isActive field or where it's true
        }).lean();

        // Create recipients array from role users
        const recipients = roleUsers.map(user => ({
            userId: user._id,
            userName: user.name,
            userRole: user.role,
            read: false,
            delivered: false
        }));

        const notificationData = {
            title,
            message: body,
            type: options.type || 'general',
            triggeredBy: {
                userId: options.triggeredUserId || userId || 'system',
                userName: options.triggeredUserName || 'System',
                userRole: options.triggeredUserRole || 'system'
            },
            targetRoles: [role],
            recipients: recipients, // Add the recipients array
            priority: options.priority || 'normal',
            requiresAction: options.requiresAction || false,
            actionUrl: options.actionUrl || '',
            relatedData: options.relatedData || {},
            status: 'sent' // Set status to sent so it shows up in queries
        };

        const result = await Notification.create(notificationData);
        if (result) {
            console.log("Notification saved to database with", recipients.length, "recipients:", result.title);
        }
    } catch (error) {
        console.error("Error saving notification to database:", error);
    }
}

// Send notification to all users with a specific role
async function sendNotificationToRole(role, title, body, options = {}) {
    try {
        const users = await User.find({ role });
        for (const user of users) {
            if (!user.deviceTokens.deviceToken) continue;
            // get latest device token
            const tokenObj = user.deviceTokens;
            await notificationService.sendNotification(
                tokenObj.deviceToken,
                title,
                body,
                user.name,
                role
            );
        }
        
        // Save notification to database for all users of this role
        if (users.length > 0) {
            await saveNotificationToDatabase(title, body, options.triggeredUserId || '684aec5344640fb1bcc99b69', role, {
                type: options.type || 'general',
                priority: options.priority || 'normal',
                triggeredUserId: options.triggeredUserId || '684aec5344640fb1bcc99b69',
                triggeredUserName: options.triggeredUserName || 'System',
                triggeredUserRole: options.triggeredUserRole || 'admin',
                requiresAction: options.requiresAction || false,
                actionUrl: options.actionUrl || '',
                relatedData: options.relatedData || {}
            });
        }
    } catch (error) {
        console.error(`Error sending notification to role ${role}:`, error);
    }
}

// Send notification to a single user with a specific role (first found)
async function sendNotificationToSingleRoleUser(role, title, body) {
    try {
        const user = await User.findOne({ role });
        if (!user || !user.deviceTokens.deviceToken) return;
        const tokenObj = user.deviceTokens.deviceToken;
        await notificationService.sendNotification(tokenObj, title, body);
    } catch (error) {
        console.error(
            `Error sending notification to single user with role ${role}:`,
            error
        );
    }
}

// Role-specific helpers
async function sendNotificationToAdmin(title, body, options = {}) {
    try {
        await sendNotificationToRole("admin", title, body, {
            type: options.type || 'general',
            priority: options.priority || 'normal',
            ...options
        });
    } catch (error) {
        console.error("Error sending notification to admin:", error);
    }
}

async function sendNotificationToReceptionist(title, body) {
    try {
        await sendNotificationToRole("receptionist", title, body);
    } catch (error) {
        console.error("Error sending notification to receptionist:", error);
    }
}

async function sendNotificationToInventoryManager(title, body) {
    try {
        await sendNotificationToRole("inventory-manager", title, body);
    } catch (error) {
        console.error(
            "Error sending notification to inventory manager:",
            error
        );
    }
}

async function sendNotificationToManager(title, body) {
    try {
        await sendNotificationToRole("manager", title, body);
    } catch (error) {
        console.error("Error sending notification to manager:", error);
    }
}

async function sendNotificationToTechnician(title, body) {
    try {
        await sendNotificationToRole("technician", title, body);
    } catch (error) {
        console.error("Error sending notification to technician:", error);
    }
}

async function sendNotificationToDiagnosticTechnician(title, body) {
    try {
        await sendNotificationToRole("diagnostic-technician", title, body);
    } catch (error) {
        console.error(
            "Error sending notification to diagnostic technician:",
            error
        );
    }
}

async function sendNotificationToCustomer(title, body) {
    try {
        await sendNotificationToRole("customer", title, body);
    } catch (error) {
        console.error("Error sending notification to customer:", error);
    }
}

async function sendNotificationToSalesManager(title, body) {
    try {
        await sendNotificationToRole("sales-manager", title, body);
    } catch (error) {
        console.error("Error sending notification to sales manager:", error);
    }
}

module.exports = {
    sendNotificationToUser,
    sendNotificationToRole,
    sendNotificationToSingleRoleUser,
    sendNotificationToAdmin,
    sendNotificationToReceptionist,
    sendNotificationToInventoryManager,
    sendNotificationToManager,
    sendNotificationToTechnician,
    sendNotificationToDiagnosticTechnician,
    sendNotificationToCustomer,
    sendNotificationToSalesManager,
    sendNotificationBasedOnStatus,
};
