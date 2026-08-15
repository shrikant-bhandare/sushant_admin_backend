const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const swaggerDocs = require('./docs/swagger');
const { mongoURI } = require("./config");
const setupRoutes = require("./routes");
const globalApiAuth = require("./middlewares/globalApiAuth");
const NotificationService = require("./services/NotificationService"); // Import NotificationService


const app = express();
const DEFAULT_PORT = 3000;
let port = process.env.PORT || DEFAULT_PORT;
const path = require("path");
// Middleware
// app.use(express.json());

app.use(cors({ origin: "*" }));
// app.use(cors({
//   origin:  [
//     "https://www.sushantnangrepatil.com",
//     "https://sushantapi.repairsystm.com"
//   ], 
//   credentials: true
// }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Global API Authentication - protects all /api/* routes (except public ones)
app.use(globalApiAuth);


// Routes
setupRoutes(app); // Use centralized routes

// Block direct access to invoice PDFs via static serving
// Invoices are now served through /api/invoices/pdf/:ticketNumber endpoint
app.use('/invoices', (req, res, next) => {
  if (req.path.endsWith('.pdf')) {
    return res.status(403).json({ success: false, message: 'Direct file access is not allowed. Use the invoice API.' });
  }
  next();
});

app.use(express.static(path.join(__dirname, 'public')));
// Swagger Documentation (protected by its own basic auth)
swaggerDocs(app);

// MongoDB Connection
mongoose.connect(mongoURI)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.error("MongoDB connection error:", err));

// Start Server with Port Handling
const server = app.listen(port, () => {
  console.log(`Listening on port ${port}`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${port} is already in use. Assigning a new port...`);
    port++;
    server.listen(port, () => {
      console.log(`Server is now running on port ${port}`);
    });
  } else {
    console.error('Server error:', err);
  }
});


