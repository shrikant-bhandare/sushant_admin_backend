const DeviceInventory = require('../models/DeviceInventoryModel');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;

// Configure multer for device image uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../public/uploads/devices');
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
    // Allow only images
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files (JPEG, PNG, GIF, WEBP) are allowed!'));
    }
  }
});

class DeviceInventoryController {
  // Create new device for sale/exchange
  static async createDevice(req, res) {
    try {
      const {
        brand,
        model,
        variant,
        storage,
        color,
        condition,
        category,
        price,
        originalPrice,
        description,
        specifications,
        features,
        warrantyMonths,
        accessories,
        featured,
        tags
      } = req.body;

      // Handle image uploads
      const images = [];
      if (req.files && req.files.images) {
        req.files.images.forEach(file => {
          images.push({
            filename: file.filename,
            originalName: file.originalname,
            path: file.path,
            size: file.size,
            url: `/api/device-inventory/images/${file.filename}`
          });
        });
      }

      const deviceData = {
        brand,
        model,
        variant: variant || '',
        storage,
        color: color || '',
        condition,
        category,
        price: parseFloat(price),
        originalPrice: originalPrice ? parseFloat(originalPrice) : null,
        description: description || '',
        specifications: specifications ? JSON.parse(specifications) : {},
        features: features ? JSON.parse(features) : [],
        warrantyMonths: warrantyMonths ? parseInt(warrantyMonths) : 0,
        accessories: accessories ? JSON.parse(accessories) : [],
        images,
        featured: featured === 'true',
        tags: tags ? JSON.parse(tags) : [],
        status: 'active',
        views: 0,
        addedBy: req.user ? req.user.id : 'system'
      };

      const device = new DeviceInventory(deviceData);
      const result = await device.save();

      res.status(201).json({
        success: true,
        message: 'Device added to inventory successfully',
        data: result
      });

    } catch (error) {
      console.error('Error creating device:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  // Get all devices with filtering
  static async getAllDevices(req, res) {
    try {
      const {
        category,
        brand,
        status,
        condition,
        priceMin,
        priceMax,
        dateFrom,
        dateTo,
        page = 1,
        limit = 20,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = req.query;

      // Build MongoDB query
      const query = {};
      if (category && category !== 'all') query.category = category;
      if (brand && brand !== 'all') query.brand = brand;
      if (status && status !== 'all') query.status = status;
      if (condition && condition !== 'all') query.condition = condition;
      if (priceMin || priceMax) {
        query.price = {};
        if (priceMin) query.price.$gte = parseFloat(priceMin);
        if (priceMax) query.price.$lte = parseFloat(priceMax);
      }
      if (dateFrom || dateTo) {
        query.createdAt = {};
        if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
        if (dateTo) query.createdAt.$lte = new Date(dateTo);
      }

      // Execute query with pagination
      const totalItems = await DeviceInventory.countDocuments(query);
      const totalPages = Math.ceil(totalItems / parseInt(limit));
      
      const devices = await DeviceInventory.find(query)
        .sort({ [sortBy]: sortOrder === 'desc' ? -1 : 1 })
        .skip((parseInt(page) - 1) * parseInt(limit))
        .limit(parseInt(limit));

      res.json({
        success: true,
        data: {
          devices: devices,
          pagination: {
            currentPage: parseInt(page),
            totalPages,
            totalItems: totalItems,
            hasNext: parseInt(page) < totalPages,
            hasPrevious: parseInt(page) > 1,
            limit: parseInt(limit)
          }
        }
      });

    } catch (error) {
      console.error('Error fetching devices:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  // Get device by ID
  static async getDeviceById(req, res) {
    try {
      const { id } = req.params;
      const device = await DeviceInventory.findById(id);

      if (!device) {
        return res.status(404).json({
          success: false,
          message: 'Device not found'
        });
      }

      // Increment view count
      await device.incrementViews();

      res.json({
        success: true,
        data: device
      });

    } catch (error) {
      console.error('Error fetching device:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  // Update device
  static async updateDevice(req, res) {
    try {
      const { id } = req.params;
      let updateData = { ...req.body };

      // Get existing device
      const existingDevice = await DeviceInventory.findById(id);
      if (!existingDevice) {
        return res.status(404).json({
          success: false,
          message: 'Device not found'
        });
      }

      // Parse existing images and images to remove
      let existingImages = existingDevice.images || [];
      let imagesToRemove = [];
      
      if (updateData.existingImages && typeof updateData.existingImages === 'string') {
        try {
          const parsedExistingImages = JSON.parse(updateData.existingImages);
          // Keep only existing images that weren't removed
          existingImages = existingDevice.images?.filter(img => {
            const imgUrl = img.url || img;
            return parsedExistingImages.includes(imgUrl);
          }) || [];
        } catch (e) {
          console.error('Error parsing existingImages:', e);
        }
        delete updateData.existingImages;
      }

      if (updateData.imagesToRemove && typeof updateData.imagesToRemove === 'string') {
        try {
          imagesToRemove = JSON.parse(updateData.imagesToRemove);
          // Remove marked images from existing images
          existingImages = existingImages.filter(img => {
            const imgUrl = img.url || img;
            return !imagesToRemove.includes(imgUrl);
          });
          
          // Delete the physical files for removed images
          for (const imageUrl of imagesToRemove) {
            const imageToDelete = existingDevice.images?.find(img => (img.url || img) === imageUrl);
            if (imageToDelete && imageToDelete.path) {
              try {
                await fs.unlink(imageToDelete.path);
              } catch (fileError) {
                console.error('Error deleting removed image file:', fileError);
              }
            }
          }
        } catch (e) {
          console.error('Error parsing imagesToRemove:', e);
        }
        delete updateData.imagesToRemove;
      }

      // Handle new image uploads
      if (req.files && req.files.images) {
        const newImages = [];
        req.files.images.forEach(file => {
          newImages.push({
            filename: file.filename,
            originalName: file.originalname,
            path: file.path,
            size: file.size,
            url: `/api/device-inventory/images/${file.filename}`
          });
        });

        updateData.images = [...existingImages, ...newImages];
      } else {
        // No new images uploaded, just keep the filtered existing images
        updateData.images = existingImages;
      }

      // Parse JSON fields if they exist
      if (updateData.specifications && typeof updateData.specifications === 'string') {
        updateData.specifications = JSON.parse(updateData.specifications);
      }
      if (updateData.features && typeof updateData.features === 'string') {
        updateData.features = JSON.parse(updateData.features);
      }
      if (updateData.accessories && typeof updateData.accessories === 'string') {
        updateData.accessories = JSON.parse(updateData.accessories);
      }
      if (updateData.tags && typeof updateData.tags === 'string') {
        updateData.tags = JSON.parse(updateData.tags);
      }

      // Convert boolean strings
      if (updateData.featured) {
        updateData.featured = updateData.featured === 'true';
      }

      // Convert numeric fields
      if (updateData.price) updateData.price = parseFloat(updateData.price);
      if (updateData.originalPrice) updateData.originalPrice = parseFloat(updateData.originalPrice);
      if (updateData.warrantyMonths) updateData.warrantyMonths = parseInt(updateData.warrantyMonths);

      const result = await DeviceInventory.findByIdAndUpdate(id, updateData, { new: true });

      res.json({
        success: true,
        message: 'Device updated successfully',
        data: result
      });

    } catch (error) {
      console.error('Error updating device:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  // Delete device
  static async deleteDevice(req, res) {
    try {
      const { id } = req.params;

      // Get the device data first to delete associated files
      const device = await DeviceInventory.findById(id);
      
      if (!device) {
        return res.status(404).json({
          success: false,
          message: 'Device not found'
        });
      }

      // Delete associated image files
      if (device.images && device.images.length > 0) {
        for (const image of device.images) {
          try {
            if (image.path) {
              await fs.unlink(image.path);
            }
          } catch (fileError) {
            console.error('Error deleting image file:', fileError);
          }
        }
      }

      await DeviceInventory.findByIdAndDelete(id);

      res.json({
        success: true,
        message: 'Device deleted successfully'
      });

    } catch (error) {
      console.error('Error deleting device:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  // Update device status
  static async updateDeviceStatus(req, res) {
    try {
      const { id } = req.params;
      const { status, notes } = req.body;

      const result = await DeviceInventory.findByIdAndUpdate(
        id, 
        { status, notes }, 
        { new: true }
      );

      res.json({
        success: true,
        message: 'Device status updated successfully',
        data: result
      });

    } catch (error) {
      console.error('Error updating device status:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  // Get featured devices
  static async getFeaturedDevices(req, res) {
    try {
      const { limit = 8 } = req.query;
      const devices = await DeviceInventory.getFeatured(parseInt(limit));

      res.json({
        success: true,
        data: devices
      });

    } catch (error) {
      console.error('Error fetching featured devices:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  // Get devices by category
  static async getDevicesByCategory(req, res) {
    try {
      const { category } = req.params;
      const { limit = 20 } = req.query;
      
      const devices = await DeviceInventory.getByCategory(category, parseInt(limit));

      res.json({
        success: true,
        data: devices
      });

    } catch (error) {
      console.error('Error fetching devices by category:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  // Search devices
  static async searchDevices(req, res) {
    try {
      const { q, category } = req.query;
      
      if (!q) {
        return res.status(400).json({
          success: false,
          message: 'Search query is required'
        });
      }

      const devices = await DeviceInventory.search(q, category);

      res.json({
        success: true,
        data: devices
      });

    } catch (error) {
      console.error('Error searching devices:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  // Get device statistics
  static async getDeviceStatistics(req, res) {
    try {
      const statistics = await DeviceInventory.getStatistics();

      res.json({
        success: true,
        data: statistics
      });

    } catch (error) {
      console.error('Error fetching device statistics:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  // Get recommended devices
  static async getRecommendedDevices(req, res) {
    try {
      const { id } = req.params;
      const { limit = 4 } = req.query;
      
      const devices = await DeviceInventory.getRecommended(id, parseInt(limit));

      res.json({
        success: true,
        data: devices
      });

    } catch (error) {
      console.error('Error fetching recommended devices:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  // Upload file middleware
  static uploadImages() {
    return upload.fields([
      { name: 'images', maxCount: 10 }
    ]);
  }

  // Serve device images
  static async serveImage(req, res) {
    try {
      const { filename } = req.params;
      const imagePath = path.join(__dirname, '../public/uploads/devices', filename);

      // Check if file exists
      try {
        await fs.access(imagePath);
        res.sendFile(imagePath);
      } catch (error) {
        res.status(404).json({
          success: false,
          message: 'Image not found'
        });
      }

    } catch (error) {
      console.error('Error serving image:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  // Remove specific image from device
  static async removeDeviceImage(req, res) {
    try {
      const { id, imageIndex } = req.params;

      const device = await DeviceInventory.findById(id);
      if (!device) {
        return res.status(404).json({
          success: false,
          message: 'Device not found'
        });
      }

      const imageIndexNum = parseInt(imageIndex);
      if (imageIndexNum < 0 || imageIndexNum >= device.images.length) {
        return res.status(400).json({
          success: false,
          message: 'Invalid image index'
        });
      }

      // Delete the file
      const imageToDelete = device.images[imageIndexNum];
      if (imageToDelete.path) {
        try {
          await fs.unlink(imageToDelete.path);
        } catch (fileError) {
          console.error('Error deleting image file:', fileError);
        }
      }

      // Remove from array
      const updatedImages = device.images.filter((_, index) => index !== imageIndexNum);
      
      const result = await DeviceInventory.findByIdAndUpdate(
        id, 
        { images: updatedImages }, 
        { new: true }
      );

      res.json({
        success: true,
        message: 'Image removed successfully',
        data: result
      });

    } catch (error) {
      console.error('Error removing device image:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  // Quick update device price
  static async updateDevicePrice(req, res) {
    try {
      const { id } = req.params;
      const { price, originalPrice } = req.body;

      if (!price || price <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Valid price is required'
        });
      }

      const device = await DeviceInventory.findById(id);
      if (!device) {
        return res.status(404).json({
          success: false,
          message: 'Device not found'
        });
      }

      const updateData = {
        price: Number(price)
      };

      // Only update originalPrice if provided
      if (originalPrice !== undefined && originalPrice !== null) {
        updateData.originalPrice = originalPrice ? Number(originalPrice) : null;
      }

      const result = await DeviceInventory.findByIdAndUpdate(
        id,
        updateData,
        { new: true }
      );

      res.json({
        success: true,
        message: 'Price updated successfully',
        data: result
      });

    } catch (error) {
      console.error('Error updating device price:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }
}

module.exports = DeviceInventoryController;