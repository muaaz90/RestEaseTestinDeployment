// server.js
const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const path = require('path');
const cors = require('cors');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// MongoDB Connection
const MONGODB_URI = 'mongodb://localhost:27017/Rentdb0';

mongoose.connect(MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
.then(() => console.log('Connected to MongoDB'))
.catch(err => console.error('MongoDB connection error:', err));

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
const propertiesDir = path.join(uploadsDir, 'properties');

if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
}
if (!fs.existsSync(propertiesDir)) {
    fs.mkdirSync(propertiesDir);
}

// Multer configuration for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, propertiesDir);
    },
    filename: function (req, file, cb) {
        // Generate unique filename: timestamp-randomnumber-originalname
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

// File filter for images only
const fileFilter = (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
        cb(null, true);
    } else {
        cb(new Error('Only image files are allowed!'), false);
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    }
});

// Property Schema
const propertySchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    type: {
        type: String,
        required: true,
        enum: ['apartment', 'house', 'villa', 'pg', 'commercial', 'office']
    },
    bedrooms: {
        type: Number,
        required: true
    },
    bathrooms: {
        type: Number,
        required: true
    },
    area: {
        type: Number,
        required: true
    },
    location: {
        type: String,
        required: true
    },
    price: {
        type: Number,
        required: true
    },
    address: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    owner: {
        type: String,
        required: true
    },
    contact: {
        type: String,
        required: true
    },
    amenities: [String],
    available: {
        type: Boolean,
        default: true
    },
    ownerId: {
        type: String,
        required: true
    },
    ownerEmail: {
        type: String,
        required: true
    },
    // Image fields
    mainImage: {
        type: String, // Store file path
        required: true
    },
    additionalImages: [String], // Array of file paths
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

const Property = mongoose.model('Property', propertySchema);

// Utility function to handle file deletion
const deleteFile = (filePath) => {
    const fullPath = path.join(__dirname, filePath);
    if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
    }
};

// API Routes

// Get all properties
app.get('/api/properties', async (req, res) => {
    try {
        const properties = await Property.find().sort({ createdAt: -1 });
        res.json({
            success: true,
            data: properties
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching properties',
            error: error.message
        });
    }
});

// Get property by ID
app.get('/api/properties/:id', async (req, res) => {
    try {
        const property = await Property.findById(req.params.id);
        if (!property) {
            return res.status(404).json({
                success: false,
                message: 'Property not found'
            });
        }
        res.json({
            success: true,
            data: property
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching property',
            error: error.message
        });
    }
});

// Get properties by owner
app.get('/api/properties/owner/:ownerId', async (req, res) => {
    try {
        const properties = await Property.find({ ownerId: req.params.ownerId }).sort({ createdAt: -1 });
        res.json({
            success: true,
            data: properties
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching properties',
            error: error.message
        });
    }
});

// Create new property with file upload
app.post('/api/properties', upload.fields([
    { name: 'mainImage', maxCount: 1 },
    { name: 'additionalImages', maxCount: 4 }
]), async (req, res) => {
    try {
        // Check if files were uploaded
        if (!req.files || !req.files.mainImage) {
            return res.status(400).json({
                success: false,
                message: 'Main image is required'
            });
        }

        // Extract form data
        const {
            title, type, bedrooms, bathrooms, area,
            location, price, address, description,
            owner, contact, amenities, available,
            ownerId, ownerEmail
        } = req.body;

        // Validate required fields
        if (!title || !type || !location || !price) {
            // Delete uploaded files if validation fails
            if (req.files.mainImage) {
                deleteFile(req.files.mainImage[0].path);
            }
            if (req.files.additionalImages) {
                req.files.additionalImages.forEach(file => {
                    deleteFile(file.path);
                });
            }
            return res.status(400).json({
                success: false,
                message: 'Missing required fields'
            });
        }

        // Parse amenities from JSON string
        let amenitiesArray = [];
        try {
            amenitiesArray = amenities ? JSON.parse(amenities) : [];
        } catch (e) {
            amenitiesArray = [];
        }

        // Create property object
        const propertyData = {
            title,
            type,
            bedrooms: parseInt(bedrooms),
            bathrooms: parseInt(bathrooms),
            area: parseInt(area),
            location,
            price: parseInt(price),
            address,
            description,
            owner,
            contact,
            amenities: amenitiesArray,
            available: available === 'true',
            ownerId,
            ownerEmail,
            mainImage: `/uploads/properties/${path.basename(req.files.mainImage[0].path)}`,
            additionalImages: []
        };

        // Handle additional images
        if (req.files.additionalImages) {
            propertyData.additionalImages = req.files.additionalImages.map(file => 
                `/uploads/properties/${path.basename(file.path)}`
            );
        }

        // Save to database
        const property = new Property(propertyData);
        await property.save();

        res.status(201).json({
            success: true,
            message: 'Property created successfully',
            data: property
        });

    } catch (error) {
        // Delete uploaded files if error occurs
        if (req.files) {
            if (req.files.mainImage) {
                deleteFile(req.files.mainImage[0].path);
            }
            if (req.files.additionalImages) {
                req.files.additionalImages.forEach(file => {
                    deleteFile(file.path);
                });
            }
        }

        res.status(500).json({
            success: false,
            message: 'Error creating property',
            error: error.message
        });
    }
});

// Update property with file upload
app.put('/api/properties/:id', upload.fields([
    { name: 'mainImage', maxCount: 1 },
    { name: 'additionalImages', maxCount: 4 }
]), async (req, res) => {
    try {
        const propertyId = req.params.id;
        
        // Find existing property
        const existingProperty = await Property.findById(propertyId);
        if (!existingProperty) {
            return res.status(404).json({
                success: false,
                message: 'Property not found'
            });
        }

        // Extract form data
        const {
            title, type, bedrooms, bathrooms, area,
            location, price, address, description,
            owner, contact, amenities, available,
            ownerId, ownerEmail
        } = req.body;

        // Prepare update data
        const updateData = {
            title,
            type,
            bedrooms: parseInt(bedrooms),
            bathrooms: parseInt(bathrooms),
            area: parseInt(area),
            location,
            price: parseInt(price),
            address,
            description,
            owner,
            contact,
            available: available === 'true',
            updatedAt: new Date()
        };

        // Parse amenities
        if (amenities) {
            try {
                updateData.amenities = JSON.parse(amenities);
            } catch (e) {
                updateData.amenities = existingProperty.amenities;
            }
        }

        // Handle main image update
        if (req.files && req.files.mainImage) {
            // Delete old main image
            if (existingProperty.mainImage) {
                deleteFile(existingProperty.mainImage);
            }
            updateData.mainImage = `/uploads/properties/${path.basename(req.files.mainImage[0].path)}`;
        }

        // Handle additional images update
        if (req.files && req.files.additionalImages) {
            // Delete old additional images
            if (existingProperty.additionalImages && existingProperty.additionalImages.length > 0) {
                existingProperty.additionalImages.forEach(imagePath => {
                    deleteFile(imagePath);
                });
            }
            updateData.additionalImages = req.files.additionalImages.map(file => 
                `/uploads/properties/${path.basename(file.path)}`
            );
        }

        // Update property
        const updatedProperty = await Property.findByIdAndUpdate(
            propertyId,
            updateData,
            { new: true, runValidators: true }
        );

        res.json({
            success: true,
            message: 'Property updated successfully',
            data: updatedProperty
        });

    } catch (error) {
        // Delete uploaded files if error occurs
        if (req.files) {
            if (req.files.mainImage) {
                deleteFile(req.files.mainImage[0].path);
            }
            if (req.files.additionalImages) {
                req.files.additionalImages.forEach(file => {
                    deleteFile(file.path);
                });
            }
        }

        res.status(500).json({
            success: false,
            message: 'Error updating property',
            error: error.message
        });
    }
});

// Delete property
app.delete('/api/properties/:id', async (req, res) => {
    try {
        const property = await Property.findById(req.params.id);
        
        if (!property) {
            return res.status(404).json({
                success: false,
                message: 'Property not found'
            });
        }

        // Delete associated images
        if (property.mainImage) {
            deleteFile(property.mainImage);
        }
        if (property.additionalImages && property.additionalImages.length > 0) {
            property.additionalImages.forEach(imagePath => {
                deleteFile(imagePath);
            });
        }

        // Delete from database
        await Property.findByIdAndDelete(req.params.id);

        res.json({
            success: true,
            message: 'Property deleted successfully'
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error deleting property',
            error: error.message
        });
    }
});

// Error handling middleware for multer
app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                success: false,
                message: 'File too large. Maximum size is 5MB.'
            });
        }
    }
    
    res.status(500).json({
        success: false,
        message: error.message
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});