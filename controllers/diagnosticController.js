const DiagnosticReport = require('../models/DiagnosticReport');
const SalesOrder = require('../models/SaleOrder'); // Ensure SalesOrder model is imported
const {
  sendNotificationToUser,
  sendNotificationToAdmin,
  sendNotificationToReceptionist,
  sendNotificationBasedOnStatus
} = require('../utils/notificationUtils');
const SaleOrderNotificationIntegration = require('../utils/SaleOrderNotificationIntegration'); // WhatsApp notifications
const ServiceOrderPDFService = require('../services/ServiceOrderPDFService'); // PDF generation


exports.createDiagnosticReport = async (req, res) => {
  try {
    const report = new DiagnosticReport(req.body);
    const {userId} = req.body; // Assuming userId is passed in the request body
    await report.save();

    const salesOrderId = req.body.ticketId; // Assuming salesOrderId is passed in the request body
    let ticketNumber = '';
    if (salesOrderId) {
      const saleOrder = await SalesOrder.findById(salesOrderId);
      ticketNumber = saleOrder ? saleOrder.ticketNumber : '';
      await SalesOrder.updateOne(
        { _id: salesOrderId },
        {
          $set: {
            status: 'preDiagnosed',
            department: 'Reception',
            diagnosticReportId: report._id,
          },
        }
      );
    }

    // Send notification to current user
    if (userId) {
      await sendNotificationToUser(
        userId,
        'Diagnostic Report Created',
        `Diagnostic report created for ticket ${ticketNumber || req.body.ticketId}.`,
        {
          type: 'ticket_updated',
          priority: 'normal',
          triggeredBy: {
            userId: userId,
            userName: req.user?.name || 'User',
            userRole: req.user?.role || 'user'
          },
          relatedData: {
            entityType: 'diagnostic_report',
            entityId: report._id,
            entityData: {
              ticketNumber: ticketNumber || req.body.ticketId,
              reportType: 'diagnostic'
            }
          },
          actionUrl: `/diagnostic-reports/${report._id}`
        }
      );
    }

    // // Send notification to all admin users
    // await sendNotificationToAdmin(
    //   'New Diagnostic Report',
    //   `Diagnostic report created for ticket ${ticketNumber || req.body.ticketId}.`
    // );

    // // Send notification to all receptionist users
    // await sendNotificationToReceptionist(
    //   'New Diagnostic Report',
    //   `Diagnostic report created for ticket ${ticketNumber || req.body.ticketId}.`
    // );

    // await sendNotificationBasedOnStatus('DIAGNOSTIC_REPORT_CREATED', {
    //   userId,
    //   ticketNumber: ticketNumber || req.body.ticketId,
    // });

    // 📱 Trigger WhatsApp notification to customer after diagnosis is completed
    // if (salesOrderId) {
    //   try {
    //     console.log('📤 Triggering WhatsApp diagnosis completed notification...');
        
    //     // Get the sale order data with populated device information
    //     const saleOrder = await SalesOrder.findById(salesOrderId)
    //       .populate('model', 'name')      // Populate device model
    //       .populate('deviceBrand', 'name'); // Populate device brand
        
    //     if (saleOrder) {
    //       // Extract customer info from saleOrder fields directly
    //       const customerName = saleOrder.customerName || 'Valued Customer';
    //       const customerPhone = saleOrder.phone;
          
    //       if (!customerPhone) {
    //         console.log('⚠️ No customer phone number found for WhatsApp notification');
    //       } else {
    //         // 📄 Generate service order PDF first
    //         console.log('📄 Generating service order PDF...');
    //         const pdfResult = await ServiceOrderPDFService.generateAndSaveServiceOrderPDF(salesOrderId, report);
            
    //         if (pdfResult.success) {
    //           console.log('✅ Service order PDF generated:', pdfResult.filename);
    //         } else {
    //           console.log('⚠️ PDF generation failed:', pdfResult.error);
    //         }

    //         // Prepare diagnosis data for WhatsApp notification
    //         console.log('🔧 Preparing diagnosis data from sale order...');
    //         console.log('📱 Device Brand:', saleOrder.deviceBrand?.name || 'Unknown Brand');
    //         console.log('📱 Device Model:', saleOrder.model?.name || 'Unknown Model');
    //         console.log('💰 Total Amount:', saleOrder.total);
    //         console.log('📝 Items:', saleOrder.items?.length || 0, 'items');
            
    //         // Extract device information properly
    //         const deviceBrand = saleOrder.deviceBrand?.name || 'Unknown Brand';
    //         const deviceModel = saleOrder.model?.name || 'Unknown Model';
    //         const fullDeviceInfo = `${deviceBrand} ${deviceModel}`;
            
    //         // Extract repair cost information
    //         const totalCost = saleOrder.total || 0;
    //         const formattedCost = totalCost > 0 ? `₹${totalCost.toFixed(2)}` : 'TBD';
            
    //         // Extract issues from items or diagnostic report
    //         const itemIssues = saleOrder.items?.map(item => item.issue).filter(Boolean) || [];
    //         const reportIssues = report.issues || report.issuesDetected || [];
    //         const allIssues = [...itemIssues, ...reportIssues].filter(Boolean);
    //         const issuesText = allIssues.length > 0 ? allIssues.join(', ') : 'Multiple issues detected';
            
    //         console.log('🔍 Final diagnosis data:');
    //         console.log('  - Device:', fullDeviceInfo);
    //         console.log('  - Cost:', formattedCost);
    //         console.log('  - Issues:', issuesText);
            
    //         const diagnosisData = {
    //           issuesFound: issuesText,
    //           repairCost: formattedCost,
    //           timeRequired: report.estimatedTime || saleOrder.estimatedCompletionTime || '2-3 business days',
    //           serviceOrderPdfPath: pdfResult.success ? pdfResult.filePath : null, // Use generated PDF path
    //         };

    //         // Trigger the WhatsApp notification with diagnosis message and PDF
    //         const whatsappResult = await SaleOrderNotificationIntegration.triggerDiagnosisCompletedNotification(
    //           {
    //             customerName: customerName,
    //             customerPhone: customerPhone,
    //             ticketNumber: saleOrder.ticketNumber,
    //             deviceModel: fullDeviceInfo, // Use properly formatted device info
    //             deviceType: deviceBrand,
    //             diagnosisReport: issuesText,
    //             estimatedCost: totalCost, // Pass numeric value
    //             total: totalCost, // Also pass as total for compatibility
    //             serviceOrderPdfPath: pdfResult.success ? pdfResult.filePath : null, // Include PDF if generated
    //           },
    //           diagnosisData
    //         );

    //         if (whatsappResult.success) {
    //           console.log('✅ WhatsApp diagnosis notification sent successfully');
    //         } else {
    //           console.log('⚠️ WhatsApp diagnosis notification failed:', whatsappResult.error || whatsappResult.reason);
    //         }
    //       }
    //     } else {
    //       console.log('⚠️ Sale order not found for WhatsApp notification');
    //     }
    //   } catch (whatsappError) {
    //     console.error('❌ Error sending WhatsApp diagnosis notification:', whatsappError);
    //     // Don't fail the entire operation if WhatsApp fails
    //   }
    // }

    res.status(201).json({ success: true, message: 'Diagnostic report saved', data: report });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to save diagnostic report', error: error.message });
  }
};

exports.getDiagnosticReports = async (req, res) => {
  try {
    // Extract pagination parameters from query string
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    
    // Calculate skip value for pagination
    const skip = (page - 1) * limit;
    
    // Get total count for pagination metadata (optional but useful)
    const totalCount = await DiagnosticReport.countDocuments({ isDeleted: false });
    
    // Fetch paginated results
    const reports = await DiagnosticReport.find({ isDeleted: false })
      .populate('ticketId', 'ticketNumber')
      .sort({ createdAt: -1 }) // Sort by newest first (optional)
      .skip(skip)
      .limit(limit);
    
    // Calculate pagination metadata
    const totalPages = Math.ceil(totalCount / limit);
    const hasMore = page < totalPages;
    
    res.status(200).json({ 
      success: true, 
      data: reports,
      pagination: {
        currentPage: page,
        totalPages,
        totalCount,
        hasMore,
        itemsPerPage: limit,
        itemsInCurrentPage: reports.length
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.updateDiagnosticReport = async (req, res) => {
  try {
    const report = await DiagnosticReport.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      req.body,
      { new: true }
    );
    if (!report) return res.status(404).json({ success: false, message: 'Diagnostic report not found' });

    // Get ticket number if possible
    let ticketNumber = '';
    if (req.params.id) {
      const saleOrder = await SalesOrder.findById(req.params.id);
      ticketNumber = saleOrder ? saleOrder.ticketNumber : '';
    }

    // Send notification to current user
    if (req.user?._id) {
      await sendNotificationToUser(
        req.user._id,
        'Diagnostic Report Updated',
        `Diagnostic report updated for ticket ${ticketNumber || report.ticketId}.`,
        {
          type: 'ticket_updated',
          priority: 'normal',
          triggeredBy: {
            userId: req.user._id,
            userName: req.user.name,
            userRole: req.user.role
          },
          relatedData: {
            entityType: 'diagnostic_report',
            entityId: report._id,
            entityData: {
              ticketNumber: ticketNumber || report.ticketId,
              reportType: 'diagnostic_update'
            }
          },
          actionUrl: `/diagnostic-reports/${report._id}`
        }
      );
    }

    // Send notification to all admin users
    await sendNotificationToAdmin(
      'Diagnostic Report Updated',
      `Diagnostic report updated for ticket ${ticketNumber || report.ticketId}.`,
      {
        type: 'ticket_updated',
        priority: 'normal',
        triggeredBy: {
          userId: req.user?._id,
          userName: req.user?.name || 'System',
          userRole: req.user?.role || 'system'
        },
        relatedData: {
          entityType: 'diagnostic_report',
          entityId: report._id,
          entityData: {
            ticketNumber: ticketNumber || report.ticketId,
            reportType: 'diagnostic_update'
          }
        },
        requiresAction: false,
        actionUrl: `/diagnostic-reports/${report._id}`
      }
    );

    // Send notification to all receptionist users
    await sendNotificationToReceptionist(
      'Diagnostic Report Updated',
      `Diagnostic report updated for ticket ${ticketNumber || report.ticketId}.`,
      {
        type: 'ticket_updated',
        priority: 'normal',
        triggeredBy: {
          userId: req.user?._id,
          userName: req.user?.name || 'System',
          userRole: req.user?.role || 'system'
        },
        relatedData: {
          entityType: 'diagnostic_report',
          entityId: report._id,
          entityData: {
            ticketNumber: ticketNumber || report.ticketId,
            reportType: 'diagnostic_update'
          }
        },
        requiresAction: false,
        actionUrl: `/diagnostic-reports/${report._id}`
      }
    );

    res.status(200).json({ success: true, message: 'Diagnostic report updated', data: report });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update diagnostic report', error: error.message });
  }
};

exports.deleteDiagnosticReport = async (req, res) => {
  try {
    const report = await DiagnosticReport.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      { isDeleted: true },
      { new: true }
    );
    if (!report) return res.status(404).json({ success: false, message: 'Diagnostic report not found' });
    res.status(200).json({ success: true, message: 'Diagnostic report soft deleted', data: report });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete diagnostic report', error: error.message });
  }
};

exports.getDiagnosticReportById = async (req, res) => {
  try {
    const report = await DiagnosticReport.findById(req.params.id);
    if (!report || report.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Diagnostic report not found',
      });
    }
    res.status(200).json({
      success: true,
      message: 'Diagnostic report retrieved successfully',
      data: report,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve diagnostic report',
      error: error.message,
    });
  }
};
