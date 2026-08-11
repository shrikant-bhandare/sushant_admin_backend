/**
 * Service Order PDF Generator - Frontend Format Compatible
 * 
 * This service generates PDF documents for service orders that match
 * the frontend UI format and styling using ServiceOrderComponent
 */

const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const ServiceOrderComponent = require('../components/ServiceOrderComponent');
const ServiceOrderUtils = require('../utils/ServiceOrderUtils');

class ServiceOrderPDFService {
    constructor() {
        // Ensure PDF directory exists
        this.pdfDirectory = path.join(__dirname, '../public/service-orders');
        if (!fs.existsSync(this.pdfDirectory)) {
            fs.mkdirSync(this.pdfDirectory, { recursive: true });
        }
    }

    /**
     * Generate service order PDF that matches frontend format
     */
    async generateServiceOrderPDF(saleOrderData, diagnosticReport) {
        try {
            // Generate complete service order structure using component
            console.log('📄 ServiceOrderPDFService: Generating service order structure...');
            console.log('📋 Sale order data:', saleOrderData ? 'Present' : 'Missing');
            console.log('🔍 Diagnostic report:', diagnosticReport ? 'Present' : 'Missing');
            
            let serviceOrder;
            try {
                serviceOrder = ServiceOrderComponent.generateCompleteServiceOrder(saleOrderData, diagnosticReport);
                console.log('✅ ServiceOrderPDFService: Service order structure generated successfully');
            } catch (componentError) {
                console.error('❌ ServiceOrderPDFService: Error generating service order structure:', componentError);
                console.error('📋 Sale order data keys:', Object.keys(saleOrderData || {}));
                console.error('🔍 Diagnostic report keys:', Object.keys(diagnosticReport || {}));
                throw new Error(`Failed to generate service order structure: ${componentError.message}`);
            }
            
            const filename = `service-order-${saleOrderData.ticketNumber}-${Date.now()}.pdf`;
            const filePath = path.join(this.pdfDirectory, filename);

            const doc = new PDFDocument({ 
                margin: 40,
                size: 'A4'
            });
            
            // Pipe to file
            doc.pipe(fs.createWriteStream(filePath));

            // Colors matching frontend theme
            const primaryColor = '#1f2937'; // gray-800
            const secondaryColor = '#6b7280'; // gray-500  
            const accentColor = '#3b82f6'; // blue-500
            const successColor = '#10b981'; // green-500

            // Company Header using structured data
            this.addCompanyHeader(doc, serviceOrder.header, primaryColor, accentColor);
            
            // Service Order Title
            doc.moveDown(1);
            doc.fontSize(24)
               .fillColor(primaryColor)
               .text('Service Order', { align: 'center' });
            
            doc.moveDown(0.5);
            
            // Order Information Section
            // Order Information Section using structured data
            this.addOrderInformation(doc, serviceOrder.header.orderInfo, primaryColor, secondaryColor);
            
            // Customer Information Section using structured data
            this.addCustomerInformation(doc, serviceOrder.customer, primaryColor, secondaryColor);
            
            // Device Information Section using structured data
            this.addDeviceInformation(doc, serviceOrder.device, primaryColor, secondaryColor);
            
            // Diagnosis Information Section (if available) using structured data
            if (serviceOrder.diagnostics && serviceOrder.diagnostics.length > 0) {
                this.addDiagnosisInformation(doc, serviceOrder.diagnostics, primaryColor, secondaryColor, successColor);
            }
            
            // Estimated Cost Section using structured data
            this.addEstimatedCost(doc, serviceOrder.estimatedCost, serviceOrder.totals, primaryColor, secondaryColor, successColor);
            
            // Service Terms Section using structured data
            this.addServiceTerms(doc, serviceOrder.termsAndConditions, primaryColor, secondaryColor);
            
            // Footer using structured data
            this.addFooter(doc, serviceOrder.footer, primaryColor, secondaryColor);

            // Finalize the PDF
            doc.end();

            return {
                success: true,
                filePath: filePath,
                filename: filename,
                publicPath: `/service-orders/${filename}`
            };

        } catch (error) {
            console.error('❌ Error generating service order PDF:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Add company header with branding using structured data
     */
    addCompanyHeader(doc, headerData, primaryColor, accentColor) {
        const companyInfo = headerData.companyInfo;
        
        // Company name
        doc.fontSize(28)
           .fillColor(accentColor)
           .text(companyInfo.name, 40, 40);
           
        // Tagline
        doc.fontSize(12)
           .fillColor(primaryColor)
           .text(companyInfo.tagline, 40, 75);
           
        // Address details
        doc.fontSize(10)
           .fillColor(primaryColor)
           .text(companyInfo.address.line1, 40, 95)
           .text(companyInfo.address.line2, 40, 110)
           .text(companyInfo.address.line3, 40, 125);
           
        // Contact information - right aligned
        const rightX = 400;
        doc.fontSize(10)
           .text(`Order No: ${headerData.orderInfo.orderNumber}`, rightX, 40)
           .text(`Date: ${headerData.orderInfo.date}`, rightX, 55)
           .text(`Time: ${headerData.orderInfo.time}`, rightX, 70)
           .text(`Phone: ${companyInfo.contact.phone}`, rightX, 85)
           .text(`Email: ${companyInfo.contact.email}`, rightX, 100)
           .text(`GSTIN: ${companyInfo.contact.gstin}`, rightX, 115);
           
        // Draw a line
        doc.moveTo(40, 145)
           .lineTo(555, 145)
           .strokeColor(accentColor)
           .lineWidth(2)
           .stroke();
    }

    /**
     * Add order information section
     */
    addOrderInformation(doc, saleOrderData, primaryColor, secondaryColor) {
        const startY = 120;
        
        // Section title
        doc.fontSize(16)
           .fillColor(primaryColor)
           .text('Order Information', 40, startY);
           
        // Draw section line
        doc.moveTo(40, startY + 20)
           .lineTo(200, startY + 20)
           .strokeColor(secondaryColor)
           .lineWidth(1)
           .stroke();

        const infoY = startY + 35;
        
        // Order details in two columns
        doc.fontSize(11)
           .fillColor(secondaryColor)
           .text('Ticket Number:', 40, infoY)
           .fillColor(primaryColor)
           .text(`#${saleOrderData.ticketNumber}`, 140, infoY);
           
        doc.fillColor(secondaryColor)
           .text('Date Created:', 40, infoY + 15)
           .fillColor(primaryColor)
           .text(new Date(saleOrderData.createdAt || new Date()).toLocaleDateString('en-US', {
               year: 'numeric',
               month: 'long',
               day: 'numeric'
           }), 140, infoY + 15);
           
        doc.fillColor(secondaryColor)
           .text('Status:', 40, infoY + 30)
           .fillColor(primaryColor)
           .text(saleOrderData.status || 'In Progress', 140, infoY + 30);

        // Current date on the right
        doc.fillColor(secondaryColor)
           .text('Report Date:', 350, infoY)
           .fillColor(primaryColor)
           .text(new Date().toLocaleDateString('en-US', {
               year: 'numeric',
               month: 'long',
               day: 'numeric'
           }), 430, infoY);
    }

    /**
     * Add customer information section
     */
    addCustomerInformation(doc, saleOrderData, primaryColor, secondaryColor) {
        const startY = 220;
        
        // Section title
        doc.fontSize(16)
           .fillColor(primaryColor)
           .text('Customer Information', 40, startY);
           
        // Draw section line
        doc.moveTo(40, startY + 20)
           .lineTo(220, startY + 20)
           .strokeColor(secondaryColor)
           .lineWidth(1)
           .stroke();

        const infoY = startY + 35;
        
        // Customer details
        doc.fontSize(11)
           .fillColor(secondaryColor)
           .text('Customer Name:', 40, infoY)
           .fillColor(primaryColor)
           .text(saleOrderData.customerName || 'N/A', 140, infoY);
           
        doc.fillColor(secondaryColor)
           .text('Phone Number:', 40, infoY + 15)
           .fillColor(primaryColor)
           .text(saleOrderData.phone || 'N/A', 140, infoY + 15);
           
        if (saleOrderData.alternatePhone) {
            doc.fillColor(secondaryColor)
               .text('Alternate Phone:', 40, infoY + 30)
               .fillColor(primaryColor)
               .text(saleOrderData.alternatePhone, 140, infoY + 30);
        }
        
        if (saleOrderData.address) {
            doc.fillColor(secondaryColor)
               .text('Address:', 40, infoY + 45)
               .fillColor(primaryColor)
               .text(saleOrderData.address, 140, infoY + 45, { width: 300 });
        }
    }

    /**
     * Add device information section
     */
    addDeviceInformation(doc, saleOrderData, primaryColor, secondaryColor) {
        const startY = 340;
        
        // Section title
        doc.fontSize(16)
           .fillColor(primaryColor)
           .text('Device Information', 40, startY);
           
        // Draw section line
        doc.moveTo(40, startY + 20)
           .lineTo(210, startY + 20)
           .strokeColor(secondaryColor)
           .lineWidth(1)
           .stroke();

        const infoY = startY + 35;
        
        // Device details
        doc.fontSize(11)
           .fillColor(secondaryColor)
           .text('Device Model:', 40, infoY)
           .fillColor(primaryColor)
           .text(saleOrderData.deviceModel || 'N/A', 140, infoY);
           
        if (saleOrderData.imeiNumber) {
            doc.fillColor(secondaryColor)
               .text('IMEI Number:', 40, infoY + 15)
               .fillColor(primaryColor)
               .text(saleOrderData.imeiNumber, 140, infoY + 15);
        }
        
        if (saleOrderData.color) {
            doc.fillColor(secondaryColor)
               .text('Color:', 40, infoY + 30)
               .fillColor(primaryColor)
               .text(saleOrderData.color, 140, infoY + 30);
        }
        
        if (saleOrderData.assetsReceived) {
            doc.fillColor(secondaryColor)
               .text('Assets Received:', 40, infoY + 45)
               .fillColor(primaryColor)
               .text(saleOrderData.assetsReceived, 140, infoY + 45, { width: 300 });
        }
    }

    /**
     * Add diagnosis information section
     */
    addDiagnosisInformation(doc, diagnosticReport, primaryColor, secondaryColor, successColor) {
        const startY = 480;
        
        // Section title
        doc.fontSize(16)
           .fillColor(primaryColor)
           .text('Diagnosis Report', 40, startY);
           
        // Draw section line
        doc.moveTo(40, startY + 20)
           .lineTo(190, startY + 20)
           .strokeColor(successColor)
           .lineWidth(2)
           .stroke();

        let currentY = startY + 35;
        
        // Issues found
        if (diagnosticReport.issues && diagnosticReport.issues.length > 0) {
            doc.fontSize(12)
               .fillColor(secondaryColor)
               .text('Issues Identified:', 40, currentY);
               
            currentY += 20;
            
            diagnosticReport.issues.forEach((issue, index) => {
                doc.fontSize(11)
                   .fillColor(primaryColor)
                   .text(`${index + 1}. ${issue}`, 60, currentY);
                currentY += 15;
            });
        }
        
        // Cost and time estimates
        if (diagnosticReport.estimatedCost || diagnosticReport.estimatedTime) {
            currentY += 10;
            
            // Create a box for estimates
            doc.rect(40, currentY, 515, 60)
               .fillAndStroke('#f8fafc', '#e2e8f0')
               .fillColor(primaryColor);
               
            currentY += 20;
            
            if (diagnosticReport.estimatedCost) {
                doc.fontSize(12)
                   .fillColor(secondaryColor)
                   .text('Estimated Repair Cost:', 60, currentY)
                   .fontSize(14)
                   .fillColor(successColor)
                   .text(`₹${diagnosticReport.estimatedCost}`, 200, currentY);
            }
            
            if (diagnosticReport.estimatedTime) {
                doc.fontSize(12)
                   .fillColor(secondaryColor)
                   .text('Estimated Completion Time:', 350, currentY)
                   .fontSize(12)
                   .fillColor(primaryColor)
                   .text(diagnosticReport.estimatedTime, 350, currentY + 15);
            }
        }
    }

    /**
     * Add estimated cost and items section
     */
    addEstimatedCost(doc, estimatedCostData, totalsData, primaryColor, secondaryColor, successColor) {
        let currentY = doc.y + 20;
        
        // Section title
        doc.fontSize(14)
           .fillColor(primaryColor)
           .text('Estimated Cost:', 40, currentY);
           
        currentY += 25;
        
        // Items table header
        const tableStartX = 40;
        const colWidths = {
            srNo: 40,
            issue: 180,
            description: 120,
            price: 80,
            total: 80
        };
        
        // Table header background
        doc.rect(tableStartX, currentY, 500, 25)
           .fillAndStroke('#f8f9fa', '#dee2e6');
           
        // Table headers
        doc.fontSize(12)
           .fillColor(primaryColor)
           .text('SR.No.', tableStartX + 5, currentY + 8)
           .text('Reported Issue', tableStartX + colWidths.srNo + 5, currentY + 8)
           .text('Remark', tableStartX + colWidths.srNo + colWidths.issue + 5, currentY + 8)
           .text('Price', tableStartX + colWidths.srNo + colWidths.issue + colWidths.description + 5, currentY + 8)
           .text('Total', tableStartX + colWidths.srNo + colWidths.issue + colWidths.description + colWidths.price + 5, currentY + 8);
           
        currentY += 25;
        
        // Items rows
        if (estimatedCostData && estimatedCostData.items && estimatedCostData.items.length > 0) {
            estimatedCostData.items.forEach((item, index) => {
                // Alternate row background
                if (index % 2 === 0) {
                    doc.rect(tableStartX, currentY, 500, 25)
                       .fillAndStroke('#ffffff', '#dee2e6');
                } else {
                    doc.rect(tableStartX, currentY, 500, 25)
                       .fillAndStroke('#f8f9fa', '#dee2e6');
                }
                
                // Row data
                doc.fontSize(11)
                   .fillColor('#333333')
                   .text((index + 1).toString(), tableStartX + 5, currentY + 8)
                   .text(item.issue || 'N/A', tableStartX + colWidths.srNo + 5, currentY + 8)
                   .text(item.description || '-', tableStartX + colWidths.srNo + colWidths.issue + 5, currentY + 8)
                   .text(`₹${(item.pricePerUnit || 0).toFixed(2)}`, tableStartX + colWidths.srNo + colWidths.issue + colWidths.description + 5, currentY + 8)
                   .text(`₹${(item.amount || 0).toFixed(2)}`, tableStartX + colWidths.srNo + colWidths.issue + colWidths.description + colWidths.price + 5, currentY + 8);
                   
                currentY += 25;
            });
        } else {
            // No items message
            doc.rect(tableStartX, currentY, 500, 25)
               .fillAndStroke('#ffffff', '#dee2e6');
               
            doc.fontSize(11)
               .fillColor('#666666')
               .text('No items specified', tableStartX + 200, currentY + 8);
               
            currentY += 25;
        }
        
        // Totals section
        currentY += 10;
        
        if (totalsData) {
            const totalsX = 350;
            
            // Sub Total
            if (totalsData.subTotal !== undefined) {
                doc.fontSize(12)
                   .fillColor(secondaryColor)
                   .text('Sub Total:', totalsX, currentY)
                   .fillColor(primaryColor)
                   .text(`₹${totalsData.subTotal.toFixed(2)}`, totalsX + 100, currentY);
                currentY += 20;
            }
            
            // Advance
            if (totalsData.advance !== undefined) {
                doc.fontSize(12)
                   .fillColor(secondaryColor)
                   .text('Advance:', totalsX, currentY)
                   .fillColor(primaryColor)
                   .text(`₹${totalsData.advance.toFixed(2)}`, totalsX + 100, currentY);
                currentY += 20;
            }
            
            // Total
            if (totalsData.grandTotal !== undefined) {
                doc.fontSize(14)
                   .fillColor(successColor)
                   .text('Total:', totalsX, currentY)
                   .text(`₹${totalsData.grandTotal.toFixed(2)}`, totalsX + 100, currentY);
                currentY += 25;
            }
        }
        
        // Update document Y position
        doc.y = currentY;
    }

    /**
     * Add service terms section
     */
    addServiceTerms(doc, primaryColor, secondaryColor) {
        const startY = 650;
        
        // Section title
        doc.fontSize(14)
           .fillColor(primaryColor)
           .text('Service Terms & Conditions', 40, startY);
           
        // Draw section line
        doc.moveTo(40, startY + 18)
           .lineTo(230, startY + 18)
           .strokeColor(secondaryColor)
           .lineWidth(1)
           .stroke();

        const termsY = startY + 30;
        
        const terms = [
            '• All repairs include a 6-month warranty on parts and labor',
            '• Customer approval required before proceeding with repairs',
            '• Devices not collected within 30 days may incur storage charges',
            '• We are not responsible for data loss during repair process',
            '• Payment is due upon completion of service'
        ];
        
        doc.fontSize(9)
           .fillColor(secondaryColor);
           
        terms.forEach((term, index) => {
            doc.text(term, 40, termsY + (index * 12));
        });
    }

    /**
     * Add footer with contact information
     */
    addFooter(doc, primaryColor, secondaryColor) {
        const footerY = 750;
        
        // Contact information
        doc.fontSize(10)
           .fillColor(primaryColor)
           .text('Contact Information', 40, footerY);
           
        doc.fontSize(9)
           .fillColor(secondaryColor)
           .text(`Phone: ${process.env.SUPPORT_PHONE || '+91-XXX-XXX-XXXX'}`, 40, footerY + 15)
           .text(`Address: ${process.env.PICKUP_ADDRESS || 'Sushant Computerized Mobile Repaire Center Service Center'}`, 40, footerY + 27);
           
        // Signature areas
        doc.fontSize(9)
           .fillColor(secondaryColor)
           .text('Customer Signature: _____________________', 300, footerY + 15)
           .text('Date: ______________', 300, footerY + 35)
           .text('Technician Signature: ____________________', 300, footerY + 55)
           .text('Date: ______________', 300, footerY + 75);
    }

    /**
     * Generate service order PDF and update sale order with PDF path
     */
    async generateAndSaveServiceOrderPDF(saleOrderId, diagnosticReport) {
        try {
            const SalesOrder = require('../models/SaleOrder');
            
            // Get sale order data (customer info is stored directly in SaleOrder)
            const saleOrder = await SalesOrder.findById(saleOrderId);
            if (!saleOrder) {
                throw new Error('Sale order not found');
            }

            // Generate PDF
            const pdfResult = await this.generateServiceOrderPDF(saleOrder, diagnosticReport);
            
            if (pdfResult.success) {
                // Update sale order with PDF path
                await SalesOrder.updateOne(
                    { _id: saleOrderId },
                    { 
                        $set: { 
                            serviceOrderPdfPath: pdfResult.filePath,
                            serviceOrderPdfUrl: pdfResult.publicPath
                        } 
                    }
                );

                console.log('✅ Service order PDF generated and saved:', pdfResult.filename);
                return pdfResult;
            } else {
                throw new Error(pdfResult.error);
            }

        } catch (error) {
            console.error('❌ Error generating and saving service order PDF:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }
}

module.exports = new ServiceOrderPDFService();
