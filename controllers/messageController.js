const { sendTextMessage, sendWhatsAppMessage } = require("../services/messageService");

exports.sendSMS = async (req, res) => {
  const { phoneNumber, message } = req.body;

  try {
    await sendTextMessage(phoneNumber, message);
    res.status(200).json({
      success: true,
      message: "SMS sent successfully",
    });
  } catch (error) {
    console.error("Error sending SMS:", error);
    res.status(500).json({
      success: false,
      message: "Failed to send SMS",
      error: error.message,
    });
  }
};

exports.sendWhatsApp = async (req, res) => {
  const { phoneNumber, message,media } = req.body;
  console.log("Sending WhatsApp message to:", phoneNumber);
  console.log("Message content:", message);
  console.log("Request body:", req.body);

  try {
    const response =await sendWhatsAppMessage(phoneNumber, message,media);
    console.log("WhatsApp message response:", response);
    res.status(200).json({
      success: true,
      message: "WhatsApp message sent successfully",
    });
  } catch (error) {
    console.error("Error sending WhatsApp message:", error);
    res.status(500).json({
      success: false,
      message: "Failed to send WhatsApp message",
      error: error.message,
    });
  }
};
exports.handleIncomingMessage = async (req, res) => {
  const { From, Body } = req.body;
  console.log(`Received message from ${From}: ${Body}`);
  console.log("📥 Message received!");
  console.log("From:", From);
  console.log("Body:", Body);

  // Optionally reply back to user
  res.set("Content-Type", "text/xml");
  res.send(`
    <Response>
      <Message>Hi 👋! You said: ${Body}</Message>
    </Response>
  `);
};
