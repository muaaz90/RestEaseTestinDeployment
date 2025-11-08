// edit-profile.js
document.addEventListener('DOMContentLoaded', function() {
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    const userId = sessionStorage.getItem('userId');
    
    if (!isLoggedIn || !userId) {
        window.location.href = 'tenant-login.html';
        return;
    }

    loadUserProfile(userId);
    setupFormSubmission(userId);
});

async function loadUserProfile(userId) {
    try {
        const response = await fetch(`http://localhost:3000/api/tenant/profile/${userId}`);
        const result = await response.json();

        if (result.success) {
            const user = result.data;
            populateForm(user);
        }
    } catch (error) {
        console.error('Error loading profile:', error);
    }
}

function populateForm(user) {
    document.getElementById('editFirstName').value = user.firstName || '';
    document.getElementById('editLastName').value = user.lastName || '';
    document.getElementById('editEmail').value = user.email || '';
    document.getElementById('editPhone').value = user.phone || '';
    document.getElementById('editOccupation').value = user.occupation || '';
    document.getElementById('editGender').value = user.gender || '';
    
    // Display user email in navbar
    document.getElementById('userEmail').textContent = user.email;
}

function setupFormSubmission(userId) {
    const form = document.getElementById('editProfileForm');
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const formData = {
            firstName: document.getElementById('editFirstName').value,
            lastName: document.getElementById('editLastName').value,
            phone: document.getElementById('editPhone').value,
            occupation: document.getElementById('editOccupation').value,
            gender: document.getElementById('editGender').value
        };

        try {
            const response = await fetch(`http://localhost:3000/api/tenant/profile/${userId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            const result = await response.json();

            if (result.success) {
                alert('Profile updated successfully!');
                // Update local storage
                const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
                const updatedUser = { ...currentUser, ...formData };
                localStorage.setItem('currentUser', JSON.stringify(updatedUser));
                
                window.location.href = 'tenant-dashboard.html';
            } else {
                alert('Error: ' + result.message);
            }
        } catch (error) {
            console.error('Update error:', error);
            alert('Failed to update profile. Please try again.');
        }
    });
}

function logout() {
    sessionStorage.clear();
    localStorage.removeItem('currentUser');
    window.location.href = 'index.html';
}