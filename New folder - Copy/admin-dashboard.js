// Admin dashboard functionality - DEBUG VERSION

let dashboardStats = {};
let recentActivity = [];

document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Admin Dashboard Loaded');
    
    // Check if user is logged in and is an admin
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    const userType = sessionStorage.getItem('userType');
    
    console.log('🔐 Login Status:', { isLoggedIn, userType });
    
    if (!isLoggedIn || userType !== 'admin') {
        window.location.href = 'admin-login.html';
        return;
    }
  
    // Load admin dashboard
    loadAdminDashboard();
});

async function loadAdminDashboard() {
    const userEmail = sessionStorage.getItem('userEmail');
    document.getElementById('userEmail').textContent = userEmail;
    
    console.log('👤 Admin User:', userEmail);
    
    try {
        // Load dashboard stats
        await loadDashboardStats();
        
        // Load recent activity
        await loadRecentActivity();
        
        // Initialize charts
        initializeCharts();
        
    } catch (error) {
        console.error('❌ Error loading dashboard:', error);
        alert('Error loading dashboard data. Please check console for details.');
    }
}

async function loadDashboardStats() {
    console.log('📊 Starting to load dashboard stats...');
    
    try {
        // First try the main admin stats endpoint
        console.log('🔄 Trying main stats endpoint...');
        const mainResponse = await fetch('http://localhost:3000/api/admin/dashboard/stats');
        console.log('📡 Main stats response status:', mainResponse.status);
        
        if (mainResponse.ok) {
            const result = await mainResponse.json();
            console.log('📋 Main stats result:', result);
            
            if (result.success) {
                dashboardStats = result.data;
                console.log('✅ Main stats loaded successfully:', dashboardStats);
                updateStats();
                return;
            } else {
                console.log('❌ Main stats API returned error:', result.message);
            }
        } else {
            console.log('❌ Main stats endpoint failed with status:', mainResponse.status);
        }
        
        // If main endpoint fails, try individual endpoints
        console.log('🔄 Falling back to individual endpoints...');
        await loadDashboardStatsFallback();
        
    } catch (error) {
        console.error('❌ Error in loadDashboardStats:', error);
        await loadDashboardStatsFallback();
    }
}

async function loadDashboardStatsFallback() {
    try {
        console.log('🔄 Loading data from individual endpoints...');
        
        const endpoints = [
            'http://localhost:3000/api/tenant/all',
            'http://localhost:3000/api/landlord/all', 
            'http://localhost:3000/api/properties',
            'http://localhost:3000/api/bookings'
        ];
        
        const responses = await Promise.allSettled(endpoints.map(url => fetch(url)));
        console.log('📡 All responses:', responses);
        
        let totalTenants = 0;
        let totalLandlords = 0;
        let totalProperties = 0;
        let totalBookings = 0;
        let pendingListings = 0;
        
        // Process tenants
        if (responses[0].status === 'fulfilled' && responses[0].value.ok) {
            const result = await responses[0].value.json();
            console.log('👤 Tenants result:', result);
            totalTenants = result.success ? (result.data ? result.data.length : 0) : 0;
        } else {
            console.log('❌ Tenants endpoint failed:', responses[0]);
        }
        
        // Process landlords
        if (responses[1].status === 'fulfilled' && responses[1].value.ok) {
            const result = await responses[1].value.json();
            console.log('🏢 Landlords result:', result);
            totalLandlords = result.success ? (result.data ? result.data.length : 0) : 0;
        } else {
            console.log('❌ Landlords endpoint failed:', responses[1]);
        }
        
        // Process properties
        if (responses[2].status === 'fulfilled' && responses[2].value.ok) {
            const result = await responses[2].value.json();
            console.log('🏠 Properties result:', result);
            totalProperties = result.success ? (result.data ? result.data.length : 0) : 0;
            
            // Count pending listings
            if (result.success && result.data) {
                pendingListings = result.data.filter(p => p.status === 'pending').length;
            }
        } else {
            console.log('❌ Properties endpoint failed:', responses[2]);
        }
        
        // Process bookings
        if (responses[3].status === 'fulfilled' && responses[3].value.ok) {
            const result = await responses[3].value.json();
            console.log('📅 Bookings result:', result);
            totalBookings = result.success ? (result.data ? result.data.length : 0) : 0;
        } else {
            console.log('❌ Bookings endpoint failed:', responses[3]);
        }
        
        dashboardStats = {
            totalUsers: totalTenants + totalLandlords,
            totalLandlords: totalLandlords,
            totalProperties: totalProperties,
            pendingListings: pendingListings,
            totalBookings: totalBookings,
            totalRevenue: 0
        };
        
        console.log('📈 Final calculated stats:', dashboardStats);
        updateStats();
        
    } catch (error) {
        console.error('❌ Error in fallback stats loading:', error);
        // Final fallback to zeros
        dashboardStats = {
            totalUsers: 0,
            totalLandlords: 0,
            totalProperties: 0,
            pendingListings: 0,
            totalBookings: 0,
            totalRevenue: 0
        };
        updateStats();
    }
}

function updateStats() {
    console.log('🎯 Updating UI with stats:', dashboardStats);
    
    document.getElementById('totalUsers').textContent = dashboardStats.totalUsers || 0;
    document.getElementById('totalProperties').textContent = dashboardStats.totalProperties || 0;
    document.getElementById('pendingListings').textContent = dashboardStats.pendingListings || 0;
    document.getElementById('totalBookings').textContent = dashboardStats.totalBookings || 0;
    
    console.log('✅ Stats updated in UI');
}

async function loadRecentActivity() {
    console.log('🔄 Loading recent activity...');
    
    try {
        const endpoints = [
            'http://localhost:3000/api/properties',
            'http://localhost:3000/api/bookings',
            'http://localhost:3000/api/tenant/all',
            'http://localhost:3000/api/landlord/all'
        ];
        
        const responses = await Promise.allSettled(endpoints.map(url => fetch(url)));
        console.log('📡 Recent activity responses:', responses);
        
        recentActivity = [];
        
        // Process properties
        if (responses[0].status === 'fulfilled' && responses[0].value.ok) {
            const result = await responses[0].value.json();
            if (result.success && result.data) {
                result.data.slice(0, 3).forEach(property => {
                    recentActivity.push({
                        type: 'property',
                        action: property.status || 'submitted',
                        title: property.title,
                        user: property.ownerName || property.ownerEmail,
                        time: property.createdAt,
                        icon: 'bi-building'
                    });
                });
            }
        }
        
        // Process bookings
        if (responses[1].status === 'fulfilled' && responses[1].value.ok) {
            const result = await responses[1].value.json();
            if (result.success && result.data) {
                result.data.slice(0, 3).forEach(booking => {
                    recentActivity.push({
                        type: 'booking',
                        action: booking.status || 'created',
                        title: booking.propertyTitle,
                        user: booking.userEmail,
                        time: booking.createdAt,
                        icon: 'bi-calendar-check'
                    });
                });
            }
        }
        
        // Process tenants
        if (responses[2].status === 'fulfilled' && responses[2].value.ok) {
            const result = await responses[2].value.json();
            if (result.success && result.data) {
                result.data.slice(0, 2).forEach(tenant => {
                    recentActivity.push({
                        type: 'user',
                        action: 'registered',
                        title: `${tenant.firstName} ${tenant.lastName}`,
                        user: tenant.email,
                        time: tenant.createdAt,
                        icon: 'bi-person-plus'
                    });
                });
            }
        }
        
        // Process landlords
        if (responses[3].status === 'fulfilled' && responses[3].value.ok) {
            const result = await responses[3].value.json();
            if (result.success && result.data) {
                result.data.slice(0, 2).forEach(landlord => {
                    recentActivity.push({
                        type: 'user',
                        action: 'registered',
                        title: `${landlord.firstName} ${landlord.lastName}`,
                        user: landlord.email,
                        time: landlord.createdAt,
                        icon: 'bi-house-door'
                    });
                });
            }
        }
        
        // Sort by time (most recent first)
        recentActivity.sort((a, b) => new Date(b.time) - new Date(a.time));
        recentActivity = recentActivity.slice(0, 10);
        
        console.log(`📋 Recent activity items: ${recentActivity.length}`);
        displayRecentActivity();
        
    } catch (error) {
        console.error('❌ Error loading recent activity:', error);
        recentActivity = [];
        displayRecentActivity();
    }
}

function displayRecentActivity() {
    const recentActivityContainer = document.getElementById('recentActivity');
    
    if (recentActivity.length === 0) {
        recentActivityContainer.innerHTML = `
            <div class="text-center py-4">
                <i class="bi bi-activity fs-1 text-muted"></i>
                <p class="text-muted mt-2">No recent activity found</p>
                <small class="text-muted">Check browser console for API errors</small>
            </div>
        `;
        return;
    }
    
    recentActivityContainer.innerHTML = '';
    recentActivity.forEach(activity => {
        const activityItem = document.createElement('div');
        activityItem.className = 'd-flex align-items-center mb-3 p-3 border rounded';
        
        const statusBadge = getActivityBadge(activity.action);
        
        activityItem.innerHTML = `
            <div class="flex-shrink-0 me-3">
                <i class="bi ${activity.icon} fs-4 text-primary"></i>
            </div>
            <div class="flex-grow-1">
                <h6 class="mb-1">${activity.title}</h6>
                <p class="mb-1 text-muted small">${activity.user}</p>
                <small class="text-muted">${formatDate(activity.time)}</small>
            </div>
            <div class="flex-shrink-0">
                ${statusBadge}
            </div>
        `;
        
        recentActivityContainer.appendChild(activityItem);
    });
}

function initializeCharts() {
    console.log('📊 Initializing charts...');
    
    // Simple charts for now
    const userCtx = document.getElementById('userChart').getContext('2d');
    new Chart(userCtx, {
        type: 'line',
        data: {
            labels: ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7'],
            datasets: [{
                label: 'User Registrations',
                data: [2, 3, 1, 4, 2, 3, 1],
                borderColor: 'rgb(75, 192, 192)',
                backgroundColor: 'rgba(75, 192, 192, 0.2)',
                tension: 0.1
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
    
    const propertyCtx = document.getElementById('propertyChart').getContext('2d');
    new Chart(propertyCtx, {
        type: 'doughnut',
        data: {
            labels: ['Apartments', 'Houses', 'PG', 'Commercial'],
            datasets: [{
                data: [3, 2, 1, 1],
                backgroundColor: [
                    '#FF6384',
                    '#36A2EB',
                    '#FFCE56',
                    '#4BC0C0'
                ]
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

function getActivityBadge(action) {
    const badges = {
        'submitted': '<span class="badge bg-warning">Submitted</span>',
        'approved': '<span class="badge bg-success">Approved</span>',
        'rejected': '<span class="badge bg-danger">Rejected</span>',
        'registered': '<span class="badge bg-info">Registered</span>',
        'pending': '<span class="badge bg-warning">Pending</span>',
        'confirmed': '<span class="badge bg-success">Confirmed</span>',
        'cancelled': '<span class="badge bg-danger">Cancelled</span>',
        'active': '<span class="badge bg-success">Active</span>',
        'created': '<span class="badge bg-primary">Created</span>'
    };
    return badges[action] || '<span class="badge bg-secondary">' + action + '</span>';
}

function formatDate(dateString) {
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch (error) {
        return 'Unknown date';
    }
}

// Logout function for admin
function logout() {
    sessionStorage.removeItem('isLoggedIn');
    sessionStorage.removeItem('userEmail');
    sessionStorage.removeItem('userId');
    sessionStorage.removeItem('userType');
    sessionStorage.removeItem('adminData');
    window.location.href = 'admin-login.html';
}


// Admin dashboard functionality - SIMPLE TEST VERSION
console.log('🚀 admin-dashboard.js loaded successfully!');

document.addEventListener('DOMContentLoaded', function() {
    console.log('📄 DOM Content Loaded - Admin Dashboard');
    
    // Check if user is logged in and is an admin
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    const userType = sessionStorage.getItem('userType');
    
    console.log('🔐 Login Status:', { isLoggedIn, userType });
    
    if (!isLoggedIn || userType !== 'admin') {
        console.log('❌ Not logged in as admin, redirecting...');
        window.location.href = 'admin-login.html';
        return;
    }
    
    console.log('✅ Logged in as admin, loading dashboard...');
    
    // Simple test - set some values directly
    document.getElementById('totalUsers').textContent = '8';
    document.getElementById('totalProperties').textContent = '3';
    document.getElementById('pendingListings').textContent = '0';
    document.getElementById('totalBookings').textContent = '4';
    
    document.getElementById('userEmail').textContent = sessionStorage.getItem('userEmail');
    
    console.log('✅ Simple test values set');
});