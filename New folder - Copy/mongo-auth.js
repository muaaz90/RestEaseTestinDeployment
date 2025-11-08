// NEW: MongoDB API call function
async function callMongoDBApi(endpoint, data) {
  try {
    const response = await fetch(`http://localhost:3000/api/${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data)
    });
    return await response.json();
  } catch (error) {
    console.error('API call failed:', error);
    return { success: false, message: 'Server connection failed' };
  }
}

// Complete authentication system for RentEase - ENHANCED VERSION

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

// Initialize form validation for all forms
function initializeFormValidation() {
  // Login forms
  initializeLoginForms();
  // Registration forms  
  initializeRegistrationForms();
}

function initializeLoginForms() {
  // Tenant Login
  const tenantLoginForm = document.getElementById('tenantLoginForm');
  if (tenantLoginForm) {
    tenantLoginForm.addEventListener('submit', function(e) {
      e.preventDefault();
      if (validateLoginForm(this)) {
        handleLogin('tenant');
      }
    });
    addRealTimeValidation(tenantLoginForm);
  }

  // Landlord Login  
  const landlordLoginForm = document.getElementById('landlordLoginForm');
  if (landlordLoginForm) {
    landlordLoginForm.addEventListener('submit', function(e) {
      e.preventDefault();
      if (validateLoginForm(this)) {
        handleLogin('landlord');
      }
    });
    addRealTimeValidation(landlordLoginForm);
  }

  // Admin Login
  const adminLoginForm = document.getElementById('adminLoginForm');
  if (adminLoginForm) {
    adminLoginForm.addEventListener('submit', function(e) {
      e.preventDefault();
      if (validateAdminLoginForm(this)) {
        handleLogin('admin');
      }
    });
    addRealTimeValidation(adminLoginForm);
  }
}

function initializeRegistrationForms() {
  // Tenant Register
  const tenantRegisterForm = document.getElementById('tenantRegisterForm');
  if (tenantRegisterForm) {
    tenantRegisterForm.addEventListener('submit', function(e) {
      e.preventDefault();
      if (validateRegistrationForm(this, 'tenant')) {
        handleRegister('tenant');
      }
    });
    addRealTimeValidation(tenantRegisterForm);
    initializePasswordValidation(tenantRegisterForm);
  }

  // Landlord Register
  const landlordRegisterForm = document.getElementById('landlordRegisterForm');
  if (landlordRegisterForm) {
    landlordRegisterForm.addEventListener('submit', function(e) {
      e.preventDefault();
      if (validateRegistrationForm(this, 'landlord')) {
        handleRegister('landlord');
      }
    });
    addRealTimeValidation(landlordRegisterForm);
    initializePasswordValidation(landlordRegisterForm);
  }
}

// FIELD-LEVEL VALIDATION FUNCTIONS
function addRealTimeValidation(form) {
  const inputs = form.querySelectorAll('input, select');
  inputs.forEach(input => {
    input.addEventListener('blur', function() {
      validateField(this);
    });
    input.addEventListener('input', function() {
      clearFieldValidation(this);
    });
  });
}

function validateField(field) {
  const value = field.value.trim();
  let isValid = true;
  let errorMessage = '';

  clearFieldValidation(field);

  // Field-specific validation
  switch (field.type) {
    case 'email':
      if (!value) {
        isValid = false;
        errorMessage = 'Email is required';
      } else if (!validateEmail(value)) {
        isValid = false;
        errorMessage = 'Please enter a valid email address';
      }
      break;

    case 'password':
      if (!value) {
        isValid = false;
        errorMessage = 'Password is required';
      } else if (value.length < 8) {
        isValid = false;
        errorMessage = 'Password must be at least 8 characters';
      }
      break;

    case 'tel':
      if (!value) {
        isValid = false;
        errorMessage = 'Phone number is required';
      } else if (!validatePhone(value)) {
        isValid = false;
        errorMessage = 'Please enter a valid 10-digit phone number';
      }
      break;

    case 'text':
      if (field.required && !value) {
        isValid = false;
        errorMessage = 'This field is required';
      } else if (field.name.includes('Name') && value.length < 2) {
        isValid = false;
        errorMessage = 'Must be at least 2 characters';
      }
      break;

    case 'checkbox':
      if (field.required && !field.checked) {
        isValid = false;
        errorMessage = 'This agreement is required';
      }
      break;
  }

  // Special cases for specific fields
  if (field.name === 'confirmPassword') {
    const password = field.form.querySelector('#password')?.value;
    if (!value) {
      isValid = false;
      errorMessage = 'Please confirm your password';
    } else if (value !== password) {
      isValid = false;
      errorMessage = 'Passwords do not match';
    }
  }

  setFieldValidation(field, isValid, errorMessage);
  return isValid;
}

function clearFieldValidation(field) {
  field.classList.remove('is-invalid', 'is-valid');
  const errorElement = field.parentNode.querySelector('.invalid-feedback');
  if (errorElement) {
    errorElement.style.display = 'none';
  }
}

function setFieldValidation(field, isValid, errorMessage = '') {
  if (isValid) {
    field.classList.remove('is-invalid');
    field.classList.add('is-valid');
  } else {
    field.classList.remove('is-valid');
    field.classList.add('is-invalid');
    
    let errorElement = field.parentNode.querySelector('.invalid-feedback');
    if (!errorElement) {
      errorElement = document.createElement('div');
      errorElement.className = 'invalid-feedback';
      field.parentNode.appendChild(errorElement);
    }
    errorElement.textContent = errorMessage;
    errorElement.style.display = 'block';
  }
}

// FORM-LEVEL VALIDATION FUNCTIONS
function validateLoginForm(form) {
  const email = form.querySelector('#email');
  const password = form.querySelector('#password');
  
  let isValid = true;
  
  if (!validateField(email)) isValid = false;
  if (!validateField(password)) isValid = false;
  
  return isValid;
}



function validateRegistrationForm(form, userType) {
  const fields = form.querySelectorAll('input[required], select[required]');
  let isValid = true;
  
  fields.forEach(field => {
    if (!validateField(field)) {
      isValid = false;
    }
  });
  
  // Additional password confirmation validation
  const password = form.querySelector('#password');
  const confirmPassword = form.querySelector('#confirmPassword');
  
  if (password && confirmPassword && password.value !== confirmPassword.value) {
    setFieldValidation(confirmPassword, false, 'Passwords do not match');
    isValid = false;
  }
  
  return isValid;
}

function initializePasswordValidation(form) {
  const passwordField = form.querySelector('#password');
  if (!passwordField) return;
  
  passwordField.addEventListener('input', function() {
    const strength = getPasswordStrength(this.value);
    updatePasswordStrengthIndicator(this, strength);
  });
}

function getPasswordStrength(password) {
  if (password.length === 0) return 'none';
  if (password.length < 6) return 'weak';
  if (password.length < 8) return 'fair';
  
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  
  const strength = [hasUpper, hasLower, hasNumber, hasSpecial].filter(Boolean).length;
  
  if (strength >= 4) return 'strong';
  if (strength >= 3) return 'good';
  return 'fair';
}

function updatePasswordStrengthIndicator(field, strength) {
  let indicator = field.parentNode.querySelector('.password-strength');
  if (!indicator) {
    indicator = document.createElement('div');
    indicator.className = 'password-strength mt-1';
    field.parentNode.appendChild(indicator);
  }
  
  indicator.className = `password-strength strength-${strength} mt-1`;
}

// KEEP YOUR EXISTING handleLogin, handleRegister, and other functions EXACTLY AS THEY ARE
// [Your existing handleLogin function]
// Handle login functionality
// Handle login functionality - UPDATED FOR MONGODB
async function handleLogin(userType) {
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  
  if (!email || !password) {
    showAlert('Please fill in all fields', 'danger');
    return;
  }

  try {
    // ✅ NEW: Call MongoDB for login
    const result = await callMongoDBApi(`${userType}/login`, {
      email,
      password
    });

    if (result.success) {
      // Login successful
      const userData = result.data;
      
      sessionStorage.setItem('isLoggedIn', 'true');
      sessionStorage.setItem('userEmail', email);
      sessionStorage.setItem('userType', userType);
      sessionStorage.setItem('userId', userData.id);
      
      // Store current user data
      localStorage.setItem('currentUser', JSON.stringify(userData));
      
      showAlert(`Login successful! Welcome ${userData.firstName}`, 'success');
      
      // Redirect based on user type after short delay
      setTimeout(() => {
        switch(userType) {
          case 'tenant':
            window.location.href = 'tenant-dashboard.html';
            break;
          case 'landlord':
            window.location.href = 'landlord-dashboard.html';
            break;
          case 'admin':
            window.location.href = 'admin-dashboard.html';
            break;
          default:
            window.location.href = 'index.html';
        }
      }, 1000);
      
    } else {
      showAlert(result.message, 'danger');
    }
    
  } catch (error) {
    console.error('Login error:', error);
    showAlert('Login failed. Please try again.', 'danger');
  }
}


// [Your existing handleRegister function] 
// Handle registration functionality
// Handle registration functionality - UPDATED FOR MONGODB
async function handleRegister(userType) {
  const form = document.getElementById(`${userType}RegisterForm`);
  const firstName = document.getElementById('firstName').value;
  const lastName = document.getElementById('lastName').value;
  const email = document.getElementById('email').value;
  const phone = document.getElementById('phone').value;
  const password = document.getElementById('password').value;
  const confirmPassword = document.getElementById('confirmPassword').value;
  
  // Validation (your existing validation stays)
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

  try {
    // Show loading state
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Registering...';
    submitBtn.disabled = true;

    // ✅ NEW: Call MongoDB instead of localStorage
    const result = await callMongoDBApi(`${userType}/register`, {
      firstName,
      lastName,
      email,
      phone,
      password,
      confirmPassword
    });

    if (result.success) {
      showAlert(`Registration successful! Welcome to RentEase as ${userType}`, 'success');
      
      // Store user session (optional - for immediate login)
      const userData = {
        id: result.data.id,
        firstName: result.data.firstName,
        lastName: result.data.lastName,
        email: result.data.email,
        userType: userType
      };
      
      localStorage.setItem('currentUser', JSON.stringify(userData));
      sessionStorage.setItem('isLoggedIn', 'true');
      sessionStorage.setItem('userEmail', email);
      sessionStorage.setItem('userType', userType);
      sessionStorage.setItem('userId', result.data.id);

      // Redirect based on user type after short delay
      setTimeout(() => {
        switch(userType) {
          case 'tenant':
            window.location.href = 'tenant-dashboard.html';
            break;
          case 'landlord':
            window.location.href = 'landlord-dashboard.html';
            break;
          default:
            window.location.href = 'index.html';
        }
      }, 1500);
      
    } else {
      showAlert(result.message, 'danger');
      submitBtn.innerHTML = originalText;
      submitBtn.disabled = false;
    }

  } catch (error) {
    console.error('Registration error:', error);
    showAlert('Registration failed. Please try again.', 'danger');
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.innerHTML = 'Create Account';
    submitBtn.disabled = false;
  }
}

// Landlord Registration Handler
async function handleLandlordRegister() {
    const form = document.getElementById('landlordRegisterForm');
    const firstName = document.getElementById('firstName').value;
    const lastName = document.getElementById('lastName').value;
    const email = document.getElementById('email').value;
    const phone = document.getElementById('phone').value;
    const companyName = document.getElementById('company').value;
    const businessAddress = document.getElementById('address').value;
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

    try {
        // Show loading state
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Registering...';
        submitBtn.disabled = true;

        // Call MongoDB for landlord registration
        const result = await callMongoDBApi('landlord/register', {
            firstName,
            lastName,
            email,
            phone,
            companyName,
            businessAddress,
            password,
            confirmPassword
        });

        if (result.success) {
            showAlert('Landlord registration successful! Welcome to RentEase', 'success');
            
            // Store user session
            const userData = {
                id: result.data.id,
                firstName: result.data.firstName,
                lastName: result.data.lastName,
                email: result.data.email,
                userType: 'landlord',
                companyName: result.data.companyName
            };
            
            localStorage.setItem('currentUser', JSON.stringify(userData));
            sessionStorage.setItem('isLoggedIn', 'true');
            sessionStorage.setItem('userEmail', email);
            sessionStorage.setItem('userType', 'landlord');
            sessionStorage.setItem('userId', result.data.id);

            // Redirect to landlord dashboard
            setTimeout(() => {
                window.location.href = 'landlord-dashboard.html';
            }, 1500);
            
        } else {
            showAlert(result.message, 'danger');
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }

    } catch (error) {
        console.error('Landlord registration error:', error);
        showAlert('Registration failed. Please try again.', 'danger');
        const submitBtn = form.querySelector('button[type="submit"]');
        submitBtn.innerHTML = 'Create Landlord Account';
        submitBtn.disabled = false;
    }
}

// Landlord Login Handler
async function handleLandlordLogin() {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    if (!email || !password) {
        showAlert('Please fill in all fields', 'danger');
        return;
    }

    try {
        const result = await callMongoDBApi('landlord/login', {
            email,
            password
        });

        if (result.success) {
            const userData = result.data;
            
            sessionStorage.setItem('isLoggedIn', 'true');
            sessionStorage.setItem('userEmail', email);
            sessionStorage.setItem('userType', 'landlord');
            sessionStorage.setItem('userId', userData.id);
            
            localStorage.setItem('currentUser', JSON.stringify(userData));
            
            showAlert(`Login successful! Welcome ${userData.firstName}`, 'success');
            
            setTimeout(() => {
                window.location.href = 'landlord-dashboard.html';
            }, 1000);
            
        } else {
            showAlert(result.message, 'danger');
        }
        
    } catch (error) {
        console.error('Landlord login error:', error);
        showAlert('Login failed. Please try again.', 'danger');
    }
}

// Update your existing form initialization to include landlord forms
function initializeRegistrationForms() {
    // Tenant Register
    const tenantRegisterForm = document.getElementById('tenantRegisterForm');
    if (tenantRegisterForm) {
        tenantRegisterForm.addEventListener('submit', function(e) {
            e.preventDefault();
            if (validateRegistrationForm(this, 'tenant')) {
                handleRegister('tenant');
            }
        });
        addRealTimeValidation(tenantRegisterForm);
        initializePasswordValidation(tenantRegisterForm);
    }

    // Landlord Register
    const landlordRegisterForm = document.getElementById('landlordRegisterForm');
    if (landlordRegisterForm) {
        landlordRegisterForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleLandlordRegister();
        });
        addRealTimeValidation(landlordRegisterForm);
        initializePasswordValidation(landlordRegisterForm);
    }
}

function initializeLoginForms() {
    // Tenant Login
    const tenantLoginForm = document.getElementById('tenantLoginForm');
    if (tenantLoginForm) {
        tenantLoginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            if (validateLoginForm(this)) {
                handleLogin('tenant');
            }
        });
        addRealTimeValidation(tenantLoginForm);
    }

    // Landlord Login  
    const landlordLoginForm = document.getElementById('landlordLoginForm');
    if (landlordLoginForm) {
        landlordLoginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            if (validateLoginForm(this)) {
                handleLandlordLogin();
            }
        });
        addRealTimeValidation(landlordLoginForm);
    }

    // Admin Login (keep existing)
    const adminLoginForm = document.getElementById('adminLoginForm');
    if (adminLoginForm) {
        adminLoginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            if (validateAdminLoginForm(this)) {
                handleLogin('admin');
            }
        });
        addRealTimeValidation(adminLoginForm);
    }
}


// [Keep all your existing utility functions]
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

// Enhanced initialization
document.addEventListener('DOMContentLoaded', function() {
  initializeDefaultAdmin();
  initializeFormValidation(); // NEW: Initialize field validation
  updateNavigation();
  
  // Add loading states to forms
  const forms = document.querySelectorAll('form');
  forms.forEach(form => {
    form.addEventListener('submit', function() {
      const submitBtn = this.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Processing...';
        submitBtn.disabled = true;
        
        // Re-enable button after 3 seconds in case of error
        setTimeout(() => {
          submitBtn.innerHTML = submitBtn.getAttribute('data-original-text') || 'Submit';
          submitBtn.disabled = false;
        }, 3000);
      }
    });
  });
});


//=======================================================================================================

// Admin Login Function
async function adminLogin(email, password) {
    try {
        console.log('🔐 Attempting admin login for:', email);

        const response = await fetch('http://localhost:3000/api/admin/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, password })
        });

        const result = await response.json();

        if (result.success) {
            // Store admin data in sessionStorage
            sessionStorage.setItem('isLoggedIn', 'true');
            sessionStorage.setItem('userEmail', result.data.email);
            sessionStorage.setItem('userId', result.data.id);
            sessionStorage.setItem('userType', 'admin');
            sessionStorage.setItem('adminData', JSON.stringify(result.data));
            
            console.log('✅ Admin login successful');
            return { success: true, data: result.data };
        } else {
            console.log('❌ Admin login failed:', result.message);
            return { success: false, message: result.message };
        }

    } catch (error) {
        console.error('❌ Admin login error:', error);
        return { success: false, message: 'Network error. Please try again.' };
    }
}

// Update the existing login form handler to include admin login
document.addEventListener('DOMContentLoaded', function() {
    const adminLoginForm = document.getElementById('adminLoginForm');
    
    if (adminLoginForm) {
        adminLoginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            
            const loginResult = await adminLogin(email, password);
            
            if (loginResult.success) {
                alert('Admin login successful!');
                window.location.href = 'admin-dashboard.html';
            } else {
                alert(loginResult.message || 'Login failed. Please try again.');
            }
        });
    }
});