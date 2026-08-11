const mongoose = require('mongoose');

const TicketTaskSchema = new mongoose.Schema({
  ticketId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'SaleOrder', // Reference to SaleOrder (ticket)
    required: true 
  },
  taskName: { 
    type: String, 
    required: true 
  }, // Name of the task
  taskDescription: { 
    type: String 
  }, // Description of the task
  technician: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', // Reference to the User model for the assigned technician
    required: true 
  },
  priorityLevel: { 
    type: String, 
    enum: ['Low', 'Medium', 'High'], 
    required: true 
  }, // Priority level
  status: { 
    type: String, 
    enum: ['Pending', 'In Progress', 'Completed'], 
    default: 'Pending' 
  }, // Task status
  partDetails: {
    partId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'devicePart', // Reference to Inventory for parts
      default: null 
    }
    // quantity: { 
    //   type: Number, 
    //   default: 0 
    // },
    // unitPrice: { 
    //   type: Number, 
    //   default: 0 
    // },
    // discount: { 
    //   type: Number, 
    //   default: 0 
    // },
    // tax: { 
    //   type: Number, 
    //   default: 0 
    // },
    // totalAmount: { 
    //   type: Number, 
    //   default: 0 
    // }
  }, // Details about parts used in the task
  notes: { 
    type: String 
  }, // Additional notes
}, {
  timestamps: true // Automatically manage createdAt and updatedAt fields
});

module.exports = mongoose.model('TicketTask', TicketTaskSchema);
