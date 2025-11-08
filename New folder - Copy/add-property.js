// add-property.js - Complete Version with Photo Management with mongo db version vish

let editMode = false;
let currentPropertyId = null;
let additionalPhotosCount = 0;

document.addEventListener('DOMContentLoaded', function() {
    console.log('🔧 add-property.js loaded');
    
    // Check if user is logged in and is a landlord
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    const userType = sessionStorage.getItem('userType');

    if (!isLoggedIn) {
        window.location.href = 'landlord-login.html';
        return;
    }

    if (userType !== 'landlord') {
        alert('Access denied. This page is for landlords only.');
        window.location.href = 'tenant-dashboard.html';
        return;
    }

    // Check for edit parameter
    const urlParams = new URLSearchParams(window.location.search);
    const editParam = urlParams.get('edit');
    
    console.log('📋 URL Parameters:', { editParam });
    
    if (editParam) {
        editMode = true;
        currentPropertyId = editParam;
        console.log('🔄 Edit mode activated for property:', currentPropertyId);
        loadPropertyForEditing(currentPropertyId);
    }
    
    // Update form for edit mode
    updateFormForEditMode();

    // Initialize photo inputs
    initializePhotoInputs();

    // Setup form submission
    setupFormSubmission();
});

function updateFormForEditMode() {
    if (editMode) {
        const titleElement = document.querySelector('h1');
        const subtitleElement = document.querySelector('p.text-muted');
        const submitBtn = document.getElementById('submitBtn');
        
        if (titleElement) titleElement.textContent = 'Edit Property';
        if (subtitleElement) subtitleElement.textContent = 'Update your property details';
        if (submitBtn) submitBtn.innerHTML = '<i class="bi bi-check-circle"></i> Update Property';
    }
}

function initializePhotoInputs() {
    // Add one initial additional photo input
    addPhotoInput();
    
    // Setup main image preview
    const mainImageInput = document.getElementById('mainImage');
    if (mainImageInput) {
        mainImageInput.addEventListener('change', function(e) {
            previewImage(e.target, 'mainImagePreview');
        });
    }
}

function setupFormSubmission() {
    const propertyForm = document.getElementById('propertyForm');
    if (propertyForm) {
        propertyForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            if (editMode) {
                await updateProperty();
            } else {
                await addProperty();
            }
        });
    }
}

// Photo Management Functions
function addPhotoInput() {
    if (additionalPhotosCount >= 4) {
        alert('Maximum 4 additional photos allowed');
        return;
    }

    const photoInputs = document.getElementById('photoInputs');
    const newInput = document.createElement('div');
    newInput.className = 'input-group mb-2';
    newInput.innerHTML = `
        <input type="file" class="form-control additional-image" accept="image/*">
        <button type="button" class="btn btn-outline-danger" onclick="removePhotoInput(this)">
            <i class="bi bi-trash"></i>
        </button>
    `;
    photoInputs.appendChild(newInput);
    additionalPhotosCount++;

    // Add change listener for preview
    const newFileInput = newInput.querySelector('.additional-image');
    newFileInput.addEventListener('change', function(e) {
        const previewId = `additionalPreview-${Date.now()}`;
        previewImage(e.target, previewId, true);
    });
}

function removePhotoInput(button) {
    if (additionalPhotosCount <= 1) {
        alert('Minimum 1 additional photo is required');
        return;
    }
    button.parentElement.remove();
    additionalPhotosCount--;
}

function previewImage(input, previewId, isAdditional = false) {
    let preview;

    if (isAdditional) {
        // Create preview container if it doesn't exist
        let container = document.getElementById('additionalPreviewsContainer');
        if (!container) {
            container = document.createElement('div');
            container.id = 'additionalPreviewsContainer';
            container.className = 'mt-2';
            input.closest('.mb-3').appendChild(container);
        }
        preview = container;
        
        // Create new preview element for each additional image
        const previewItem = document.createElement('div');
        previewItem.className = 'd-inline-block me-2 mb-2';
        previewItem.style.position = 'relative';

        const img = document.createElement('img');
        img.className = 'img-thumbnail';
        img.style.width = '120px';
        img.style.height = '90px';
        img.style.objectFit = 'cover';

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'btn btn-sm btn-danger position-absolute top-0 end-0';
        removeBtn.innerHTML = '<i class="bi bi-x"></i>';
        removeBtn.style.transform = 'translate(30%, -30%)';
        removeBtn.onclick = function() {
            previewItem.remove();
            input.value = ''; // Clear the file input
        };

        if (input.files && input.files[0]) {
            const reader = new FileReader();
            reader.onload = function(e) {
                img.src = e.target.result;
                previewItem.appendChild(img);
                previewItem.appendChild(removeBtn);
                preview.appendChild(previewItem);
            };
            reader.readAsDataURL(input.files[0]);
        }
    } else {
        preview = document.getElementById(previewId);
        preview.innerHTML = '';

        if (input.files && input.files[0]) {
            const reader = new FileReader();
            reader.onload = function(e) {
                const img = document.createElement('img');
                img.src = e.target.result;
                img.className = 'img-thumbnail';
                img.style.maxWidth = '200px';
                img.style.maxHeight = '150px';
                preview.appendChild(img);
            };
            reader.readAsDataURL(input.files[0]);
        }
    }
}

async function loadPropertyForEditing(propertyId) {
    try {
        console.log('🔄 Loading property for editing:', propertyId);
        
        const response = await fetch(`http://localhost:3000/api/properties/${propertyId}`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        
        console.log('📦 Property data received:', result);
        
        if (result.success) {
            const property = result.data;
            populateFormWithPropertyData(property);
        } else {
            throw new Error(result.message || 'Failed to load property');
        }
    } catch (error) {
        console.error('❌ Error loading property for editing:', error);
        alert('Error loading property details: ' + error.message);
    }
}

function populateFormWithPropertyData(property) {
    console.log('📝 Populating form with property data:', property);
    
    // Try different possible field IDs
    setFieldValue('propertyTitle', property.title);
    setFieldValue('title', property.title);
    
    setFieldValue('propertyType', property.type);
    setFieldValue('type', property.type);
    
    setFieldValue('propertyDescription', property.description);
    setFieldValue('description', property.description);
    
    setFieldValue('propertyLocation', property.location);
    setFieldValue('location', property.location);
    
    setFieldValue('propertyAddress', property.address);
    setFieldValue('address', property.address);
    
    setFieldValue('propertyBedrooms', property.bedrooms);
    setFieldValue('bedrooms', property.bedrooms);
    
    setFieldValue('propertyBathrooms', property.bathrooms);
    setFieldValue('bathrooms', property.bathrooms);
    
    setFieldValue('propertyArea', property.area);
    setFieldValue('area', property.area);
    
    setFieldValue('propertyPrice', property.price);
    setFieldValue('price', property.price);
    
    setFieldValue('propertyContact', property.contact);
    setFieldValue('contact', property.contact);
    setFieldValue('contactNumber', property.contact);
    
    setFieldValue('propertyOwner', property.ownerName);
    setFieldValue('owner', property.ownerName);
    setFieldValue('ownerName', property.ownerName);
    
    // Additional details
    setFieldValue('deposit', property.deposit || '');
    setFieldValue('maintenanceCharges', property.maintenanceCharges || '');
    setFieldValue('preferredTenant', property.preferredTenant || 'any');
    setFieldValue('furnishing', property.furnishing || 'unfurnished');
    
    // Amenities
    if (property.amenities && property.amenities.length > 0) {
        property.amenities.forEach(amenity => {
            const checkbox = document.querySelector(`input[type="checkbox"][value="${amenity}"]`);
            if (checkbox) {
                checkbox.checked = true;
            }
        });
    }
    
    // Display current images
    displayCurrentImages(property);
    
    console.log('✅ Form populated successfully');
}

function setFieldValue(fieldId, value) {
    const field = document.getElementById(fieldId);
    if (field && value !== undefined && value !== null) {
        field.value = value;
        console.log(`✓ Set ${fieldId} to:`, value);
    }
}

function displayCurrentImages(property) {
    const currentImagesDiv = document.getElementById('currentImages');
    if (!currentImagesDiv) {
        console.log('❌ currentImages div not found');
        return;
    }
    
    currentImagesDiv.innerHTML = '<h6>Current Images:</h6>';
    
    console.log('🖼️ Property images:', {
        mainImage: property.mainImage,
        additionalImages: property.additionalImages
    });
    
    // Main image
    if (property.mainImage) {
        let mainImageUrl = property.mainImage;
        
        // Fix image URL if needed
        if (mainImageUrl && !mainImageUrl.startsWith('http')) {
            if (!mainImageUrl.startsWith('/uploads/')) {
                mainImageUrl = '/uploads/properties/' + mainImageUrl.replace(/^.*[\\\/]/, '');
            }
        }
        
        console.log('📸 Main image URL:', mainImageUrl);
        
        const mainImgDiv = document.createElement('div');
        mainImgDiv.className = 'mb-3 p-3 border rounded';
        mainImgDiv.innerHTML = `
            <div class="d-flex align-items-center justify-content-between">
                <div>
                    <small class="text-muted fw-bold">Main Image</small><br>
                    <img src="${mainImageUrl}" 
                         class="img-thumbnail mt-1" 
                         style="width: 150px; height: 120px; object-fit: cover;" 
                         onerror="handleImageError(this, 'main')">
                </div>
                <div class="text-muted small">
                    <i class="bi bi-info-circle"></i>
                    Upload new image below to replace
                </div>
            </div>
        `;
        currentImagesDiv.appendChild(mainImgDiv);
    } else {
        console.log('❌ No main image found in property data');
    }
    
    // Additional images
    if (property.additionalImages && property.additionalImages.length > 0) {
        const additionalDiv = document.createElement('div');
        additionalDiv.className = 'mt-3 p-3 border rounded';
        additionalDiv.innerHTML = '<small class="text-muted fw-bold">Additional Images</small><br>';
        
        property.additionalImages.forEach((img, index) => {
            let imgUrl = img;
            
            // Fix image URL if needed
            if (imgUrl && !imgUrl.startsWith('http')) {
                if (!imgUrl.startsWith('/uploads/')) {
                    imgUrl = '/uploads/properties/' + imgUrl.replace(/^.*[\\\/]/, '');
                }
            }
            
            console.log(`📸 Additional image ${index + 1}:`, imgUrl);
            
            const imgDiv = document.createElement('div');
            imgDiv.className = 'd-inline-block me-3 mb-3 text-center';
            imgDiv.innerHTML = `
                <div class="border rounded p-2">
                    <img src="${imgUrl}" 
                         class="img-thumbnail" 
                         style="width: 120px; height: 90px; object-fit: cover;" 
                         onerror="handleImageError(this, 'additional')">
                    <div class="mt-1">
                        <small class="text-muted">Image ${index + 1}</small>
                    </div>
                </div>
            `;
            additionalDiv.appendChild(imgDiv);
        });
        
        currentImagesDiv.appendChild(additionalDiv);
    } else {
        console.log('❌ No additional images found in property data');
    }
    
    currentImagesDiv.style.display = 'block';
}

// Add this error handling function
function handleImageError(img, type) {
    console.error(`❌ Failed to load ${type} image:`, img.src);
    img.src = 'images/s.png'; // Fallback image
    img.alt = 'Image not available';
    img.style.border = '2px solid #dc3545';
    
    // Add error message
    const errorMsg = document.createElement('div');
    errorMsg.className = 'text-danger small mt-1';
    errorMsg.innerHTML = `<i class="bi bi-exclamation-triangle"></i> Image not found`;
    img.parentNode.appendChild(errorMsg);
}

async function updateProperty() {
    try {
        console.log('🔄 Starting property update...');
        
        // Create FormData for the update
        const formData = new FormData();
        
        // Get form values - try multiple possible field IDs
        const propertyData = {
            title: getFieldValue('propertyTitle') || getFieldValue('title'),
            type: getFieldValue('propertyType') || getFieldValue('type'),
            description: getFieldValue('propertyDescription') || getFieldValue('description'),
            location: getFieldValue('propertyLocation') || getFieldValue('location'),
            address: getFieldValue('propertyAddress') || getFieldValue('address'),
            bedrooms: parseInt(getFieldValue('propertyBedrooms') || getFieldValue('bedrooms')),
            bathrooms: parseInt(getFieldValue('propertyBathrooms') || getFieldValue('bathrooms')),
            area: parseInt(getFieldValue('propertyArea') || getFieldValue('area')),
            price: parseInt(getFieldValue('propertyPrice') || getFieldValue('price')),
            contact: getFieldValue('propertyContact') || getFieldValue('contact') || getFieldValue('contactNumber'),
            ownerName: getFieldValue('propertyOwner') || getFieldValue('owner') || getFieldValue('ownerName'),
            deposit: parseInt(getFieldValue('deposit') || 0),
            maintenanceCharges: parseInt(getFieldValue('maintenanceCharges') || 0),
            preferredTenant: getFieldValue('preferredTenant') || 'any',
            furnishing: getFieldValue('furnishing') || 'unfurnished',
            amenities: getSelectedAmenities(),
            priceDisplay: `₹${parseInt(getFieldValue('propertyPrice') || getFieldValue('price')).toLocaleString()}`,
            available: true
        };
        
        console.log('📦 Property data to update:', propertyData);
        
        // Validate required fields
        if (!propertyData.title || !propertyData.type || !propertyData.description || 
            !propertyData.location || !propertyData.address || !propertyData.bedrooms || 
            !propertyData.bathrooms || !propertyData.area || !propertyData.price || 
            !propertyData.contact) {
            throw new Error('Please fill in all required fields');
        }
        
        // Add main image if provided
        const mainImageInput = document.getElementById('mainImage');
        if (mainImageInput && mainImageInput.files[0]) {
            console.log('📸 Adding main image for update');
            formData.append('mainImage', mainImageInput.files[0]);
        }
        
        // Add additional images if provided
        const additionalImageInputs = document.querySelectorAll('.additional-image');
        let hasAdditionalImages = false;
        
        additionalImageInputs.forEach((input, index) => {
            if (input.files[0]) {
                console.log(`📸 Adding additional image ${index + 1} for update`);
                formData.append('additionalImages', input.files[0]);
                hasAdditionalImages = true;
            }
        });
        
        console.log('📊 Additional images found:', hasAdditionalImages);
        
        // Add the property data as JSON
        formData.append('data', JSON.stringify(propertyData));
        
        // Update submit button
        const submitBtn = document.getElementById('submitBtn');
        const originalText = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="bi bi-hourglass-split"></i> Updating Property...';
        
        // Send update request
        const response = await fetch(`http://localhost:3000/api/properties/${currentPropertyId}`, {
            method: 'PATCH',
            body: formData
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (result.success) {
            alert('✅ Property updated successfully!');
            window.location.href = 'manage-properties.html';
        } else {
            throw new Error(result.message || 'Failed to update property');
        }
        
    } catch (error) {
        console.error('❌ Error updating property:', error);
        alert('Error updating property: ' + error.message);
        
        // Reset submit button
        const submitBtn = document.getElementById('submitBtn');
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="bi bi-check-circle"></i> Update Property';
    }
}

async function addProperty() {
    try {
        console.log('🔄 Starting property creation...');
        
        // Get current user info
        const userId = sessionStorage.getItem('userId');
        const userEmail = sessionStorage.getItem('userEmail');
        
        if (!userId || !userEmail) {
            throw new Error('User not logged in');
        }

        // Create FormData for the new property
        const formData = new FormData();
        
        // Get form values
        const propertyData = {
            title: getFieldValue('title'),
            type: getFieldValue('type'),
            description: getFieldValue('description'),
            location: getFieldValue('location'),
            address: getFieldValue('address'),
            bedrooms: parseInt(getFieldValue('bedrooms')),
            bathrooms: parseInt(getFieldValue('bathrooms')),
            area: parseInt(getFieldValue('area')),
            price: parseInt(getFieldValue('price')),
            contact: getFieldValue('contact'),
            ownerName: getFieldValue('owner'),
            ownerId: userId,
            ownerEmail: userEmail,
            deposit: parseInt(getFieldValue('deposit') || 0),
            maintenanceCharges: parseInt(getFieldValue('maintenanceCharges') || 0),
            preferredTenant: getFieldValue('preferredTenant') || 'any',
            furnishing: getFieldValue('furnishing') || 'unfurnished',
            amenities: getSelectedAmenities(),
            priceDisplay: `₹${parseInt(getFieldValue('price')).toLocaleString()}`,
            available: document.getElementById('available').checked
        };
        
        console.log('📦 New property data:', propertyData);
        
        // Validate required fields
        if (!propertyData.title || !propertyData.type || !propertyData.description || 
            !propertyData.location || !propertyData.address || !propertyData.bedrooms || 
            !propertyData.bathrooms || !propertyData.area || !propertyData.price || 
            !propertyData.contact || !propertyData.ownerName) {
            throw new Error('Please fill in all required fields');
        }
        
        // Add main image
        const mainImageInput = document.getElementById('mainImage');
        if (!mainImageInput.files[0]) {
            throw new Error('Main property image is required');
        }
        formData.append('mainImage', mainImageInput.files[0]);
        
        // Add additional images
        const additionalImageInputs = document.querySelectorAll('.additional-image');
        let validAdditionalImages = 0;
        
        additionalImageInputs.forEach((input, index) => {
            if (input.files[0]) {
                formData.append('additionalImages', input.files[0]);
                validAdditionalImages++;
            }
        });
        
        if (validAdditionalImages < 1) {
            throw new Error('At least one additional photo is required');
        }
        
        // Add all form data
        Object.keys(propertyData).forEach(key => {
            if (propertyData[key] !== undefined && propertyData[key] !== null) {
                formData.append(key, propertyData[key]);
            }
        });
        
        // Update submit button
        const submitBtn = document.getElementById('submitBtn');
        const originalText = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="bi bi-hourglass-split"></i> Adding Property...';
        
        // Send create request
        const response = await fetch('http://localhost:3000/api/properties', {
            method: 'POST',
            body: formData
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (result.success) {
            alert('✅ Property added successfully!');
            window.location.href = 'manage-properties.html';
        } else {
            throw new Error(result.message || 'Failed to add property');
        }
        
    } catch (error) {
        console.error('❌ Error adding property:', error);
        alert('Error adding property: ' + error.message);
        
        // Reset submit button
        const submitBtn = document.getElementById('submitBtn');
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="bi bi-check-circle"></i> Add Property';
    }
}

function getFieldValue(fieldId) {
    const field = document.getElementById(fieldId);
    return field ? field.value : null;
}

function getSelectedAmenities() {
    const amenities = [];
    document.querySelectorAll('input[type="checkbox"]:checked').forEach(checkbox => {
        amenities.push(checkbox.value);
    });
    return amenities;
}

// Make functions globally available
window.addPhotoInput = addPhotoInput;
window.removePhotoInput = removePhotoInput;
window.previewImage = previewImage;
window.handleImageError = handleImageError;