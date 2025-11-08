const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));

// MongoDB Connection
const MONGODB_URI = 'mongodb://127.0.0.1:27017/Rentdb0';

mongoose.connect(MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
.then(() => console.log('✅ Connected to MongoDB - Rentdb0'))
.catch(err => console.error('❌ MongoDB connection error:', err));

// ENHANCED Tenant Schema with ALL fields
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
    
    // Additional Profile Information (can be filled later)
    dateOfBirth: {
        type: Date,
        required: false
    },
    gender: {
        type: String,
        enum: ['male', 'female', 'other', 'prefer-not-to-say'],
        required: false
    },
    occupation: {
        type: String,
        required: false
    },
    
    // Address Information (optional during registration)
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
    
    // Preferences (can be updated later)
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

// Create Tenant model
const Tenant = mongoose.model('Tenant', tenantSchema, 'tenant0');

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        success: true, 
        message: 'Server is running!',
        database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'
    });
});

// ENHANCED Tenant Registration Endpoint - Stores ALL data
app.post('/api/tenant/register', async (req, res) => {
    try {
        console.log('📥 Registration request received:', req.body);

        const { 
            firstName, 
            lastName, 
            email, 
            phone, 
            password, 
            confirmPassword,
            // Additional fields that might come from enhanced forms
            dateOfBirth,
            gender,
            occupation,
            address,
            preferences
        } = req.body;

        // Enhanced Validation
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

        // Create new tenant with ALL data
        const newTenant = new Tenant({
            // Required fields
            firstName,
            lastName,
            email,
            phone,
            password: hashedPassword,
            
            // Optional fields from form
            dateOfBirth: dateOfBirth || null,
            gender: gender || null,
            occupation: occupation || null,
            
            // Address information
            address: address || {},
            
            // Preferences
            preferences: preferences || {},
            
            // System fields (automatically captured)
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
                isVerified: newTenant.isVerified,
                // Include additional fields if needed
                ...(newTenant.occupation && { occupation: newTenant.occupation }),
                ...(newTenant.gender && { gender: newTenant.gender })
            }
        });

    } catch (error) {
        console.error('❌ Registration error:', error);
        
        // Handle duplicate key error (email already exists)
        if (error.code === 11000) {
            return res.status(400).json({ 
                success: false, 
                message: 'Email already exists' 
            });
        }
        
        // Handle validation errors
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

// Enhanced Tenant Login Endpoint
app.post('/api/tenant/login', async (req, res) => {
    try {
        console.log('📥 Login request received:', req.body);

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

        console.log('✅ Login successful for:', tenant.email);

        // Login successful - return ALL user data (except password)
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
                loginCount: tenant.loginCount,
                // Additional fields
                ...(tenant.occupation && { occupation: tenant.occupation }),
                ...(tenant.gender && { gender: tenant.gender }),
                ...(tenant.dateOfBirth && { dateOfBirth: tenant.dateOfBirth })
            }
        });

    } catch (error) {
        console.error('❌ Login error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Internal server error during login',
            error: error.message 
        });
    }
});

// Get tenant profile by ID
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

// Update tenant profile
app.put('/api/tenant/profile/:id', async (req, res) => {
    try {
        const updates = req.body;
        updates.updatedAt = new Date();

        const tenant = await Tenant.findByIdAndUpdate(
            req.params.id, 
            updates, 
            { new: true, runValidators: true }
        ).select('-password');

        if (!tenant) {
            return res.status(404).json({ 
                success: false, 
                message: 'Tenant not found' 
            });
        }

        res.json({
            success: true,
            message: 'Profile updated successfully',
            data: tenant
        });
    } catch (error) {
        console.error('Error updating tenant profile:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Error updating tenant profile' 
        });
    }
});

// Get all tenants (for testing)
app.get('/api/tenants', async (req, res) => {
    try {
        const tenants = await Tenant.find({}, { password: 0 }); // Exclude password
        res.json({
            success: true,
            count: tenants.length,
            data: tenants
        });
    } catch (error) {
        console.error('Error fetching tenants:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Error fetching tenants' 
        });
    }
});

// Email validation helper function
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}


// Delete tenant account endpoint
app.delete('/api/tenant/delete/:id', async (req, res) => {
    try {
        console.log('🗑️ Delete account request received for ID:', req.params.id);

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

        console.log('✅ Account deleted successfully:', {
            email: tenant.email,
            name: `${tenant.firstName} ${tenant.lastName}`,
            timestamp: new Date()
        });

        res.json({
            success: true,
            message: 'Account deleted successfully. We\'re sorry to see you go!'
        });

    } catch (error) {
        console.error('❌ Account deletion error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Internal server error during account deletion',
            error: error.message 
        });
    }
});

// Serve static files (CSS, JS, images) from the current directory
app.use(express.static(path.join(__dirname)));

// Routes for all your HTML pages
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/cross-login.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'cross-login.html'));
});

app.get('/cross-register.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'cross-register.html'));
});

app.get('/tenant-login.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'tenant-login.html'));
});

app.get('/landlord-login.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'landlord-login.html'));
});

app.get('/admin-login.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'admin-login.html'));
});

app.get('/tenant-register.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'tenant-register.html'));
});

app.get('/landlord-register.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'landlord-register.html'));
});

// Add routes for other pages you might have
app.get('/tenant-dashboard.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'tenant-dashboard.html'));
});

// Add this to your existing routes in server-demo1.js
app.get('/tenant-delete-account.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'tenant-delete-account.html'));
});

app.get('/owner-dashboard.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'owner-dashboard.html'));
});

app.get('/admin-dashboard.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'admin-dashboard.html'));
});

// Catch-all route for any other HTML files
app.use((req, res) => {
    const filePath = path.join(__dirname, req.path);
    res.sendFile(filePath, (err) => {
        if (err) {
            res.status(404).send('Page not found');
        }
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Database: Rentdb0`);
    console.log(`👤 Collection: tenant0`);
    console.log(`🌐 API Base URL: http://localhost:${PORT}/api`);
    console.log(`📝 Enhanced Tenant Registration: ACTIVE`);
});