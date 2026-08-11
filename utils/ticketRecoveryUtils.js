// Utility to find and reuse wasted ticket numbers
const SaleOrder = require('../models/SaleOrder');
const Counter = require('../models/Counter');

/**
 * Find the next available ticket number, reusing wasted numbers if possible
 */
const getNextAvailableTicketNumber = async () => {
  try {
    // Get current counter
    const counter = await Counter.findOne({ name: 'ticketNumber' });
    if (!counter) {
      // Create new counter starting at 10000
      const newCounter = await Counter.create({
        name: 'ticketNumber',
        value: 10000
      });
      return newCounter.value;
    }

    // Find all existing ticket numbers
    const existingOrders = await SaleOrder.find(
      { 
        ticketNumber: { $regex: /^TC-\d+$/ },
        is_delete: { $ne: true } // Exclude soft-deleted orders
      },
      { ticketNumber: 1 }
    ).sort({ ticketNumber: 1 });

    // Extract numbers from ticket numbers
    const existingNumbers = existingOrders.map(order => {
      const match = order.ticketNumber.match(/^TC-(\d+)$/);
      return match ? parseInt(match[1]) : null;
    }).filter(num => num !== null);

    // Find the first gap in the sequence starting from 10000
    let targetNumber = 10000;
    for (let i = 10000; i < counter.value; i++) {
      if (!existingNumbers.includes(i)) {
        targetNumber = i;
        console.log(`Reusing wasted ticket number: ${targetNumber}`);
        return targetNumber;
      }
    }

    // No gaps found, increment counter normally
    const updatedCounter = await Counter.findOneAndUpdate(
      { name: 'ticketNumber' },
      { $inc: { value: 1 } },
      { new: true }
    );

    console.log(`Using next sequential ticket number: ${updatedCounter.value}`);
    return updatedCounter.value;

  } catch (error) {
    console.error('Error finding next available ticket number:', error);
    throw error;
  }
};

/**
 * Get detailed ticket number analysis
 */
const getTicketNumberAnalysis = async () => {
  try {
    const counter = await Counter.findOne({ name: 'ticketNumber' });
    if (!counter) {
      return {
        currentCounter: 0,
        totalOrders: 0,
        wastedNumbers: 0,
        wastedTickets: [],
        nextAvailable: 10000
      };
    }

    // Get all existing orders
    const existingOrders = await SaleOrder.find(
      { 
        ticketNumber: { $regex: /^TC-\d+$/ },
        is_delete: { $ne: true }
      },
      { ticketNumber: 1 }
    ).sort({ ticketNumber: 1 });

    const existingNumbers = existingOrders.map(order => {
      const match = order.ticketNumber.match(/^TC-(\d+)$/);
      return match ? parseInt(match[1]) : null;
    }).filter(num => num !== null);

    // Find all wasted numbers
    const wastedNumbers = [];
    for (let i = 10000; i < counter.value; i++) {
      if (!existingNumbers.includes(i)) {
        wastedNumbers.push(i);
      }
    }

    return {
      currentCounter: counter.value,
      totalOrders: existingNumbers.length,
      wastedNumbers: wastedNumbers.length,
      wastedTickets: wastedNumbers,
      nextAvailable: await getNextAvailableTicketNumber(),
      analysis: {
        expectedTotal: counter.value - 10000 + 1,
        actualTotal: existingNumbers.length,
        wastePercentage: ((wastedNumbers.length / (counter.value - 10000 + 1)) * 100).toFixed(2)
      }
    };

  } catch (error) {
    console.error('Error analyzing ticket numbers:', error);
    throw error;
  }
};

module.exports = {
  getNextAvailableTicketNumber,
  getTicketNumberAnalysis
};
