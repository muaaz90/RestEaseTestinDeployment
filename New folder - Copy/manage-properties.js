// manage-properties.js - MongoDB Version with Filters

let properties = [];
let filteredProperties = [];

document.addEventListener('DOMContentLoaded', function () {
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

  // Load properties
  loadProperties();
  updateUserEmail();
  setupFilters();
});

// MongoDB API call function
// MongoDB API call function - UPDATED VERSION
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

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('API call failed:', error);
    return {
      success: false,
      message: error.message || 'Server connection failed'
    };
  }
}

async function loadProperties() {
  const userId = sessionStorage.getItem('userId');
  const propertiesList = document.getElementById('propertiesList');

  try {
    const result = await callMongoDBApi(`properties/landlord/${userId}`);

    if (result.success) {
      properties = result.data;
      filteredProperties = [...properties];
      displayProperties(filteredProperties);
      updateStats();
    } else {
      propertiesList.innerHTML = `
                <div class="alert alert-danger">
                    <h5>Error Loading Properties</h5>
                    <p>Failed to load your properties: ${result.message}</p>
                    <button class="btn btn-primary" onclick="loadProperties()">Retry</button>
                </div>
            `;
    }
  } catch (error) {
    console.error('Error loading properties:', error);
    propertiesList.innerHTML = `
            <div class="alert alert-danger">
                <h5>Error Loading Properties</h5>
                <p>Failed to load your properties. Please check your connection and try again.</p>
                <button class="btn btn-primary" onclick="loadProperties()">Retry</button>
            </div>
        `;
  }
}

function displayProperties(propertiesToShow) {
  const propertiesList = document.getElementById('propertiesList');

  if (propertiesToShow.length === 0) {
    propertiesList.innerHTML = `
            <div class="text-center py-4">
                <i class="bi bi-building fs-1 text-muted"></i>
                <p class="text-muted mt-2">No properties found</p>
                <a href="add-property.html" class="btn btn-primary">Add Your First Property</a>
            </div>
        `;
    return;
  }

  let propertiesHTML = '';
  propertiesToShow.forEach(property => {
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

    const createdAt = new Date(property.createdAt).toLocaleDateString();

    propertiesHTML += `
    <div class="card mb-3">
        <div class="card-body">
            <div class="row">
                <div class="col-md-2">
                    <img src="${imageUrl || 'images/s.png'}" class="img-fluid rounded" alt="${property.title}" style="height: 100px; object-fit: cover;">
                </div>
                <div class="col-md-6">
                    <h6 class="card-title">${property.title}</h6>
                    <p class="card-text text-muted">
                        <i class="bi bi-geo-alt"></i> ${property.location}
                    </p>
                    <p class="card-text">
                        <i class="bi bi-house"></i> ${property.bedrooms} BHK • 
                        <i class="bi bi-rulers"></i> ${property.area} sq ft •
                        <span class="badge bg-secondary">${property.type}</span>
                    </p>
                    <p class="card-text text-success fw-bold">${property.priceDisplay}/month</p>
                    <p class="card-text">
                        <strong>Status:</strong> ${availabilityBadge}
                    </p>
                    <small class="text-muted">Listed on: ${createdAt}</small>
                </div>
                <div class="col-md-4 text-end">
                    <div class="btn-group-vertical w-100">
                        <button class="btn btn-outline-primary btn-sm mb-1" onclick="viewProperty('${property._id}')">
                            <i class="bi bi-eye"></i> View Details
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

  propertiesList.innerHTML = propertiesHTML;
}

function setupFilters() {
  const statusFilter = document.getElementById('statusFilter');
  const typeFilter = document.getElementById('typeFilter');
  const locationFilter = document.getElementById('locationFilter');

  statusFilter.addEventListener('change', filterProperties);
  typeFilter.addEventListener('change', filterProperties);
  locationFilter.addEventListener('input', filterProperties);
}

function filterProperties() {
  const statusFilter = document.getElementById('statusFilter').value;
  const typeFilter = document.getElementById('typeFilter').value;
  const locationFilterValue = document.getElementById('locationFilter').value.toLowerCase();

  filteredProperties = properties.filter(property => {
    const matchesStatus = !statusFilter ||
      (statusFilter === 'available' && property.available) ||
      (statusFilter === 'unavailable' && !property.available);

    const matchesType = !typeFilter || property.type === typeFilter;
    const matchesLocation = !locationFilterValue ||
      property.location.toLowerCase().includes(locationFilterValue);

    return matchesStatus && matchesType && matchesLocation;
  });

  displayProperties(filteredProperties);
  updateStats();
}

function clearFilters() {
  document.getElementById('statusFilter').value = '';
  document.getElementById('typeFilter').value = '';
  document.getElementById('locationFilter').value = '';
  filteredProperties = [...properties];
  displayProperties(filteredProperties);
  updateStats();
}

function updateStats() {
  const totalProperties = properties.length;
  const availableProperties = properties.filter(p => p.available).length;
  const unavailableProperties = properties.filter(p => !p.available).length;

  // Get bookings count (you might want to fetch this from your bookings API)
  const bookings = JSON.parse(localStorage.getItem('bookings') || '[]');
  const userEmail = sessionStorage.getItem('userEmail');
  const totalBookings = bookings.filter(b => b.ownerEmail === userEmail).length;

  document.getElementById('totalProperties').textContent = totalProperties;
  document.getElementById('availableProperties').textContent = availableProperties;
  document.getElementById('unavailableProperties').textContent = unavailableProperties;
  document.getElementById('totalBookings').textContent = totalBookings;
}

// Property management functions
function viewProperty(propertyId) {
  window.location.href = `landlord-property-view.html?id=${propertyId}`;
}

function editProperty(propertyId) {
    console.log('✏️ Edit property clicked:', propertyId);
    window.location.href = `add-property.html?edit=${propertyId}`;
}

// Update the toggleAvailability function with better error handling
async function toggleAvailability(propertyId, newStatus) {
  try {
    console.log(`🔄 Toggling availability for property ${propertyId} to ${newStatus}`);

    const result = await callMongoDBApi(`properties/${propertyId}`, 'PATCH', {
      available: newStatus
    });

    if (result.success) {
      alert(`Property ${newStatus ? 'made available' : 'made unavailable'} successfully!`);
      loadProperties(); // Reload properties
    } else {
      alert('Failed to update property availability: ' + result.message);
    }
  } catch (error) {
    console.error('Error toggling availability:', error);
    alert('Error updating property availability: ' + error.message);
  }
}

// Update the deleteProperty function with better error handling
async function deleteProperty(propertyId) {
  if (confirm('Are you sure you want to delete this property? This action cannot be undone.')) {
    try {
      console.log(`🗑️ Deleting property ${propertyId}`);

      const result = await callMongoDBApi(`properties/${propertyId}`, 'DELETE');

      if (result.success) {
        alert('Property deleted successfully!');
        loadProperties(); // Reload properties
      } else {
        alert('Failed to delete property: ' + result.message);
      }
    } catch (error) {
      console.error('Error deleting property:', error);
      alert('Error deleting property: ' + error.message);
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
  localStorage.removeItem('currentUser');
  window.location.href = 'index.html';
}

// Make functions globally available
window.viewProperty = viewProperty;
window.editProperty = editProperty;
window.toggleAvailability = toggleAvailability;
window.deleteProperty = deleteProperty;
window.logout = logout;
window.clearFilters = clearFilters;