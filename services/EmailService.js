/**
 * Email Service
 * 
 * This service handles sending emails to customers using nodemailer
 * Used for sending invoices, notifications, and other communications
 */

const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

class EmailService {
  constructor() {
    this.isConfigured = true; // Will be set to false if connection fails
    
    // Create reusable transporter using SMTP
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER || process.env.EMAIL_USER,
        pass: process.env.SMTP_PASS || process.env.EMAIL_PASS
      },
      tls: {
        rejectUnauthorized: false // Allow self-signed certificates
      }
    });

    // Verify connection configuration on startup
    this.verifyConnection();
  }

  /**
   * Verify SMTP connection
   */
  async verifyConnection() {
    try {
      await this.transporter.verify();
      console.log('✅ Email service connected and ready');
      return true;
    } catch (error) {
      // Silent fail - just log a single warning line
      console.log('⚠️ Email service not configured (optional) - emails will be skipped');
      this.isConfigured = false;
      return false;
    }
  }

  /**
   * Send invoice email to customer
   * @param {Object} invoiceData - Invoice details
   * @returns {Object} - Result of email sending
   */
  async sendInvoiceEmail(invoiceData) {
    try {
      const {
        customerEmail,
        customerName,
        ticketNumber,
        orderId,
        deviceModel,
        totalAmount,
        invoicePdfPath,
        fileUrl
      } = invoiceData;

      if (!customerEmail) {
        throw new Error('Customer email is required');
      }

      // Prepare attachments
      const attachments = [];
      
      // Check if PDF file exists and add as attachment
      if (invoicePdfPath && fs.existsSync(invoicePdfPath)) {
        attachments.push({
          filename: `Invoice_${ticketNumber || orderId || 'document'}.pdf`,
          path: invoicePdfPath,
          contentType: 'application/pdf'
        });
        console.log('📎 PDF attachment added:', invoicePdfPath);
      } else if (invoicePdfPath) {
        // Try with alternate path construction
        const altPath = path.join(__dirname, '..', invoicePdfPath);
        if (fs.existsSync(altPath)) {
          attachments.push({
            filename: `Invoice_${ticketNumber || orderId || 'document'}.pdf`,
            path: altPath,
            contentType: 'application/pdf'
          });
          console.log('📎 PDF attachment added (alt path):', altPath);
        } else {
          console.log('⚠️ Invoice PDF not found at:', invoicePdfPath);
        }
      }

      // Email template
      const emailHtml = this.generateInvoiceEmailTemplate({
        customerName: customerName || 'Valued Customer',
        ticketNumber: ticketNumber || 'N/A',
        deviceModel: deviceModel || 'Device',
        totalAmount: totalAmount,
        fileUrl: fileUrl
      });

      const mailOptions = {
        from: `"Sushant Computerized Mobile Repaire Center" <${process.env.SMTP_USER || process.env.EMAIL_USER || 'noreply@sushantnangrepatil.com'}>`,
        to: customerEmail,
        subject: `🧾 Your Invoice - ${ticketNumber || 'Sushant Computerized Mobile Repaire Center'}`,
        html: emailHtml,
        attachments: attachments
      };

      console.log('📧 Sending invoice email to:', customerEmail);
      const result = await this.transporter.sendMail(mailOptions);

      console.log('✅ Email sent successfully:', result.messageId);
      return {
        success: true,
        messageId: result.messageId,
        message: 'Invoice email sent successfully'
      };

    } catch (error) {
      console.error('❌ Error sending invoice email:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Generate HTML email template for invoice
   */
  generateInvoiceEmailTemplate(data) {
    const { customerName, ticketNumber, deviceModel, totalAmount, fileUrl } = data;

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your Invoice - Sushant Computerized Mobile Repaire Center</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f5f5f5;">
  <table role="presentation" style="width: 100%; border-collapse: collapse;">
    <tr>
      <td align="center" style="padding: 40px 0;">
        <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
          <!-- Header -->
          <tr>
            <td style="padding: 30px 40px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 12px 12px 0 0;">
              <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 600;">
                📱 Sushant Computerized Mobile Repaire Center - The Iphone Technician
              </h1>
              <p style="margin: 8px 0 0; color: rgba(255,255,255,0.9); font-size: 13px;">
                Bramhanpuri, Near Swami Samarth Mandir, Urun Ishwarpur, Maharashtra 415409
              </p>
              <p style="margin: 4px 0 0; color: rgba(255,255,255,0.85); font-size: 13px;">
                📞 +91 9763636381 &nbsp;
              </p>
              <p style="margin: 4px 0 0; color: rgba(255,255,255,0.85); font-size: 13px;">
                🕗 Timings: 8.30 am to 8.00 pm
              </p>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 40px;">
              <h2 style="margin: 0 0 20px; color: #333333; font-size: 24px;">
                🧾 Your Invoice is Ready!
              </h2>
              
              <p style="margin: 0 0 20px; color: #666666; font-size: 16px; line-height: 1.6;">
                Dear <strong>${customerName}</strong>,
              </p>
              
              <p style="margin: 0 0 25px; color: #666666; font-size: 16px; line-height: 1.6;">
                Thank you for choosing Sushant Computerized Mobile Repaire Center for your device repair needs. Your invoice is attached to this email.
              </p>
              
              <!-- Invoice Details Card -->
              <table style="width: 100%; border-collapse: collapse; background-color: #f8f9fa; border-radius: 8px; margin-bottom: 25px;">
                <tr>
                  <td style="padding: 20px;">
                    <table style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td style="padding: 8px 0; color: #666666; font-size: 14px;">Invoice Number:</td>
                        <td style="padding: 8px 0; color: #333333; font-size: 14px; font-weight: 600; text-align: right;">${ticketNumber}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #666666; font-size: 14px;">Device:</td>
                        <td style="padding: 8px 0; color: #333333; font-size: 14px; font-weight: 600; text-align: right;">${deviceModel}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #666666; font-size: 14px;">Date:</td>
                        <td style="padding: 8px 0; color: #333333; font-size: 14px; font-weight: 600; text-align: right;">${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                      </tr>
                      ${totalAmount ? `
                      <tr>
                        <td style="padding: 12px 0 8px; border-top: 1px solid #dee2e6; color: #333333; font-size: 16px; font-weight: 600;">Total Amount:</td>
                        <td style="padding: 12px 0 8px; border-top: 1px solid #dee2e6; color: #667eea; font-size: 18px; font-weight: 700; text-align: right;">₹${parseFloat(totalAmount).toLocaleString('en-IN')}</td>
                      </tr>
                      ` : ''}
                    </table>
                  </td>
                </tr>
              </table>
              
              <p style="margin: 0 0 15px; color: #666666; font-size: 14px; line-height: 1.6;">
                📎 <strong>Attachment:</strong> Your detailed invoice PDF is attached to this email.
              </p>
              
              // ${fileUrl ? `
              // <p style="margin: 0 0 25px; color: #666666; font-size: 14px; line-height: 1.6;">
              //   You can also view your invoice online: <a href="${fileUrl}" style="color: #667eea; text-decoration: none;">View Invoice</a>
              // </p>
              // ` : ''}
              
              <!-- CTA Button -->
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td align="center" style="padding: 20px 0;">
                    <p style="margin: 0; color: #28a745; font-size: 16px; font-weight: 600;">
                      ✅ Thank you for your business!
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="padding: 25px 40px; background-color: #f8f9fa; border-radius: 0 0 12px 12px; border-top: 1px solid #e9ecef;">
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="color: #666666; font-size: 13px;">
                    <p style="margin: 0 0 8px;">
                      <strong>Need Help?</strong>
                    </p>
                    <p style="margin: 0 0 5px;">
                      📞 Phone: +91 9763636381
                    </p>
                    <p style="margin: 0 0 5px;">
                      🕗 Timings: 8.30 am to 8.00 pm
                    </p>
                    // <p style="margin: 0 0 5px;">
                    //   ✉️ Email: sushantnangrepatil@gmail.comgmail.com
                    // </p>
                    <p style="margin: 0;">
                      📍 Bramhanpuri, Near Swami Samarth Mandir, Urun Ishwarpur, Maharashtra 415409
                    </p>
                  </td>
                  <td style="text-align: right; color: #999999; font-size: 12px;">
                    <p style="margin: 0 0 5px;">
                      Sushant Computerized Mobile Repaire Center 
                    </p>
                    <p style="margin: 0 0 5px;">
                    The Iphone Technician
                    </p>
                    <p style="margin: 0;">
                      Your Trusted Repair Partner
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
        
        <!-- Unsubscribe -->
        <p style="margin: 20px 0 0; color: #999999; font-size: 11px; text-align: center;">
          This is an automated email from Sushant Computerized Mobile Repaire Center. Please do not reply to this email.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>
    `;
  }

  /**
   * Send a generic email
   * @param {Object} options - Email options
   * @returns {Object} - Result of email sending
   */
  async sendEmail(options) {
    try {
      const { to, subject, html, text, attachments } = options;

      if (!to) {
        throw new Error('Recipient email is required');
      }

      const mailOptions = {
        from: `"Sushant Computerized Mobile Repaire Center" <${process.env.SMTP_USER || process.env.EMAIL_USER || 'noreply@sushantnangrepatil.com'}>`,
        to,
        subject: subject || 'Message from Sushant Computerized Mobile Repaire Center',
        html: html || undefined,
        text: text || undefined,
        attachments: attachments || []
      };

      const result = await this.transporter.sendMail(mailOptions);

      console.log('✅ Email sent:', result.messageId);
      return {
        success: true,
        messageId: result.messageId
      };

    } catch (error) {
      console.error('❌ Error sending email:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

// Export singleton instance
const emailService = new EmailService();
module.exports = emailService;
