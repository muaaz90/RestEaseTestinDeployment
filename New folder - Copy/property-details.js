// Property details page functionality - Database version

let currentProperty = null;
let userBooking = null;

// Load property details when page loads
document.addEventListener('DOMContentLoaded', function() {
    const urlParams = new URLSearchParams(window.location.search);
    const propertyId = urlParams.get('id');
    
    if (propertyId) {
        loadPropertyDetails(propertyId);
    } else {
        // Redirect to home if no property ID
        window.location.href = 'index.html';
    }
    
    // Setup booking form
    setupBookingForm();
});

// Also update the loadPropertyDetails function to initialize wishlist status
async function loadPropertyDetails(propertyId) {
    try {
        const response = await fetch(`http://localhost:3000/api/properties`);
        const result = await response.json();
        
        if (result.success) {
            // Find the specific property
            currentProperty = result.data.find(p => p._id === propertyId);
            
            if (!currentProperty) {
                alert('Property not found');
                window.location.href = 'index.html';
                return;
            }
            
            // Check if user has already submitted a request for this property
            await checkUserBookingStatus(propertyId);
            
            // Populate property details
            populatePropertyDetails(currentProperty);
            
            // Initialize wishlist button state - ADD THIS LINE
            await updateWishlistButton();
            
        } else {
            alert('Error loading property details');
            window.location.href = 'index.html';
        }
    } catch (error) {
        console.error('Error loading property details:', error);
        alert('Error loading property details');
        window.location.href = 'index.html';
    }
}

// Add API helper functions to property-details.js
async function addToWishlistAPI(userId, propertyId) {
    try {
        const response = await fetch('http://localhost:3000/api/wishlist', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ userId, propertyId })
        });
        
        const result = await response.json();
        return result;
    } catch (error) {
        console.error('Error adding to wishlist:', error);
        return { success: false, message: 'Network error' };
    }
}

async function removeFromWishlistAPI(userId, propertyId) {
    try {
        const response = await fetch('http://localhost:3000/api/wishlist', {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ userId, propertyId })
        });
        
        const result = await response.json();
        return result;
    } catch (error) {
        console.error('Error removing from wishlist:', error);
        return { success: false, message: 'Network error' };
    }
}

async function checkWishlistAPI(userId, propertyId) {
    try {
        const response = await fetch(`http://localhost:3000/api/wishlist/${userId}/check/${propertyId}`);
        const result = await response.json();
        
        if (result.success) {
            return result.data.isInWishlist;
        }
        return false;
    } catch (error) {
        console.error('Error checking wishlist:', error);
        return false;
    }
}

async function getWishlistCountAPI(userId) {
    try {
        const response = await fetch(`http://localhost:3000/api/wishlist/${userId}/count`);
        const result = await response.json();
        
        if (result.success) {
            return result.data.count;
        }
        return 0;
    } catch (error) {
        console.error('Error getting wishlist count:', error);
        return 0;
    }
}


// Populate property details with proper availability display
function populatePropertyDetails(property) {
    document.getElementById('propertyTitle').textContent = property.title;
    document.getElementById('propertyLocation').textContent = property.location;
    document.getElementById('propertyBedrooms').textContent = property.bedrooms;
    document.getElementById('propertyArea').textContent = `${property.area} sq ft`;
    document.getElementById('propertyOwner').textContent = property.ownerName;
    document.getElementById('propertyContact').textContent = property.contact;
    document.getElementById('propertyPrice').textContent = property.priceDisplay;
    document.getElementById('propertyDescription').textContent = property.description;
    document.getElementById('propertyAddress').textContent = property.address;
    
    // Handle property images
    displayPropertyImages(property);
    
    // Set proper availability badge with correct colors
    const availabilityBadge = document.getElementById('availabilityBadge');
    if (property.available) {
        availabilityBadge.textContent = 'Available';
        availabilityBadge.className = 'badge bg-success fs-6';
    } else {
        availabilityBadge.textContent = 'Not Available';
        availabilityBadge.className = 'badge bg-danger fs-6';
        
        // Also disable the booking form if property is unavailable
        disableBookingForm();
    }
    
    // Populate amenities
    const amenitiesList = document.getElementById('amenitiesList');
    amenitiesList.innerHTML = '';
    property.amenities.forEach(amenity => {
        const amenityItem = document.createElement('div');
        amenityItem.className = 'col-md-6';
        amenityItem.innerHTML = `
            <div class="d-flex align-items-center">
                <i class="bi bi-check-circle-fill text-success me-2"></i>
                <span>${amenity}</span>
            </div>
        `;
        amenitiesList.appendChild(amenityItem);
    });
    
    // Update page title
    document.title = `${property.title} - RentEase`;
}

// Add this function to disable booking form when property is unavailable
function disableBookingForm() {
    const bookingForm = document.getElementById('bookingForm');
    if (bookingForm) {
        bookingForm.innerHTML = `
            <div class="alert alert-warning">
                <h6><i class="bi bi-exclamation-triangle"></i> Property Not Available</h6>
                <p class="mb-0">This property is currently not available for booking. Please check back later or contact the owner for more information.</p>
            </div>
            <div class="d-grid gap-2">
                <button type="button" class="btn btn-outline-secondary w-100" onclick="toggleWishlist()">
                    <i class="bi bi-heart"></i> Add to Wishlist
                </button>
                <button type="button" class="btn btn-outline-primary w-100" onclick="contactOwner()">
                    <i class="bi bi-envelope"></i> Contact Owner
                </button>
            </div>
        `;
    }
}

// Add contact owner function
function contactOwner() {
    if (currentProperty) {
        const subject = `Enquiry about ${currentProperty.title}`;
        const body = `Hello, I'm interested in your property "${currentProperty.title}" at ${currentProperty.location}. Please let me know when it might become available.`;
        window.location.href = `mailto:${currentProperty.ownerEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }
}

// Check if user has already submitted a booking request for this property - UPDATED FOR MONGODB
async function checkUserBookingStatus(propertyId) {
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    if (!isLoggedIn) return;
    
    const userId = sessionStorage.getItem('userId');
    if (!userId) return;
    
    try {
        // Fetch user's bookings from MongoDB
        const response = await fetch(`http://localhost:3000/api/bookings/tenant/${userId}`);
        const result = await response.json();
        
        if (result.success) {
            // Find if user has any booking for this property
            userBooking = result.data.find(booking => booking.propertyId === propertyId);
            console.log('📋 User booking status from MongoDB:', userBooking);
        } else {
            console.error('❌ Failed to fetch bookings from MongoDB');
            // Fallback to localStorage
            const userBookingsKey = `bookings_${userId}`;
            const userBookings = JSON.parse(localStorage.getItem(userBookingsKey) || '[]');
            userBooking = userBookings.find(booking => booking.propertyId === propertyId);
        }
        
        // Update UI based on booking status
        updateBookingUI();
    } catch (error) {
        console.error('❌ Error checking booking status:', error);
        // Fallback to localStorage
        const userBookingsKey = `bookings_${userId}`;
        const userBookings = JSON.parse(localStorage.getItem(userBookingsKey) || '[]');
        userBooking = userBookings.find(booking => booking.propertyId === propertyId);
        updateBookingUI();
    }
}

// Update the booking form UI based on user's booking status
async function updateBookingUI() {
    const bookingForm = document.getElementById('bookingForm');
    
    if (userBooking) {
        // User has already submitted a request
        const statusBadge = getStatusBadge(userBooking.status);
        const typeText = getTypeText(userBooking.type);
        
        bookingForm.innerHTML = `
            <div class="alert alert-info">
                <h6><i class="bi bi-info-circle"></i> Request Submitted</h6>
                <p class="mb-1"><strong>Type:</strong> ${typeText}</p>
                <p class="mb-1"><strong>Status:</strong> ${statusBadge}</p>
                ${userBooking.visitDate ? `<p class="mb-1"><strong>Preferred Visit:</strong> ${formatDate(userBooking.visitDate)} at ${userBooking.visitTime}</p>` : ''}
                ${userBooking.message ? `<p class="mb-1"><strong>Your Message:</strong> ${userBooking.message}</p>` : ''}
                ${userBooking.ownerResponse ? `
                    <div class="alert alert-success mt-2">
                        <strong>Owner's Response:</strong> ${userBooking.ownerResponse}
                    </div>
                ` : ''}
                <small class="text-muted">Submitted on: ${formatDate(userBooking.createdAt)}</small>
            </div>
            <div class="d-grid gap-2">
                <button type="button" class="btn btn-outline-primary" onclick="viewBookingInDashboard()">
                    <i class="bi bi-eye"></i> View in Dashboard
                </button>
                ${userBooking.status === 'pending' ? `
                    <button type="button" class="btn btn-outline-danger" onclick="cancelBookingRequest()">
                        <i class="bi bi-x"></i> Cancel Request
                    </button>
                ` : ''}
                <button type="button" class="btn btn-outline-secondary" onclick="toggleWishlist()">
                    <i class="bi bi-heart"></i> ${await isInWishlist() ? 'Remove from Wishlist' : 'Add to Wishlist'}
                </button>
            </div>
        `;
    } else {
        // User hasn't submitted a request - show normal form
        await updateWishlistButton();
    }
}

// Helper functions for UI updates
function getStatusBadge(status) {
    const badges = {
        'pending': '<span class="badge bg-warning">Pending</span>',
        'confirmed': '<span class="badge bg-success">Confirmed</span>',
        'cancelled': '<span class="badge bg-danger">Cancelled</span>',
        'completed': '<span class="badge bg-info">Completed</span>'
    };
    return badges[status] || '<span class="badge bg-secondary">Unknown</span>';
}

function getTypeText(type) {
    const types = {
        'enquiry': 'General Enquiry',
        'visit': 'Schedule Visit',
        'booking': 'Book Property'
    };
    return types[type] || type;
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Check if property is in wishlist - UPDATED FOR MONGODB
async function isInWishlist() {
    const userId = sessionStorage.getItem('userId');
    if (!userId || !currentProperty) return false;
    
    try {
        return await checkWishlistAPI(userId, currentProperty._id);
    } catch (error) {
        console.error('Error checking wishlist status:', error);
        return false;
    }
}

// Update wishlist button - UPDATED FOR MONGODB
async function updateWishlistButton(propertyId = null) {
    const userId = sessionStorage.getItem('userId');
    if (!userId) return;
    
    // Use current property ID if none provided
    const targetPropertyId = propertyId || (currentProperty ? currentProperty._id : null);
    if (!targetPropertyId) return;
    
    try {
        const isInWishlist = await checkWishlistAPI(userId, targetPropertyId);
        
        console.log(`🔄 Updating wishlist buttons for property ${targetPropertyId}, in wishlist: ${isInWishlist}`);
        
        // Update ALL wishlist buttons for this property across the entire page
        const allWishlistButtons = document.querySelectorAll(`button[onclick*="toggleWishlist("]`);
        
        allWishlistButtons.forEach(button => {
            // Extract property ID from onclick attribute
            const onclickContent = button.getAttribute('onclick') || '';
            const match = onclickContent.match(/toggleWishlist\(['"]([^'"]+)['"]\)/);
            
            // For property details page, also update buttons without parameters
            const isPropertyDetailsButton = onclickContent === 'toggleWishlist()';
            
            if ((match && match[1] === targetPropertyId) || isPropertyDetailsButton) {
                const icon = button.querySelector('i');
                if (isInWishlist) {
                    button.className = button.className.includes('w-100') ? 'btn btn-outline-secondary w-100' : 'btn btn-danger';
                    button.title = 'Remove from Wishlist';
                    if (icon) {
                        icon.className = 'bi bi-heart-fill';
                        icon.style.color = '#dc3545';
                    }
                    // Update button text for property details page
                    if (isPropertyDetailsButton) {
                        button.innerHTML = '<i class="bi bi-heart-fill"></i> Remove from Wishlist';
                    }
                } else {
                    button.className = button.className.includes('w-100') ? 'btn btn-outline-secondary w-100' : 'btn btn-outline-secondary';
                    button.title = 'Add to Wishlist';
                    if (icon) {
                        icon.className = 'bi bi-heart';
                        icon.style.color = '#6c757d';
                    }
                    // Update button text for property details page
                    if (isPropertyDetailsButton) {
                        button.innerHTML = '<i class="bi bi-heart"></i> Add to Wishlist';
                    }
                }
            }
        });
        
        // Update wishlist counts
        await updateWishlistCount();
        
    } catch (error) {
        console.error('Error updating wishlist button:', error);
    }
}

// New functions for the updated UI
function viewBookingInDashboard() {
    window.location.href = 'tenant-dashboard.html';
}

// Cancel booking request - UPDATED FOR MONGODB
async function cancelBookingRequest() {
    if (confirm('Are you sure you want to cancel this booking request?')) {
        try {
            // Send DELETE request to MongoDB
            const response = await fetch(`http://localhost:3000/api/bookings/${userBooking._id}`, {
                method: 'DELETE'
            });
            
            const result = await response.json();
            
            if (result.success) {
                showWishlistNotification('Booking request cancelled successfully!');
                userBooking = null;
                resetBookingForm();
            } else {
                throw new Error(result.message);
            }
        } catch (error) {
            console.error('❌ Error cancelling booking:', error);
            // Fallback to localStorage method
            const userId = sessionStorage.getItem('userId');
            const userBookingsKey = `bookings_${userId}`;
            let userBookings = JSON.parse(localStorage.getItem(userBookingsKey) || '[]');
            
            // Remove from user's bookings
            userBookings = userBookings.filter(b => b.id !== userBooking.id);
            localStorage.setItem(userBookingsKey, JSON.stringify(userBookings));
            
            // Remove from global bookings
            let allBookings = JSON.parse(localStorage.getItem('bookings') || '[]');
            allBookings = allBookings.filter(b => b.id !== userBooking.id);
            localStorage.setItem('bookings', JSON.stringify(allBookings));
            
            showWishlistNotification('Booking request cancelled successfully!');
            userBooking = null;
            resetBookingForm();
        }
    }
}

// Completely reset the booking form to original state
function resetBookingForm() {
    const bookingForm = document.getElementById('bookingForm');
    
    // Reset user booking data
    userBooking = null;
    
    // Completely recreate the original booking form HTML
    bookingForm.innerHTML = `
        <div class="mb-3">
            <label for="bookingType" class="form-label">Type of Request</label>
            <select class="form-select" id="bookingType" required>
                <option value="">Select type</option>
                <option value="enquiry">General Enquiry</option>
                <option value="visit">Schedule Visit</option>
                <option value="booking">Book Property</option>
            </select>
        </div>
        
        <div class="mb-3">
            <label for="visitDate" class="form-label">Preferred Visit Date</label>
            <input type="date" class="form-control" id="visitDate">
        </div>
        
        <div class="mb-3">
            <label for="visitTime" class="form-label">Preferred Time</label>
            <select class="form-select" id="visitTime">
                <option value="">Select time</option>
                <option value="09:00">9:00 AM</option>
                <option value="10:00">10:00 AM</option>
                <option value="11:00">11:00 AM</option>
                <option value="12:00">12:00 PM</option>
                <option value="14:00">2:00 PM</option>
                <option value="15:00">3:00 PM</option>
                <option value="16:00">4:00 PM</option>
                <option value="17:00">5:00 PM</option>
                <option value="18:00">6:00 PM</option>
            </select>
        </div>
        
        <div class="mb-3">
            <label for="message" class="form-label">Message</label>
            <textarea class="form-control" id="message" rows="3" placeholder="Tell us about your requirements..."></textarea>
        </div>
        
        <button type="submit" class="btn btn-primary w-100 mb-2">Submit Request</button>
        <button type="button" class="btn btn-outline-secondary w-100" onclick="toggleWishlist()">
            <i class="bi bi-heart"></i> Add to Wishlist
        </button>
    `;
    
    // Re-attach the form submit event listener
    setupBookingForm();
    
    // Update the wishlist button state
    updateWishlistButton();
}

// Setup booking form - UPDATED FOR MONGODB
function setupBookingForm() {
    const bookingForm = document.getElementById('bookingForm');
    
    // Remove existing event listeners to prevent duplicates
    bookingForm.replaceWith(bookingForm.cloneNode(true));
    const newBookingForm = document.getElementById('bookingForm');
    
    newBookingForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        // If user already has a booking, don't submit again
        if (userBooking) {
            alert('You have already submitted a request for this property.');
            return;
        }
        
        const isLoggedIn = sessionStorage.getItem('isLoggedIn');
        if (!isLoggedIn) {
            alert('Please login to book or enquire about properties');
            window.location.href = 'tenant-login.html';
            return;
        }
        
        const bookingType = document.getElementById('bookingType').value;
        const visitDate = document.getElementById('visitDate').value;
        const visitTime = document.getElementById('visitTime').value;
        const message = document.getElementById('message').value;
        
        if (!bookingType) {
            alert('Please select the type of request');
            return;
        }
        
        // Create booking object for MongoDB
        const bookingData = {
            propertyId: currentProperty._id,
            propertyTitle: currentProperty.title,
            propertyLocation: currentProperty.location,
            propertyPrice: currentProperty.priceDisplay,
            userId: sessionStorage.getItem('userId'),
            userEmail: sessionStorage.getItem('userEmail'),
            ownerId: currentProperty.ownerId,
            ownerEmail: currentProperty.ownerEmail,
            type: bookingType,
            visitDate: visitDate || null,
            visitTime: visitTime || null,
            message: message || ''
        };
        
        try {
            // Save booking to MongoDB
            const response = await fetch('http://localhost:3000/api/bookings', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(bookingData)
            });
            
            const result = await response.json();
            
            if (result.success) {
                // Update UI to show request submitted
                userBooking = result.data;
                updateBookingUI();
                
                // Show success message with notification
                showWishlistNotification('Your request has been submitted successfully! We will contact you soon.');
                
                console.log('✅ Booking saved to MongoDB:', result.data);
            } else {
                throw new Error(result.message);
            }
        } catch (error) {
            console.error('❌ Failed to save booking to MongoDB:', error);
            
            // Fallback to localStorage
            alert('Network issue: Saving locally. Your booking will sync when online.');
            
            const fallbackBooking = {
                id: Date.now(),
                ...bookingData,
                status: 'pending',
                createdAt: new Date().toISOString()
            };
            
            // Save to localStorage as fallback
            saveBookingForTenant(fallbackBooking);
            saveBookingForLandlord(fallbackBooking);
            
            userBooking = fallbackBooking;
            updateBookingUI();
            showWishlistNotification('Your request has been submitted (saved locally)!');
        }
    });
}

// Fallback functions for localStorage (only used when MongoDB fails)
function saveBookingForTenant(booking) {
    const userId = sessionStorage.getItem('userId');
    if (!userId) {
        console.error('❌ No user ID found for saving booking');
        return;
    }
    
    const userBookingsKey = `bookings_${userId}`;
    let userBookings = JSON.parse(localStorage.getItem(userBookingsKey) || '[]');
    userBookings.push(booking);
    localStorage.setItem(userBookingsKey, JSON.stringify(userBookings));
    
    console.log('✅ Booking saved for tenant (fallback):', booking);
}

function saveBookingForLandlord(booking) {
    let allBookings = JSON.parse(localStorage.getItem('bookings') || '[]');
    allBookings.push(booking);
    localStorage.setItem('bookings', JSON.stringify(allBookings));
    
    console.log('✅ Booking saved for landlord (fallback):', booking);
}

// Toggle wishlist function - UPDATED FOR MONGODB
async function toggleWishlist() {
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    if (!isLoggedIn) {
        alert('Please login to add properties to wishlist');
        window.location.href = 'tenant-login.html';
        return;
    }
    
    const userId = sessionStorage.getItem('userId');
    if (!userId) {
        alert('User session error. Please login again.');
        window.location.href = 'tenant-login.html';
        return;
    }
    
    if (!currentProperty) {
        alert('Property data not loaded');
        return;
    }
    
    try {
        // Check current state first
        const isInWishlist = await checkWishlistAPI(userId, currentProperty._id);
        let message = '';
        
        if (isInWishlist) {
            // Remove from wishlist
            const result = await removeFromWishlistAPI(userId, currentProperty._id);
            if (result.success) {
                message = 'Removed from wishlist';
            } else {
                throw new Error(result.message);
            }
        } else {
            // Add to wishlist
            const result = await addToWishlistAPI(userId, currentProperty._id);
            if (result.success) {
                message = 'Added to wishlist';
            } else {
                throw new Error(result.message);
            }
        }
        
        // Update ALL wishlist buttons dynamically
        await updateWishlistButton(currentProperty._id);
        
        // Show confirmation
        showWishlistNotification(message);
        
        console.log(`❤️ Wishlist updated: ${message}`);
        
    } catch (error) {
        console.error('Error toggling wishlist:', error);
        showWishlistNotification('Error updating wishlist. Please try again.');
    }
}

// Update wishlist count display - UPDATED FOR MONGODB
async function updateWishlistCount() {
    const userId = sessionStorage.getItem('userId');
    if (!userId) return;
    
    try {
        const count = await getWishlistCountAPI(userId);
        
        const wishlistCountElement = document.getElementById('wishlistCount');
        if (wishlistCountElement) {
            wishlistCountElement.textContent = count;
        }
        
        const profileWishlistCount = document.getElementById('profileWishlistCount');
        if (profileWishlistCount) {
            profileWishlistCount.textContent = count;
        }
    } catch (error) {
        console.error('Error updating wishlist count:', error);
    }
}

// Show notifications
function showWishlistNotification(message) {
    // Remove existing notification
    const existingNotification = document.querySelector('.wishlist-notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    // Create new notification
    const notification = document.createElement('div');
    notification.className = `wishlist-notification alert alert-${message.includes('Added') ? 'success' : 'info'} alert-dismissible fade show`;
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        z-index: 9999;
        min-width: 300px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    `;
    notification.innerHTML = `
        <strong>${message}</strong>
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    document.body.appendChild(notification);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 3000);
}

// Display property images with gallery functionality
function displayPropertyImages(property) {
    const mainImage = document.getElementById('propertyImage');
    const thumbnailsContainer = document.getElementById('propertyThumbnails');
    
    // Prepare all images (main + additional)
    const allImages = [property.mainImage, ...(property.additionalImages || [])].filter(img => img);
    
    // Set main image
    let mainImageUrl = allImages[0];
    if (mainImageUrl && !mainImageUrl.startsWith('http') && !mainImageUrl.startsWith('images/')) {
        mainImageUrl = mainImageUrl.startsWith('/') ? mainImageUrl : '/' + mainImageUrl;
    }
    
    mainImage.src = mainImageUrl || 'images/s.png';
    mainImage.alt = property.title;
    
    // Show thumbnails if there are multiple images
    if (allImages.length > 1) {
        thumbnailsContainer.style.display = 'block';
        thumbnailsContainer.innerHTML = '';
        
        allImages.forEach((imageUrl, index) => {
            let imgUrl = imageUrl;
            if (imgUrl && !imgUrl.startsWith('http') && !imgUrl.startsWith('images/')) {
                imgUrl = imgUrl.startsWith('/') ? imgUrl : '/' + imgUrl;
            }
            
            const thumbnail = document.createElement('img');
            thumbnail.src = imgUrl || 'images/s.png';
            thumbnail.alt = `${property.title} - Image ${index + 1}`;
            thumbnail.className = 'img-thumbnail me-2 mb-2';
            thumbnail.style.width = '80px';
            thumbnail.style.height = '60px';
            thumbnail.style.objectFit = 'cover';
            thumbnail.style.cursor = 'pointer';
            thumbnail.style.border = index === 0 ? '3px solid #007bff' : '1px solid #dee2e6';
            
            thumbnail.addEventListener('click', function() {
                // Update main image
                mainImage.src = imgUrl || 'images/s.png';
                
                // Update thumbnail borders
                thumbnailsContainer.querySelectorAll('img').forEach((img, i) => {
                    img.style.border = i === index ? '3px solid #007bff' : '1px solid #dee2e6';
                });
            });
            
            thumbnailsContainer.appendChild(thumbnail);
        });
    } else {
        thumbnailsContainer.style.display = 'none';
    }
}