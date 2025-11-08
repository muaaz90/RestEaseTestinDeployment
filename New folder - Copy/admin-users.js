// Admin users management functionality - MongoDB Version

let users = [];
let currentUser = null;

document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in and is an admin
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    const userType = sessionStorage.getItem('userType');
    
    if (!isLoggedIn || userType !== 'admin') {
        window.location.href = 'admin-login.html';
        return;
    }
  
    // Load users
    loadUsers();
    
    // Setup filters
    setupFilters();
    
    // Setup modals
    setupModals();
});

async function loadUsers() {
    const userEmail = sessionStorage.getItem('userEmail');
    document.getElementById('userEmail').textContent = userEmail;
    
    try {
        const response = await fetch('http://localhost:3000/api/admin/users');
        const result = await response.json();
        
        if (result.success) {
            users = result.data;
            displayUsers(users);
            updateStats();
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        console.error('Error loading users:', error);
        users = [];
        displayUsers(users);
        updateStats();
        alert('Error loading users. Please try again.');
    }
}

function displayUsers(usersToShow) {
    const usersList = document.getElementById('usersList');
    
    if (usersToShow.length === 0) {
        usersList.innerHTML = `
            <div class="text-center py-4">
                <i class="bi bi-people fs-1 text-muted"></i>
                <p class="text-muted mt-2">No users found</p>
            </div>
        `;
        return;
    }
    
    usersList.innerHTML = '';
    usersToShow.forEach(user => {
        const userCard = document.createElement('div');
        userCard.className = 'card mb-3';
        
        const statusBadge = getStatusBadge(user.status);
        const typeBadge = getTypeBadge(user.userType);
        
        userCard.innerHTML = `
            <div class="card-body">
                <div class="row">
                    <div class="col-md-8">
                        <h6 class="card-title">${user.firstName} ${user.lastName}</h6>
                        <p class="card-text text-muted">
                            <i class="bi bi-envelope"></i> ${user.email}
                        </p>
                        <p class="card-text">
                            <i class="bi bi-telephone"></i> ${user.phone}
                        </p>
                        <p class="card-text">
                            <strong>Type:</strong> ${typeBadge}
                            <span class="ms-3"><strong>Status:</strong> ${statusBadge}</span>
                        </p>
                        <p class="card-text">
                            <strong>Properties:</strong> ${user.propertiesCount || 0} • 
                            <strong>Bookings:</strong> ${user.bookingsCount || 0}
                        </p>
                        <small class="text-muted">
                            Registered: ${formatDate(user.createdAt)} • 
                            Last Login: ${user.lastLogin ? formatDate(user.lastLogin) : 'Never'}
                        </small>
                    </div>
                    <div class="col-md-4 text-end">
                        <div class="btn-group-vertical w-100">
                            <button class="btn btn-outline-primary btn-sm mb-1" onclick="viewUser('${user._id}')">
                                <i class="bi bi-eye"></i> View Details
                            </button>
                            ${user.status === 'active' ? `
                                <button class="btn btn-warning btn-sm mb-1" onclick="suspendUser('${user._id}')">
                                    <i class="bi bi-pause"></i> Suspend
                                </button>
                            ` : ''}
                            ${user.status === 'suspended' ? `
                                <button class="btn btn-success btn-sm mb-1" onclick="activateUser('${user._id}')">
                                    <i class="bi bi-play"></i> Activate
                                </button>
                            ` : ''}
                            <button class="btn btn-outline-info btn-sm" onclick="contactUser('${user.email}')">
                                <i class="bi bi-envelope"></i> Contact
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        usersList.appendChild(userCard);
    });
}

function setupFilters() {
    const statusFilter = document.getElementById('statusFilter');
    const typeFilter = document.getElementById('typeFilter');
    const searchFilter = document.getElementById('searchFilter');
    
    if (statusFilter) statusFilter.addEventListener('change', filterUsers);
    if (typeFilter) typeFilter.addEventListener('change', filterUsers);
    if (searchFilter) searchFilter.addEventListener('input', filterUsers);
}

function filterUsers() {
    const statusFilter = document.getElementById('statusFilter').value;
    const typeFilter = document.getElementById('typeFilter').value;
    const searchFilter = document.getElementById('searchFilter').value.toLowerCase();
    
    let filteredUsers = users.filter(user => {
        const matchesStatus = !statusFilter || user.status === statusFilter;
        const matchesType = !typeFilter || user.userType === typeFilter;
        const matchesSearch = !searchFilter || 
            user.firstName.toLowerCase().includes(searchFilter) ||
            user.lastName.toLowerCase().includes(searchFilter) ||
            user.email.toLowerCase().includes(searchFilter);
        
        return matchesStatus && matchesType && matchesSearch;
    });
    
    displayUsers(filteredUsers);
}

function clearFilters() {
    document.getElementById('statusFilter').value = '';
    document.getElementById('typeFilter').value = '';
    document.getElementById('searchFilter').value = '';
    displayUsers(users);
}

async function viewUser(userId) {
    currentUser = users.find(u => u._id === userId);
    if (currentUser) {
        showUserModal(currentUser);
    }
}

function showUserModal(user) {
    const modalTitle = document.getElementById('modalTitle');
    const modalBody = document.getElementById('modalBody');
    
    modalTitle.textContent = `${user.firstName} ${user.lastName}`;
    
    const statusBadge = getStatusBadge(user.status);
    const typeBadge = getTypeBadge(user.userType);
    
    modalBody.innerHTML = `
        <div class="row">
            <div class="col-md-6">
                <h6>Personal Information</h6>
                <p><strong>Name:</strong> ${user.firstName} ${user.lastName}</p>
                <p><strong>Email:</strong> ${user.email}</p>
                <p><strong>Phone:</strong> ${user.phone}</p>
                <p><strong>User Type:</strong> ${typeBadge}</p>
                <p><strong>Status:</strong> ${statusBadge}</p>
                ${user.gender ? `<p><strong>Gender:</strong> ${user.gender}</p>` : ''}
                ${user.occupation ? `<p><strong>Occupation:</strong> ${user.occupation}</p>` : ''}
            </div>
            <div class="col-md-6">
                <h6>Account Information</h6>
                <p><strong>Registered:</strong> ${formatDate(user.createdAt)}</p>
                <p><strong>Last Login:</strong> ${user.lastLogin ? formatDate(user.lastLogin) : 'Never'}</p>
                <p><strong>Login Count:</strong> ${user.loginCount || 0}</p>
                <p><strong>Properties Listed:</strong> ${user.propertiesCount || 0}</p>
                <p><strong>Total Bookings:</strong> ${user.bookingsCount || 0}</p>
                ${user.status === 'suspended' ? `
                    <p><strong>Suspended:</strong> ${user.suspendedAt ? formatDate(user.suspendedAt) : 'Unknown'}</p>
                    <p><strong>Reason:</strong> ${user.suspensionReason || 'Not specified'}</p>
                ` : ''}
            </div>
        </div>
    `;
    
    // Update modal buttons based on status
    const suspendBtn = document.getElementById('suspendBtn');
    const activateBtn = document.getElementById('activateBtn');
    
    if (user.status === 'active') {
        suspendBtn.style.display = 'inline-block';
        activateBtn.style.display = 'none';
        suspendBtn.onclick = () => suspendUser(user._id);
    } else if (user.status === 'suspended') {
        suspendBtn.style.display = 'none';
        activateBtn.style.display = 'inline-block';
        activateBtn.onclick = () => activateUser(user._id);
    } else {
        suspendBtn.style.display = 'none';
        activateBtn.style.display = 'none';
    }
    
    const modal = new bootstrap.Modal(document.getElementById('userModal'));
    modal.show();
}

function suspendUser(userId) {
    currentUser = users.find(u => u._id === userId);
    if (currentUser) {
        const modal = new bootstrap.Modal(document.getElementById('suspendModal'));
        modal.show();
    }
}

async function activateUser(userId) {
    if (confirm('Are you sure you want to activate this user?')) {
        try {
            const response = await fetch(`http://localhost:3000/api/admin/users/${userId}/status`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ status: 'active' })
            });
            
            const result = await response.json();
            
            if (result.success) {
                // Reload users
                await loadUsers();
                
                // Close modal
                const modal = bootstrap.Modal.getInstance(document.getElementById('userModal'));
                if (modal) modal.hide();
                
                alert('User activated successfully!');
            } else {
                throw new Error(result.message);
            }
        } catch (error) {
            console.error('Error activating user:', error);
            alert('Error activating user. Please try again.');
        }
    }
}

function setupModals() {
    const confirmSuspendBtn = document.getElementById('confirmSuspendBtn');
    if (confirmSuspendBtn) {
        confirmSuspendBtn.addEventListener('click', async function() {
            const reason = document.getElementById('suspendReason').value;
            const message = document.getElementById('suspendMessage').value;
            
            if (!reason) {
                alert('Please select a reason for suspension');
                return;
            }
            
            if (currentUser) {
                try {
                    const response = await fetch(`http://localhost:3000/api/admin/users/${currentUser._id}/status`, {
                        method: 'PATCH',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({ 
                            status: 'suspended',
                            suspensionReason: reason 
                        })
                    });
                    
                    const result = await response.json();
                    
                    if (result.success) {
                        // Reload users
                        await loadUsers();
                        
                        // Close modals
                        const suspendModal = bootstrap.Modal.getInstance(document.getElementById('suspendModal'));
                        if (suspendModal) suspendModal.hide();
                        
                        const userModal = bootstrap.Modal.getInstance(document.getElementById('userModal'));
                        if (userModal) userModal.hide();
                        
                        // Reset form
                        document.getElementById('suspendReason').value = '';
                        document.getElementById('suspendMessage').value = '';
                        
                        alert('User suspended successfully!');
                    } else {
                        throw new Error(result.message);
                    }
                } catch (error) {
                    console.error('Error suspending user:', error);
                    alert('Error suspending user. Please try again.');
                }
            }
        });
    }
}

function contactUser(userEmail) {
    window.location.href = `mailto:${userEmail}`;
}

function updateStats() {
    const totalUsers = users.length;
    const activeUsers = users.filter(u => u.status === 'active').length;
    const landlords = users.filter(u => u.userType === 'landlord' || u.userType === 'both').length;
    const tenants = users.filter(u => u.userType === 'tenant' || u.userType === 'both').length;
    
    document.getElementById('totalUsers').textContent = totalUsers;
    document.getElementById('activeUsers').textContent = activeUsers;
    document.getElementById('landlords').textContent = landlords;
    document.getElementById('tenants').textContent = tenants;
}

function getStatusBadge(status) {
    const badges = {
        'active': '<span class="badge bg-success">Active</span>',
        'inactive': '<span class="badge bg-secondary">Inactive</span>',
        'suspended': '<span class="badge bg-danger">Suspended</span>'
    };
    return badges[status] || '<span class="badge bg-secondary">Unknown</span>';
}

function getTypeBadge(type) {
    const badges = {
        'tenant': '<span class="badge bg-info">Tenant</span>',
        'landlord': '<span class="badge bg-warning">Landlord</span>',
        'both': '<span class="badge bg-primary">Both</span>',
        'admin': '<span class="badge bg-danger">Admin</span>'
    };
    return badges[type] || '<span class="badge bg-secondary">Unknown</span>';
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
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