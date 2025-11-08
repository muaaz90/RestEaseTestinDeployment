// Wishlist page functionality - MongoDB version

document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    if (!isLoggedIn) {
        window.location.href = 'tenant-login.html';
        return;
    }
    
    // Load and display wishlist
    loadWishlist();
    
    // Update navigation
    updateWishlistNavigation();
});

// API call to get user's wishlist
async function getWishlistFromAPI(userId) {
    try {
        const response = await fetch(`http://localhost:3000/api/wishlist/${userId}`);
        const result = await response.json();
        
        if (result.success) {
            return result.data;
        } else {
            console.error('Failed to fetch wishlist from API');
            return [];
        }
    } catch (error) {
        console.error('Error fetching wishlist from API:', error);
        return [];
    }
}

// API call to add to wishlist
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

// API call to remove from wishlist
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

// API call to check if property is in wishlist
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

// API call to get wishlist count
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

async function loadWishlist() {
    console.log('🔄 Loading wishlist from MongoDB...');
    
    const userId = sessionStorage.getItem('userId');
    const wishlistContainer = document.getElementById('wishlistContainer');
    
    if (!userId) {
        console.error('❌ No user ID found');
        wishlistContainer.innerHTML = `
            <div class="col-12">
                <div class="alert alert-danger text-center">
                    <h4>Authentication Error</h4>
                    <p>Please login to view your wishlist.</p>
                    <a href="tenant-login.html" class="btn btn-primary">Login</a>
                </div>
            </div>
        `;
        return;
    }
    
    if (!wishlistContainer) {
        console.error('❌ Wishlist container not found!');
        return;
    }
    
    wishlistContainer.innerHTML = '<div class="col-12 text-center"><div class="spinner-border text-primary"></div><p class="mt-2">Loading your wishlist...</p></div>';
    
    try {
        const wishlistData = await getWishlistFromAPI(userId);
        console.log('📋 Wishlist items from API:', wishlistData);
        
        if (wishlistData.length === 0) {
            wishlistContainer.innerHTML = `
                <div class="col-12">
                    <div class="text-center py-5">
                        <i class="bi bi-heart fs-1 text-muted"></i>
                        <h3 class="mt-3 text-muted">Your wishlist is empty</h3>
                        <p class="text-muted">Start exploring properties and add them to your wishlist</p>
                        <a href="index.html" class="btn btn-primary">Browse Properties</a>
                    </div>
                </div>
            `;
            updateWishlistCount(0);
            return;
        }
        
        wishlistContainer.innerHTML = '';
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
                
                const wishlistItem = document.createElement('div');
                wishlistItem.className = 'col-md-4 mb-4';
                wishlistItem.innerHTML = `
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
                `;
                
                wishlistContainer.appendChild(wishlistItem);
            }
        });
        
        console.log(`✅ Displayed ${displayedProperties} properties in wishlist`);
        updateWishlistCount(displayedProperties);
        
    } catch (error) {
        console.error('Error loading wishlist:', error);
        wishlistContainer.innerHTML = `
            <div class="col-12">
                <div class="alert alert-danger text-center">
                    <h4>Error Loading Wishlist</h4>
                    <p>Failed to load your wishlist. Please try again later.</p>
                    <button class="btn btn-primary" onclick="loadWishlist()">Retry</button>
                </div>
            </div>
        `;
    }
}

async function removeFromWishlist(propertyId) {
    console.log(`🗑️ Removing property ${propertyId} from wishlist`);
    
    const userId = sessionStorage.getItem('userId');
    if (!userId) {
        showWishlistAlert('Please login to manage wishlist', 'danger');
        return;
    }
    
    try {
        const result = await removeFromWishlistAPI(userId, propertyId);
        
        if (result.success) {
            showWishlistAlert('Property removed from wishlist', 'success');
            loadWishlist(); // Reload wishlist
            updateWishlistCount(); // Update count everywhere
        } else {
            showWishlistAlert(result.message || 'Error removing from wishlist', 'danger');
        }
    } catch (error) {
        console.error('Error removing from wishlist:', error);
        showWishlistAlert('Error removing from wishlist', 'danger');
    }
}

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

function showWishlistAlert(message, type) {
    const existingAlert = document.querySelector('.wishlist-alert');
    if (existingAlert) {
        existingAlert.remove();
    }
    
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} wishlist-alert alert-dismissible fade show`;
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    const container = document.querySelector('.container');
    if (container) {
        container.insertBefore(alertDiv, container.firstChild);
    }
    
    setTimeout(() => {
        if (alertDiv.parentNode) {
            alertDiv.remove();
        }
    }, 3000);
}

function updateWishlistNavigation() {
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    const userEmail = sessionStorage.getItem('userEmail');
    
    if (isLoggedIn && userEmail) {
        const navItems = document.querySelector('.navbar-nav');
        if (navItems) {
            navItems.innerHTML = `
                <li class="nav-item"><a class="nav-link" href="index.html">Home</a></li>
                <li class="nav-item"><a class="nav-link" href="tenant-dashboard.html">Dashboard</a></li>
                <li class="nav-item"><a class="nav-link active" href="wishlist.html">Wishlist</a></li>
                <li class="nav-item dropdown">
                    <a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown">
                        ${userEmail}
                    </a>
                    <ul class="dropdown-menu">
                        <li><a class="dropdown-item" href="tenant-dashboard.html">My Dashboard</a></li>
                        <li><a class="dropdown-item" href="wishlist.html">Wishlist</a></li>
                        <li><hr class="dropdown-divider"></li>
                        <li><a class="dropdown-item" href="#" onclick="logout()">Logout</a></li>
                    </ul>
                </li>
            `;
        }
    }
}

function logout() {
    sessionStorage.removeItem('isLoggedIn');
    sessionStorage.removeItem('userEmail');
    sessionStorage.removeItem('userId');
    window.location.href = 'index.html';
}