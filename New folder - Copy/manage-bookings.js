// manage-bookings.js - FIXED VERSION

let ownerProperties = [];
let allBookings = [];

document.addEventListener('DOMContentLoaded', function() {
    console.log('📅 Manage Bookings Initializing...');
    
    // Check if user is logged in and is a landlord
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    const userType = sessionStorage.getItem('userType');
    const userId = sessionStorage.getItem('userId');
    
    console.log('🔐 Session Data:', { isLoggedIn, userType, userId });
    
    if (!isLoggedIn || userType !== 'landlord') {
        window.location.href = 'landlord-login.html';
        return;
    }
    
    initializeManageBookings();
});

async function initializeManageBookings() {
    console.log('🔄 Initializing manage bookings...');
    
    // Show loading state
    showLoadingState();
    
    try {
        // Load data in parallel for better performance
        await Promise.all([loadOwnerProperties(), loadAllBookings()]);
        
        // Process and display the data
        processAndDisplayBookings();
        
        setupEventListeners();
        
    } catch (error) {
        console.error('❌ Initialization failed:', error);
        showErrorMessage('Failed to load data: ' + error.message);
    }
}

function showLoadingState() {
    const container = document.getElementById('bookingsList');
    if (container) {
        container.innerHTML = `
            <div class="text-center py-5">
                <div class="spinner-border text-primary" role="status">
                    <span class="visually-hidden">Loading...</span>
                </div>
                <p class="mt-2 text-muted">Loading your bookings...</p>
            </div>
        `;
    }
}

async function loadOwnerProperties() {
    const userId = sessionStorage.getItem('userId');
    console.log('🏠 Loading properties for landlord:', userId);
    
    try {
        const response = await fetch(`http://localhost:3000/api/properties/landlord/${userId}`);
        const result = await response.json();
        
        if (result.success) {
            ownerProperties = result.data;
            console.log(`✅ Loaded ${ownerProperties.length} properties:`, 
                ownerProperties.map(p => ({ id: p._id, title: p.title })));
        } else {
            throw new Error(result.message || 'Failed to load properties');
        }
    } catch (error) {
        console.error('❌ Error loading properties:', error);
        throw error;
    }
}

async function loadAllBookings() {
    console.log('📥 Loading all bookings...');
    
    try {
        const response = await fetch('http://localhost:3000/api/bookings');
        const result = await response.json();
        
        if (result.success) {
            allBookings = result.data;
            console.log(`✅ Loaded ${allBookings.length} total bookings`);
        } else {
            throw new Error(result.message || 'Failed to load bookings');
        }
    } catch (error) {
        console.error('❌ Error loading bookings:', error);
        throw error;
    }
}

function processAndDisplayBookings() {
    console.log('🔄 Processing bookings for display...');
    
    // Get current landlord ID from session
    const currentLandlordId = sessionStorage.getItem('userId');
    console.log('👤 Current landlord ID:', currentLandlordId);
    
    // METHOD 1: Filter by property ownership (using propertyId)
    const landlordPropertyIds = ownerProperties.map(p => p._id.toString());
    console.log('🔑 Landlord property IDs:', landlordPropertyIds);
    
    const ownerBookings = allBookings.filter(booking => {
        return landlordPropertyIds.includes(booking.propertyId);
    });
    
    console.log(`📊 Found ${ownerBookings.length} bookings for landlord's properties`);
    
    // METHOD 2: Alternative - Filter by ownerId in bookings (backup method)
    const ownerBookingsByOwnerId = allBookings.filter(booking => 
        booking.ownerId === currentLandlordId
    );
    
    console.log(`🔍 Bookings by ownerId filter: ${ownerBookingsByOwnerId.length}`);
    
    // Use whichever method found more bookings
    const finalBookings = ownerBookings.length >= ownerBookingsByOwnerId.length ? ownerBookings : ownerBookingsByOwnerId;
    
    console.log(`🎯 Final bookings to display: ${finalBookings.length}`);
    
    if (finalBookings.length > 0) {
        displayBookings(finalBookings);
    } else {
        showNoBookingsMessage();
    }
}

function displayBookings(bookings) {
    const container = document.getElementById('bookingsList');
    
    if (!container) {
        console.error('❌ Bookings container not found');
        return;
    }
    
    let html = '';
    
    // Sort by newest first
    const sortedBookings = bookings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    sortedBookings.forEach(booking => {
        const statusBadge = getBookingStatusBadge(booking.status);
        const typeBadge = getBookingTypeBadge(booking.type);
        
        // Find the property details for image
        const property = ownerProperties.find(p => p._id.toString() === booking.propertyId);
        const propertyImage = property && property.mainImage ? 
            (property.mainImage.startsWith('http') ? property.mainImage : 
             property.mainImage.startsWith('/') ? property.mainImage : '/' + property.mainImage) 
            : 'images/s.png';
        
        html += `
            <div class="card mb-4 booking-card">
                <div class="card-body">
                    <div class="row">
                        <div class="col-md-2">
                            <img src="${propertyImage}" class="img-fluid rounded" alt="${booking.propertyTitle}" 
                                 style="height: 100px; object-fit: cover; width: 100%;"
                                 onerror="this.src='images/s.png'">
                        </div>
                        <div class="col-md-6">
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
                            ${booking.visitDate ? `
                                <p class="card-text mb-1">
                                    <strong>Requested Date:</strong> ${formatDate(booking.visitDate)}
                                    ${booking.visitTime ? ` at ${booking.visitTime}` : ''}
                                </p>
                            ` : ''}
                            ${booking.message ? `
                                <p class="card-text text-muted small mt-2">
                                    <strong>Message:</strong> ${booking.message}
                                </p>
                            ` : ''}
                            <small class="text-muted">Submitted: ${formatDate(booking.createdAt)}</small>
                        </div>
                        <div class="col-md-4 text-end">
                            <p class="card-text text-success fw-bold">${booking.propertyPrice}</p>
                            
                            ${booking.status === 'pending' ? `
                                <div class="btn-group-vertical w-100 mb-2">
                                    <button class="btn btn-success btn-sm mb-1" onclick="updateBookingStatus('${booking._id}', 'confirmed')">
                                        <i class="bi bi-check-circle"></i> Confirm Booking
                                    </button>
                                    <button class="btn btn-warning btn-sm mb-1" onclick="showResponseForm('${booking._id}')">
                                        <i class="bi bi-chat"></i> Send Message
                                    </button>
                                    <button class="btn btn-danger btn-sm" onclick="updateBookingStatus('${booking._id}', 'cancelled')">
                                        <i class="bi bi-x-circle"></i> Cancel Request
                                    </button>
                                </div>
                            ` : booking.status === 'confirmed' ? `
                                <div class="btn-group-vertical w-100 mb-2">
                                    <button class="btn btn-outline-secondary btn-sm mb-1" onclick="showResponseForm('${booking._id}')">
                                        <i class="bi bi-chat"></i> Send Update
                                    </button>
                                    <button class="btn btn-outline-danger btn-sm" onclick="deleteBooking('${booking._id}')">
                                        <i class="bi bi-trash"></i> Remove
                                    </button>
                                </div>
                            ` : `
                                <!-- For cancelled/completed bookings - only show remove option -->
                                <div class="btn-group-vertical w-100 mb-2">
                                    <button class="btn btn-outline-danger btn-sm" onclick="deleteBooking('${booking._id}')">
                                        <i class="bi bi-trash"></i> Remove
                                    </button>
                                </div>
                            `}
                            
                            ${booking.ownerResponse ? `
                                <div class="mt-2 p-2 bg-light rounded">
                                    <small class="text-muted">
                                        <strong>Your Response:</strong> ${booking.ownerResponse}
                                    </small>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
    updateBookingStats(bookings);
    
    console.log('✅ Successfully displayed bookings');
}

// FIXED: Update booking stats cards with correct HTML IDs
function updateBookingStats(bookings) {
    const totalBookings = bookings.length;
    const pendingBookings = bookings.filter(b => b.status === 'pending').length;
    const confirmedBookings = bookings.filter(b => b.status === 'confirmed').length;
    const cancelledBookings = bookings.filter(b => b.status === 'cancelled').length;
    
    console.log('📊 Booking Stats:', {
        total: totalBookings,
        pending: pendingBookings,
        confirmed: confirmedBookings,
        cancelled: cancelledBookings
    });
    
    // Update stats cards with CORRECT HTML IDs
    updateStatCard('pendingCount', pendingBookings);
    updateStatCard('confirmedCount', confirmedBookings);
    updateStatCard('cancelledCount', cancelledBookings);
    updateStatCard('totalCount', totalBookings);
}

function updateStatCard(elementId, value) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = value;
        console.log(`✅ Updated ${elementId}: ${value}`);
    } else {
        console.warn(`⚠️ Element not found: ${elementId}`);
    }
}

function showNoBookingsMessage() {
    const container = document.getElementById('bookingsList');
    const currentLandlordId = sessionStorage.getItem('userId');
    
    container.innerHTML = `
        <div class="text-center py-5">
            <i class="bi bi-calendar-x fs-1 text-muted"></i>
            <h5 class="text-muted mt-2">No Booking Requests Found</h5>
            <p class="text-muted">When tenants submit requests for your properties, they will appear here.</p>
            
            <div class="mt-4 p-3 bg-light rounded">
                <h6>Debug Information:</h6>
                <div class="text-start small">
                    <p><strong>Landlord ID:</strong> ${currentLandlordId}</p>
                    <p><strong>Properties Owned:</strong> ${ownerProperties.length}</p>
                    <p><strong>Total Bookings in System:</strong> ${allBookings.length}</p>
                    <p><strong>Your Properties:</strong></p>
                    <ul>
                        ${ownerProperties.map(p => `<li>${p.title} (ID: ${p._id})</li>`).join('')}
                    </ul>
                </div>
            </div>
            
            <div class="mt-3">
                <button class="btn btn-primary" onclick="location.reload()">
                    <i class="bi bi-arrow-clockwise"></i> Refresh Page
                </button>
            </div>
        </div>
    `;
}

// ENHANCED: Update booking status with better messaging
async function updateBookingStatus(bookingId, newStatus) {
    let confirmMessage = '';
    let successMessage = '';
    
    switch(newStatus) {
        case 'confirmed':
            confirmMessage = 'Are you sure you want to CONFIRM this booking? This will notify the tenant and provide payment instructions.';
            successMessage = 'Booking confirmed successfully! The tenant has been notified with payment instructions.';
            break;
        case 'cancelled':
            confirmMessage = 'Are you sure you want to CANCEL this booking? The tenant will be notified.';
            successMessage = 'Booking cancelled successfully! The tenant has been notified.';
            break;
        default:
            confirmMessage = `Are you sure you want to ${newStatus} this booking?`;
            successMessage = `Booking ${newStatus} successfully!`;
    }
    
    if (!confirm(confirmMessage)) {
        return;
    }
    
    try {
        const response = await fetch(`http://localhost:3000/api/bookings/${bookingId}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                status: newStatus
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert(successMessage);
            loadBookings(); // Reload to reflect changes
        } else {
            alert('Failed to update booking: ' + result.message);
        }
    } catch (error) {
        console.error('Error updating booking:', error);
        alert('Error updating booking status');
    }
}

// Helper functions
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

function formatDate(dateString) {
    if (!dateString) return 'Not specified';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function setupEventListeners() {
    // Search functionality
    const searchInput = document.getElementById('searchBookings');
    if (searchInput) {
        searchInput.addEventListener('input', function(e) {
            const searchTerm = e.target.value.toLowerCase();
            const allBookingsContainer = document.getElementById('bookingsList');
            const bookingCards = allBookingsContainer.querySelectorAll('.booking-card');
            
            bookingCards.forEach(card => {
                const text = card.textContent.toLowerCase();
                card.style.display = text.includes(searchTerm) ? 'block' : 'none';
            });
        });
    }
    
    // Filter functionality
    const statusFilter = document.getElementById('statusFilter');
    if (statusFilter) {
        statusFilter.addEventListener('change', function(e) {
            const selectedStatus = e.target.value;
            const allBookingsContainer = document.getElementById('bookingsList');
            const bookingCards = allBookingsContainer.querySelectorAll('.booking-card');
            
            bookingCards.forEach(card => {
                if (selectedStatus === 'all') {
                    card.style.display = 'block';
                } else {
                    const statusBadge = card.querySelector('.badge');
                    const hasStatus = statusBadge && statusBadge.textContent.toLowerCase().includes(selectedStatus);
                    card.style.display = hasStatus ? 'block' : 'none';
                }
            });
        });
    }
}

// ENHANCED: Show response form with template options
function showResponseForm(bookingId) {
    const responseTemplates = [
        "Thank you for your interest! Please provide more details about your requirements.",
        "The property is available for viewing. What time works best for you?",
        "We've received your request. We'll get back to you shortly with more information.",
        "Could you please share your expected move-in date and duration of stay?"
    ];
    
    let templateOptions = '';
    responseTemplates.forEach((template, index) => {
        templateOptions += `<option value="${template}">Template ${index + 1}</option>`;
    });
    
    const responseHtml = `
        <div style="max-width: 500px;">
            <h5>Respond to Tenant</h5>
            <select id="responseTemplate" class="form-select mb-3" onchange="document.getElementById('customResponse').value=this.value">
                <option value="">Select a template...</option>
                ${templateOptions}
            </select>
            <textarea id="customResponse" class="form-control" rows="4" placeholder="Or write your custom response..."></textarea>
            <div class="mt-3 text-end">
                <button class="btn btn-secondary" onclick="document.getElementById('responseModal').remove()">Cancel</button>
                <button class="btn btn-primary" onclick="sendEnhancedResponse('${bookingId}')">Send Response</button>
            </div>
        </div>
    `;
    
    // Create modal
    const modal = document.createElement('div');
    modal.id = 'responseModal';
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
        background: rgba(0,0,0,0.5); display: flex; align-items: center; 
        justify-content: center; z-index: 1000;
    `;
    modal.innerHTML = `
        <div style="background: white; padding: 20px; border-radius: 10px; max-width: 90%;">
            ${responseHtml}
        </div>
    `;
    
    document.body.appendChild(modal);
}

// ENHANCED: Send response from modal
function sendEnhancedResponse(bookingId) {
    const responseInput = document.getElementById('customResponse');
    const response = responseInput ? responseInput.value.trim() : '';
    
    if (!response) {
        alert('Please enter a response message.');
        return;
    }
    
    // Remove modal
    const modal = document.getElementById('responseModal');
    if (modal) modal.remove();
    
    sendBookingResponse(bookingId, response);
}

async function sendBookingResponse(bookingId, ownerResponse) {
    try {
        const response = await fetch(`http://localhost:3000/api/bookings/${bookingId}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                ownerResponse: ownerResponse
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('Response sent successfully!');
            location.reload();
        } else {
            alert('Failed to send response: ' + result.message);
        }
    } catch (error) {
        console.error('Error sending response:', error);
        alert('Error sending response');
    }
}

// ENHANCED: Delete booking with better messaging
async function deleteBooking(bookingId) {
    if (!confirm('This will permanently remove this booking request. Are you sure you want to proceed?')) {
        return;
    }
    
    try {
        const response = await fetch(`http://localhost:3000/api/bookings/${bookingId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('Booking request removed successfully!');
            loadBookings(); // Reload to reflect changes
        } else {
            alert('Failed to remove booking: ' + result.message);
        }
    } catch (error) {
        console.error('Error removing booking:', error);
        alert('Error removing booking request');
    }
}

// Add missing loadBookings function
async function loadBookings() {
    await loadAllBookings();
    processAndDisplayBookings();
}

function showErrorMessage(message) {
    const container = document.getElementById('bookingsList');
    if (container) {
        container.innerHTML = `
            <div class="alert alert-danger">
                <h5>Error Loading Bookings</h5>
                <p>${message}</p>
                <button class="btn btn-primary" onclick="location.reload()">Reload Page</button>
            </div>
        `;
    }
}

// Make functions globally available
window.updateBookingStatus = updateBookingStatus;
window.showResponseForm = showResponseForm;
window.deleteBooking = deleteBooking;
window.loadBookings = loadBookings;
window.sendEnhancedResponse = sendEnhancedResponse;