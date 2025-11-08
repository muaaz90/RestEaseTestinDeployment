// Admin reports and analytics functionality - MongoDB Version

let analyticsData = {};

document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in and is an admin
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    const userType = sessionStorage.getItem('userType');
    
    if (!isLoggedIn || userType !== 'admin') {
        window.location.href = 'admin-login.html';
        return;
    }
  
    // Load reports
    loadReports();
    
    // Initialize charts
    initializeCharts();
    
    // Set default date range (last 30 days)
    setDefaultDateRange();
});

async function loadReports() {
    const userEmail = sessionStorage.getItem('userEmail');
    document.getElementById('userEmail').textContent = userEmail;
    
    try {
        // Load dashboard stats for key metrics
        await loadDashboardStats();
        
        // Load analytics data
        await loadAnalyticsData();
        
        // Load detailed analytics
        await loadDetailedAnalytics();
        
    } catch (error) {
        console.error('Error loading reports:', error);
        alert('Error loading reports data. Please try again.');
    }
}

async function loadDashboardStats() {
    try {
        const response = await fetch('http://localhost:3000/api/admin/dashboard/stats');
        const result = await response.json();
        
        if (result.success) {
            updateKeyMetrics(result.data);
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        console.error('Error loading dashboard stats:', error);
        // Fallback to zeros
        updateKeyMetrics({
            totalRevenue: 0,
            totalProperties: 0,
            totalBookings: 0,
            totalUsers: 0
        });
    }
}

async function loadAnalyticsData() {
    try {
        const response = await fetch('http://localhost:3000/api/admin/analytics');
        const result = await response.json();
        
        if (result.success) {
            analyticsData = result.data;
            updateChartsWithRealData();
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        console.error('Error loading analytics data:', error);
        // Use mock data if API fails
        analyticsData = generateMockAnalyticsData();
        updateChartsWithRealData();
    }
}

function generateMockAnalyticsData() {
    // Generate mock data for demonstration
    return {
        userRegistrations: [
            { _id: '2025-01-01', count: 1 },
            { _id: '2025-01-05', count: 2 },
            { _id: '2025-01-08', count: 1 },
            { _id: '2025-01-12', count: 3 },
            { _id: '2025-01-15', count: 2 },
            { _id: '2025-01-18', count: 1 },
            { _id: '2025-01-20', count: 2 }
        ],
        propertyTypes: [
            { _id: 'apartment', count: 8 },
            { _id: 'house', count: 5 },
            { _id: 'pg', count: 3 },
            { _id: 'villa', count: 2 },
            { _id: 'commercial', count: 4 }
        ],
        bookingTrends: [
            { _id: '2025-01-01', count: 2 },
            { _id: '2025-01-05', count: 3 },
            { _id: '2025-01-08', count: 1 },
            { _id: '2025-01-12', count: 4 },
            { _id: '2025-01-15', count: 2 },
            { _id: '2025-01-18', count: 3 },
            { _id: '2025-01-20', count: 5 }
        ]
    };
}

function setDefaultDateRange() {
    const today = new Date();
    const thirtyDaysAgo = new Date(today.getTime() - (30 * 24 * 60 * 60 * 1000));
    
    document.getElementById('dateFrom').value = thirtyDaysAgo.toISOString().split('T')[0];
    document.getElementById('dateTo').value = today.toISOString().split('T')[0];
}

function updateKeyMetrics(stats) {
    // Calculate additional metrics
    const avgPropertyPrice = stats.totalProperties > 0 ? Math.round(stats.totalRevenue / stats.totalProperties) : 0;
    const conversionRate = 12.5; // Mock conversion rate
    const avgResponseTime = 2.5; // Mock response time
    
    document.getElementById('totalRevenue').textContent = `₹${(stats.totalRevenue || 0).toLocaleString()}`;
    document.getElementById('avgPropertyPrice').textContent = `₹${avgPropertyPrice.toLocaleString()}`;
    document.getElementById('conversionRate').textContent = `${conversionRate}%`;
    document.getElementById('avgResponseTime').textContent = `${avgResponseTime}h`;
}

function updateChartsWithRealData() {
    // User Growth Chart
    const userGrowthCtx = document.getElementById('userGrowthChart').getContext('2d');
    const userLabels = analyticsData.userRegistrations.map(item => item._id);
    const userData = analyticsData.userRegistrations.map(item => item.count);
    
    new Chart(userGrowthCtx, {
        type: 'line',
        data: {
            labels: userLabels,
            datasets: [{
                label: 'New Users',
                data: userData,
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
    
    // Property Types Chart
    const propertyStatusCtx = document.getElementById('propertyStatusChart').getContext('2d');
    const propertyLabels = analyticsData.propertyTypes.map(item => item._id);
    const propertyData = analyticsData.propertyTypes.map(item => item.count);
    
    new Chart(propertyStatusCtx, {
        type: 'doughnut',
        data: {
            labels: propertyLabels,
            datasets: [{
                data: propertyData,
                backgroundColor: [
                    '#FF6384',
                    '#36A2EB',
                    '#FFCE56',
                    '#4BC0C0',
                    '#9966FF'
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
    
    // Booking Trends Chart
    const bookingTrendsCtx = document.getElementById('bookingTrendsChart').getContext('2d');
    const bookingLabels = analyticsData.bookingTrends.map(item => item._id);
    const bookingData = analyticsData.bookingTrends.map(item => item.count);
    
    new Chart(bookingTrendsCtx, {
        type: 'bar',
        data: {
            labels: bookingLabels,
            datasets: [{
                label: 'Bookings',
                data: bookingData,
                backgroundColor: 'rgba(54, 162, 235, 0.8)'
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
    
    // Revenue Chart (mock data for now)
    const revenueCtx = document.getElementById('revenueChart').getContext('2d');
    const revenueData = analyticsData.propertyTypes.map(type => type.count * 15000); // Mock revenue calculation
    
    new Chart(revenueCtx, {
        type: 'bar',
        data: {
            labels: propertyLabels,
            datasets: [{
                label: 'Revenue (₹)',
                data: revenueData,
                backgroundColor: [
                    '#FF6384',
                    '#36A2EB',
                    '#FFCE56',
                    '#4BC0C0',
                    '#9966FF'
                ]
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '₹' + value.toLocaleString();
                        }
                    }
                }
            }
        }
    });
}

async function loadDetailedAnalytics() {
    try {
        // Get top properties
        const propertiesResponse = await fetch('http://localhost:3000/api/admin/properties?status=approved');
        const propertiesResult = await propertiesResponse.json();
        
        // Get active users
        const usersResponse = await fetch('http://localhost:3000/api/admin/users?status=active');
        const usersResult = await usersResponse.json();
        
        if (propertiesResult.success && usersResult.success) {
            displayTopProperties(propertiesResult.data);
            displayActiveUsers(usersResult.data);
        } else {
            throw new Error('Failed to fetch detailed analytics');
        }
    } catch (error) {
        console.error('Error loading detailed analytics:', error);
        // Display empty states
        displayTopProperties([]);
        displayActiveUsers([]);
    }
}

function displayTopProperties(properties) {
    const topPropertiesContainer = document.getElementById('topProperties');
    
    // Sort by price (highest first) and take top 5
    const topProperties = properties
        .sort((a, b) => b.price - a.price)
        .slice(0, 5);
    
    if (topProperties.length === 0) {
        topPropertiesContainer.innerHTML = '<p class="text-muted">No properties found</p>';
        return;
    }
    
    topPropertiesContainer.innerHTML = '';
    topProperties.forEach((property, index) => {
        const propertyItem = document.createElement('div');
        propertyItem.className = 'd-flex justify-content-between align-items-center mb-2 p-2 border rounded';
        propertyItem.innerHTML = `
            <div>
                <strong>${index + 1}. ${property.title}</strong>
                <br>
                <small class="text-muted">${property.location}</small>
            </div>
            <span class="badge bg-primary">${property.priceDisplay}</span>
        `;
        topPropertiesContainer.appendChild(propertyItem);
    });
}

function displayActiveUsers(users) {
    const activeUsersContainer = document.getElementById('activeUsers');
    
    // Sort by activity (login count) and take top 5
    const activeUsers = users
        .sort((a, b) => (b.loginCount || 0) - (a.loginCount || 0))
        .slice(0, 5);
    
    if (activeUsers.length === 0) {
        activeUsersContainer.innerHTML = '<p class="text-muted">No active users found</p>';
        return;
    }
    
    activeUsersContainer.innerHTML = '';
    activeUsers.forEach((user, index) => {
        const userItem = document.createElement('div');
        userItem.className = 'd-flex justify-content-between align-items-center mb-2 p-2 border rounded';
        userItem.innerHTML = `
            <div>
                <strong>${index + 1}. ${user.firstName} ${user.lastName}</strong>
                <br>
                <small class="text-muted">${user.userType} • ${user.loginCount || 0} logins</small>
            </div>
            <span class="badge bg-success">Active</span>
        `;
        activeUsersContainer.appendChild(userItem);
    });
}

function generateReport() {
    const dateFrom = document.getElementById('dateFrom').value;
    const dateTo = document.getElementById('dateTo').value;
    const reportType = document.getElementById('reportType').value;
    
    if (!dateFrom || !dateTo) {
        alert('Please select both from and to dates');
        return;
    }
    
    // In a real implementation, you would send these filters to the backend
    console.log('Generating report with filters:', { dateFrom, dateTo, reportType });
    
    alert('Report generation feature would filter data based on selected criteria. This would connect to backend in production.');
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

// Initialize charts with empty data first
function initializeCharts() {
    // Charts will be updated with real data in updateChartsWithRealData()
}