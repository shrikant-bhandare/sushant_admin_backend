const admin = require('firebase-admin');
const serviceAccount = require('./project-react-notifications-firebase-adminsdk-fbsvc-0c1936f81f.json');

// Initialize Firebase Admin SDK
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

module.exports = admin;
