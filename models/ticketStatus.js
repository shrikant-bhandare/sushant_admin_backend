const TicketStatus = {
  PENDING: "Pending (Under Diagnosis)", // Initial stage
  DIAGNOSED: "Diagnosed", // Diagnosis completed
  CONFIRMED: "Confirmed (From User New Task)", // User confirmed, new tasks created
  IN_WORKING: "In Working", // Actively being worked on
  COMPLETED_WORK: "Completed Work", // Work done, ready for final review
  CLOSED: "Closed", // Final stage, no further actions needed
};

module.exports = { TicketStatus };
