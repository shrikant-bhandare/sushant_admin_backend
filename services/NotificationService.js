const admin = require('firebase-admin');
const serviceAccount = require('../firebase-config.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

class NotificationService {
  async sendNotification(token, title, body) {
    const message = {
      notification: {
        title,
        body,
      },
      token,
    };
    const response = await admin.messaging().send(message);
    console.log('Notification sent successfully:', response);
    return response;
  }
}

module.exports = NotificationService;
