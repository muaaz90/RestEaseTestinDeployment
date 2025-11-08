// landlord-delete-account.js - Landlord account deletion functionality

document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in and is a landlord
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    const userType = sessionStorage.getItem('userType');
    
    if (!isLoggedIn || userType !== 'landlord') {
        window.location.href = 'landlord-login.html';
        return;
    }
    
    // Setup form submission
    setupFormSubmission();
});

function setupFormSubmission() {
    const form = document.getElementById('deleteAccountForm');
    const deleteBtn = document.getElementById('deleteBtn');
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const password = document.getElementById('password').value;
        const confirmDelete = document.getElementById('confirmDelete').checked;
        
        // Validate inputs
        if (!password) {
            alert('Please enter your password');
            return;
        }
        
        if (!confirmDelete) {
            alert('Please confirm that you want to delete your account');
            return;
        }
        
        // Show loading state
        deleteBtn.disabled = true;
        deleteBtn.innerHTML = '<i class="bi bi-hourglass-split"></i> Deleting Account...';
        
        await deleteLandlordAccount(password, confirmDelete);
    });
}

async function deleteLandlordAccount(password, confirmDelete) {
    const userId = sessionStorage.getItem('userId');
    
    try {
        const result = await callMongoDBApi(`landlord/delete/${userId}`, 'DELETE', {
            password: password,
            confirmDelete: confirmDelete
        });
        
        if (result.success) {
            // Account deleted successfully - clear session and redirect
            sessionStorage.removeItem('isLoggedIn');
            sessionStorage.removeItem('userEmail');
            sessionStorage.removeItem('userType');
            sessionStorage.removeItem('userId');
            localStorage.removeItem('currentUser');
            
            // Show success message and redirect
            alert('Your account and all associated properties have been deleted successfully. We\'re sorry to see you go!');
            window.location.href = 'index.html';
        } else {
            alert('Failed to delete account: ' + result.message);
            resetDeleteButton();
        }
    } catch (error) {
        console.error('Error deleting account:', error);
        alert('Error deleting account. Please try again.');
        resetDeleteButton();
    }
}

function resetDeleteButton() {
    const deleteBtn = document.getElementById('deleteBtn');
    deleteBtn.disabled = false;
    deleteBtn.innerHTML = '<i class="bi bi-trash"></i> Permanently Delete My Account';
}

// MongoDB API call function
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