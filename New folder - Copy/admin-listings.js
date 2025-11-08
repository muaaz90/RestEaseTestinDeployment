// Admin listings management functionality - MongoDB Version

let properties = [];
let currentProperty = null;

document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in and is an admin
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    const userType = sessionStorage.getItem('userType');
    
    if (!isLoggedIn || userType !== 'admin') {
        window.location.href = 'admin-login.html';
        return;
    }
  
    // Load listings
    loadListings();
    
    // Setup filters
    setupFilters();
    
    // Setup modals
    setupModals();
});

async function loadListings() {
    const userEmail = sessionStorage.getItem('userEmail');
    document.getElementById('userEmail').textContent = userEmail;
    
    try {
        const response = await fetch('http://localhost:3000/api/properties');
        const result = await response.json();
        
        if (result.success) {
            properties = result.data;
            displayListings(properties);
            updateStats();
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        console.error('Error loading listings:', error);
        properties = [];
        displayListings(properties);
        updateStats();
        alert('Error loading properties. Please try again.');
    }
}

function displayListings(listingsToShow) {
    const listingsList = document.getElementById('listingsList');
    
    if (listingsToShow.length === 0) {
        listingsList.innerHTML = `
            <div class="text-center py-4">
                <i class="bi bi-building fs-1 text-muted"></i>
                <p class="text-muted mt-2">No listings found</p>
            </div>
        `;
        return;
    }
    
    listingsList.innerHTML = '';
    listingsToShow.forEach(property => {
        const listingCard = document.createElement('div');
        listingCard.className = 'card mb-3';
        
        const statusBadge = getStatusBadge(property.status);
        
        listingCard.innerHTML = `
            <div class="card-body">
                <div class="row">
                    <div class="col-md-2">
                        <img src="${property.mainImage || 'https://via.placeholder.com/400x200'}" 
                             class="img-fluid rounded" alt="${property.title}" 
                             style="height: 100px; object-fit: cover;">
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
                        <p class="card-text text-success fw-bold">${property.priceDisplay || '₹' + property.price}/month</p>
                        <p class="card-text">
                            <strong>Owner:</strong> ${property.ownerName} (${property.ownerEmail})
                        </p>
                        <p class="card-text">
                            <strong>Status:</strong> ${statusBadge}
                        </p>
                        <small class="text-muted">Submitted: ${formatDate(property.createdAt)}</small>
                    </div>
                    <div class="col-md-4 text-end">
                        <div class="btn-group-vertical w-100">
                            <button class="btn btn-outline-primary btn-sm mb-1" onclick="viewListing('${property._id}')">
                                <i class="bi bi-eye"></i> View Details
                            </button>
                            ${property.status === 'pending' ? `
                                <button class="btn btn-success btn-sm mb-1" onclick="approveListing('${property._id}')">
                                    <i class="bi bi-check"></i> Approve
                                </button>
                                <button class="btn btn-danger btn-sm mb-1" onclick="rejectListing('${property._id}')">
                                    <i class="bi bi-x"></i> Reject
                                </button>
                            ` : ''}
                            ${property.status === 'active' ? `
                                <button class="btn btn-warning btn-sm mb-1" onclick="markAsPending('${property._id}')">
                                    <i class="bi bi-clock"></i> Mark Pending
                                </button>
                            ` : ''}
                            <button class="btn btn-outline-info btn-sm" onclick="contactOwner('${property.ownerEmail}')">
                                <i class="bi bi-envelope"></i> Contact Owner
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        listingsList.appendChild(listingCard);
    });
}

function setupFilters() {
    const statusFilter = document.getElementById('statusFilter');
    const typeFilter = document.getElementById('typeFilter');
    const locationFilter = document.getElementById('locationFilter');
    
    if (statusFilter) statusFilter.addEventListener('change', filterListings);
    if (typeFilter) typeFilter.addEventListener('change', filterListings);
    if (locationFilter) locationFilter.addEventListener('input', filterListings);
}

function filterListings() {
    const statusFilter = document.getElementById('statusFilter').value;
    const typeFilter = document.getElementById('typeFilter').value;
    const locationFilter = document.getElementById('locationFilter').value.toLowerCase();
    
    let filteredListings = properties.filter(property => {
        const matchesStatus = !statusFilter || property.status === statusFilter;
        const matchesType = !typeFilter || property.type === typeFilter;
        const matchesLocation = !locationFilter || 
            (property.location && property.location.toLowerCase().includes(locationFilter));
        
        return matchesStatus && matchesType && matchesLocation;
    });
    
    displayListings(filteredListings);
}

function clearFilters() {
    document.getElementById('statusFilter').value = '';
    document.getElementById('typeFilter').value = '';
    document.getElementById('locationFilter').value = '';
    displayListings(properties);
}

async function viewListing(propertyId) {
    try {
        const response = await fetch(`http://localhost:3000/api/properties/${propertyId}`);
        const result = await response.json();
        
        if (result.success) {
            currentProperty = result.data;
            showPropertyModal(currentProperty);
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        console.error('Error fetching property details:', error);
        alert('Error loading property details. Please try again.');
    }
}

function showPropertyModal(property) {
    const modalTitle = document.getElementById('modalTitle');
    const modalBody = document.getElementById('modalBody');
    
    modalTitle.textContent = property.title;
    
    const statusBadge = getStatusBadge(property.status);
    
    modalBody.innerHTML = `
        <div class="row">
            <div class="col-md-4">
                <img src="${property.mainImage || 'https://via.placeholder.com/400x200'}" 
                     class="img-fluid rounded" alt="${property.title}">
                ${property.additionalImages && property.additionalImages.length > 0 ? `
                    <div class="mt-2">
                        <small class="text-muted">Additional Images: ${property.additionalImages.length}</small>
                    </div>
                ` : ''}
            </div>
            <div class="col-md-8">
                <h6>Property Details</h6>
                <p><strong>Type:</strong> ${property.type}</p>
                <p><strong>Bedrooms:</strong> ${property.bedrooms}</p>
                <p><strong>Bathrooms:</strong> ${property.bathrooms}</p>
                <p><strong>Area:</strong> ${property.area} sq ft</p>
                <p><strong>Location:</strong> ${property.location}</p>
                <p><strong>Price:</strong> ${property.priceDisplay || '₹' + property.price}/month</p>
                <p><strong>Status:</strong> ${statusBadge}</p>
                <p><strong>Address:</strong> ${property.address}</p>
                <p><strong>Description:</strong> ${property.description}</p>
                <p><strong>Amenities:</strong> ${property.amenities ? property.amenities.join(', ') : 'None'}</p>
                <p><strong>Available:</strong> ${property.available ? 'Yes' : 'No'}</p>
                <hr>
                <h6>Owner Information</h6>
                <p><strong>Name:</strong> ${property.ownerName}</p>
                <p><strong>Email:</strong> ${property.ownerEmail}</p>
                <p><strong>Contact:</strong> ${property.contact}</p>
                <p><strong>Submitted:</strong> ${formatDate(property.createdAt)}</p>
                <p><strong>Last Updated:</strong> ${formatDate(property.updatedAt)}</p>
            </div>
        </div>
    `;
    
    // Update modal buttons based on status
    const approveBtn = document.getElementById('approveBtn');
    const rejectBtn = document.getElementById('rejectBtn');
    
    if (property.status === 'pending') {
        approveBtn.style.display = 'inline-block';
        rejectBtn.style.display = 'inline-block';
        approveBtn.onclick = () => approveListing(property._id);
        rejectBtn.onclick = () => rejectListing(property._id);
    } else {
        approveBtn.style.display = 'none';
        rejectBtn.style.display = 'none';
    }
    
    const modal = new bootstrap.Modal(document.getElementById('listingModal'));
    modal.show();
}

async function updatePropertyStatus(propertyId, status, rejectionReason = '') {
    try {
        const response = await fetch(`http://localhost:3000/api/properties/${propertyId}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                status: status,
                ...(rejectionReason && { rejectionReason: rejectionReason })
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            // Reload listings
            await loadListings();
            return true;
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        console.error('Error updating property status:', error);
        return false;
    }
}

async function approveListing(propertyId) {
    if (confirm('Are you sure you want to approve this listing?')) {
        const success = await updatePropertyStatus(propertyId, 'active');
        if (success) {
            const modal = bootstrap.Modal.getInstance(document.getElementById('listingModal'));
            if (modal) modal.hide();
            alert('Listing approved successfully!');
        } else {
            alert('Error approving listing. Please try again.');
        }
    }
}

async function markAsPending(propertyId) {
    if (confirm('Are you sure you want to mark this listing as pending?')) {
        const success = await updatePropertyStatus(propertyId, 'pending');
        if (success) {
            alert('Listing marked as pending successfully!');
        } else {
            alert('Error updating listing. Please try again.');
        }
    }
}

function rejectListing(propertyId) {
    currentProperty = properties.find(p => p._id === propertyId);
    if (currentProperty) {
        const modal = new bootstrap.Modal(document.getElementById('rejectionModal'));
        modal.show();
    }
}

function setupModals() {
    const confirmRejectBtn = document.getElementById('confirmRejectBtn');
    if (confirmRejectBtn) {
        confirmRejectBtn.addEventListener('click', async function() {
            const reason = document.getElementById('rejectionReason').value;
            const message = document.getElementById('rejectionMessage').value;
            
            if (!reason) {
                alert('Please select a reason for rejection');
                return;
            }
            
            if (currentProperty) {
                const success = await updatePropertyStatus(currentProperty._id, 'rejected', reason);
                if (success) {
                    // Close modals
                    const rejectionModal = bootstrap.Modal.getInstance(document.getElementById('rejectionModal'));
                    if (rejectionModal) rejectionModal.hide();
                    
                    const listingModal = bootstrap.Modal.getInstance(document.getElementById('listingModal'));
                    if (listingModal) listingModal.hide();
                    
                    // Reset form
                    document.getElementById('rejectionReason').value = '';
                    document.getElementById('rejectionMessage').value = '';
                    
                    alert('Listing rejected successfully!');
                } else {
                    alert('Error rejecting listing. Please try again.');
                }
            }
        });
    }
}

function contactOwner(ownerEmail) {
    window.location.href = `mailto:${ownerEmail}`;
}

function updateStats() {
    const pendingCount = properties.filter(p => p.status === 'pending').length;
    const approvedCount = properties.filter(p => p.status === 'active').length;
    const rejectedCount = properties.filter(p => p.status === 'rejected').length;
    const totalCount = properties.length;
    
    document.getElementById('pendingCount').textContent = pendingCount;
    document.getElementById('approvedCount').textContent = approvedCount;
    document.getElementById('rejectedCount').textContent = rejectedCount;
    document.getElementById('totalCount').textContent = totalCount;
}

function getStatusBadge(status) {
    const badges = {
        'pending': '<span class="badge bg-warning">Pending</span>',
        'active': '<span class="badge bg-success">Active</span>',
        'rejected': '<span class="badge bg-danger">Rejected</span>',
        'inactive': '<span class="badge bg-secondary">Inactive</span>'
    };
    return badges[status] || '<span class="badge bg-secondary">' + status + '</span>';
}

function formatDate(dateString) {
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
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