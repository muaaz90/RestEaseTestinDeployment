// tenant-dashboard.js - Dashboard functionality for tenants (MongoDB Version)

document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    if (!isLoggedIn) {
        window.location.href = 'tenant-login.html';
        return;
    }

    // Initialize dashboard
    initializeDashboard();
    loadDashboardData();
    updateUserEmail();
});

function initializeDashboard() {
    console.log('🔄 Initializing tenant dashboard...');
    
    // Debug the bookings flow
    debugBookingsFlow();
    
    // Load properties data first
    loadPropertiesData();
    
    // Set up tab event listeners
    setupTabListeners();
    
    // Initialize user-specific data
    initializeUserData();
    
    // Update navigation badges
    updateNavBadges();
}

function initializeUserData() {
    const userId = sessionStorage.getItem('userId');
    if (!userId) {
        console.error('❌ No user ID found in sessionStorage');
        return;
    }
    
    console.log('👤 Initializing data for user:', userId);
    
    // Initialize user-specific wishlist if it doesn't exist
    const userWishlistKey = `wishlist_${userId}`;
    let userWishlist = JSON.parse(localStorage.getItem(userWishlistKey) || '[]');
    if (userWishlist.length === 0) {
        localStorage.setItem(userWishlistKey, JSON.stringify([]));
        console.log('✅ Initialized empty wishlist for new user');
    }
    
    // Initialize user-specific bookings if it doesn't exist
    const userBookingsKey = `bookings_${userId}`;
    let userBookings = JSON.parse(localStorage.getItem(userBookingsKey) || '[]');
    if (userBookings.length === 0) {
        localStorage.setItem(userBookingsKey, JSON.stringify([]));
        console.log('✅ Initialized empty bookings for new user');
    }
}

// NEW: MongoDB API call function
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

// NEW: Fetch user profile from MongoDB
async function fetchUserProfile(userId) {
    try {
        console.log('📡 Fetching user profile from MongoDB for ID:', userId);
        
        const result = await callMongoDBApi(`tenant/profile/${userId}`);
        
        if (result.success) {
            console.log('✅ User profile fetched successfully:', result.data);
            return result.data;
        } else {
            console.error('❌ Failed to fetch user profile:', result.message);
            // Fallback to localStorage data
            return getLocalStorageUserData();
        }
    } catch (error) {
        console.error('❌ Error fetching user profile:', error);
        return getLocalStorageUserData();
    }
}

// Helper function to get user data from localStorage as fallback
function getLocalStorageUserData() {
    const userEmail = sessionStorage.getItem('userEmail');
    const userId = sessionStorage.getItem('userId');
    
    // Try to get user data from different storage locations
    let userData = JSON.parse(localStorage.getItem('currentUser') || '{}');
    
    // If currentUser is empty, try to find user in users list
    if (!userData.email && userId) {
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        userData = users.find(user => user.id === userId) || {};
    }
    
    // If still no data, use session storage
    if (!userData.email && userEmail) {
        userData.email = userEmail;
    }
    
    return userData;
}

function getUserSpecificData(key) {
    const userId = sessionStorage.getItem('userId');
    if (!userId) {
        console.error('❌ No user ID found for getting data');
        return null;
    }
    
    const userKey = `${key}_${userId}`;
    return JSON.parse(localStorage.getItem(userKey) || '[]');
}

function setUserSpecificData(key, data) {
    const userId = sessionStorage.getItem('userId');
    if (!userId) {
        console.error('❌ No user ID found for setting data');
        return;
    }
    
    const userKey = `${key}_${userId}`;
    localStorage.setItem(userKey, JSON.stringify(data));
}

async function loadPropertiesData() {
    try {
        console.log('🔄 Loading properties from MongoDB...');
        const response = await fetch('http://localhost:3000/api/properties');
        const result = await response.json();
        
        if (result.success) {
            localStorage.setItem('propertiesData', JSON.stringify(result.data));
            console.log(`✅ Loaded ${result.data.length} properties from MongoDB`);
        } else {
            console.error('❌ Failed to load properties from MongoDB, using fallback');
            loadFallbackProperties();
        }
    } catch (error) {
        console.error('❌ Error loading properties from MongoDB:', error);
        loadFallbackProperties();
    }
}


async function loadDashboardData() {
    console.log('📊 Loading dashboard data...');
    
    // Update stats cards
    updateStatsCards();
    
    // Load initial tab content
    await loadProfileTab(); // Make this async since it fetches from MongoDB
    loadBookingsTab();
    loadWishlistTab();
}

async function updateStatsCards() {
    // Get user-specific wishlist count (still localStorage)
    const wishlist = getUserSpecificData('wishlist');
    const wishlistCount = wishlist.length;
    
    // Get user-specific bookings data FROM MONGODB
    let totalBookings = 0;
    let pendingBookings = 0;
    let confirmedBookings = 0;
    
    try {
        const userId = sessionStorage.getItem('userId');
        const response = await fetch(`http://localhost:3000/api/bookings/tenant/${userId}`);
        const result = await response.json();
        
        if (result.success) {
            const bookings = result.data;
            totalBookings = bookings.length;
            pendingBookings = bookings.filter(b => b.status === 'pending').length;
            confirmedBookings = bookings.filter(b => b.status === 'confirmed').length;
            
            console.log('📈 MongoDB Stats:', { totalBookings, pendingBookings, confirmedBookings });
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        console.error('❌ Error fetching stats from MongoDB, using localStorage:', error);
        // Fallback to localStorage
        const bookings = getUserSpecificData('bookings');
        totalBookings = bookings.length;
        pendingBookings = bookings.filter(b => b.status === 'pending').length;
        confirmedBookings = bookings.filter(b => b.status === 'confirmed').length;
    }
    
    // Update the stats cards
    document.getElementById('totalBookings').textContent = totalBookings;
    document.getElementById('pendingBookings').textContent = pendingBookings;
    document.getElementById('confirmedBookings').textContent = confirmedBookings;
    document.getElementById('wishlistCount').textContent = wishlistCount;
}

function setupTabListeners() {
    // Add event listeners for tab changes
    const tabButtons = document.querySelectorAll('#dashboardTabs button[data-bs-toggle="tab"]');
    tabButtons.forEach(button => {
        button.addEventListener('show.bs.tab', async function(event) {
            const targetTab = event.target.getAttribute('data-bs-target');
            console.log('🔍 Switching to tab:', targetTab);
            
            // Load content for the activated tab
            switch(targetTab) {
                case '#bookings':
                    loadBookingsTab();
                    break;
                case '#wishlist':
                    loadWishlistTab();
                    break;
                case '#profile':
                    await loadProfileTab(); // Make this async for MongoDB fetch
                    break;
            }
        });
    });
}


// Helper functions for booking display
// Add this function - Booking Status Badge
function getBookingStatusBadge(status) {
    const badges = {
        'pending': '<span class="badge bg-warning">Pending</span>',
        'confirmed': '<span class="badge bg-success">Confirmed</span>',
        'cancelled': '<span class="badge bg-danger">Cancelled</span>',
        'completed': '<span class="badge bg-info">Completed</span>'
    };
    return badges[status] || '<span class="badge bg-secondary">Unknown</span>';
}

// Add this function - Updated Date Formatting
function formatDate(dateString) {
    if (!dateString) return 'Not specified';
    
    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) {
            return 'Invalid date';
        }
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    } catch (error) {
        console.error('Error formatting date:', error);
        return 'Date error';
    }
}
// tenant-dashboard.js - UPDATED for proper booking display

async function loadBookingsTab() {
    console.log('📅 Loading bookings tab from MongoDB...');
    const bookingsList = document.getElementById('bookingsList');
    
    // Show loading state
    bookingsList.innerHTML = `
        <div class="text-center py-4">
            <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Loading bookings...</span>
            </div>
            <p class="mt-2 text-muted">Loading your bookings...</p>
        </div>
    `;
    
    try {
        // Get user-specific bookings from MongoDB
        const userId = sessionStorage.getItem('userId');
        console.log('🔍 Fetching bookings for user:', userId);
        
        if (!userId) {
            throw new Error('User ID not found');
        }
        
        const response = await fetch(`http://localhost:3000/api/bookings/tenant/${userId}`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        console.log('📋 API Response:', result);
        
        let bookings = [];
        
        if (result.success && result.data) {
            bookings = result.data;
            console.log('✅ Bookings loaded from MongoDB:', bookings.length, 'bookings found');
        } else {
            throw new Error(result.message || 'Failed to fetch bookings');
        }
        
        if (bookings.length === 0) {
            bookingsList.innerHTML = `
                <div class="text-center py-5">
                    <i class="bi bi-calendar-x fs-1 text-muted"></i>
                    <h4 class="mt-3 text-muted">No Bookings Yet</h4>
                    <p class="text-muted">You haven't made any booking requests yet. Start exploring properties!</p>
                    <a href="index.html" class="btn btn-primary">Browse Properties</a>
                </div>
            `;
            return;
        }
        
        let bookingsHTML = '<div class="row">';
        
        // Sort bookings by date (newest first)
        bookings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        
        
        bookings.forEach(booking => {
            const statusBadge = getBookingStatusBadge(booking.status);
            const typeBadge = getBookingTypeBadge(booking.type);
            
            // Use MongoDB _id for cancellation
            const bookingId = booking._id || booking.id;
            
            // Format dates properly
            const visitDate = booking.visitDate ? formatDate(booking.visitDate) : '';
            const createdAt = formatDate(booking.createdAt);
            
            bookingsHTML += `
                <div class="col-12 mb-3">
                    <div class="card">
                        <div class="card-body">
                            <div class="row">
                                <div class="col-md-8">
                                    <h5 class="card-title">${booking.propertyTitle || 'Unknown Property'}</h5>
                                    <p class="card-text text-muted">
                                        <i class="bi bi-geo-alt"></i> ${booking.propertyLocation || 'Location not specified'}
                                    </p>
                                    <p class="card-text">
                                        <strong>Request Type:</strong> ${typeBadge}
                                        <span class="ms-3"><strong>Status:</strong> ${statusBadge}</span>
                                    </p>
                                    ${visitDate ? `
                                        <p class="card-text">
                                            <strong>Preferred Visit:</strong> ${visitDate} at ${booking.visitTime || 'Not specified'}
                                        </p>
                                    ` : ''}
                                    ${booking.message ? `
                                        <p class="card-text">
                                            <strong>Your Message:</strong> ${booking.message}
                                        </p>
                                    ` : ''}
                                    ${booking.ownerResponse ? `
                                        <div class="alert alert-info mt-2">
                                            <strong>Owner's Response:</strong> ${booking.ownerResponse}
                                        </div>
                                    ` : ''}
                                    <small class="text-muted">Submitted: ${createdAt}</small>
                                </div>
                                <div class="col-md-4 text-end">
                                    <p class="card-text text-success fw-bold">${booking.propertyPrice || 'Price not specified'}/month</p>
                                    <div class="btn-group-vertical w-100">
                                        <button class="btn btn-outline-primary btn-sm mb-1" onclick="viewPropertyDetails('${booking.propertyId}')">
                                            <i class="bi bi-eye"></i> View Property
                                        </button>
                                        ${booking.status === 'pending' ? `
                                            <button class="btn btn-outline-danger btn-sm" onclick="cancelBooking('${bookingId}')">
                                                <i class="bi bi-x"></i> Cancel Request
                                            </button>
                                        ` : ''}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });
        
        bookingsHTML += '</div>';
        bookingsList.innerHTML = bookingsHTML;
        
    } catch (error) {
        console.error('❌ Error loading bookings from MongoDB:', error);
        
        // COMPLETE fallback to localStorage
        console.log('🔄 Falling back to localStorage...');
        const bookings = getUserSpecificData('bookings');
        console.log('📋 LocalStorage bookings:', bookings);
        
        if (!bookings || bookings.length === 0) {
            bookingsList.innerHTML = `
                <div class="text-center py-5">
                    <i class="bi bi-calendar-x fs-1 text-muted"></i>
                    <h4 class="mt-3 text-muted">No Bookings Yet</h4>
                    <p class="text-muted">You haven't made any booking requests yet. Start exploring properties!</p>
                    <a href="index.html" class="btn btn-primary">Browse Properties</a>
                </div>
            `;
            return;
        }
        
        let bookingsHTML = '<div class="row">';
        bookings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        
// Inside the bookingsHTML generation in loadBookingsTab(), enhance the display:
bookings.forEach(booking => {
    const statusBadge = getBookingStatusBadge(booking.status);
    const typeBadge = getBookingTypeBadge(booking.type);
    
    const bookingId = booking._id || booking.id;
    const visitDate = booking.visitDate ? formatDate(booking.visitDate) : '';
    const createdAt = formatDate(booking.createdAt);
    
    // Add prominent display for confirmed bookings
    const isConfirmed = booking.status === 'confirmed';
    const confirmedAlert = isConfirmed ? `
        <div class="alert alert-success mt-2">
            <h6><i class="bi bi-check-circle-fill"></i> Request Confirmed!</h6>
            <p class="mb-1"><strong>Landlord's Response:</strong> ${booking.ownerResponse || 'Your request has been accepted!'}</p>
            ${booking.visitDate ? `<p class="mb-0"><strong>Don't forget your visit:</strong> ${visitDate} at ${booking.visitTime || 'the scheduled time'}</p>` : ''}
        </div>
    ` : '';

    bookingsHTML += `
        <div class="col-12 mb-3">
            <div class="card ${isConfirmed ? 'border-success' : ''}">
                <div class="card-body">
                    ${isConfirmed ? confirmedAlert : ''}
                    <div class="row">
                        <div class="col-md-8">
                            <h5 class="card-title">${booking.propertyTitle || 'Unknown Property'}</h5>
                            <p class="card-text text-muted">
                                <i class="bi bi-geo-alt"></i> ${booking.propertyLocation || 'Location not specified'}
                            </p>
                            <p class="card-text">
                                <strong>Request Type:</strong> ${typeBadge}
                                <span class="ms-3"><strong>Status:</strong> ${statusBadge}</span>
                            </p>
                            ${visitDate && !isConfirmed ? `
                                <p class="card-text">
                                    <strong>Preferred Visit:</strong> ${visitDate} at ${booking.visitTime || 'Not specified'}
                                </p>
                            ` : ''}
                            ${booking.message ? `
                                <p class="card-text">
                                    <strong>Your Message:</strong> ${booking.message}
                                </p>
                            ` : ''}
                            ${booking.ownerResponse && !isConfirmed ? `
                                <div class="alert alert-info mt-2">
                                    <strong>Owner's Response:</strong> ${booking.ownerResponse}
                                </div>
                            ` : ''}
                            <small class="text-muted">Submitted: ${createdAt}</small>
                        </div>
                        <div class="col-md-4 text-end">
                            <p class="card-text text-success fw-bold">${booking.propertyPrice || 'Price not specified'}/month</p>
                            <div class="btn-group-vertical w-100">
                                <button class="btn btn-outline-primary btn-sm mb-1" onclick="viewPropertyDetails('${booking.propertyId}')">
                                    <i class="bi bi-eye"></i> View Property
                                </button>
                                ${booking.status === 'pending' ? `
                                    <button class="btn btn-outline-danger btn-sm" onclick="cancelBooking('${bookingId}')">
                                        <i class="bi bi-x"></i> Cancel Request
                                    </button>
                                ` : ''}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
});
        
        bookingsHTML += '</div>';
        bookingsList.innerHTML = bookingsHTML;
    }
}

function getBookingTypeBadge(type) {
    const badges = {
        'enquiry': '<span class="badge bg-info">Enquiry</span>',
        'visit': '<span class="badge bg-primary">Visit Request</span>',
        'booking': '<span class="badge bg-success">Booking Request</span>'
    };
    return badges[type] || '<span class="badge bg-secondary">Unknown</span>';
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function viewPropertyDetails(propertyId) {
    window.location.href = `property-details.html?id=${propertyId}`;
}

async function cancelBooking(bookingId) {
    if (confirm('Are you sure you want to cancel this booking request?')) {
        try {
            console.log('🗑️ Attempting to cancel booking:', bookingId);
            
            // Send DELETE request instead of PATCH
            const response = await fetch(`http://localhost:3000/api/bookings/${bookingId}`, {
                method: 'DELETE'
            });
            
            const result = await response.json();
            
            if (result.success) {
                showDashboardAlert('Booking request cancelled successfully', 'success');
                // Reload the bookings tab
                await loadBookingsTab();
                await updateStatsCards();
                updateNavBadges();
            } else {
                throw new Error(result.message);
            }
        } catch (error) {
            console.error('❌ Error cancelling booking from MongoDB:', error);
            
            // Fallback to localStorage method
            console.log('🔄 Falling back to localStorage cancellation...');
            const id = isNaN(bookingId) ? bookingId : parseInt(bookingId);
            
            // Remove from tenant's bookings
            let userBookings = getUserSpecificData('bookings');
            userBookings = userBookings.filter(b => b.id !== id && b._id !== bookingId);
            setUserSpecificData('bookings', userBookings);
            
            // Remove from global bookings
            let allBookings = JSON.parse(localStorage.getItem('bookings') || '[]');
            allBookings = allBookings.filter(b => b.id !== id && b._id !== bookingId);
            localStorage.setItem('bookings', JSON.stringify(allBookings));
            
            showDashboardAlert('Booking request cancelled successfully', 'success');
            loadBookingsTab();
            updateStatsCards();
            updateNavBadges();
        }
    }
}

// ... (rest of the code remains the same)
// UPDATED: Load wishlist tab with MongoDB data
async function loadWishlistTab() {
    console.log('❤️ Loading wishlist tab from MongoDB...');
    const wishlistList = document.getElementById('wishlistList');
    
    // Show loading state
    wishlistList.innerHTML = `
        <div class="text-center py-4">
            <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Loading wishlist...</span>
            </div>
            <p class="mt-2 text-muted">Loading your wishlist...</p>
        </div>
    `;
    
    const userId = sessionStorage.getItem('userId');
    if (!userId) {
        wishlistList.innerHTML = `
            <div class="alert alert-danger text-center">
                <h4>Authentication Error</h4>
                <p>Please login to view your wishlist.</p>
                <a href="tenant-login.html" class="btn btn-primary">Login</a>
            </div>
        `;
        return;
    }
    
    try {
        // Get wishlist from MongoDB API
        const wishlistData = await getWishlistFromAPI(userId);
        console.log('📋 Wishlist data from MongoDB:', wishlistData);
        
        if (wishlistData.length === 0) {
            wishlistList.innerHTML = `
                <div class="text-center py-5">
                    <i class="bi bi-heart fs-1 text-muted"></i>
                    <h4 class="mt-3 text-muted">Your Wishlist is Empty</h4>
                    <p class="text-muted">Start exploring properties and add them to your wishlist!</p>
                    <a href="index.html" class="btn btn-primary">Browse Properties</a>
                </div>
            `;
            return;
        }
        
        let wishlistHTML = '<div class="row">';
        let displayedProperties = 0;
        
        wishlistData.forEach(item => {
            if (item.property) {
                displayedProperties++;
                const property = item.property;
                const availabilityBadge = property.available ? 
                    '<span class="badge bg-success">Available</span>' : 
                    '<span class="badge bg-danger">Not Available</span>';
                
                let imageUrl = property.mainImage;
                if (imageUrl && !imageUrl.startsWith('http') && !imageUrl.startsWith('images/')) {
                    imageUrl = imageUrl.startsWith('/') ? imageUrl : '/' + imageUrl;
                }
                
                wishlistHTML += `
                    <div class="col-md-4 mb-4">
                        <div class="card property-card h-100">
                            <img src="${imageUrl || 'images/s.png'}" class="card-img-top" alt="${property.title}" style="height: 200px; object-fit: cover;">
                            <div class="card-body d-flex flex-column">
                                <div class="d-flex justify-content-between align-items-start mb-2">
                                    <h5 class="card-title">${property.title}</h5>
                                    ${availabilityBadge}
                                </div>
                                <p class="card-text text-muted">
                                    <i class="bi bi-geo-alt"></i> ${property.location}
                                </p>
                                <div class="mb-2">
                                    <small class="text-muted">
                                        <i class="bi bi-house"></i> ${property.bedrooms} BHK • 
                                        <i class="bi bi-rulers"></i> ${property.area} sq ft
                                    </small>
                                </div>
                                <p class="card-text text-success fw-bold fs-5">${property.priceDisplay}/month</p>
                                <p class="card-text text-muted small">${property.description.substring(0, 100)}...</p>
                                <div class="mt-auto">
                                    <div class="d-flex gap-2">
                                        <a href="property-details.html?id=${property._id}" class="btn btn-primary flex-fill">View Details</a>
                                        <button class="btn btn-danger" onclick="removeFromWishlist('${property._id}')" title="Remove from Wishlist">
                                            <i class="bi bi-heart-fill"></i>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            }
        });
        
        wishlistHTML += '</div>';
        wishlistList.innerHTML = wishlistHTML;
        
        console.log(`✅ Wishlist loaded: ${displayedProperties} properties found`);
        
    } catch (error) {
        console.error('❌ Error loading wishlist from MongoDB:', error);
        wishlistList.innerHTML = `
            <div class="alert alert-danger text-center">
                <h4>Error Loading Wishlist</h4>
                <p>Failed to load your wishlist. Please try again later.</p>
                <button class="btn btn-primary" onclick="loadWishlistTab()">Retry</button>
            </div>
        `;
    }
}

// UPDATED: Remove from wishlist using MongoDB
async function removeFromWishlist(propertyId) {
    console.log(`🗑️ Removing property ${propertyId} from wishlist`);
    
    const userId = sessionStorage.getItem('userId');
    if (!userId) {
        showDashboardAlert('Please login to manage wishlist', 'danger');
        return;
    }
    
    try {
        const result = await removeFromWishlistAPI(userId, propertyId);
        
        if (result.success) {
            showDashboardAlert('Property removed from wishlist', 'success');
            // Reload the wishlist tab
            await loadWishlistTab();
            await updateStatsCards();
            await updateNavBadges();
            // Also reload profile tab to update counts
            await loadProfileTab();
        } else {
            showDashboardAlert(result.message || 'Error removing from wishlist', 'danger');
        }
    } catch (error) {
        console.error('Error removing from wishlist:', error);
        showDashboardAlert('Error removing from wishlist', 'danger');
    }
}

// UPDATED: Clear wishlist using MongoDB
async function clearWishlist() {
    if (confirm('Are you sure you want to clear your entire wishlist? This action cannot be undone.')) {
        const userId = sessionStorage.getItem('userId');
        if (!userId) {
            showDashboardAlert('Please login to manage wishlist', 'danger');
            return;
        }
        
        try {
            // Get current wishlist
            const wishlistData = await getWishlistFromAPI(userId);
            
            // Remove each item individually
            for (const item of wishlistData) {
                await removeFromWishlistAPI(userId, item.propertyId);
            }
            
            showDashboardAlert('Wishlist cleared successfully', 'success');
            await loadWishlistTab();
            await updateStatsCards();
            await updateNavBadges();
            await loadProfileTab();
            
        } catch (error) {
            console.error('Error clearing wishlist:', error);
            showDashboardAlert('Error clearing wishlist', 'danger');
        }
    }
}

// UPDATED: Stats cards to use MongoDB
async function updateStatsCards() {
    const userId = sessionStorage.getItem('userId');
    if (!userId) return;
    
    try {
        // Get wishlist count from MongoDB
        const wishlistData = await getWishlistFromAPI(userId);
        const wishlistCount = wishlistData.length;
        
        // Get bookings data from MongoDB
        let totalBookings = 0;
        let pendingBookings = 0;
        let confirmedBookings = 0;
        
        const bookingsResponse = await fetch(`http://localhost:3000/api/bookings/tenant/${userId}`);
        const bookingsResult = await bookingsResponse.json();
        
        if (bookingsResult.success) {
            const bookings = bookingsResult.data;
            totalBookings = bookings.length;
            pendingBookings = bookings.filter(b => b.status === 'pending').length;
            confirmedBookings = bookings.filter(b => b.status === 'confirmed').length;
        }
        
        // Update the stats cards
        document.getElementById('totalBookings').textContent = totalBookings;
        document.getElementById('pendingBookings').textContent = pendingBookings;
        document.getElementById('confirmedBookings').textContent = confirmedBookings;
        document.getElementById('wishlistCount').textContent = wishlistCount;
        
        console.log('📈 Updated Stats:', { totalBookings, pendingBookings, confirmedBookings, wishlistCount });
        
    } catch (error) {
        console.error('❌ Error updating stats from MongoDB:', error);
        // Fallback to localStorage (you can remove this later)
        const wishlist = getUserSpecificData('wishlist');
        const wishlistCount = wishlist.length;
        
        const bookings = getUserSpecificData('bookings');
        const totalBookings = bookings.length;
        const pendingBookings = bookings.filter(b => b.status === 'pending').length;
        const confirmedBookings = bookings.filter(b => b.status === 'confirmed').length;
        
        document.getElementById('totalBookings').textContent = totalBookings;
        document.getElementById('pendingBookings').textContent = pendingBookings;
        document.getElementById('confirmedBookings').textContent = confirmedBookings;
        document.getElementById('wishlistCount').textContent = wishlistCount;
    }
}

// UPDATED: Profile tab to use MongoDB
async function loadProfileTab() {
    console.log('👤 Loading profile tab from MongoDB...');
    const profileInfo = document.getElementById('profileInfo');
    
    // Show loading state
    profileInfo.innerHTML = `
        <div class="text-center py-5">
            <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Loading profile...</span>
            </div>
            <p class="mt-3 text-muted">Loading your profile...</p>
        </div>
    `;
    
    const userId = sessionStorage.getItem('userId');
    if (!userId) {
        console.error('❌ No user ID found');
        profileInfo.innerHTML = '<div class="alert alert-danger">User ID not found. Please login again.</div>';
        return;
    }
    
    try {
        // Fetch user profile from MongoDB
        const userData = await fetchUserProfile(userId);
        
        // Get wishlist count from MongoDB
        const wishlistData = await getWishlistFromAPI(userId);
        const wishlistCount = wishlistData.length;
        
        // Get bookings count from MongoDB
        let bookingsCount = 0;
        const bookingsResponse = await fetch(`http://localhost:3000/api/bookings/tenant/${userId}`);
        const bookingsResult = await bookingsResponse.json();
        if (bookingsResult.success) {
            bookingsCount = bookingsResult.data.length;
        }
        
        console.log('📋 MongoDB User Data:', userData);
        
        const profileHTML = `
            <div class="row">
                <div class="col-md-8">
                    <div class="card mb-4">
                        <div class="card-header">
                            <h5 class="mb-0">Personal Information</h5>
                        </div>
                        <div class="card-body">
                            <div class="row mb-3">
                                <div class="col-sm-3">
                                    <strong>Full Name:</strong>
                                </div>
                                <div class="col-sm-9">
                                    ${(userData.firstName && userData.lastName) ? 
                                        `${userData.firstName} ${userData.lastName}` : 
                                        'Not set'}
                                </div>
                            </div>
                            <div class="row mb-3">
                                <div class="col-sm-3">
                                    <strong>Email:</strong>
                                </div>
                                <div class="col-sm-9">
                                    ${userData.email || 'Not set'}
                                </div>
                            </div>
                            <div class="row mb-3">
                                <div class="col-sm-3">
                                    <strong>Phone:</strong>
                                </div>
                                <div class="col-sm-9">
                                    ${userData.phone || 'Not set'}
                                </div>
                            </div>
                            <div class="row mb-3">
                                <div class="col-sm-3">
                                    <strong>User Type:</strong>
                                </div>
                                <div class="col-sm-9">
                                    <span class="badge bg-primary">${(userData.userType || 'tenant').toUpperCase()}</span>
                                </div>
                            </div>
                            ${userData.occupation ? `
                            <div class="row mb-3">
                                <div class="col-sm-3">
                                    <strong>Occupation:</strong>
                                </div>
                                <div class="col-sm-9">
                                    ${userData.occupation}
                                </div>
                            </div>
                            ` : ''}
                            ${userData.gender ? `
                            <div class="row mb-3">
                                <div class="col-sm-3">
                                    <strong>Gender:</strong>
                                </div>
                                <div class="col-sm-9">
                                    ${userData.gender.charAt(0).toUpperCase() + userData.gender.slice(1)}
                                </div>
                            </div>
                            ` : ''}
                            <div class="row">
                                <div class="col-sm-3">
                                    <strong>Member Since:</strong>
                                </div>
                                <div class="col-sm-9">
                                    ${userData.createdAt ? 
                                        new Date(userData.createdAt).toLocaleDateString('en-IN', {
                                            year: 'numeric',
                                            month: 'long',
                                            day: 'numeric'
                                        }) : 
                                        'Not available'}
                                </div>
                            </div>
                            ${userData.lastLogin ? `
                            <div class="row mt-3">
                                <div class="col-sm-3">
                                    <strong>Last Login:</strong>
                                </div>
                                <div class="col-sm-9">
                                    ${new Date(userData.lastLogin).toLocaleString('en-IN')}
                                </div>
                            </div>
                            ` : ''}
                        </div>
                    </div>
                    
                    <div class="card">
                        <div class="card-header">
                            <h5 class="mb-0">Quick Actions</h5>
                        </div>
                        <div class="card-body">
                            <div class="d-grid gap-2 d-md-flex">
                                <a href="index.html" class="btn btn-primary me-md-2">Browse Properties</a>
                                <a href="wishlist.html" class="btn btn-outline-primary me-md-2">View Wishlist</a>
                                <button class="btn btn-outline-secondary me-md-2" onclick="editProfile()">Edit Profile</button>
                                <a href="tenant-delete-account.html" class="btn btn-outline-danger">Delete Account</a>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="col-md-4">
                    <div class="card">
                        <div class="card-header">
                            <h5 class="mb-0">Account Summary</h5>
                        </div>
                        <div class="card-body">
                            <div class="text-center mb-4">
                                <div class="bg-primary rounded-circle d-inline-flex align-items-center justify-content-center" style="width: 80px; height: 80px;">
                                    <i class="bi bi-person-fill text-white fs-3"></i>
                                </div>
                            </div>
                            <div class="text-center">
                                <h5>${userData.firstName || 'User'}</h5>
                                <p class="text-muted">${userData.email || 'No email'}</p>
                            </div>
                            <hr>
                            <div class="small">
                                <div class="d-flex justify-content-between mb-2">
                                    <span>Total Bookings:</span>
                                    <strong id="profileTotalBookings">${bookingsCount}</strong>
                                </div>
                                <div class="d-flex justify-content-between mb-2">
                                    <span>Wishlist Items:</span>
                                    <strong id="profileWishlistCount">${wishlistCount}</strong>
                                </div>
                                <div class="d-flex justify-content-between mb-2">
                                    <span>Account Status:</span>
                                    <span class="badge ${userData.status === 'active' ? 'bg-success' : 'bg-warning'}">
                                        ${(userData.status || 'active').toUpperCase()}
                                    </span>
                                </div>
                                <div class="d-flex justify-content-between">
                                    <span>Email Verified:</span>
                                    <span class="badge ${userData.isVerified ? 'bg-success' : 'bg-warning'}">
                                        ${userData.isVerified ? 'VERIFIED' : 'PENDING'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        profileInfo.innerHTML = profileHTML;
        
    } catch (error) {
        console.error('❌ Error loading profile tab:', error);
        profileInfo.innerHTML = `
            <div class="alert alert-danger">
                <h5>Error Loading Profile</h5>
                <p>Failed to load your profile data from the server. Please try refreshing the page.</p>
                <button class="btn btn-primary" onclick="loadProfileTab()">Retry</button>
            </div>
        `;
    }
}

// UPDATED: Navigation badges with MongoDB
async function updateNavBadges() {
    const userId = sessionStorage.getItem('userId');
    if (!userId) return;
    
    try {
        // Get wishlist count from MongoDB
        const wishlistData = await getWishlistFromAPI(userId);
        const wishlistCount = wishlistData.length;
        
        // Get bookings count from MongoDB
        let bookingsCount = 0;
        const bookingsResponse = await fetch(`http://localhost:3000/api/bookings/tenant/${userId}`);
        const bookingsResult = await bookingsResponse.json();
        if (bookingsResult.success) {
            bookingsCount = bookingsResult.data.length;
        }
        
        const bookingsCountElement = document.getElementById('bookingsCount');
        const wishlistCountBadgeElement = document.getElementById('wishlistCountBadge');
        
        if (bookingsCountElement) {
            bookingsCountElement.textContent = bookingsCount;
        }
        if (wishlistCountBadgeElement) {
            wishlistCountBadgeElement.textContent = wishlistCount;
        }
        
        console.log('📛 Updated Nav Badges:', { bookingsCount, wishlistCount });
        
    } catch (error) {
        console.error('❌ Error updating nav badges from MongoDB:', error);
        // Fallback to localStorage
        const wishlist = getUserSpecificData('wishlist');
        const bookings = getUserSpecificData('bookings');
        
        const bookingsCountElement = document.getElementById('bookingsCount');
        const wishlistCountBadgeElement = document.getElementById('wishlistCountBadge');
        
        if (bookingsCountElement) {
            bookingsCountElement.textContent = bookings.length;
        }
        if (wishlistCountBadgeElement) {
            wishlistCountBadgeElement.textContent = wishlist.length;
        }
    }
}

// Utility functions
function getPropertyById(propertyId) {
    const properties = JSON.parse(localStorage.getItem('propertiesData') || '[]');
    return properties.find(p => p.id === propertyId);
}


function updateUserEmail() {
    const userEmail = sessionStorage.getItem('userEmail');
    const userEmailElement = document.getElementById('userEmail');
    if (userEmailElement && userEmail) {
        userEmailElement.textContent = userEmail;
    }
}

function showDashboardAlert(message, type) {
    // Remove existing alerts
    const existingAlert = document.querySelector('.dashboard-alert');
    if (existingAlert) {
        existingAlert.remove();
    }
    
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} dashboard-alert alert-dismissible fade show`;
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    const container = document.querySelector('.container');
    if (container) {
        container.insertBefore(alertDiv, container.firstChild);
    }
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        if (alertDiv.parentNode) {
            alertDiv.remove();
        }
    }, 3000);
}

function editProfile() {
    // Redirect to edit profile page
    window.location.href = 'tenant-edit-profile.html';
}


// Add these functions to your tenant-dashboard.js


// Function to switch between tabs with card navigation
// Fixed Function to switch between tabs with card navigation
function switchTab(tabName) {
    console.log('🔍 Switching to tab:', tabName);
    
    // Update active card
    const navCards = document.querySelectorAll('.tab-nav-card');
    navCards.forEach(card => card.classList.remove('active'));
    document.getElementById(tabName + 'NavCard').classList.add('active');
    
    // Update Bootstrap tabs programmatically
    const tabButtons = document.querySelectorAll('#dashboardTabs .nav-link');
    tabButtons.forEach(btn => btn.classList.remove('active'));
    
    const targetTabButton = document.getElementById(tabName + '-tab');
    if (targetTabButton) {
        targetTabButton.classList.add('active');
    }
    
    // Update tab panes
    const tabPanes = document.querySelectorAll('.tab-pane');
    tabPanes.forEach(pane => pane.classList.remove('show', 'active'));
    
    const targetTabPane = document.getElementById(tabName);
    if (targetTabPane) {
        targetTabPane.classList.add('show', 'active');
        
        // Trigger Bootstrap tab show event
        const tabShowEvent = new Event('show.bs.tab');
        if (targetTabButton) {
            targetTabButton.dispatchEvent(tabShowEvent);
        }
    }
    
    // Load content for the activated tab
    switch(tabName) {
        case 'bookings':
            loadBookingsTab();
            break;
        case 'wishlist':
            loadWishlistTab();
            break;
        case 'profile':
            loadProfileTab();
            break;
    }
    
    // Update navigation badges
    updateNavBadges();
}

// Enhanced debug function
async function debugBookingsFlow() {
    const userId = sessionStorage.getItem('userId');
    console.log('🐛 DEBUG - User ID:', userId);
    
    if (!userId) {
        console.error('🐛 DEBUG - No user ID found in sessionStorage');
        console.log('🐛 DEBUG - Available sessionStorage items:');
        for (let i = 0; i < sessionStorage.length; i++) {
            const key = sessionStorage.key(i);
            console.log(`🐛 DEBUG - ${key}:`, sessionStorage.getItem(key));
        }
        return;
    }
    
    try {
        const apiUrl = `http://localhost:3000/api/bookings/tenant/${userId}`;
        console.log('🐛 DEBUG - Making API call to:', apiUrl);
        
        const response = await fetch(apiUrl);
        console.log('🐛 DEBUG - Response status:', response.status);
        console.log('🐛 DEBUG - Response ok:', response.ok);
        
        if (!response.ok) {
            console.error('🐛 DEBUG - HTTP Error:', response.statusText);
            return;
        }
        
        const result = await response.json();
        console.log('🐛 DEBUG - API Response success:', result.success);
        console.log('🐛 DEBUG - API Response message:', result.message);
        
        if (result.success) {
            console.log('🐛 DEBUG - Number of bookings:', result.data.length);
            console.log('🐛 DEBUG - All bookings:', result.data);
            
            if (result.data.length > 0) {
                console.log('🐛 DEBUG - First booking details:');
                const firstBooking = result.data[0];
                console.log('🐛 DEBUG - _id:', firstBooking._id);
                console.log('🐛 DEBUG - propertyId:', firstBooking.propertyId);
                console.log('🐛 DEBUG - propertyTitle:', firstBooking.propertyTitle);
                console.log('🐛 DEBUG - status:', firstBooking.status);
                console.log('🐛 DEBUG - type:', firstBooking.type);
                console.log('🐛 DEBUG - createdAt:', firstBooking.createdAt);
            }
        } else {
            console.error('🐛 DEBUG - API Error:', result.message);
        }
    } catch (error) {
        console.error('🐛 DEBUG - Fetch Error:', error);
        console.error('🐛 DEBUG - Error details:', error.message);
    }
}

