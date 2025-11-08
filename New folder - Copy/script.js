
const propertyContainer = document.getElementById("propertyContainer");
const searchBox = document.getElementById("searchBox");


// Add event listeners for filters
function setupFilterListeners() {
    console.log('🔧 Setting up filter listeners...');
    
    // Search box - trigger on input with debounce
    const searchBox = document.getElementById('searchBox');
    if (searchBox) {
        let searchTimeout;
        searchBox.addEventListener('input', function() {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                console.log('🔍 Search triggered:', this.value);
                filterProperties();
            }, 300);
        });
    }
    
    // Type filter
    const typeFilter = document.getElementById('typeFilter');
    if (typeFilter) {
        typeFilter.addEventListener('change', function() {
            console.log('🏠 Type filter changed:', this.value);
            filterProperties();
        });
    }
    
    // Bedrooms filter
    const bedroomsFilter = document.getElementById('bedrooms');
    if (bedroomsFilter) {
        bedroomsFilter.addEventListener('change', function() {
            console.log('🛏️ Bedrooms filter changed:', this.value);
            filterProperties();
        });
    }
    
    // Price filters - trigger on input with debounce
    const priceMin = document.getElementById('priceMin');
    const priceMax = document.getElementById('priceMax');
    
    if (priceMin) {
        let priceTimeout;
        priceMin.addEventListener('input', function() {
            clearTimeout(priceTimeout);
            priceTimeout = setTimeout(() => {
                console.log('💰 Min price changed:', this.value);
                filterProperties();
            }, 500);
        });
    }
    
    if (priceMax) {
        let priceTimeout;
        priceMax.addEventListener('input', function() {
            clearTimeout(priceTimeout);
            priceTimeout = setTimeout(() => {
                console.log('💰 Max price changed:', this.value);
                filterProperties();
            }, 500);
        });
    }
    
    console.log('✅ Filter listeners setup complete');
}

// Update the clearFilters function
function clearFilters() {
    console.log('🧹 Clearing all filters...');
    
    document.getElementById('searchBox').value = '';
    document.getElementById('typeFilter').value = '';
    document.getElementById('bedrooms').value = '';
    document.getElementById('priceMin').value = '';
    document.getElementById('priceMax').value = '';
    
    // Reload all properties
    filterProperties();
}

// Update the initial load to include filter setup
// Update the initial load to show all properties
document.addEventListener('DOMContentLoaded', async function() {
    updateNavigation();
    if (propertyContainer) {
        // Setup filter listeners first
        setupFilterListeners();
        
        // Load and display ALL properties from MongoDB (both available and unavailable)
        const properties = await loadPropertiesFromMongoDB();
        displayProperties(properties);
        
        console.log('✅ Homepage initialized with ALL properties');
    }
});

// Function to display properties
// script.js - Update property loading to use MongoDB

// Remove the static properties array and replace with this function
async function loadPropertiesFromMongoDB() {
    try {
        const response = await fetch('http://localhost:3000/api/properties');
        const result = await response.json();
        
        if (result.success) {
            return result.data;
        } else {
            console.error('Failed to fetch properties from MongoDB');
            return getFallbackProperties(); // Fallback to static data
        }
    } catch (error) {
        console.error('Error fetching properties from MongoDB:', error);
        return getFallbackProperties(); // Fallback to static data
    }
}

// Update the displayProperties function to use async loading
// Update the displayProperties function with proper badge colors
// Update property display to use API for wishlist status - Optimized version
async function displayProperties(list) {
    propertyContainer.innerHTML = "";
    const userId = sessionStorage.getItem('userId');
    
    // Batch check wishlist status for all properties
    let wishlistStatus = {};
    if (userId && list.length > 0) {
        try {
            // Get user's entire wishlist once
            const wishlistData = await getWishlistFromAPI(userId);
            wishlistStatus = {};
            wishlistData.forEach(item => {
                wishlistStatus[item.propertyId] = true;
            });
        } catch (error) {
            console.error('Error fetching wishlist status:', error);
        }
    }
    
    // Build HTML string
    let propertiesHTML = '';
    
    list.forEach(p => {
        const isInWishlist = wishlistStatus[p._id || p.id] || false;
        const availabilityBadge = p.available ? 
            '<span class="badge bg-success">Available</span>' : 
            '<span class="badge bg-danger">Not Available</span>';
        
        const wishlistButtonClass = isInWishlist ? 'btn btn-danger' : 'btn btn-outline-secondary';
        const wishlistIcon = isInWishlist ? 'bi bi-heart-fill' : 'bi bi-heart';
        const wishlistTitle = isInWishlist ? 'Remove from Wishlist' : 'Add to Wishlist';
        
        let imageUrl = p.mainImage || p.image;
        if (imageUrl && !imageUrl.startsWith('http') && !imageUrl.startsWith('images/')) {
            imageUrl = imageUrl.startsWith('/') ? imageUrl : '/' + imageUrl;
        }
        
        propertiesHTML += `
            <div class="col-md-4 mb-4">
                <div class="card property-card h-100">
                    <div class="position-relative">
                        <img src="${imageUrl}" class="card-img-top" alt="${p.title}" style="height: 220px; object-fit: cover;">
                        <div class="position-absolute top-0 end-0 m-2">
                            ${availabilityBadge}
                        </div>
                    </div>
                    <div class="card-body d-flex flex-column">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <h5 class="card-title">${p.title}</h5>
                        </div>
                        <p class="card-text text-muted">
                            <i class="bi bi-geo-alt"></i> ${p.location}
                        </p>
                        <div class="mb-2">
                            <small class="text-muted">
                                <i class="bi bi-house"></i> ${p.bedrooms} BHK • 
                                <i class="bi bi-rulers"></i> ${p.area}
                            </small>
                        </div>
                        <p class="card-text text-success fw-bold fs-5">${p.priceDisplay}/month</p>
                        <p class="card-text text-muted small">${p.description.substring(0, 100)}...</p>
                        <div class="mt-auto">
                            <div class="d-flex gap-2">
                                <a href="property-details.html?id=${p._id || p.id}" class="btn btn-primary flex-fill">View Details</a>
                                <button class="${wishlistButtonClass}" onclick="toggleWishlist('${p._id || p.id}')" title="${wishlistTitle}">
                                    <i class="${wishlistIcon}" style="color: ${isInWishlist ? '#dc3545' : '#6c757d'};"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>`;
    });
    
    propertyContainer.innerHTML = propertiesHTML;
}


// Update the filterProperties function to be async
// Update the filterProperties function to show ALL properties
async function filterProperties() {
    const query = searchBox.value.toLowerCase();
    const typeFilter = document.getElementById('typeFilter')?.value || '';
    const priceMin = parseInt(document.getElementById('priceMin')?.value) || 0;
    const priceMax = parseInt(document.getElementById('priceMax')?.value) || Infinity;
    const bedrooms = document.getElementById('bedrooms')?.value || '';
    
    // Load properties from MongoDB
    const allProperties = await loadPropertiesFromMongoDB();
    
    let filtered = allProperties.filter(p => {
        const matchesSearch = p.title.toLowerCase().includes(query) || 
                             p.location.toLowerCase().includes(query) ||
                             p.description.toLowerCase().includes(query);
        const matchesType = !typeFilter || p.type === typeFilter;
        const matchesPrice = p.price >= priceMin && p.price <= priceMax;
        const matchesBedrooms = !bedrooms || p.bedrooms == bedrooms;
        
        // REMOVE this line to show ALL properties (both available and unavailable)
        // const matchesAvailability = p.available !== false;
        
        return matchesSearch && matchesType && matchesPrice && matchesBedrooms; // Removed matchesAvailability
    });
    
    displayProperties(filtered);
}

// Update the initial load
document.addEventListener('DOMContentLoaded', async function() {
    updateNavigation();
    if (propertyContainer) {
        // Load and display properties from MongoDB
        const properties = await loadPropertiesFromMongoDB();
        displayProperties(properties);
    }
});


//============ Wishlist functionality - MongoDB version =============

// Add this helper function to script.js if not already there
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

async function toggleWishlist(propertyId) {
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
    
    try {
        // Check current state first
        const isInWishlist = await checkWishlistAPI(userId, propertyId);
        
        if (isInWishlist) {
            // Remove from wishlist
            const result = await removeFromWishlistAPI(userId, propertyId);
            if (result.success) {
                alert('Removed from wishlist');
                updateWishlistButton(propertyId, false);
                updateWishlistCount();
            } else {
                alert(result.message || 'Error removing from wishlist');
            }
        } else {
            // Add to wishlist
            const result = await addToWishlistAPI(userId, propertyId);
            if (result.success) {
                alert('Added to wishlist');
                updateWishlistButton(propertyId, true);
                updateWishlistCount();
            } else {
                alert(result.message || 'Error adding to wishlist');
            }
        }
    } catch (error) {
        console.error('Error toggling wishlist:', error);
        alert('Network error. Please try again.');
    }
}

// Update wishlist button appearance
async function updateWishlistButton(propertyId, isInWishlist = null) {
    const userId = sessionStorage.getItem('userId');
    if (!userId) return;
    
    // If isInWishlist not provided, check via API
    if (isInWishlist === null) {
        try {
            isInWishlist = await checkWishlistAPI(userId, propertyId);
        } catch (error) {
            console.error('Error checking wishlist status:', error);
            return;
        }
    }
    
    console.log(`🔄 Updating wishlist buttons for property ${propertyId}, in wishlist: ${isInWishlist}`);
    
    // Update ALL wishlist buttons for this property
    const allWishlistButtons = document.querySelectorAll(`button[onclick*="toggleWishlist('${propertyId}')"]`);
    
    allWishlistButtons.forEach(button => {
        const icon = button.querySelector('i');
        if (isInWishlist) {
            button.className = 'btn btn-danger';
            button.title = 'Remove from Wishlist';
            if (icon) {
                icon.className = 'bi bi-heart-fill';
                icon.style.color = '#dc3545';
            }
        } else {
            button.className = 'btn btn-outline-secondary';
            button.title = 'Add to Wishlist';
            if (icon) {
                icon.className = 'bi bi-heart';
                icon.style.color = '#6c757d';
            }
        }
    });
    
    // Update text-based wishlist buttons
    const textWishlistButtons = document.querySelectorAll('button[onclick="toggleWishlist()"]');
    textWishlistButtons.forEach(button => {
        const icon = button.querySelector('i');
        if (isInWishlist) {
            icon.className = 'bi bi-heart-fill';
            button.innerHTML = '<i class="bi bi-heart-fill"></i> Remove from Wishlist';
        } else {
            icon.className = 'bi bi-heart';
            button.innerHTML = '<i class="bi bi-heart"></i> Add to Wishlist';
        }
    });
}

// Update wishlist count display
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

// API helper functions for wishlist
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

// Clear filters function
function clearFilters() {
  document.getElementById('searchBox').value = '';
  document.getElementById('typeFilter').value = '';
  document.getElementById('bedrooms').value = '';
  document.getElementById('priceMin').value = '';
  document.getElementById('priceMax').value = '';
  displayProperties(properties);
}

// Update navigation based on login status and user type
// Update navigation based on login status and user type
function updateNavigation() {
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    const userEmail = sessionStorage.getItem('userEmail');
    const userType = sessionStorage.getItem('userType');
    
    if (isLoggedIn && userEmail) {
        const userData = JSON.parse(localStorage.getItem('currentUser') || '{}');
        
        // Update navigation for logged-in users
        const navItems = document.querySelector('.navbar-nav');
        if (navItems) {
            let navigationHTML = `<li class="nav-item"><a class="nav-link" href="index.html">Home</a></li>`;
            
            if (userType === 'admin') {
                // Admin navigation
                navigationHTML += `
                    <li class="nav-item"><a class="nav-link" href="admin-dashboard.html">Admin Dashboard</a></li>
                    <li class="nav-item dropdown">
                        <a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown">
                            <i class="bi bi-shield-lock-fill"></i> ${userEmail}
                        </a>
                        <ul class="dropdown-menu">
                            <li><a class="dropdown-item" href="admin-dashboard.html"><i class="bi bi-speedometer2"></i> Dashboard</a></li>
                            <li><a class="dropdown-item" href="admin-listings.html"><i class="bi bi-house-check"></i> Manage Listings</a></li>
                            <li><a class="dropdown-item" href="admin-users.html"><i class="bi bi-people"></i> Manage Users</a></li>
                            <li><a class="dropdown-item" href="admin-reports.html"><i class="bi bi-graph-up"></i> Reports</a></li>
                            <li><hr class="dropdown-divider"></li>
                            <li><a class="dropdown-item" href="#" onclick="logout()"><i class="bi bi-box-arrow-right"></i> Logout</a></li>
                        </ul>
                    </li>
                `;
            } else if (userType === 'landlord') {
                // Landlord navigation
                navigationHTML += `
                    <li class="nav-item"><a class="nav-link" href="landlord-dashboard.html">Landlord Dashboard</a></li>
                    <li class="nav-item dropdown">
                        <a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown">
                            <i class="bi bi-house-door-fill"></i> ${userData.firstName}
                        </a>
                        <ul class="dropdown-menu">
                            <li><a class="dropdown-item" href="landlord-dashboard.html"><i class="bi bi-speedometer2"></i> My Dashboard</a></li>
                            <li><a class="dropdown-item" href="add-property.html"><i class="bi bi-plus-circle"></i> Add Property</a></li>
                            <li><a class="dropdown-item" href="manage-properties.html"><i class="bi bi-houses"></i> Manage Properties</a></li>
                            <li><a class="dropdown-item" href="manage-bookings.html"><i class="bi bi-calendar-check"></i> Manage Bookings</a></li>
                            <li><hr class="dropdown-divider"></li>
                            <li><a class="dropdown-item" href="#" onclick="logout()"><i class="bi bi-box-arrow-right"></i> Logout</a></li>
                        </ul>
                    </li>
                `;
            } else {
                // Tenant navigation
                navigationHTML += `
                    <li class="nav-item"><a class="nav-link" href="tenant-dashboard.html">Dashboard</a></li>
                    <li class="nav-item dropdown">
                        <a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown">
                            <i class="bi bi-person-circle"></i> ${userData.firstName}
                        </a>
                        <ul class="dropdown-menu">
                            <li><a class="dropdown-item" href="tenant-dashboard.html"><i class="bi bi-speedometer2"></i> My Dashboard</a></li>
                            <li><a class="dropdown-item" href="wishlist.html"><i class="bi bi-heart"></i> Wishlist</a></li>
                            <li><a class="dropdown-item" href="my-bookings.html"><i class="bi bi-calendar-event"></i> My Bookings</a></li>
                            <li><a class="dropdown-item" href="profile.html"><i class="bi bi-person"></i> Profile</a></li>
                            <li><hr class="dropdown-divider"></li>
                            <li><a class="dropdown-item" href="#" onclick="logout()"><i class="bi bi-box-arrow-right"></i> Logout</a></li>
                        </ul>
                    </li>
                `;
            }
            
            navItems.innerHTML = navigationHTML;
        }
    }
}

// Logout function
function logout() {
  sessionStorage.removeItem('isLoggedIn');
  sessionStorage.removeItem('userEmail');
  localStorage.removeItem('userEmail');
  window.location.href = 'index.html';
}

// Initial load
document.addEventListener('DOMContentLoaded', function() {
  updateNavigation();
  if (propertyContainer) {
    displayProperties(properties);
  }
});


// Save properties data to localStorage so it can be accessed by wishlist.js
function savePropertiesToStorage() {
    localStorage.setItem('propertiesData', JSON.stringify(properties));
}

// Load properties data from localStorage
function loadPropertiesFromStorage() {
    const stored = localStorage.getItem('propertiesData');
    if (stored) {
        return JSON.parse(stored);
    }
    return properties; // Fallback to original array
}

// Initialize properties data in localStorage
document.addEventListener('DOMContentLoaded', function() {
    savePropertiesToStorage();
    updateNavigation();
    if (propertyContainer) {
        displayProperties(properties);
    }
});