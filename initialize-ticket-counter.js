// Script to initialize the ticket counter for sequential generation starting from 10001
const mongoose = require('mongoose');
const Counter = require('./models/Counter');
const SaleOrder = require('./models/SaleOrder');
require('dotenv').config();

async function initializeSequentialTicketCounter() {
    try {
        // Connect to MongoDB
        const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/your-database';
        await mongoose.connect(mongoURI);
        console.log('✅ Connected to MongoDB');

        // Check current counter state
        let counter = await Counter.findOne({ name: 'ticketNumber' });
        
        if (!counter) {
            console.log('📝 No ticket counter found, creating new one for sequential generation...');
            counter = await Counter.create({
                name: 'ticketNumber',
                value: 10000 // Next ticket will be 10001
            });
            console.log('✅ Created new ticket counter at 10000 (next: TC-10001)');
        } else {
            console.log(`📊 Current counter value: ${counter.value} (next: TC-${counter.value + 1})`);
        }

        // Find the highest existing ticket number
        const highestTicket = await SaleOrder.findOne(
            { 
                ticketNumber: { $regex: /^TC-\d+$/ },
                is_delete: { $ne: true }
            },
            { ticketNumber: 1 }
        ).sort({ ticketNumber: -1 });

        let highestNumber = 10000; // Default minimum
        if (highestTicket) {
            const match = highestTicket.ticketNumber.match(/^TC-(\d+)$/);
            if (match) {
                highestNumber = parseInt(match[1]);
                console.log(`📈 Highest existing ticket number: TC-${highestNumber}`);
            }
        } else {
            console.log('📄 No existing tickets found');
        }

        // Ensure counter is at least as high as the highest existing ticket
        const minCounterValue = Math.max(highestNumber, 10000);
        
        if (counter.value < minCounterValue) {
            console.log(`🔄 Updating counter from ${counter.value} to ${minCounterValue}`);
            counter = await Counter.findOneAndUpdate(
                { name: 'ticketNumber' },
                { $set: { value: minCounterValue } },
                { new: true }
            );
            console.log(`✅ Counter updated to ${counter.value} (next ticket: TC-${counter.value + 1})`);
        } else {
            console.log(`✅ Counter is properly positioned at ${counter.value} (next ticket: TC-${counter.value + 1})`);
        }

        // Verify sequential setup
        console.log('\n🎯 Sequential Generation Setup:');
        console.log(`   Current Counter: ${counter.value}`);
        console.log(`   Next Ticket: TC-${counter.value + 1}`);
        console.log(`   Sequence: TC-${counter.value + 1}, TC-${counter.value + 2}, TC-${counter.value + 3}...`);

        // Show existing tickets summary
        const allTickets = await SaleOrder.find(
            { 
                ticketNumber: { $regex: /^TC-\d+$/ },
                is_delete: { $ne: true }
            },
            { ticketNumber: 1 }
        ).sort({ ticketNumber: 1 });

        const ticketNumbers = allTickets.map(ticket => {
            const match = ticket.ticketNumber.match(/^TC-(\d+)$/);
            return match ? parseInt(match[1]) : null;
        }).filter(num => num !== null && num >= 10001);

        if (ticketNumbers.length === 0) {
            console.log('\n✅ Ready for first sequential ticket: TC-10001');
        } else {
            console.log(`\n📊 Existing tickets summary:`);
            console.log(`   First ticket: TC-${Math.min(...ticketNumbers)}`);
            console.log(`   Last ticket: TC-${Math.max(...ticketNumbers)}`);
            console.log(`   Total tickets: ${ticketNumbers.length}`);
        }

        console.log('\n🎯 Sequential ticket counter initialization complete!');
        console.log(`🚀 System ready to generate tickets sequentially: ${counter.value + 1}, ${counter.value + 2}, ${counter.value + 3}...`);

    } catch (error) {
        console.error('❌ Error initializing sequential ticket counter:', error);
    } finally {
        await mongoose.disconnect();
        console.log('🔌 Disconnected from MongoDB');
    }
}

// Run the initialization
if (require.main === module) {
    initializeSequentialTicketCounter();
}

module.exports = { initializeSequentialTicketCounter };
