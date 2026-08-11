const twilio = require('twilio');
const { getWelcomeMessage, getServiceOrderMessage, getStatusUpdateMessage } = require('./messageTemplates');

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;
const twilioWhatsAppNumber = process.env.TWILIO_WHATSAPP_NUMBER;

const client = twilio(accountSid, authToken);

const sendTextMessage = async (phoneNumber, message) => {
  try {
    const response = await client.messages.create({
      body: message,
      from: twilioPhoneNumber,
      to: phoneNumber,
    });
    console.log(`Text message sent to ${phoneNumber}: ${response.sid}`);
  } catch (error) {
    console.error(`Failed to send text message to ${phoneNumber}:`, error.message);
  }
};

const sendWhatsAppMessage = async (phoneNumber, message,media=[]) => {
  console.log(`Sending WhatsApp message to ${phoneNumber}: ${message}`);
  try {
    const response = await client.messages.create({
      body: message,
      from: twilioWhatsAppNumber,
      to: `whatsapp:+91${phoneNumber}`,
      mediaUrl: media,
    });
    console.log(`WhatsApp message sent to ${phoneNumber}: ${response.sid}`);
    return response;
  } catch (error) {
    console.error(`Failed to send WhatsApp message to ${phoneNumber}:`, error.message);
  }
};

const sendWelcomeMessage = async (phoneNumber, customerName) => {
  const message = getWelcomeMessage(customerName);
  // await sendTextMessage(phoneNumber, message);
  await sendWhatsAppMessage(phoneNumber, message);
};

const sendServiceOrderMessage = async (phoneNumber, customerName, ticketNumber) => {
  const message = getServiceOrderMessage(customerName, ticketNumber);
  // await sendTextMessage(phoneNumber, message);
  await sendWhatsAppMessage(phoneNumber, message);
};

const sendStatusUpdateMessage = async (phoneNumber, customerName, ticketNumber, status) => {
  const message = getStatusUpdateMessage(customerName, ticketNumber, status);
  // await sendTextMessage(phoneNumber, message);
  await sendWhatsAppMessage(phoneNumber, message);
};

// This function is used to handle incoming messages from Twilio
// and respond to them. It can be used to set up a webhook endpoint
// in your Express app to receive incoming messages.
const handleIncomingMessage = async (req, res) => {
  const { From, Body } = req.body;
  console.log(`Received message from ${From}: ${Body}`);
  console.log('📥 Message received!');
  console.log('From:', from);
  console.log('Body:', body);

  // Optionally reply back to user
  res.set('Content-Type', 'text/xml');
  res.send(`
    <Response>
      <Message>Hi 👋! You said: ${body}</Message>
    </Response>
  `);
};


module.exports = {
  sendTextMessage,
  sendWhatsAppMessage,
  sendWelcomeMessage,
  sendServiceOrderMessage,
  sendStatusUpdateMessage,
};
