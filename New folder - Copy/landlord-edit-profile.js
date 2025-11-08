// landlord-edit-profile.js - Edit landlord profile functionality

document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in and is a landlord
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    const userType = sessionStorage.getItem('userType');
    
    if (!isLoggedIn || userType !== 'landlord') {
        window.location.href = 'landlord-login.html';
        return;
    }
    
    // Load landlord profile data
    loadLandlordProfile();
    
    // Setup form submission
    setupFormSubmission();
});

async function loadLandlordProfile() {
    const userId = sessionStorage.getItem('userId');
    
    try {
        const result = await callMongoDBApi(`landlord/profile/${userId}`);
        
        if (result.success) {
            const landlord = result.data;
            populateForm(landlord);
        } else {
            alert('Failed to load profile: ' + result.message);
        }
    } catch (error) {
        console.error('Error loading profile:', error);
        alert('Error loading profile data');
    }
}

function populateForm(landlord) {
    document.getElementById('firstName').value = landlord.firstName || '';
    document.getElementById('lastName').value = landlord.lastName || '';
    document.getElementById('email').value = landlord.email || '';
    document.getElementById('phone').value = landlord.phone || '';
    document.getElementById('company').value = landlord.companyName || '';
    document.getElementById('address').value = landlord.businessAddress || '';
}

function setupFormSubmission() {
    const form = document.getElementById('editProfileForm');
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const formData = {
            firstName: document.getElementById('firstName').value,
            lastName: document.getElementById('lastName').value,
            phone: document.getElementById('phone').value,
            companyName: document.getElementById('company').value,
            businessAddress: document.getElementById('address').value
        };
        
        // Validate required fields
        if (!formData.firstName || !formData.lastName || !formData.phone) {
            alert('Please fill in all required fields');
            return;
        }
        
        await updateLandlordProfile(formData);
    });
}

async function updateLandlordProfile(formData) {
    const userId = sessionStorage.getItem('userId');
    
    try {
        // Note: You need to add an update endpoint in your server
        const result = await callMongoDBApi(`landlord/profile/${userId}`, 'PATCH', formData);
        
        if (result.success) {
            alert('Profile updated successfully!');
            window.location.href = 'landlord-dashboard.html';
        } else {
            alert('Failed to update profile: ' + result.message);
        }
    } catch (error) {
        console.error('Error updating profile:', error);
        alert('Error updating profile');
    }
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