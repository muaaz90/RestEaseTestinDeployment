// landlord-dashboard.js - SIMPLIFIED WORKING VERSION

let ownerProperties = [];

document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Landlord Dashboard Initializing...');
    
    // Check if user is logged in and is a landlord
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    const userType = sessionStorage.getItem('userType');
    
    if (!isLoggedIn) {
        window.location.href = 'landlord-login.html';
        return;
    }
    
    if (userType !== 'landlord') {
        alert('Access denied. This page is for landlords only.');
        window.location.href = 'index.html';
        return;
    }
    
    // Initialize dashboard
    initializeDashboard();
});

function initializeDashboard() {
    console.log('🔄 Initializing landlord dashboard...');
    
    // Setup tab navigation
    setupTabNavigation();
    
    // Load initial data
    loadDashboardData();
    
    // Update user email
    updateUserEmail();
}

function setupTabNavigation() {
    console.log('🔧 Setting up tab navigation...');
    
    const tabCards = document.querySelectorAll('.tab-nav-card');
    
    tabCards.forEach(card => {
        card.addEventListener('click', function() {
            const tabName = this.getAttribute('data-tab');
            console.log('📌 Switching to tab:', tabName);
            switchTab(tabName);
        });
    });
    
    console.log('✅ Tab navigation setup complete');
}

function switchTab(tabName) {
    console.log('🔄 Switching to tab:', tabName);
    
    // Remove active class from all tab cards
    const navCards = document.querySelectorAll('.tab-nav-card');
    navCards.forEach(card => {
        card.classList.remove('active');
    });
    
    // Add active class to clicked tab card
    const activeCard = document.querySelector(`.tab-nav-card[data-tab="${tabName}"]`);
    if (activeCard) {
        activeCard.classList.add('active');
    }
    
    // Hide all tab panes
    const tabPanes = document.querySelectorAll('.tab-pane');
    tabPanes.forEach(pane => {
        pane.classList.remove('show', 'active');
    });
    
    // Show the selected tab pane
    const targetTabPane = document.getElementById(tabName + 'Tab');
    if (targetTabPane) {
        targetTabPane.classList.add('show', 'active');
        console.log('✅ Tab switched to:', tabName);
        
        // Load content for the activated tab
        loadTabContent(tabName);
    } else {
        console.error('❌ Tab pane not found:', tabName + 'Tab');
    }
}

// In landlord-dashboard.js - UPDATE THE loadDashboardData FUNCTION

async function loadDashboardData() {
    console.log('📊 Loading dashboard data...');
    
    await updateStatsCards();
    await updateNavBadges(); // Add this line to update badges
    await loadTabContent('properties'); // Load properties by default
}

// Also update the switchTab function to ensure proper loading
function switchTab(tabName) {
    console.log('🔄 Switching to tab:', tabName);
    
    // Remove active class from all tab cards
    const navCards = document.querySelectorAll('.tab-nav-card');
    navCards.forEach(card => {
        card.classList.remove('active');
    });
    
    // Add active class to clicked tab card
    const activeCard = document.querySelector(`.tab-nav-card[data-tab="${tabName}"]`);
    if (activeCard) {
        activeCard.classList.add('active');
    }
    
    // Hide all tab panes
    const tabPanes = document.querySelectorAll('.tab-pane');
    tabPanes.forEach(pane => {
        pane.classList.remove('show', 'active');
    });
    
    // Show the selected tab pane
    const targetTabPane = document.getElementById(tabName + 'Tab');
    if (targetTabPane) {
        targetTabPane.classList.add('show', 'active');
        console.log('✅ Tab switched to:', tabName);
        
        // Load content for the activated tab with error handling
        try {
            loadTabContent(tabName);
        } catch (error) {
            console.error(`❌ Error loading tab ${tabName}:`, error);
        }
    } else {
        console.error('❌ Tab pane not found:', tabName + 'Tab');
    }
}

// In landlord-dashboard.js, update the updateStatsCards function:

async function updateStatsCards() {
    const userId = sessionStorage.getItem('userId');
    console.log('📈 Updating stats for user:', userId);

    try {
        const propertiesResult = await callMongoDBApi(`properties/landlord/${userId}`);
        
        if (propertiesResult.success) {
            ownerProperties = propertiesResult.data;
            
            const totalProperties = ownerProperties.length;
            const availableProperties = ownerProperties.filter(p => p.available).length;
            
            // Load bookings for stats
            const bookingsResponse = await fetch('http://localhost:3000/api/bookings');
            const bookingsResult = await bookingsResponse.json();
            
            let pendingBookings = 0;
            let totalBookings = 0;
            
            if (bookingsResult.success) {
                const allBookings = bookingsResult.data;
                const ownerBookings = allBookings.filter(booking => {
                    return ownerProperties.some(property => property._id === booking.propertyId);
                });
                
                pendingBookings = ownerBookings.filter(b => b.status === 'pending').length;
                totalBookings = ownerBookings.length;
            }
            
            // Update stats cards
            document.getElementById('totalProperties').textContent = totalProperties;
            document.getElementById('availableProperties').textContent = availableProperties;
            document.getElementById('pendingBookings').textContent = pendingBookings;
            document.getElementById('totalBookings').textContent = totalBookings;
            
        } else {
            console.error('❌ Failed to fetch properties');
        }
    } catch (error) {
        console.error('Error updating stats:', error);
    }
}

async function loadTabContent(tabName) {
    console.log('📥 Loading content for tab:', tabName);
    
    switch(tabName) {
        case 'properties':
            await loadPropertiesTab();
            break;
        case 'bookings':
            await loadBookingsTab();
            break;
        case 'profile':
            await loadProfileTab();
            break;
    }
}

async function loadPropertiesTab() {
    console.log('🏠 Loading properties tab...');
    const container = document.getElementById('ownerPropertiesList');
    
    if (!container) {
        console.error('❌ Properties container not found');
        return;
    }
    
    const userId = sessionStorage.getItem('userId');
    
    try {
        const result = await callMongoDBApi(`properties/landlord/${userId}`);
        
        if (result.success && result.data.length > 0) {
            ownerProperties = result.data;
            displayProperties(container, ownerProperties);
        } else {
            container.innerHTML = `
                <div class="text-center py-5">
                    <i class="bi bi-building fs-1 text-muted"></i>
                    <h5 class="text-muted mt-2">No properties listed yet</h5>
                    <p class="text-muted">Start by adding your first property to rent out.</p>
                    <a href="add-property.html" class="btn btn-primary">Add Your First Property</a>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading properties:', error);
        container.innerHTML = `
            <div class="alert alert-danger">
                <h5>Error Loading Properties</h5>
                <p>Failed to load your properties. Please try again.</p>
                <button class="btn btn-primary" onclick="loadPropertiesTab()">Retry</button>
            </div>
        `;
    }
}

function displayProperties(container, properties) {
    let html = '';
    
    properties.forEach(property => {
        const availabilityBadge = property.available ? 
            '<span class="badge bg-success">Available</span>' : 
            '<span class="badge bg-danger">Not Available</span>';
        
        // GLOBAL COLOR PATTERN: Green for Available, Red for Unavailable
        const toggleButtonColor = property.available ? 'btn-outline-success' : 'btn-outline-danger';
        const toggleButtonText = property.available ? 'Make Unavailable' : 'Make Available';
        const toggleIcon = property.available ? 'on' : 'off';
        
        let imageUrl = property.mainImage;
        if (imageUrl && !imageUrl.startsWith('http') && !imageUrl.startsWith('images/')) {
            imageUrl = imageUrl.startsWith('/') ? imageUrl : '/' + imageUrl;
        }
        
        html += `
            <div class="card mb-3">
                <div class="card-body">
                    <div class="row">
                        <div class="col-md-3">
                            <img src="${imageUrl || 'images/s.png'}" class="img-fluid rounded" alt="${property.title}" style="height: 120px; object-fit: cover; width: 100%;">
                        </div>
                        <div class="col-md-6">
                            <h6 class="card-title">${property.title}</h6>
                            <p class="card-text text-muted">
                                <i class="bi bi-geo-alt"></i> ${property.location}
                            </p>
                            <p class="card-text">
                                <i class="bi bi-house"></i> ${property.bedrooms} BHK • 
                                <i class="bi bi-rulers"></i> ${property.area} sq ft
                            </p>
                            <p class="card-text text-success fw-bold">${property.priceDisplay}/month</p>
                            <p class="card-text">
                                <strong>Status:</strong> ${availabilityBadge}
                            </p>
                            <small class="text-muted">Added: ${new Date(property.createdAt).toLocaleDateString()}</small>
                        </div>
                        <div class="col-md-3 text-end">
                            <div class="btn-group-vertical w-100">
                                <button class="btn btn-outline-primary btn-sm mb-1" onclick="viewPropertyDetails('${property._id}')">
                                    View Details
                                </button>
                                <button class="btn btn-outline-success btn-sm mb-1" onclick="editProperty('${property._id}')">
                                    <i class="bi bi-pencil"></i> Edit
                                </button>
                                <button class="btn ${toggleButtonColor} btn-sm mb-1" onclick="toggleAvailability('${property._id}', ${!property.available})">
                                    <i class="bi bi-toggle-${toggleIcon}"></i> 
                                    ${toggleButtonText}
                                </button>
                                <button class="btn btn-outline-danger btn-sm" onclick="deleteProperty('${property._id}')">
                                    <i class="bi bi-trash"></i> Delete
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// Add these functions to handle button clicks
async function viewPropertyDetails(propertyId) {
    window.location.href = `landlord-property-view.html?id=${propertyId}`;
}

async function editProperty(propertyId) {
    console.log('✏️ Editing property:', propertyId);
    
    // Use the same approach as manage-properties.js
    window.location.href = `add-property.html?edit=${propertyId}`;
}

async function toggleAvailability(propertyId, newStatus) {
    try {
        const result = await callMongoDBApi(`properties/${propertyId}`, 'PATCH', {
            available: newStatus
        });
        
        if (result.success) {
            alert(`Property ${newStatus ? 'made available' : 'made unavailable'} successfully!`);
            loadPropertiesTab(); // Reload the properties
            updateStatsCards(); // Update stats
        } else {
            alert('Failed to update property availability: ' + result.message);
        }
    } catch (error) {
        console.error('Error toggling availability:', error);
        alert('Error updating property availability');
    }
}

async function deleteProperty(propertyId) {
    if (confirm('Are you sure you want to delete this property? This action cannot be undone.')) {
        try {
            const result = await callMongoDBApi(`properties/${propertyId}`, 'DELETE');
            
            if (result.success) {
                alert('Property deleted successfully!');
                loadPropertiesTab(); // Reload the properties
                updateStatsCards(); // Update stats
                updateNavBadges(); // Update badges
            } else {
                alert('Failed to delete property: ' + result.message);
            }
        } catch (error) {
            console.error('Error deleting property:', error);
            alert('Error deleting property');
        }
    }
}

// In landlord-dashboard.js - UPDATE THE loadBookingsTab FUNCTION

async function loadBookingsTab() {
    console.log('📅 Loading bookings tab from MongoDB...');
    const container = document.getElementById('ownerBookingsList');
    
    if (!container) {
        console.error('❌ Bookings container not found');
        return;
    }

    try {
        // Load ALL bookings from MongoDB
        const bookingsResponse = await fetch('http://localhost:3000/api/bookings');
        const bookingsResult = await bookingsResponse.json();
        
        let ownerBookings = [];
        
        if (bookingsResult.success) {
            const allBookings = bookingsResult.data;
            // Filter bookings for this landlord's properties
            ownerBookings = allBookings.filter(booking => {
                return ownerProperties.some(property => property._id === booking.propertyId);
            });
            console.log('✅ Bookings loaded for dashboard:', ownerBookings.length);
        }

        if (ownerBookings.length === 0) {
            container.innerHTML = `
                <div class="text-center py-5">
                    <i class="bi bi-calendar-check fs-1 text-muted"></i>
                    <h5 class="text-muted mt-2">No Bookings Yet</h5>
                    <p class="text-muted">When tenants submit requests for your properties, they will appear here.</p>
                    <div class="mt-3">
                        <a href="manage-bookings.html" class="btn btn-outline-primary btn-sm">Go to Manage Bookings</a>
                    </div>
                </div>
            `;
            return;
        }

        let html = '';
        
        // Sort by newest first and show only recent 5 bookings
        const recentBookings = ownerBookings
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 5);

        recentBookings.forEach(booking => {
            const statusBadge = getBookingStatusBadge(booking.status);
            const typeBadge = getBookingTypeBadge(booking.type);
            
            html += `
                <div class="card mb-3">
                    <div class="card-body">
                        <div class="row">
                            <div class="col-md-8">
                                <h6 class="card-title">${booking.propertyTitle}</h6>
                                <p class="card-text text-muted mb-2">
                                    <i class="bi bi-geo-alt"></i> ${booking.propertyLocation}
                                </p>
                                <p class="card-text mb-1">
                                    <strong>From:</strong> ${booking.userEmail}
                                </p>
                                <p class="card-text mb-1">
                                    <strong>Type:</strong> ${typeBadge}
                                    <span class="ms-3"><strong>Status:</strong> ${statusBadge}</span>
                                </p>
                                ${booking.message ? `
                                    <p class="card-text text-muted small mt-2">
                                        <strong>Message:</strong> ${booking.message.substring(0, 100)}${booking.message.length > 100 ? '...' : ''}
                                    </p>
                                ` : ''}
                                <small class="text-muted">Submitted: ${formatDashboardDate(booking.createdAt)}</small>
                            </div>
                            <div class="col-md-4 text-end">
                                <p class="card-text text-success fw-bold">${booking.propertyPrice}</p>
                                <div class="btn-group-vertical w-100">
                                    <a href="manage-bookings.html" class="btn btn-outline-primary btn-sm mb-1">
                                        <i class="bi bi-eye"></i> View Details
                                    </a>
                                    ${booking.status === 'pending' ? `
                                        <a href="manage-bookings.html" class="btn btn-outline-warning btn-sm">
                                            <i class="bi bi-clock"></i> Respond
                                        </a>
                                    ` : ''}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });

        // Add "View All" link if there are more bookings
        if (ownerBookings.length > 5) {
            html += `
                <div class="text-center mt-3">
                    <a href="manage-bookings.html" class="btn btn-outline-primary">
                        <i class="bi bi-list"></i> View All ${ownerBookings.length} Bookings
                    </a>
                </div>
            `;
        }

        container.innerHTML = html;

    } catch (error) {
        console.error('❌ Error loading bookings tab:', error);
        container.innerHTML = `
            <div class="alert alert-danger">
                <h5>Error Loading Bookings</h5>
                <p>Failed to load your bookings. Please try again.</p>
                <button class="btn btn-primary" onclick="loadBookingsTab()">Retry</button>
            </div>
        `;
    }
}

// ADD THESE HELPER FUNCTIONS TO landlord-dashboard.js

function getBookingStatusBadge(status) {
    const badges = {
        'pending': '<span class="badge bg-warning">Pending</span>',
        'confirmed': '<span class="badge bg-success">Confirmed</span>',
        'cancelled': '<span class="badge bg-danger">Cancelled</span>',
        'completed': '<span class="badge bg-info">Completed</span>'
    };
    return badges[status] || '<span class="badge bg-secondary">Unknown</span>';
}

function getBookingTypeBadge(type) {
    const badges = {
        'enquiry': '<span class="badge bg-info">Enquiry</span>',
        'visit': '<span class="badge bg-primary">Visit Request</span>',
        'booking': '<span class="badge bg-success">Booking Request</span>'
    };
    return badges[type] || '<span class="badge bg-secondary">Unknown</span>';
}

function formatDashboardDate(dateString) {
    if (!dateString) return 'Not specified';
    
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

async function loadProfileTab() {
    console.log('👤 Loading profile tab...');
    const container = document.getElementById('ownerProfileInfo');
    
    const userId = sessionStorage.getItem('userId');
    
    try {
        const result = await callMongoDBApi(`landlord/profile/${userId}`);
        
        if (result.success) {
            const landlord = result.data;
            
            const html = `
                <div class="row">
                    <div class="col-md-8">
                        <div class="card mb-4">
                            <div class="card-header">
                                <h5 class="mb-0">Personal Information</h5>
                            </div>
                            <div class="card-body">
                                <p><strong>Name:</strong> ${landlord.firstName} ${landlord.lastName}</p>
                                <p><strong>Email:</strong> ${landlord.email}</p>
                                <p><strong>Phone:</strong> ${landlord.phone}</p>
                                ${landlord.companyName ? `<p><strong>Company:</strong> ${landlord.companyName}</p>` : ''}
                                <p><strong>Member Since:</strong> ${new Date(landlord.createdAt).toLocaleDateString()}</p>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-4">
                        <div class="card">
                            <div class="card-body text-center">
                                <div class="bg-primary rounded-circle d-inline-flex align-items-center justify-content-center mb-3" style="width: 80px; height: 80px;">
                                    <i class="bi bi-person text-white fs-3"></i>
                                </div>
                                <h5>${landlord.firstName} ${landlord.lastName}</h5>
                                <p class="text-muted">Landlord</p>
                                <div class="mt-3">
                                    <a href="landlord-edit-profile.html" class="btn btn-warning btn-sm me-2">Edit Profile</a>
                                    <a href="landlord-delete-account.html" class="btn btn-outline-danger btn-sm">Delete Account</a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            
            container.innerHTML = html;
        }
    } catch (error) {
        console.error('Error loading profile:', error);
        container.innerHTML = '<div class="alert alert-danger">Error loading profile</div>';
    }
}

// MongoDB API call function
async function callMongoDBApi(endpoint, method = 'GET', data = null) {
    try {
        const options = {
            method: method,
            headers: {
                'Content-Type': 'application/json',
            }
        };
        
        if (data && method !== 'GET') {
            options.body = JSON.stringify(data);
        }
        
        const response = await fetch(`http://localhost:3000/api/${endpoint}`, options);
        return await response.json();
    } catch (error) {
        console.error('API call failed:', error);
        return { success: false, message: 'Server connection failed' };
    }
}

// In landlord-dashboard.js - UPDATE THE updateNavBadges FUNCTION

async function updateNavBadges() {
    const propertiesCountElement = document.getElementById('propertiesCount');
    const bookingsCountElement = document.getElementById('bookingsCount');
    
    if (propertiesCountElement) {
        propertiesCountElement.textContent = ownerProperties.length;
    }
    
    if (bookingsCountElement) {
        try {
            // Load bookings count from MongoDB
            const bookingsResponse = await fetch('http://localhost:3000/api/bookings');
            const bookingsResult = await bookingsResponse.json();
            
            let bookingsCount = 0;
            
            if (bookingsResult.success) {
                const allBookings = bookingsResult.data;
                const ownerBookings = allBookings.filter(booking => {
                    return ownerProperties.some(property => property._id === booking.propertyId);
                });
                bookingsCount = ownerBookings.length;
            }
            
            bookingsCountElement.textContent = bookingsCount;
            console.log('✅ Updated nav badges - Bookings:', bookingsCount);
            
        } catch (error) {
            console.error('❌ Error updating bookings count for nav badge:', error);
            bookingsCountElement.textContent = '0';
        }
    }
}

// FIXED: View Property Details function
async function viewPropertyDetails(propertyId) {
    console.log('🔍 Viewing property details for:', propertyId);
    window.location.href = `property-details.html?id=${propertyId}`;
}

function updateUserEmail() {
    const userEmail = sessionStorage.getItem('userEmail');
    const userEmailElement = document.getElementById('userEmail');
    if (userEmailElement && userEmail) {
        userEmailElement.textContent = userEmail;
    }
}

function logout() {
    sessionStorage.removeItem('isLoggedIn');
    sessionStorage.removeItem('userEmail');
    sessionStorage.removeItem('userType');
    sessionStorage.removeItem('userId');
    localStorage.removeItem('currentUser');
    window.location.href = 'index.html';
}

// Make functions globally available
window.switchTab = switchTab;
window.loadPropertiesTab = loadPropertiesTab;
window.logout = logout;