const SellDevice = require('../models/SellDeviceModel');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../public/uploads/sell-devices');
    try {
      await fs.mkdir(uploadPath, { recursive: true });
      cb(null, uploadPath);
    } catch (error) {
      cb(error, null);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow images and PDFs
    const allowedTypes = /jpeg|jpg|png|gif|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only images (JPEG, PNG, GIF) and PDF files are allowed!'));
    }
  }
});

class SellDeviceController {
  // Create new sell device entry
  static async createSellDevice(req, res) {
    try {
      const {
        deviceData,
        sellerInfo
      } = req.body;

      // Handle file uploads
      const photos = [];
      const documents = [];

      if (req.files) {
        if (req.files.photos) {
          req.files.photos.forEach(file => {
            photos.push({
              filename: file.filename,
              originalName: file.originalname,
              path: file.path,
              size: file.size
            });
          });
        }

        if (req.files.documents) {
          req.files.documents.forEach(file => {
            documents.push({
              filename: file.filename,
              originalName: file.originalname,
              path: file.path,
              size: file.size
            });
          });
        }
      }

      const sellDevice = new SellDevice({
        ...JSON.parse(deviceData),
        sellerInfo: JSON.parse(sellerInfo),
        photos,
        documents,
        status: 'pending'
      });
      
      const result = await sellDevice.save();

      res.status(201).json({
        success: true,
        message: 'Sell device entry created successfully',
        data: result
      });

    } catch (error) {
      console.error('Error creating sell device entry:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  // Get all sell device entries
  static async getAllSellDevices(req, res) {
    try {
      const {
        status,
        brand,
        dateFrom,
        dateTo,
        page = 1,
        limit = 10
      } = req.query;

      // Build MongoDB query
      const query = {};
      if (status) query.status = status;
      if (brand) query.brand = brand;
      if (dateFrom || dateTo) {
        query.createdAt = {};
        if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
        if (dateTo) query.createdAt.$lte = new Date(dateTo);
      }

      // Execute query with pagination
      const totalItems = await SellDevice.countDocuments(query);
      const totalPages = Math.ceil(totalItems / parseInt(limit));
      
      const sellDevices = await SellDevice.find(query)
        .sort({ createdAt: -1 })
        .skip((parseInt(page) - 1) * parseInt(limit))
        .limit(parseInt(limit));

      res.json({
        success: true,
        data: {
          sellDevices: sellDevices,
          pagination: {
            currentPage: parseInt(page),
            totalPages,
            totalItems: totalItems,
            hasNext: parseInt(page) < totalPages,
            hasPrevious: parseInt(page) > 1
          }
        }
      });

    } catch (error) {
      console.error('Error fetching sell devices:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  // Get sell device by ID
  static async getSellDeviceById(req, res) {
    try {
      const { id } = req.params;
      const sellDevice = await SellDevice.getById(id);

      if (!sellDevice) {
        return res.status(404).json({
          success: false,
          message: 'Sell device entry not found'
        });
      }

      res.json({
        success: true,
        data: sellDevice
      });

    } catch (error) {
      console.error('Error fetching sell device:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  // Update sell device status
  static async updateSellDeviceStatus(req, res) {
    try {
      const { id } = req.params;
      const {
        status,
        adminNotes,
        quotedPrice,
        reviewedBy
      } = req.body;

      const sellDevice = await SellDevice.findById(id);
      if (!sellDevice) {
        return res.status(404).json({
          success: false,
          message: 'Sell device entry not found'
        });
      }

      const result = await sellDevice.updateStatus(status, adminNotes, quotedPrice, reviewedBy);

      res.json({
        success: true,
        message: 'Sell device status updated successfully',
        data: result
      });

    } catch (error) {
      console.error('Error updating sell device status:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  // Update sell device entry
  static async updateSellDevice(req, res) {
    try {
      const { id } = req.params;
      const updateData = req.body;

      // Remove undefined fields
      Object.keys(updateData).forEach(key => {
        if (updateData[key] === undefined) {
          delete updateData[key];
        }
      });

      const result = await SellDevice.findByIdAndUpdate(id, updateData, { new: true });

      res.json({
        success: true,
        message: 'Sell device entry updated successfully',
        data: result
      });

    } catch (error) {
      console.error('Error updating sell device:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  // Delete sell device entry
  static async deleteSellDevice(req, res) {
    try {
      const { id } = req.params;

      // Get the device data first to delete associated files
      const sellDevice = await SellDevice.findById(id);
      
      if (!sellDevice) {
        return res.status(404).json({
          success: false,
          message: 'Sell device entry not found'
        });
      }

      // Delete associated files
      const filesToDelete = [
        ...(sellDevice.photos || []),
        ...(sellDevice.documents || [])
      ];

      for (const file of filesToDelete) {
        try {
          if (file.path) {
            await fs.unlink(file.path);
          }
        } catch (fileError) {
          console.error('Error deleting file:', fileError);
        }
      }

      await SellDevice.findByIdAndDelete(id);

      res.json({
        success: true,
        message: 'Sell device entry deleted successfully'
      });

    } catch (error) {
      console.error('Error deleting sell device:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  // Get sell device statistics
  static async getSellDeviceStatistics(req, res) {
    try {
      const statistics = await SellDevice.getStatistics();

      res.json({
        success: true,
        data: statistics
      });

    } catch (error) {
      console.error('Error fetching sell device statistics:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  // Upload file endpoint
  static uploadFiles(req, res) {
    const uploadFields = upload.fields([
      { name: 'photos', maxCount: 10 },
      { name: 'documents', maxCount: 5 }
    ]);

    return uploadFields;
  }

  // Get file by filename
  static async getFile(req, res) {
    try {
      const { filename } = req.params;
      const filePath = path.join(__dirname, '../public/uploads/sell-devices', filename);

      // Check if file exists
      try {
        await fs.access(filePath);
        res.sendFile(filePath);
      } catch (error) {
        res.status(404).json({
          success: false,
          message: 'File not found'
        });
      }

    } catch (error) {
      console.error('Error serving file:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
}

module.exports = SellDeviceController;