const TaskStatus = {
  PENDING: "Pending", // Task is created but not assigned
  ASSIGNED: "Assigned", // Task has been assigned to someone
  IN_PROGRESS: "In Progress", // Task is currently being worked on
  COMPLETED: "Completed", // Task is finished successfully
  CANCELED: "Canceled", // Task is canceled and will not proceed
};

module.exports = { TaskStatus };
