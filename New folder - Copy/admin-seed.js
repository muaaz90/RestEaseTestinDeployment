const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const MONGODB_URI = 'mongodb://127.0.0.1:27017/Rentdb0';

// Admin Schema (same as in server)
const adminSchema = new mongoose.Schema({
    firstName: String,
    lastName: String,
    email: String,
    phone: String,
    password: String,
    userType: String,
    role: String,
    permissions: Object,
    isVerified: Boolean,
    status: String,
    department: String,
    createdAt: Date,
    updatedAt: Date
});

const Admin = mongoose.model('Admin', adminSchema, 'admin0');

const seedAdmins = async () => {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('✅ Connected to MongoDB');

        // Clear existing admin data
        await Admin.deleteMany({});
        console.log('🧹 Cleared existing admin data');

        // Create admin accounts
        const admins = [
            {
                firstName: 'Super',
                lastName: 'Admin',
                email: 'superadmin@rentease.com',
                phone: '+91 99999 99999',
                password: await bcrypt.hash('SuperAdmin123!', 10),
                userType: 'admin',
                role: 'super_admin',
                permissions: {
                    manageUsers: true,
                    manageProperties: true,
                    manageBookings: true,
                    viewReports: true,
                    systemSettings: true
                },
                isVerified: true,
                status: 'active',
                department: 'Administration',
                createdAt: new Date(),
                updatedAt: new Date()
            },
            {
                firstName: 'Admin',
                lastName: 'User',
                email: 'admin@rentease.com',
                phone: '+91 88888 88888',
                password: await bcrypt.hash('Admin123!', 10),
                userType: 'admin',
                role: 'admin',
                permissions: {
                    manageUsers: true,
                    manageProperties: true,
                    manageBookings: true,
                    viewReports: true,
                    systemSettings: false
                },
                isVerified: true,
                status: 'active',
                department: 'Operations',
                createdAt: new Date(),
                updatedAt: new Date()
            }
        ];

        await Admin.insertMany(admins);
        console.log('✅ Admin accounts created successfully!');
        console.log('📧 Login credentials:');
        console.log('   Super Admin: superadmin@rentease.com / SuperAdmin123!');
        console.log('   Admin: admin@rentease.com / Admin123!');

        await mongoose.connection.close();
        console.log('✅ Database connection closed');

    } catch (error) {
        console.error('❌ Error seeding admin data:', error);
        process.exit(1);
    }
};

seedAdmins();