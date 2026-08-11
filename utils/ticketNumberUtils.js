const SaleOrder = require('../models/SaleOrder');
const Counter = require('../models/Counter');

/**
 * Clean up unused ticket numbers by checking gaps in the sequence
 * This function can be called periodically to maintain sequence integrity
 */
const cleanupUnusedTicketNumbers = async () => {
  try {
    console.log('Starting ticket number cleanup process...');
    
    // Get current counter value
    const counter = await Counter.findOne({ name: 'ticketNumber' });
    if (!counter) {
      console.log('No counter found, cleanup not needed');
      return;
    }
    
    // Get all existing ticket numbers from SaleOrder collection
    const existingOrders = await SaleOrder.find(
      { ticketNumber: { $regex: /^TC-\d+$/ } },
      { ticketNumber: 1 }
    ).sort({ ticketNumber: 1 });
    
    // Extract numbers from ticket numbers
    const existingNumbers = existingOrders.map(order => {
      const match = order.ticketNumber.match(/^TC-(\d+)$/);
      return match ? parseInt(match[1]) : null;
    }).filter(num => num !== null);
    
    console.log(`Found ${existingNumbers.length} existing ticket numbers`);
    console.log(`Current counter value: ${counter.value}`);
    
    // Find gaps in the sequence
    const gaps = [];
    for (let i = 10000; i < counter.value; i++) {
      if (!existingNumbers.includes(i)) {
        gaps.push(i);
      }
    }
    
    if (gaps.length > 0) {
      console.log(`Found ${gaps.length} gaps in ticket sequence:`, gaps.slice(0, 10), gaps.length > 10 ? '...' : '');
      
      // Log the gaps for manual review - don't automatically fix them
      // as they might be legitimate deleted orders
      console.log('Gaps found but not automatically fixed. Manual review recommended.');
    } else {
      console.log('No gaps found in ticket sequence');
    }
    
    return {
      totalTickets: existingNumbers.length,
      currentCounter: counter.value,
      gapsFound: gaps.length,
      gaps: gaps.slice(0, 100) // Return first 100 gaps for review
    };
    
  } catch (error) {
    console.error('Error during ticket cleanup:', error);
    throw error;
  }
};

/**
 * Get ticket number statistics
 */
const getTicketNumberStats = async () => {
  try {
    const counter = await Counter.findOne({ name: 'ticketNumber' });
    const totalOrders = await SaleOrder.countDocuments({ ticketNumber: { $regex: /^TC-\d+$/ } });
    
    return {
      currentCounter: counter ? counter.value : 0,
      totalOrdersCreated: totalOrders,
      potentialGaps: counter ? (counter.value - 10000 + 1) - totalOrders : 0
    };
  } catch (error) {
    console.error('Error getting ticket stats:', error);
    throw error;
  }
};

module.exports = {
  cleanupUnusedTicketNumbers,
  getTicketNumberStats
};
