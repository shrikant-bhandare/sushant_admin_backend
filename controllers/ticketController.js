const customer = require("../models/customer");
const task = require("../models/task");
const ticket = require("../models/ticket");

exports.createTicket = async (req, res) => {
  try {
    const customerReqData = req.body.customer;
    const phoneNumber = customerReqData.phoneNumber;
    let customerData = await customer.findOne({ phoneNumber });
    if (!customerData) {
      customerData = await customer.create(customerReqData);
    }
    const ticketReqData = req.body.Ticket;
    ticketReqData.customerId = customerData._id;
    let ticketData = await ticket.create(ticketReqData);
    if (!ticketData) {
      res.status(400).json({
        statusCode: 400,
        status: "Something went wrong. ",
        data: {},
      });
    }

    var ticketResData = {
      customerData,
      ticketData,
      tasks: [],
    };
    const tasks = req.body.tasks;
    for (var taskData of tasks) {
      taskData.ticketId = ticketData._id;
      const newTask = await task.create(taskData);
      ticketResData.tasks.push(newTask);
    }

    res.status(201).json({
      statusCode: 201,
      status: "Ticket created successfully. ",
      data: { ticketResData },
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
