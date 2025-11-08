const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const path = require('path');
const multer = require('multer');
const fs = require('fs');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));

// MongoDB Connection
const MONGODB_URI = 'mongodb://127.0.0.1:27017/Rentdb0';

mongoose.connect(MONGODB_URI)
.then(() => console.log('✅ Connected to MongoDB - Rentdb0'))
.catch(err => console.error('❌ MongoDB connection error:', err));

// ========== TENANT SCHEMA & MODEL ==========
const tenantSchema = new mongoose.Schema({
    // Personal Information
    firstName: {
        type: String,
        required: true,
        trim: true
    },
    lastName: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    phone: {
        type: String,
        required: true,
        trim: true
    },
    
    // Authentication
    password: {
        type: String,
        required: true,
        minlength: 8
    },
    
    // User Type & Status
    userType: {
        type: String,
        default: 'tenant'
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    status: {
        type: String,
        enum: ['active', 'inactive', 'suspended'],
        default: 'active'
    },
    
    // Timestamps
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    },
    
    // Additional Profile Information
    dateOfBirth: Date,
    gender: {
        type: String,
        enum: ['male', 'female', 'other', 'prefer-not-to-say']
    },
    occupation: String,
    
    // Address Information
    address: {
        street: String,
        city: String,
        state: String,
        zipCode: String,
        country: {
            type: String,
            default: 'India'
        }
    },
    
    // Preferences
    preferences: {
        budgetRange: {
            min: Number,
            max: Number
        },
        preferredLocations: [String],
        propertyType: {
            type: String,
            enum: ['apartment', 'house', 'studio', 'condo', 'any']
        }
    },
    
    // System Information
    registrationIP: String,
    lastLogin: Date,
    loginCount: {
        type: Number,
        default: 0
    }
});

// ========== BOOKING SCHEMA & MODEL ==========
const bookingSchema = new mongoose.Schema({
    // Property Information
    propertyId: {
        type: String,
        required: true
    },
    propertyTitle: {
        type: String,
        required: true
    },
    propertyLocation: {
        type: String,
        required: true
    },
    propertyPrice: {
        type: String,
        required: true
    },
    
    // Tenant Information
    userId: {
        type: String,
        required: true
    },
    userEmail: {
        type: String,
        required: true
    },
    
    // Owner Information
    ownerId: {
        type: String,
        required: true
    },
    ownerEmail: {
        type: String,
        required: true
    },
    
    // Booking Details
    type: {
        type: String,
        enum: ['enquiry', 'visit', 'booking'],
        required: true
    },
    visitDate: Date,
    visitTime: String,
    message: String,
    
    // Status & Responses
    status: {
        type: String,
        enum: ['pending', 'confirmed', 'cancelled', 'completed'],
        default: 'pending'
    },
    ownerResponse: String,
    
    // Timestamps
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    },
    respondedAt: Date
});

// ========== LANDLORD SCHEMA & MODEL ==========
const landlordSchema = new mongoose.Schema({
    // Personal Information
    firstName: {
        type: String,
        required: true,
        trim: true
    },
    lastName: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    phone: {
        type: String,
        required: true,
        trim: true
    },
    
    // Business Information
    companyName: String,
    businessAddress: String,
    
    // Authentication
    password: {
        type: String,
        required: true,
        minlength: 8
    },
    
    // User Type & Status
    userType: {
        type: String,
        default: 'landlord'
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    status: {
        type: String,
        enum: ['active', 'inactive', 'suspended'],
        default: 'active'
    },
    
    // Timestamps
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    },
    
    // Additional Information
    dateOfBirth: Date,
    gender: {
        type: String,
        enum: ['male', 'female', 'other', 'prefer-not-to-say']
    },
    
    // Business Details
    businessDetails: {
        taxId: String,
        licenseNumber: String,
        yearsInBusiness: Number
    },
    
    // Contact Information
    emergencyContact: {
        name: String,
        phone: String,
        relationship: String
    },
    
    // System Information
    registrationIP: String,
    lastLogin: Date,
    loginCount: {
        type: Number,
        default: 0
    },
    
    // Landlord-specific fields
    totalProperties: {
        type: Number,
        default: 0
    },
    activeProperties: {
        type: Number,
        default: 0
    },
    totalBookings: {
        type: Number,
        default: 0
    }
});

// ========== PROPERTY SCHEMA & MODEL ==========
const propertySchema = new mongoose.Schema({
    // Basic Information
    title: {
        type: String,
        required: true,
        trim: true
    },
    type: {
        type: String,
        required: true,
        enum: ['apartment', 'house', 'villa', 'pg', 'commercial', 'office']
    },
    description: {
        type: String,
        required: true
    },
    
    // Location Information
    location: {
        type: String,
        required: true
    },
    address: {
        type: String,
        required: true
    },
    coordinates: {
        lat: Number,
        lng: Number
    },
    
    // Property Details
    bedrooms: {
        type: Number,
        required: true
    },
    bathrooms: {
        type: Number,
        required: true
    },
    area: {
        type: Number,  // Changed from String to Number for calculations
        required: true
    },
    price: {
        type: Number,
        required: true
    },
    priceDisplay: {
        type: String,
        required: true
    },
    
    // Media - UPDATED FOR FILE UPLOADS
    mainImage: {
        type: String,  // Store file path for main image
        required: true
    },
    additionalImages: [String],  // Array of file paths for additional images
    
    // Amenities
    amenities: [String],
    
    // Availability & Status
    available: {
        type: Boolean,
        default: true
    },
    status: {
        type: String,
        enum: ['active', 'inactive', 'under-maintenance'],
        default: 'active'
    },
    
    // Owner Information
    ownerId: {
        type: String,  // ✅ CHANGE TO STRING
        required: true
    },

    ownerName: {
        type: String,
        required: true
    },
    ownerEmail: {
        type: String,
        required: true
    },
    contact: {
        type: String,
        required: true
    },
    
    // Timestamps
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    },
    
    // Additional Details
    deposit: Number,
    maintenanceCharges: Number,
    preferredTenant: {
        type: String,
        enum: ['family', 'bachelors', 'students', 'any'],
        default: 'any'
    },
    furnishing: {
        type: String,
        enum: ['furnished', 'semi-furnished', 'unfurnished'],
        default: 'unfurnished'
    }
});

// ========== TEMPORARY FIX ENDPOINT ==========
app.get('/api/fix-property-ownerids', async (req, res) => {
    try {
        console.log('🔧 Fixing property ownerIds...');
        
        // Get all properties
        const properties = await Property.find();
        let fixedCount = 0;
        
        for (let property of properties) {
            // If ownerId is ObjectId, convert to string
            if (property.ownerId && property.ownerId.toString) {
                const oldOwnerId = property.ownerId;
                property.ownerId = property.ownerId.toString();
                await property.save();
                fixedCount++;
                console.log(`✅ Fixed property: ${property.title} - ${oldOwnerId} -> ${property.ownerId}`);
            }
        }
        
        res.json({
            success: true,
            message: `Fixed ${fixedCount} properties`,
            fixedCount
        });
        
    } catch (error) {
        console.error('❌ Error fixing properties:', error);
        res.status(500).json({
            success: false,
            message: 'Error fixing properties',
            error: error.message
        });
    }
});

// ========== ADMIN SCHEMA & MODEL ==========
const adminSchema = new mongoose.Schema({
    // Personal Information
    firstName: {
        type: String,
        required: true,
        trim: true
    },
    lastName: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    phone: {
        type: String,
        required: true,
        trim: true
    },
    
    // Authentication
    password: {
        type: String,
        required: true,
        minlength: 8
    },
    
    // Admin Role & Permissions
    userType: {
        type: String,
        default: 'admin'
    },
    role: {
        type: String,
        enum: ['super_admin', 'admin', 'moderator'],
        default: 'admin'
    },
    permissions: {
        manageUsers: { type: Boolean, default: true },
        manageProperties: { type: Boolean, default: true },
        manageBookings: { type: Boolean, default: true },
        viewReports: { type: Boolean, default: true },
        systemSettings: { type: Boolean, default: false }
    },
    
    // Status & Verification
    isVerified: {
        type: Boolean,
        default: true
    },
    status: {
        type: String,
        enum: ['active', 'inactive', 'suspended'],
        default: 'active'
    },
    
    // Timestamps
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    },
    
    // Additional Information
    department: String,
    employeeId: String,
    
    // System Information
    registrationIP: String,
    lastLogin: Date,
    loginCount: {
        type: Number,
        default: 0
    }
});

// Create Models
const Tenant = mongoose.model('Tenant', tenantSchema, 'tenant0');
const Booking = mongoose.model('Booking', bookingSchema, 'bookings0');
const Landlord = mongoose.model('Landlord', landlordSchema, 'landlord0');
const Property = mongoose.model('Property', propertySchema, 'properties0');
const Admin = mongoose.model('Admin', adminSchema, 'admin0');

// ========== HEALTH CHECK ==========
app.get('/api/health', (req, res) => {
    res.json({ 
        success: true, 
        message: 'Server is running!',
        database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
        collections: ['tenant0', 'landlord0', 'properties0']
    });
});

// ========== EMAIL VALIDATION ==========
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

// ========== TENANT ENDPOINTS ==========

// Tenant Registration
app.post('/api/tenant/register', async (req, res) => {
    try {
        console.log('📥 Tenant registration request:', req.body);

        const { 
            firstName, 
            lastName, 
            email, 
            phone, 
            password, 
            confirmPassword,
            dateOfBirth,
            gender,
            occupation,
            address,
            preferences
        } = req.body;

        // Validation
        if (!firstName || !lastName || !email || !phone || !password || !confirmPassword) {
            return res.status(400).json({ 
                success: false, 
                message: 'All required fields are missing' 
            });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({ 
                success: false, 
                message: 'Passwords do not match' 
            });
        }

        if (password.length < 8) {
            return res.status(400).json({ 
                success: false, 
                message: 'Password must be at least 8 characters long' 
            });
        }

        if (!validateEmail(email)) {
            return res.status(400).json({ 
                success: false, 
                message: 'Please enter a valid email address' 
            });
        }

        // Check if tenant already exists
        const existingTenant = await Tenant.findOne({ email });
        if (existingTenant) {
            return res.status(400).json({ 
                success: false, 
                message: 'Tenant with this email already exists' 
            });
        }

        // Hash password
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Get client IP address
        const registrationIP = req.ip || req.connection.remoteAddress;

        // Create new tenant
        const newTenant = new Tenant({
            firstName,
            lastName,
            email,
            phone,
            password: hashedPassword,
            dateOfBirth: dateOfBirth || null,
            gender: gender || null,
            occupation: occupation || null,
            address: address || {},
            preferences: preferences || {},
            registrationIP,
            createdAt: new Date(),
            updatedAt: new Date()
        });

        // Save to database
        await newTenant.save();
        
        console.log('✅ Tenant registered successfully:', {
            email: newTenant.email,
            name: `${newTenant.firstName} ${newTenant.lastName}`,
            timestamp: newTenant.createdAt
        });

        res.status(201).json({
            success: true,
            message: 'Tenant registered successfully!',
            data: {
                id: newTenant._id,
                firstName: newTenant.firstName,
                lastName: newTenant.lastName,
                email: newTenant.email,
                phone: newTenant.phone,
                userType: newTenant.userType,
                createdAt: newTenant.createdAt,
                isVerified: newTenant.isVerified
            }
        });

    } catch (error) {
        console.error('❌ Tenant registration error:', error);
        
        if (error.code === 11000) {
            return res.status(400).json({ 
                success: false, 
                message: 'Email already exists' 
            });
        }
        
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({ 
                success: false, 
                message: 'Validation failed',
                errors: errors 
            });
        }
        
        res.status(500).json({ 
            success: false, 
            message: 'Internal server error during registration',
            error: error.message 
        });
    }
});

// Tenant Login
app.post('/api/tenant/login', async (req, res) => {
    try {
        console.log('📥 Tenant login request:', req.body);

        const { email, password } = req.body;

        // Validation
        if (!email || !password) {
            return res.status(400).json({ 
                success: false, 
                message: 'Email and password are required' 
            });
        }

        // Find tenant by email
        const tenant = await Tenant.findOne({ email });
        if (!tenant) {
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid email or password' 
            });
        }

        // Check password
        const isPasswordValid = await bcrypt.compare(password, tenant.password);
        if (!isPasswordValid) {
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid email or password' 
            });
        }

        // Update last login and login count
        tenant.lastLogin = new Date();
        tenant.loginCount += 1;
        await tenant.save();

        console.log('✅ Tenant login successful for:', tenant.email);

        // Login successful
        res.json({
            success: true,
            message: 'Login successful!',
            data: {
                id: tenant._id,
                firstName: tenant.firstName,
                lastName: tenant.lastName,
                email: tenant.email,
                phone: tenant.phone,
                userType: tenant.userType,
                isVerified: tenant.isVerified,
                status: tenant.status,
                createdAt: tenant.createdAt,
                lastLogin: tenant.lastLogin,
                loginCount: tenant.loginCount
            }
        });

    } catch (error) {
        console.error('❌ Tenant login error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Internal server error during login',
            error: error.message 
        });
    }
});

// ========== BOOKING ENDPOINTS ==========

// Create Booking (Tenant submits request)
app.post('/api/bookings', async (req, res) => {
    try {
        console.log('📥 Create booking request:', req.body);

        const {
            propertyId,
            propertyTitle,
            propertyLocation,
            propertyPrice,
            userId,
            userEmail,
            ownerId,
            ownerEmail,
            type,
            visitDate,
            visitTime,
            message
        } = req.body;

        // Validation
        if (!propertyId || !propertyTitle || !userId || !userEmail || !ownerId || !ownerEmail || !type) {
            return res.status(400).json({
                success: false,
                message: 'Missing required booking information'
            });
        }

        // Create new booking
        const newBooking = new Booking({
            propertyId,
            propertyTitle,
            propertyLocation,
            propertyPrice,
            userId,
            userEmail,
            ownerId,
            ownerEmail,
            type,
            visitDate: visitDate || null,
            visitTime: visitTime || null,
            message: message || '',
            createdAt: new Date(),
            updatedAt: new Date()
        });

        // Save to database
        await newBooking.save();

        console.log('✅ Booking created successfully:', {
            property: newBooking.propertyTitle,
            tenant: newBooking.userEmail,
            type: newBooking.type,
            status: newBooking.status
        });

        res.status(201).json({
            success: true,
            message: 'Booking request submitted successfully!',
            data: newBooking
        });

    } catch (error) {
        console.error('❌ Create booking error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error while creating booking',
            error: error.message
        });
    }
});

// Get Bookings for Landlord
app.get('/api/bookings/landlord/:landlordId', async (req, res) => {
    try {
        const { landlordId } = req.params;

        const bookings = await Booking.find({ ownerId: landlordId })
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            data: bookings,
            count: bookings.length
        });

    } catch (error) {
        console.error('❌ Get landlord bookings error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching bookings',
            error: error.message
        });
    }
});

// Update Booking (Landlord responds)
app.patch('/api/bookings/:id', async (req, res) => {
    try {
        const bookingId = req.params.id;
        const { status, ownerResponse } = req.body;

        const updates = {
            status,
            ownerResponse: ownerResponse || '',
            respondedAt: new Date(),
            updatedAt: new Date()
        };

        const updatedBooking = await Booking.findByIdAndUpdate(
            bookingId,
            updates,
            { new: true, runValidators: true }
        );

        if (!updatedBooking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found'
            });
        }

        console.log('✅ Booking updated successfully:', {
            bookingId: updatedBooking._id,
            status: updatedBooking.status
        });

        res.json({
            success: true,
            message: 'Booking updated successfully!',
            data: updatedBooking
        });

    } catch (error) {
        console.error('❌ Update booking error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error while updating booking',
            error: error.message
        });
    }
});

// Get Bookings for Tenant
app.get('/api/bookings/tenant/:tenantId', async (req, res) => {
    try {
        const { tenantId } = req.params;

        const bookings = await Booking.find({ userId: tenantId })
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            data: bookings,
            count: bookings.length
        });

    } catch (error) {
        console.error('❌ Get tenant bookings error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching bookings',
            error: error.message
        });
    }
});

// Delete Booking
app.delete('/api/bookings/:id', async (req, res) => {
    try {
        console.log('🗑️ Delete booking request:', req.params.id);

        const bookingId = req.params.id;

        // Find and delete booking
        const deletedBooking = await Booking.findByIdAndDelete(bookingId);

        if (!deletedBooking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found'
            });
        }

        console.log('✅ Booking deleted successfully:', {
            bookingId: deletedBooking._id,
            property: deletedBooking.propertyTitle,
            user: deletedBooking.userEmail
        });

        res.json({
            success: true,
            message: 'Booking deleted successfully!'
        });

    } catch (error) {
        console.error('❌ Delete booking error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error while deleting booking',
            error: error.message
        });
    }
});


// Add this to server.js in the BOOKING ENDPOINTS section

//======= Get All Bookings (for debugging and landlord access)=======
app.get('/api/bookings', async (req, res) => {
    try {
        console.log('📥 Fetching all bookings from database...');
        
        const bookings = await Booking.find()
            .sort({ createdAt: -1 });

        console.log(`✅ Found ${bookings.length} bookings in database`);
        
        res.json({
            success: true,
            data: bookings,
            count: bookings.length,
            message: `Found ${bookings.length} bookings`
        });

    } catch (error) {
        console.error('❌ Get all bookings error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching bookings from database',
            error: error.message
        });
    }
});


// ========== WISHLIST SCHEMA & MODEL ==========
const wishlistSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true,
        ref: 'Tenant'
    },
    propertyId: {
        type: String,
        required: true,
        ref: 'Property'
    },
    addedAt: {
        type: Date,
        default: Date.now
    }
});

// Create compound index to ensure unique user-property pairs
wishlistSchema.index({ userId: 1, propertyId: 1 }, { unique: true });

const Wishlist = mongoose.model('Wishlist', wishlistSchema, 'wishlist0');


// ========== WISHLIST ENDPOINTS ==========

// Get user's wishlist
app.get('/api/wishlist/:userId', async (req, res) => {
    try {
        const { userId } = req.params;

        const wishlistItems = await Wishlist.find({ userId })
            .sort({ addedAt: -1 });

        // Get property details for each wishlist item
        const wishlistWithDetails = await Promise.all(
            wishlistItems.map(async (item) => {
                const property = await Property.findById(item.propertyId);
                return {
                    _id: item._id,
                    propertyId: item.propertyId,
                    addedAt: item.addedAt,
                    property: property
                };
            })
        );

        res.json({
            success: true,
            data: wishlistWithDetails,
            count: wishlistItems.length
        });

    } catch (error) {
        console.error('❌ Get wishlist error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching wishlist',
            error: error.message
        });
    }
});

// Add to wishlist
app.post('/api/wishlist', async (req, res) => {
    try {
        const { userId, propertyId } = req.body;

        if (!userId || !propertyId) {
            return res.status(400).json({
                success: false,
                message: 'User ID and Property ID are required'
            });
        }

        // Check if property exists
        const property = await Property.findById(propertyId);
        if (!property) {
            return res.status(404).json({
                success: false,
                message: 'Property not found'
            });
        }

        // Check if already in wishlist
        const existingItem = await Wishlist.findOne({ userId, propertyId });
        if (existingItem) {
            return res.status(400).json({
                success: false,
                message: 'Property already in wishlist'
            });
        }

        const newWishlistItem = new Wishlist({
            userId,
            propertyId,
            addedAt: new Date()
        });

        await newWishlistItem.save();

        console.log('✅ Added to wishlist:', { userId, propertyId });

        res.status(201).json({
            success: true,
            message: 'Added to wishlist successfully!',
            data: newWishlistItem
        });

    } catch (error) {
        console.error('❌ Add to wishlist error:', error);
        
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: 'Property already in wishlist'
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Error adding to wishlist',
            error: error.message
        });
    }
});

// Remove from wishlist
app.delete('/api/wishlist', async (req, res) => {
    try {
        const { userId, propertyId } = req.body;

        if (!userId || !propertyId) {
            return res.status(400).json({
                success: false,
                message: 'User ID and Property ID are required'
            });
        }

        const deletedItem = await Wishlist.findOneAndDelete({ userId, propertyId });

        if (!deletedItem) {
            return res.status(404).json({
                success: false,
                message: 'Item not found in wishlist'
            });
        }

        console.log('✅ Removed from wishlist:', { userId, propertyId });

        res.json({
            success: true,
            message: 'Removed from wishlist successfully!'
        });

    } catch (error) {
        console.error('❌ Remove from wishlist error:', error);
        res.status(500).json({
            success: false,
            message: 'Error removing from wishlist',
            error: error.message
        });
    }
});

// Check if property is in wishlist
app.get('/api/wishlist/:userId/check/:propertyId', async (req, res) => {
    try {
        const { userId, propertyId } = req.params;

        const wishlistItem = await Wishlist.findOne({ userId, propertyId });

        res.json({
            success: true,
            data: {
                isInWishlist: !!wishlistItem
            }
        });

    } catch (error) {
        console.error('❌ Check wishlist error:', error);
        res.status(500).json({
            success: false,
            message: 'Error checking wishlist',
            error: error.message
        });
    }
});

// Get wishlist count
app.get('/api/wishlist/:userId/count', async (req, res) => {
    try {
        const { userId } = req.params;

        const count = await Wishlist.countDocuments({ userId });

        res.json({
            success: true,
            data: { count }
        });

    } catch (error) {
        console.error('❌ Get wishlist count error:', error);
        res.status(500).json({
            success: false,
            message: 'Error getting wishlist count',
            error: error.message
        });
    }
});

// ========== LANDLORD ENDPOINTS ==========

// Landlord Registration
app.post('/api/landlord/register', async (req, res) => {
    try {
        console.log('📥 Landlord registration request:', req.body);

        const { 
            firstName, 
            lastName, 
            email, 
            phone, 
            password, 
            confirmPassword,
            companyName,
            businessAddress,
            dateOfBirth,
            gender
        } = req.body;

        // Validation
        if (!firstName || !lastName || !email || !phone || !password || !confirmPassword) {
            return res.status(400).json({ 
                success: false, 
                message: 'All required fields are missing' 
            });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({ 
                success: false, 
                message: 'Passwords do not match' 
            });
        }

        if (password.length < 8) {
            return res.status(400).json({ 
                success: false, 
                message: 'Password must be at least 8 characters long' 
            });
        }

        if (!validateEmail(email)) {
            return res.status(400).json({ 
                success: false, 
                message: 'Please enter a valid email address' 
            });
        }

        // Check if landlord already exists
        const existingLandlord = await Landlord.findOne({ email });
        if (existingLandlord) {
            return res.status(400).json({ 
                success: false, 
                message: 'Landlord with this email already exists' 
            });
        }

        // Hash password
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Get client IP address
        const registrationIP = req.ip || req.connection.remoteAddress;

        // Create new landlord
        const newLandlord = new Landlord({
            firstName,
            lastName,
            email,
            phone,
            password: hashedPassword,
            companyName: companyName || '',
            businessAddress: businessAddress || '',
            dateOfBirth: dateOfBirth || null,
            gender: gender || null,
            registrationIP,
            createdAt: new Date(),
            updatedAt: new Date()
        });

        // Save to database
        await newLandlord.save();
        
        console.log('✅ Landlord registered successfully:', {
            email: newLandlord.email,
            name: `${newLandlord.firstName} ${newLandlord.lastName}`,
            timestamp: newLandlord.createdAt
        });

        res.status(201).json({
            success: true,
            message: 'Landlord registered successfully!',
            data: {
                id: newLandlord._id,
                firstName: newLandlord.firstName,
                lastName: newLandlord.lastName,
                email: newLandlord.email,
                phone: newLandlord.phone,
                userType: newLandlord.userType,
                companyName: newLandlord.companyName,
                createdAt: newLandlord.createdAt,
                isVerified: newLandlord.isVerified
            }
        });

    } catch (error) {
        console.error('❌ Landlord registration error:', error);
        
        if (error.code === 11000) {
            return res.status(400).json({ 
                success: false, 
                message: 'Email already exists' 
            });
        }
        
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({ 
                success: false, 
                message: 'Validation failed',
                errors: errors 
            });
        }
        
        res.status(500).json({ 
            success: false, 
            message: 'Internal server error during registration',
            error: error.message 
        });
    }
});

// Landlord Login
app.post('/api/landlord/login', async (req, res) => {
    try {
        console.log('📥 Landlord login request:', req.body);

        const { email, password } = req.body;

        // Validation
        if (!email || !password) {
            return res.status(400).json({ 
                success: false, 
                message: 'Email and password are required' 
            });
        }

        // Find landlord by email
        const landlord = await Landlord.findOne({ email });
        if (!landlord) {
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid email or password' 
            });
        }

        // Check password
        const isPasswordValid = await bcrypt.compare(password, landlord.password);
        if (!isPasswordValid) {
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid email or password' 
            });
        }

        // Update last login and login count
        landlord.lastLogin = new Date();
        landlord.loginCount += 1;
        await landlord.save();

        console.log('✅ Landlord login successful for:', landlord.email);

        // Login successful
        res.json({
            success: true,
            message: 'Login successful!',
            data: {
                id: landlord._id,
                firstName: landlord.firstName,
                lastName: landlord.lastName,
                email: landlord.email,
                phone: landlord.phone,
                userType: landlord.userType,
                companyName: landlord.companyName,
                isVerified: landlord.isVerified,
                status: landlord.status,
                createdAt: landlord.createdAt,
                lastLogin: landlord.lastLogin,
                loginCount: landlord.loginCount,
                totalProperties: landlord.totalProperties,
                activeProperties: landlord.activeProperties
            }
        });

    } catch (error) {
        console.error('❌ Landlord login error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Internal server error during login',
            error: error.message 
        });
    }
});

// =====================================Update Landlord Profile================================
app.patch('/api/landlord/profile/:id', async (req, res) => {
    try {
        console.log('📝 Update landlord profile request:', req.params.id, req.body);

        const landlordId = req.params.id;
        const updates = req.body;

        // Remove fields that shouldn't be updated
        delete updates.email;
        delete updates.password;
        delete updates.userType;

        updates.updatedAt = new Date();

        // Find and update landlord
        const updatedLandlord = await Landlord.findByIdAndUpdate(
            landlordId,
            updates,
            { new: true, runValidators: true }
        );

        if (!updatedLandlord) {
            return res.status(404).json({
                success: false,
                message: 'Landlord not found'
            });
        }

        console.log('✅ Landlord profile updated successfully:', updatedLandlord.email);

        res.json({
            success: true,
            message: 'Profile updated successfully!',
            data: updatedLandlord
        });

    } catch (error) {
        console.error('❌ Update landlord profile error:', error);
        
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Internal server error while updating profile',
            error: error.message
        });
    }
});


// ========== PROPERTY ENDPOINTS ==========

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

// Utility function to handle file deletion
const deleteFile = (filePath) => {
    const fullPath = path.join(__dirname, filePath);
    if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
    }
};

// Add Property
// Add Property with File Upload - REPLACE THE EXISTING ONE
app.post('/api/properties', upload.fields([
    { name: 'mainImage', maxCount: 1 },
    { name: 'additionalImages', maxCount: 4 }
]), async (req, res) => {
    try {
        console.log('📥 Add property request with files:', req.body);
        console.log('📁 Uploaded files:', req.files);

        // Check if files were uploaded
        if (!req.files || !req.files.mainImage) {
            return res.status(400).json({
                success: false,
                message: 'Main image is required'
            });
        }

        const {
            title,
            type,
            description,
            location,
            address,
            bedrooms,
            bathrooms,
            area,
            price,
            amenities,
            ownerId,
            ownerName,
            ownerEmail,
            contact,
            available,
            deposit,
            maintenanceCharges,
            preferredTenant,
            furnishing
        } = req.body;

        // Validation
        if (!title || !type || !description || !location || !address || 
            !bedrooms || !bathrooms || !area || !price || 
            !ownerId || !ownerName || !ownerEmail || !contact) {
            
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
                message: 'All required fields are missing'
            });
        }

        // Verify landlord exists (optional - remove if causing issues)
        // const landlord = await Landlord.findById(ownerId);
        // if (!landlord) {
        //     return res.status(404).json({
        //         success: false,
        //         message: 'Landlord not found'
        //     });
        // }

        // Parse amenities from JSON string
        let amenitiesArray = [];
        try {
            amenitiesArray = amenities ? JSON.parse(amenities) : [];
        } catch (e) {
            amenitiesArray = [];
        }

        // Create new property with file paths
        const newProperty = new Property({
            title,
            type,
            description,
            location,
            address,
            bedrooms: parseInt(bedrooms),
            bathrooms: parseInt(bathrooms),
            area: parseInt(area),
            price: parseInt(price),
            priceDisplay: `₹${parseInt(price).toLocaleString()}`,
            mainImage: `/uploads/properties/${path.basename(req.files.mainImage[0].path)}`,
            additionalImages: req.files.additionalImages ? 
                req.files.additionalImages.map(file => 
                    `/uploads/properties/${path.basename(file.path)}`
                ) : [],
            amenities: amenitiesArray,
            ownerId,
            ownerName,
            ownerEmail,
            contact,
            available: available === 'true',
            deposit: deposit ? parseInt(deposit) : 0,
            maintenanceCharges: maintenanceCharges ? parseInt(maintenanceCharges) : 0,
            preferredTenant: preferredTenant || 'any',
            furnishing: furnishing || 'unfurnished',
            createdAt: new Date(),
            updatedAt: new Date()
        });

        // Save property
        await newProperty.save();

        // Update landlord's property count (optional)
        // try {
        //     const landlord = await Landlord.findById(ownerId);
        //     if (landlord) {
        //         landlord.totalProperties += 1;
        //         landlord.activeProperties += 1;
        //         await landlord.save();
        //     }
        // } catch (updateError) {
        //     console.log('⚠️ Could not update landlord property count:', updateError.message);
        // }

        console.log('✅ Property added successfully with images:', {
            title: newProperty.title,
            location: newProperty.location,
            owner: newProperty.ownerName,
            imagesCount: 1 + newProperty.additionalImages.length
        });

        res.status(201).json({
            success: true,
            message: 'Property added successfully!',
            data: newProperty
        });

    } catch (error) {
        console.error('❌ Add property error:', error);
        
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
            message: 'Internal server error while adding property',
            error: error.message
        });
    }
});

// Get Properties by Landlord
app.get('/api/properties/landlord/:landlordId', async (req, res) => {
    try {
        const { landlordId } = req.params;

        const properties = await Property.find({ ownerId: landlordId })
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            data: properties,
            count: properties.length
        });

    } catch (error) {
        console.error('❌ Get landlord properties error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching properties',
            error: error.message
        });
    }
});

// Get All Properties (for browsing)
// Get All Properties (for browsing) - UPDATED to show ALL properties
app.get('/api/properties', async (req, res) => {
    try {
        const { type, location, minPrice, maxPrice, bedrooms } = req.query;
        
        // REMOVED the availability filter to show ALL properties
        let filter = {}; // Changed from { available: true, status: 'active' }
        
        if (type) filter.type = type;
        if (location) filter.location = new RegExp(location, 'i');
        if (minPrice || maxPrice) {
            filter.price = {};
            if (minPrice) filter.price.$gte = parseInt(minPrice);
            if (maxPrice) filter.price.$lte = parseInt(maxPrice);
        }
        if (bedrooms) filter.bedrooms = parseInt(bedrooms);

        const properties = await Property.find(filter)
            .sort({ createdAt: -1 });

        console.log(`🏠 Loaded ${properties.length} properties (including unavailable ones)`);

        res.json({
            success: true,
            data: properties,
            count: properties.length
        });

    } catch (error) {
        console.error('❌ Get properties error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching properties',
            error: error.message
        });
    }
});

// ========== PROFILE ENDPOINTS ==========

// Get Tenant Profile
app.get('/api/tenant/profile/:id', async (req, res) => {
    try {
        const tenant = await Tenant.findById(req.params.id, { password: 0 });
        
        if (!tenant) {
            return res.status(404).json({ 
                success: false, 
                message: 'Tenant not found' 
            });
        }

        res.json({
            success: true,
            data: tenant
        });
    } catch (error) {
        console.error('Error fetching tenant profile:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Error fetching tenant profile' 
        });
    }
});

// Get Landlord Profile
app.get('/api/landlord/profile/:id', async (req, res) => {
    try {
        const landlord = await Landlord.findById(req.params.id, { password: 0 });
        
        if (!landlord) {
            return res.status(404).json({ 
                success: false, 
                message: 'Landlord not found' 
            });
        }

        res.json({
            success: true,
            data: landlord
        });
    } catch (error) {
        console.error('Error fetching landlord profile:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Error fetching landlord profile' 
        });
    }
});

// ========== DELETE ACCOUNT ENDPOINTS ==========

// Delete Tenant Account
app.delete('/api/tenant/delete/:id', async (req, res) => {
    try {
        console.log('🗑️ Delete tenant account request for ID:', req.params.id);

        const { password, confirmDelete } = req.body;
        const tenantId = req.params.id;

        // Validation
        if (!password) {
            return res.status(400).json({ 
                success: false, 
                message: 'Password is required to delete account' 
            });
        }

        if (!confirmDelete) {
            return res.status(400).json({ 
                success: false, 
                message: 'Please confirm account deletion' 
            });
        }

        // Find tenant
        const tenant = await Tenant.findById(tenantId);
        if (!tenant) {
            return res.status(404).json({ 
                success: false, 
                message: 'Tenant account not found' 
            });
        }

        // Verify password
        const isPasswordValid = await bcrypt.compare(password, tenant.password);
        if (!isPasswordValid) {
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid password. Please enter your current password.' 
            });
        }

        // Delete tenant account
        await Tenant.findByIdAndDelete(tenantId);

        console.log('✅ Tenant account deleted successfully:', {
            email: tenant.email,
            name: `${tenant.firstName} ${tenant.lastName}`,
            timestamp: new Date()
        });

        res.json({
            success: true,
            message: 'Account deleted successfully. We\'re sorry to see you go!'
        });

    } catch (error) {
        console.error('❌ Tenant account deletion error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Internal server error during account deletion',
            error: error.message 
        });
    }
});


// Delete Landlord Account - FIXED VERSION
app.delete('/api/landlord/delete/:id', async (req, res) => {
    try {
        console.log('🗑️ Delete landlord account request for ID:', req.params.id);

        const { password, confirmDelete } = req.body;
        const landlordId = req.params.id;

        // Validation
        if (!password) {
            return res.status(400).json({ 
                success: false, 
                message: 'Password is required to delete account' 
            });
        }

        if (!confirmDelete) {
            return res.status(400).json({ 
                success: false, 
                message: 'Please confirm account deletion' 
            });
        }

        // Find landlord
        const landlord = await Landlord.findById(landlordId);
        if (!landlord) {
            return res.status(404).json({ 
                success: false, 
                message: 'Landlord account not found' 
            });
        }

        // Verify password
        const isPasswordValid = await bcrypt.compare(password, landlord.password);
        if (!isPasswordValid) {
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid password. Please enter your current password.' 
            });
        }

        // Delete landlord account and associated properties
        // FIX: Convert landlordId to string to match property ownerId format
        await Landlord.findByIdAndDelete(landlordId);
        await Property.deleteMany({ ownerId: landlordId.toString() });

        console.log('✅ Landlord account deleted successfully:', {
            email: landlord.email,
            name: `${landlord.firstName} ${landlord.lastName}`,
            timestamp: new Date(),
            deletedProperties: `Properties with ownerId: ${landlordId}`
        });

        res.json({
            success: true,
            message: 'Account and all associated properties deleted successfully.'
        });

    } catch (error) {
        console.error('❌ Landlord account deletion error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Internal server error during account deletion',
            error: error.message 
        });
    }
});


// ========== PROPERTY UPDATE & DELETE ENDPOINTS ==========

// Update Property
// Update Property with File Upload
app.patch('/api/properties/:id', upload.fields([
    { name: 'mainImage', maxCount: 1 },
    { name: 'additionalImages', maxCount: 4 }
]), async (req, res) => {
    try {
        console.log('📝 Update property request with files:', req.params.id, req.body);

        const propertyId = req.params.id;
        let updates = {};

        // Parse JSON data from formData
        if (req.body.data) {
            updates = JSON.parse(req.body.data);
        } else {
            updates = req.body;
        }

        // Handle file updates
        if (req.files) {
            if (req.files.mainImage) {
                // Delete old main image if exists
                const oldProperty = await Property.findById(propertyId);
                if (oldProperty && oldProperty.mainImage && oldProperty.mainImage.startsWith('/uploads/')) {
                    const oldPath = path.join(__dirname, oldProperty.mainImage);
                    if (fs.existsSync(oldPath)) {
                        fs.unlinkSync(oldPath);
                    }
                }
                updates.mainImage = `/uploads/properties/${path.basename(req.files.mainImage[0].path)}`;
            }

            if (req.files.additionalImages) {
                // Delete old additional images if they exist
                const oldProperty = await Property.findById(propertyId);
                if (oldProperty && oldProperty.additionalImages && oldProperty.additionalImages.length > 0) {
                    oldProperty.additionalImages.forEach(oldImage => {
                        if (oldImage && oldImage.startsWith('/uploads/')) {
                            const oldPath = path.join(__dirname, oldImage);
                            if (fs.existsSync(oldPath)) {
                                fs.unlinkSync(oldPath);
                            }
                        }
                    });
                }
                updates.additionalImages = req.files.additionalImages.map(file => 
                    `/uploads/properties/${path.basename(file.path)}`
                );
            }
        }

        updates.updatedAt = new Date();

        // Find and update property
        const updatedProperty = await Property.findByIdAndUpdate(
            propertyId,
            updates,
            { new: true, runValidators: true }
        );

        if (!updatedProperty) {
            return res.status(404).json({
                success: false,
                message: 'Property not found'
            });
        }

        console.log('✅ Property updated successfully:', updatedProperty.title);

        res.json({
            success: true,
            message: 'Property updated successfully!',
            data: updatedProperty
        });

    } catch (error) {
        console.error('❌ Update property error:', error);
        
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
        
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Internal server error while updating property',
            error: error.message
        });
    }
});

// Delete Property
app.delete('/api/properties/:id', async (req, res) => {
    try {
        console.log('🗑️ Delete property request:', req.params.id);

        const propertyId = req.params.id;

        // Find property first to get image paths for cleanup
        const property = await Property.findById(propertyId);
        if (!property) {
            return res.status(404).json({
                success: false,
                message: 'Property not found'
            });
        }

        // Delete associated images from filesystem
        try {
            // Delete main image
            if (property.mainImage && property.mainImage.startsWith('/uploads/')) {
                const mainImagePath = path.join(__dirname, property.mainImage);
                if (fs.existsSync(mainImagePath)) {
                    fs.unlinkSync(mainImagePath);
                }
            }

            // Delete additional images
            if (property.additionalImages && property.additionalImages.length > 0) {
                property.additionalImages.forEach(imagePath => {
                    if (imagePath && imagePath.startsWith('/uploads/')) {
                        const fullPath = path.join(__dirname, imagePath);
                        if (fs.existsSync(fullPath)) {
                            fs.unlinkSync(fullPath);
                        }
                    }
                });
            }
        } catch (fileError) {
            console.log('⚠️ Error deleting property images:', fileError.message);
            // Continue with property deletion even if image deletion fails
        }

        // Delete property from database
        await Property.findByIdAndDelete(propertyId);

        console.log('✅ Property deleted successfully:', {
            title: property.title,
            id: propertyId
        });

        res.json({
            success: true,
            message: 'Property deleted successfully!'
        });

    } catch (error) {
        console.error('❌ Delete property error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error while deleting property',
            error: error.message
        });
    }
});


// Get Single Property by ID
app.get('/api/properties/:id', async (req, res) => {
    try {
        const propertyId = req.params.id;
        
        const property = await Property.findById(propertyId);
        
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
        console.error('❌ Get property error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching property',
            error: error.message
        });
    }
});

// ========== ENHANCED BOOKING UPDATE ENDPOINT ==========
app.patch('/api/bookings/:id', async (req, res) => {
    try {
        const bookingId = req.params.id;
        const { status, ownerResponse, autoMessage } = req.body;

        console.log('📝 Update booking request:', { bookingId, status, ownerResponse, autoMessage });

        const updates = {
            updatedAt: new Date()
        };

        // If status is provided, update it and set respondedAt
        if (status) {
            updates.status = status;
            updates.respondedAt = new Date();
            
            // Add automatic messages based on status
            if (status === 'confirmed' && !ownerResponse) {
                updates.ownerResponse = "Congratulations! Your booking has been confirmed. Please proceed with the payment and coordinate check-in details. Thank you for choosing our service! 🎉";
            } else if (status === 'cancelled' && !ownerResponse) {
                updates.ownerResponse = "We're sorry, but your booking request has been cancelled. Please feel free to explore other properties or contact us for assistance.";
            }
        }

        // If owner provides a custom response, use it
        if (ownerResponse) {
            updates.ownerResponse = ownerResponse;
        }

        const updatedBooking = await Booking.findByIdAndUpdate(
            bookingId,
            updates,
            { new: true, runValidators: true }
        );

        if (!updatedBooking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found'
            });
        }

        console.log('✅ Booking updated successfully:', {
            bookingId: updatedBooking._id,
            status: updatedBooking.status,
            hasResponse: !!updatedBooking.ownerResponse
        });

        res.json({
            success: true,
            message: 'Booking updated successfully!',
            data: updatedBooking
        });

    } catch (error) {
        console.error('❌ Update booking error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error while updating booking',
            error: error.message
        });
    }
});

// ========== ENHANCED BOOKING DELETE ENDPOINT ==========
app.delete('/api/bookings/:id', async (req, res) => {
    try {
        console.log('🗑️ Delete booking request:', req.params.id);

        const bookingId = req.params.id;

        // Instead of deleting, update the status to cancelled with a message
        const cancelledBooking = await Booking.findByIdAndUpdate(
            bookingId,
            {
                status: 'cancelled',
                ownerResponse: "This booking request has been removed by the landlord. Please feel free to explore other available properties.",
                respondedAt: new Date(),
                updatedAt: new Date()
            },
            { new: true }
        );

        if (!cancelledBooking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found'
            });
        }

        console.log('✅ Booking cancelled instead of deleted:', {
            bookingId: cancelledBooking._id,
            status: cancelledBooking.status
        });

        res.json({
            success: true,
            message: 'Booking request has been cancelled!',
            data: cancelledBooking
        });

    } catch (error) {
        console.error('❌ Delete booking error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error while processing booking',
            error: error.message
        });
    }
});


// ========== ADMIN ENDPOINTS ==========

// Admin Login
app.post('/api/admin/login', async (req, res) => {
    try {
        console.log('📥 Admin login request:', req.body);

        const { email, password } = req.body;

        // Validation
        if (!email || !password) {
            return res.status(400).json({ 
                success: false, 
                message: 'Email and password are required' 
            });
        }

        // Find admin by email
        const admin = await Admin.findOne({ email });
        if (!admin) {
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid email or password' 
            });
        }

        // Check if admin is active
        if (admin.status !== 'active') {
            return res.status(401).json({ 
                success: false, 
                message: 'Your account has been deactivated. Please contact system administrator.' 
            });
        }

        // Check password
        const isPasswordValid = await bcrypt.compare(password, admin.password);
        if (!isPasswordValid) {
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid email or password' 
            });
        }

        // Update last login and login count
        admin.lastLogin = new Date();
        admin.loginCount += 1;
        await admin.save();

        console.log('✅ Admin login successful for:', admin.email);

        // Login successful
        res.json({
            success: true,
            message: 'Admin login successful!',
            data: {
                id: admin._id,
                firstName: admin.firstName,
                lastName: admin.lastName,
                email: admin.email,
                phone: admin.phone,
                userType: admin.userType,
                role: admin.role,
                permissions: admin.permissions,
                isVerified: admin.isVerified,
                status: admin.status,
                department: admin.department,
                createdAt: admin.createdAt,
                lastLogin: admin.lastLogin,
                loginCount: admin.loginCount
            }
        });

    } catch (error) {
        console.error('❌ Admin login error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Internal server error during login',
            error: error.message 
        });
    }
});

// Get Admin Dashboard Stats
app.get('/api/admin/dashboard/stats', async (req, res) => {
    try {
        console.log('📊 Fetching admin dashboard stats...');

        // Get counts from all collections
        const totalUsers = await Tenant.countDocuments({ status: 'active' });
        const totalLandlords = await Landlord.countDocuments({ status: 'active' });
        const totalProperties = await Property.countDocuments();
        const pendingListings = await Property.countDocuments({ status: 'pending' });
        const totalBookings = await Booking.countDocuments();
        const pendingBookings = await Booking.countDocuments({ status: 'pending' });

        // Calculate revenue (sum of all property prices)
        const revenueResult = await Property.aggregate([
            { $match: { available: true } },
            { $group: { _id: null, totalRevenue: { $sum: '$price' } } }
        ]);
        const totalRevenue = revenueResult.length > 0 ? revenueResult[0].totalRevenue : 0;

        console.log('✅ Admin dashboard stats fetched successfully');

        res.json({
            success: true,
            data: {
                totalUsers,
                totalLandlords,
                totalProperties,
                pendingListings,
                totalBookings,
                pendingBookings,
                totalRevenue
            }
        });

    } catch (error) {
        console.error('❌ Get admin dashboard stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching dashboard statistics',
            error: error.message
        });
    }
});

// Get All Users (Tenants + Landlords)
app.get('/api/admin/users', async (req, res) => {
    try {
        const { type, status, search } = req.query;
        
        let filter = {};
        if (type) filter.userType = type;
        if (status) filter.status = status;
        
        // Get tenants
        const tenants = await Tenant.find(filter)
            .select('-password')
            .sort({ createdAt: -1 });

        // Get landlords
        const landlords = await Landlord.find(filter)
            .select('-password')
            .sort({ createdAt: -1 });

        // Combine and sort
        const allUsers = [...tenants, ...landlords].sort((a, b) => 
            new Date(b.createdAt) - new Date(a.createdAt)
        );

        // Apply search filter if provided
        let filteredUsers = allUsers;
        if (search) {
            const searchLower = search.toLowerCase();
            filteredUsers = allUsers.filter(user => 
                user.firstName.toLowerCase().includes(searchLower) ||
                user.lastName.toLowerCase().includes(searchLower) ||
                user.email.toLowerCase().includes(searchLower)
            );
        }

        res.json({
            success: true,
            data: filteredUsers,
            count: filteredUsers.length
        });

    } catch (error) {
        console.error('❌ Get all users error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching users',
            error: error.message
        });
    }
});

// Get All Properties with Admin Filters
app.get('/api/admin/properties', async (req, res) => {
    try {
        const { status, type, owner, search } = req.query;
        
        let filter = {};
        if (status) filter.status = status;
        if (type) filter.type = type;
        if (owner) filter.ownerEmail = owner;
        
        let properties = await Property.find(filter)
            .sort({ createdAt: -1 });

        // Apply search filter if provided
        if (search) {
            const searchLower = search.toLowerCase();
            properties = properties.filter(property => 
                property.title.toLowerCase().includes(searchLower) ||
                property.location.toLowerCase().includes(searchLower) ||
                property.ownerName.toLowerCase().includes(searchLower)
            );
        }

        res.json({
            success: true,
            data: properties,
            count: properties.length
        });

    } catch (error) {
        console.error('❌ Get admin properties error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching properties',
            error: error.message
        });
    }
});

// Update Property Status (Approve/Reject)
app.patch('/api/admin/properties/:id/status', async (req, res) => {
    try {
        const propertyId = req.params.id;
        const { status, rejectionReason } = req.body;

        if (!['approved', 'rejected', 'pending'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status value'
            });
        }

        const updates = {
            status,
            updatedAt: new Date()
        };

        if (status === 'rejected' && rejectionReason) {
            updates.rejectionReason = rejectionReason;
        }

        const updatedProperty = await Property.findByIdAndUpdate(
            propertyId,
            updates,
            { new: true, runValidators: true }
        );

        if (!updatedProperty) {
            return res.status(404).json({
                success: false,
                message: 'Property not found'
            });
        }

        console.log('✅ Property status updated:', {
            propertyId: updatedProperty._id,
            status: updatedProperty.status
        });

        res.json({
            success: true,
            message: `Property ${status} successfully!`,
            data: updatedProperty
        });

    } catch (error) {
        console.error('❌ Update property status error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating property status',
            error: error.message
        });
    }
});

// Update User Status (Activate/Suspend)
app.patch('/api/admin/users/:id/status', async (req, res) => {
    try {
        const userId = req.params.id;
        const { status, suspensionReason } = req.body;

        if (!['active', 'suspended'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status value'
            });
        }

        const updates = {
            status,
            updatedAt: new Date()
        };

        if (status === 'suspended' && suspensionReason) {
            updates.suspensionReason = suspensionReason;
        }

        // Try to update in Tenant collection
        let updatedUser = await Tenant.findByIdAndUpdate(
            userId,
            updates,
            { new: true, runValidators: true }
        );

        // If not found in Tenant, try Landlord collection
        if (!updatedUser) {
            updatedUser = await Landlord.findByIdAndUpdate(
                userId,
                updates,
                { new: true, runValidators: true }
            );
        }

        if (!updatedUser) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        console.log('✅ User status updated:', {
            userId: updatedUser._id,
            status: updatedUser.status
        });

        res.json({
            success: true,
            message: `User ${status} successfully!`,
            data: updatedUser
        });

    } catch (error) {
        console.error('❌ Update user status error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating user status',
            error: error.message
        });
    }
});

// Get System Analytics
app.get('/api/admin/analytics', async (req, res) => {
    try {
        // User registration trends (last 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const userRegistrations = await Tenant.aggregate([
            { $match: { createdAt: { $gte: thirtyDaysAgo } } },
            { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
            { $sort: { _id: 1 } }
        ]);

        // Property type distribution
        const propertyTypes = await Property.aggregate([
            { $group: { _id: "$type", count: { $sum: 1 } } }
        ]);

        // Booking trends
        const bookingTrends = await Booking.aggregate([
            { $match: { createdAt: { $gte: thirtyDaysAgo } } },
            { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
            { $sort: { _id: 1 } }
        ]);

        res.json({
            success: true,
            data: {
                userRegistrations,
                propertyTypes,
                bookingTrends
            }
        });

    } catch (error) {
        console.error('❌ Get analytics error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching analytics',
            error: error.message
        });
    }
});


// ========== ADDITIONAL ADMIN ENDPOINTS (admin-dashboard pages) ==========

// Get All Tenants
app.get('/api/tenant/all', async (req, res) => {
    try {
        const tenants = await Tenant.find()
            .select('-password')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            data: tenants,
            count: tenants.length
        });

    } catch (error) {
        console.error('❌ Get all tenants error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching tenants',
            error: error.message
        });
    }
});

// Get All Landlords
app.get('/api/landlord/all', async (req, res) => {
    try {
        const landlords = await Landlord.find()
            .select('-password')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            data: landlords,
            count: landlords.length
        });

    } catch (error) {
        console.error('❌ Get all landlords error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching landlords',
            error: error.message
        });
    }
});

// Get Properties with Limit
app.get('/api/properties/limit/:limit', async (req, res) => {
    try {
        const limit = parseInt(req.params.limit) || 10;
        
        const properties = await Property.find()
            .sort({ createdAt: -1 })
            .limit(limit);

        res.json({
            success: true,
            data: properties,
            count: properties.length
        });

    } catch (error) {
        console.error('❌ Get limited properties error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching properties',
            error: error.message
        });
    }
});

// Get Bookings with Limit
app.get('/api/bookings/limit/:limit', async (req, res) => {
    try {
        const limit = parseInt(req.params.limit) || 10;
        
        const bookings = await Booking.find()
            .sort({ createdAt: -1 })
            .limit(limit);

        res.json({
            success: true,
            data: bookings,
            count: bookings.length
        });

    } catch (error) {
        console.error('❌ Get limited bookings error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching bookings',
            error: error.message
        });
    }
});


// ========== STATIC FILE ROUTES ==========

// Serve static files
app.use(express.static(path.join(__dirname)));

// Routes for all HTML pages
const routes = [
    '/', 'index.html',
    '/cross-login.html', '/cross-register.html',
    '/tenant-login.html', '/tenant-register.html', '/tenant-dashboard.html', '/tenant-delete-account.html',
    '/landlord-login.html', '/landlord-register.html', '/landlord-dashboard.html',
    '/admin-dashboard.html',
    '/add-property.html', '/manage-properties.html', '/manage-bookings.html',
    '/wishlist.html', '/property-details.html'
];

// Serve uploaded files statically - ADD THIS LINE
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

routes.forEach(route => {
    app.get(route, (req, res) => {
        const filePath = route === '/' ? 'index.html' : route;
        res.sendFile(path.join(__dirname, filePath));
    });
});


// Error handling middleware for multer - ADD THIS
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
app.listen(PORT, '10.180.30.165', () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Database: Rentdb0`);
    console.log(`👤 Collections: tenant0, landlord0, properties0`);
    console.log(`🌐 API Base URL: http://localhost:${PORT}/api`);
    console.log(`🏠 Tenant System: ✅ ACTIVE`);
    console.log(`🏢 Landlord System: ✅ ACTIVE`);
    console.log(`🏘️ Property Management: ✅ ACTIVE`);
});
