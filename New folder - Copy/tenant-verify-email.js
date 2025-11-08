// tenant-verify-email.js - Email verification functionality

document.addEventListener('DOMContentLoaded', function() {
    // Get email from URL parameters or session storage
    const urlParams = new URLSearchParams(window.location.search);
    const email = urlParams.get('email') || sessionStorage.getItem('pendingVerificationEmail');
    
    if (!email) {
        window.location.href = 'tenant-register.html';
        return;
    }

    // Set email in form
    document.getElementById('email').value = email;
    
    // Initialize form
    initializeVerificationForm(email);
    
    // Start countdown for resend button
    startResendCountdown();
});

function initializeVerificationForm(email) {
    const verifyForm = document.getElementById('verifyEmailForm');
    const otpInput = document.getElementById('otp');
    const resendButton = document.getElementById('resendButton');
    const resendLink = document.getElementById('resendLink');

    // Auto-focus OTP input
    otpInput.focus();

    // Auto-tab between OTP digits (if you implement 6 separate inputs)
    otpInput.addEventListener('input', function() {
        if (this.value.length === 6) {
            document.getElementById('verifyButton').focus();
        }
    });

    // Verify form submission
    verifyForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const otp = otpInput.value.trim();
        
        if (!validateOTP(otp)) {
            showAlert('Please enter a valid 6-digit code', 'danger');
            return;
        }
        
        await verifyOTP(email, otp);
    });

    // Resend OTP functionality
    resendButton.addEventListener('click', function() {
        if (!this.disabled) {
            resendOTP(email);
        }
    });

    resendLink.addEventListener('click', function(e) {
        e.preventDefault();
        if (!resendButton.disabled) {
            resendOTP(email);
        }
    });
}

function validateOTP(otp) {
    return /^\d{6}$/.test(otp);
}

async function verifyOTP(email, otp) {
    const verifyButton = document.getElementById('verifyButton');
    
    // Show loading state
    verifyButton.disabled = true;
    verifyButton.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Verifying...';

    try {
        const response = await fetch('http://localhost:3000/api/tenant/verify-otp', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, otp })
        });

        const result = await response.json();

        if (result.success) {
            showAlert('Email verified successfully!', 'success');
            
            // Mark email as verified in session storage
            sessionStorage.setItem('isEmailVerified', 'true');
            sessionStorage.setItem('verifiedEmail', email);
            
            // Redirect to complete registration
            setTimeout(() => {
                window.location.href = 'tenant-register.html?verified=true&email=' + encodeURIComponent(email);
            }, 1500);
            
        } else {
            showAlert(result.message, 'danger');
            verifyButton.disabled = false;
            verifyButton.innerHTML = '<i class="bi bi-check-circle me-2"></i>Verify Email';
        }

    } catch (error) {
        console.error('OTP verification error:', error);
        showAlert('Verification failed. Please try again.', 'danger');
        verifyButton.disabled = false;
        verifyButton.innerHTML = '<i class="bi bi-check-circle me-2"></i>Verify Email';
    }
}

async function resendOTP(email) {
    const resendButton = document.getElementById('resendButton');
    
    // Show loading state
    resendButton.disabled = true;
    resendButton.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Sending...';

    try {
        const response = await fetch('http://localhost:3000/api/tenant/resend-otp', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email })
        });

        const result = await response.json();

        if (result.success) {
            showAlert('New verification code sent to your email', 'success');
            startResendCountdown(); // Restart countdown
        } else {
            showAlert(result.message, 'danger');
            resendButton.disabled = false;
            resendButton.innerHTML = '<i class="bi bi-arrow-clockwise me-2"></i>Resend Code';
        }

    } catch (error) {
        console.error('Resend OTP error:', error);
        showAlert('Failed to resend code. Please try again.', 'danger');
        resendButton.disabled = false;
        resendButton.innerHTML = '<i class="bi bi-arrow-clockwise me-2"></i>Resend Code';
    }
}

function startResendCountdown() {
    const resendButton = document.getElementById('resendButton');
    const countdownElement = document.getElementById('countdown');
    let timeLeft = 60;

    resendButton.disabled = true;
    
    const countdown = setInterval(() => {
        countdownElement.textContent = `(${timeLeft}s)`;
        timeLeft--;

        if (timeLeft < 0) {
            clearInterval(countdown);
            resendButton.disabled = false;
            countdownElement.textContent = '';
            resendButton.innerHTML = '<i class="bi bi-arrow-clockwise me-2"></i>Resend Code';
        }
    }, 1000);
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
    
    const form = document.getElementById('verifyEmailForm');
    if (form) {
        form.parentNode.insertBefore(alertDiv, form);
    }
}