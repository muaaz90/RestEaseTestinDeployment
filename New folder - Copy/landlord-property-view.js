// Landlord Property View functionality

let currentProperty = null;

document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in and is a landlord
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    const userType = sessionStorage.getItem('userType');
    
    if (!isLoggedIn || userType !== 'landlord') {
        window.location.href = 'landlord-login.html';
        return;
    }
    
    updateUserEmail();
    
    const urlParams = new URLSearchParams(window.location.search);
    const propertyId = urlParams.get('id');
    
    if (propertyId) {
        loadPropertyDetails(propertyId);
    } else {
        window.location.href = 'manage-properties.html';
    }
});

async function loadPropertyDetails(propertyId) {
    try {
        const userId = sessionStorage.getItem('userId');
        const response = await fetch(`http://localhost:3000/api/properties/landlord/${userId}`);
        const result = await response.json();
        
        if (result.success) {
            currentProperty = result.data.find(p => p._id === propertyId);
            
            if (!currentProperty) {
                alert('Property not found or you do not have permission to view it');
                window.location.href = 'manage-properties.html';
                return;
            }
            
            populatePropertyDetails(currentProperty);
        } else {
            alert('Error loading property details');
            window.location.href = 'manage-properties.html';
        }
    } catch (error) {
        console.error('Error loading property details:', error);
        alert('Error loading property details');
        window.location.href = 'manage-properties.html';
    }
}

function populatePropertyDetails(property) {
    document.getElementById('propertyTitle').textContent = property.title;
    document.getElementById('propertyLocation').textContent = property.location;
    document.getElementById('propertyBedrooms').textContent = property.bedrooms;
    document.getElementById('propertyArea').textContent = `${property.area} sq ft`;
    document.getElementById('propertyOwner').textContent = property.ownerName;
    document.getElementById('propertyContact').textContent = property.contact;
    document.getElementById('propertyEmail').textContent = property.ownerEmail;
    document.getElementById('propertyPrice').textContent = property.priceDisplay;
    document.getElementById('propertyDescription').textContent = property.description;
    document.getElementById('propertyAddress').textContent = property.address;
    document.getElementById('propertyType').textContent = property.type.charAt(0).toUpperCase() + property.type.slice(1);
    document.getElementById('propertyFurnishing').textContent = property.furnishing || 'Not specified';
    document.getElementById('propertyTenantType').textContent = property.preferredTenant || 'Any';
    document.getElementById('propertyDeposit').textContent = property.deposit ? `₹${property.deposit.toLocaleString()}` : 'Not specified';
    document.getElementById('propertyMaintenance').textContent = property.maintenanceCharges ? `₹${property.maintenanceCharges.toLocaleString()}/month` : 'Not included';
    
    // Format dates
    const createdAt = new Date(property.createdAt).toLocaleDateString();
    const updatedAt = new Date(property.updatedAt).toLocaleDateString();
    document.getElementById('propertyCreatedAt').textContent = createdAt;
    document.getElementById('propertyUpdatedAt').textContent = updatedAt;
    
    // Handle property images
    displayPropertyImages(property);
    
    // GLOBAL COLOR PATTERN: Set availability badge and toggle button
    const availabilityBadge = document.getElementById('availabilityBadge');
    const availabilityText = document.getElementById('availabilityText');
    const toggleButton = document.querySelector('button[onclick="toggleAvailability()"]');
    
    if (property.available) {
        availabilityBadge.textContent = 'Available';
        availabilityBadge.className = 'badge bg-success fs-6';
        availabilityText.textContent = 'Make Unavailable';
        // Update toggle button color to green for available properties
        if (toggleButton) {
            toggleButton.className = 'btn btn-outline-success';
        }
    } else {
        availabilityBadge.textContent = 'Not Available';
        availabilityBadge.className = 'badge bg-danger fs-6';
        availabilityText.textContent = 'Make Available';
        // Update toggle button color to red for unavailable properties
        if (toggleButton) {
            toggleButton.className = 'btn btn-outline-danger';
        }
    }
    
    // Set status
    document.getElementById('propertyStatus').textContent = property.status ? 
        property.status.charAt(0).toUpperCase() + property.status.slice(1) : 'Active';
    
    // Populate amenities
    const amenitiesList = document.getElementById('amenitiesList');
    amenitiesList.innerHTML = '';
    if (property.amenities && property.amenities.length > 0) {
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
    } else {
        amenitiesList.innerHTML = '<div class="col-12"><p class="text-muted">No amenities specified</p></div>';
    }
    
    // Update page title
    document.title = `${property.title} - Landlord View - RentEase`;
}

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
                mainImage.src = imgUrl || 'images/s.png';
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

async function toggleAvailability() {
    if (!currentProperty) return;
    
    const newStatus = !currentProperty.available;
    
    try {
        const response = await fetch(`http://localhost:3000/api/properties/${currentProperty._id}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                available: newStatus
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            currentProperty.available = newStatus;
            populatePropertyDetails(currentProperty);
            alert(`Property ${newStatus ? 'made available' : 'made unavailable'} successfully!`);
        } else {
            alert('Failed to update property availability: ' + result.message);
        }
    } catch (error) {
        console.error('Error toggling availability:', error);
        alert('Error updating property availability');
    }
}

function editProperty() {
    if (!currentProperty) return;
    window.location.href = `add-property.html?edit=${currentProperty._id}`;
}

function viewBookings() {
    window.location.href = 'manage-bookings.html';
}

async function deleteProperty() {
    if (!currentProperty) return;
    
    if (confirm('Are you sure you want to delete this property? This action cannot be undone.')) {
        try {
            const response = await fetch(`http://localhost:3000/api/properties/${currentProperty._id}`, {
                method: 'DELETE'
            });
            
            const result = await response.json();
            
            if (result.success) {
                alert('Property deleted successfully!');
                window.location.href = 'manage-properties.html';
            } else {
                alert('Failed to delete property: ' + result.message);
            }
        } catch (error) {
            console.error('Error deleting property:', error);
            alert('Error deleting property');
        }
    }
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
    window.location.href = 'index.html';
}