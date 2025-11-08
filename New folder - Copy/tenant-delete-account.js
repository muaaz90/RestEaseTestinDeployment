// tenant-delete-account.js - Delete account functionality

document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    if (!isLoggedIn) {
        window.location.href = 'tenant-login.html';
        return;
    }

    // Update user email in navigation
    updateUserEmail();
    
    // Initialize delete account form
    initializeDeleteForm();
});

function updateUserEmail() {
    const userEmail = sessionStorage.getItem('userEmail');
    const userEmailElement = document.getElementById('userEmail');
    if (userEmailElement && userEmail) {
        userEmailElement.textContent = userEmail;
    }
}

function initializeDeleteForm() {
    const deleteForm = document.getElementById('deleteAccountForm');
    const deleteButton = document.getElementById('deleteButton');
    
    deleteForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const password = document.getElementById('password').value;
        const confirmDelete = document.getElementById('confirmDelete').checked;
        
        // Validation
        if (!password) {
            showAlert('Please enter your current password', 'danger');
            return;
        }
        
        if (!confirmDelete) {
            showAlert('Please confirm account deletion', 'danger');
            return;
        }
        
        // Show confirmation dialog
        if (!confirm('Are you absolutely sure? This action cannot be undone!')) {
            return;
        }
        
        // Disable button and show loading state
        deleteButton.disabled = true;
        deleteButton.innerHTML = '<i class="bi bi-arrow-repeat spinner-border spinner-border-sm me-2"></i>Deleting Account...';
        
        try {
            await deleteAccount(password, confirmDelete);
        } catch (error) {
            console.error('Delete account error:', error);
            showAlert('An error occurred while deleting your account', 'danger');
        } finally {
            // Reset button state
            deleteButton.disabled = false;
            deleteButton.innerHTML = '<i class="bi bi-trash-fill me-2"></i>Permanently Delete My Account';
        }
    });
}

async function deleteAccount(password, confirmDelete) {
    const userId = sessionStorage.getItem('userId');
    
    if (!userId) {
        showAlert('User session error. Please login again.', 'danger');
        return;
    }
    
    try {
        const response = await fetch(`http://localhost:3000/api/tenant/delete/${userId}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                password: password,
                confirmDelete: confirmDelete
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showAlert(result.message, 'success');
            
            // Clear all user data and redirect
            setTimeout(() => {
                // Clear session storage
                sessionStorage.removeItem('isLoggedIn');
                sessionStorage.removeItem('userEmail');
                sessionStorage.removeItem('userId');
                
                // Clear user-specific localStorage data
                const userWishlistKey = `wishlist_${userId}`;
                const userBookingsKey = `bookings_${userId}`;
                localStorage.removeItem(userWishlistKey);
                localStorage.removeItem(userBookingsKey);
                
                // Redirect to home page
                window.location.href = 'index.html';
            }, 2000);
            
        } else {
            showAlert(result.message, 'danger');
        }
        
    } catch (error) {
        console.error('Error deleting account:', error);
        showAlert('Network error. Please check your connection and try again.', 'danger');
    }
}

function showAlert(message, type) {
    // Remove existing alerts
    const existingAlert = document.querySelector('.alert-dismissible');
    if (existingAlert) {
        existingAlert.remove();
    }
    
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show mt-3`;
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    const form = document.getElementById('deleteAccountForm');
    form.parentNode.insertBefore(alertDiv, form.nextSibling);
}

function logout() {
    sessionStorage.removeItem('isLoggedIn');
    sessionStorage.removeItem('userEmail');
    sessionStorage.removeItem('userId');
    window.location.href = 'index.html';
}