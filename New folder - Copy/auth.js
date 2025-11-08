// Complete authentication system for RentEase

// Initialize default admin account if not exists
function initializeDefaultAdmin() {
  const users = JSON.parse(localStorage.getItem('users') || '[]');
  const adminExists = users.find(u => u.userType === 'admin');
  
  if (!adminExists) {
    const defaultAdmin = {
      id: 1,
      firstName: 'System',
      lastName: 'Administrator',
      email: 'admin@rentease.com',
      phone: '+91 9876543210',
      password: 'admin123',
      userType: 'admin',
      createdAt: new Date().toISOString(),
      isDefault: true
    };
    users.push(defaultAdmin);
    localStorage.setItem('users', JSON.stringify(users));
    console.log('Default admin account created');
  }
}

// Tenant Login
if (document.getElementById('tenantLoginForm')) {
  document.getElementById('tenantLoginForm').addEventListener('submit', function(e) {
    e.preventDefault();
    handleLogin('tenant');
  });
}

// Landlord Login  
if (document.getElementById('landlordLoginForm')) {
  document.getElementById('landlordLoginForm').addEventListener('submit', function(e) {
    e.preventDefault();
    handleLogin('landlord');
  });
}

// Admin Login
if (document.getElementById('adminLoginForm')) {
  document.getElementById('adminLoginForm').addEventListener('submit', function(e) {
    e.preventDefault();
    handleLogin('admin');
  });
}

// Tenant Register
if (document.getElementById('tenantRegisterForm')) {
  document.getElementById('tenantRegisterForm').addEventListener('submit', function(e) {
    e.preventDefault();
    handleRegister('tenant');
  });
}

// Landlord Register
if (document.getElementById('landlordRegisterForm')) {
  document.getElementById('landlordRegisterForm').addEventListener('submit', function(e) {
    e.preventDefault();
    handleRegister('landlord');
  });
}

// Handle login functionality
function handleLogin(userType) {
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  
  if (!email || !password) {
    showAlert('Please fill in all fields', 'danger');
    return;
  }
  
  // Get user data from localStorage
  const users = JSON.parse(localStorage.getItem('users') || '[]');
  const user = users.find(u => u.email === email && u.password === password && u.userType === userType);
  
  if (user) {
    // Login successful
    sessionStorage.setItem('isLoggedIn', 'true');
    sessionStorage.setItem('userEmail', email);
    sessionStorage.setItem('userType', userType);
    sessionStorage.setItem('userId', user.id);
    
    // Store current user data
    localStorage.setItem('currentUser', JSON.stringify(user));
    
    showAlert(`Login successful! Welcome ${user.firstName}`, 'success');
    
    // Redirect based on user type after short delay
    setTimeout(() => {
      switch(userType) {
        case 'tenant':
          window.location.href = 'dashboard.html';
          break;
        case 'landlord':
          window.location.href = 'owner-dashboard.html';
          break;
        case 'admin':
          window.location.href = 'admin-dashboard.html';
          break;
        default:
          window.location.href = 'index.html';
      }
    }, 1000);
    
  } else {
    showAlert('Invalid credentials or user type mismatch!', 'danger');
  }
}

// Handle registration functionality
function handleRegister(userType) {
  const form = document.getElementById(`${userType}RegisterForm`);
  const firstName = document.getElementById('firstName').value;
  const lastName = document.getElementById('lastName').value;
  const email = document.getElementById('email').value;
  const phone = document.getElementById('phone').value;
  const password = document.getElementById('password').value;
  const confirmPassword = document.getElementById('confirmPassword').value;
  
  // Validation
  if (!firstName || !lastName || !email || !phone || !password || !confirmPassword) {
    showAlert('Please fill in all required fields', 'danger');
    return;
  }
  
  if (password !== confirmPassword) {
    showAlert('Passwords do not match!', 'danger');
    return;
  }
  
  if (password.length < 8) {
    showAlert('Password must be at least 8 characters long!', 'danger');
    return;
  }
  
  if (!validateEmail(email)) {
    showAlert('Please enter a valid email address', 'danger');
    return;
  }
  
  if (!validatePhone(phone)) {
    showAlert('Please enter a valid phone number', 'danger');
    return;
  }
  
  // Check if user already exists
  const users = JSON.parse(localStorage.getItem('users') || '[]');
  const existingUser = users.find(u => u.email === email);
  
  if (existingUser) {
    showAlert('User with this email already exists!', 'danger');
    return;
  }
  
  // Create new user
  const newUser = {
    id: Date.now(),
    firstName,
    lastName,
    email,
    phone,
    password,
    userType,
    createdAt: new Date().toISOString(),
    isVerified: false,
    ...(userType === 'landlord' && {
      company: document.getElementById('company')?.value || '',
      address: document.getElementById('address')?.value || ''
    })
  };
  
  users.push(newUser);
  localStorage.setItem('users', JSON.stringify(users));
  
  showAlert(`Registration successful! Welcome to RentEase as ${userType}`, 'success');
  
  // Auto login after registration
  setTimeout(() => {
    sessionStorage.setItem('isLoggedIn', 'true');
    sessionStorage.setItem('userEmail', email);
    sessionStorage.setItem('userType', userType);
    sessionStorage.setItem('userId', newUser.id);
    localStorage.setItem('currentUser', JSON.stringify(newUser));
    
    // Redirect based on user type
    switch(userType) {
      case 'tenant':
        window.location.href = 'dashboard.html';
        break;
      case 'landlord':
        window.location.href = 'owner-dashboard.html';
        break;
      default:
        window.location.href = 'index.html';
    }
  }, 1500);
}

// Utility functions
function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

function validatePhone(phone) {
  const re = /^[0-9]{10}$/;
  return re.test(phone.replace(/\D/g, ''));
}

function showAlert(message, type) {
  // Remove existing alerts
  const existingAlert = document.querySelector('.alert-dismissible');
  if (existingAlert) {
    existingAlert.remove();
  }
  
  const alertDiv = document.createElement('div');
  alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
  alertDiv.innerHTML = `
    ${message}
    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
  `;
  
  // Insert alert at the top of the form
  const form = document.querySelector('form');
  if (form) {
    form.parentNode.insertBefore(alertDiv, form);
  } else {
    document.querySelector('.auth-card').prepend(alertDiv);
  }
  
  // Auto remove after 5 seconds
  setTimeout(() => {
    if (alertDiv.parentNode) {
      alertDiv.remove();
    }
  }, 5000);
}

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
          <li class="nav-item"><a class="nav-link" href="owner-dashboard.html">Owner Dashboard</a></li>
          <li class="nav-item dropdown">
            <a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown">
              <i class="bi bi-house-door-fill"></i> ${userData.firstName}
            </a>
            <ul class="dropdown-menu">
              <li><a class="dropdown-item" href="owner-dashboard.html"><i class="bi bi-speedometer2"></i> My Dashboard</a></li>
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
          <li class="nav-item"><a class="nav-link" href="dashboard.html">Dashboard</a></li>
          <li class="nav-item dropdown">
            <a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown">
              <i class="bi bi-person-circle"></i> ${userData.firstName}
            </a>
            <ul class="dropdown-menu">
              <li><a class="dropdown-item" href="dashboard.html"><i class="bi bi-speedometer2"></i> My Dashboard</a></li>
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

// Enhanced logout function
function logout() {
  sessionStorage.removeItem('isLoggedIn');
  sessionStorage.removeItem('userEmail');
  sessionStorage.removeItem('userType');
  sessionStorage.removeItem('userId');
  localStorage.removeItem('currentUser');
  
  showAlert('Logged out successfully', 'info');
  
  setTimeout(() => {
    window.location.href = 'index.html';
  }, 1000);
}

// Check authentication for protected pages
function checkAuth(requiredUserType = null) {
  const isLoggedIn = sessionStorage.getItem('isLoggedIn');
  const userType = sessionStorage.getItem('userType');
  
  if (!isLoggedIn) {
    window.location.href = 'cross-login.html';
    return false;
  }
  
  if (requiredUserType && userType !== requiredUserType) {
    showAlert('You do not have permission to access this page', 'danger');
    setTimeout(() => {
      window.location.href = 'index.html';
    }, 2000);
    return false;
  }
  
  return true;
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
  initializeDefaultAdmin();
  updateNavigation();
  
  // Add loading states to forms
  const forms = document.querySelectorAll('form');
  forms.forEach(form => {
    form.addEventListener('submit', function() {
      const submitBtn = this.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Processing...';
        submitBtn.disabled = true;
      }
    });
  });
});