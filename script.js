// ============================================
// FORMSPREE CONFIGURATION
// ============================================
let formspreeEndpoint = '';

// Load Formspree endpoint from localStorage
function loadFormspreeConfig() {
    const stored = localStorage.getItem('formspreeEndpoint');
    if (stored) {
        formspreeEndpoint = stored;
        hideSetupBanner();
    }
}

// Save Formspree endpoint
function saveFormspreeEndpoint() {
    const input = document.getElementById('formspreeEndpoint');
    const endpoint = input.value.trim();
    
    if (!endpoint) {
        alert('⚠️ Please enter your Formspree endpoint URL');
        return;
    }
    
    if (!endpoint.includes('formspree.io')) {
        alert('⚠️ Please enter a valid Formspree endpoint URL (should contain "formspree.io")');
        return;
    }
    
    formspreeEndpoint = endpoint;
    localStorage.setItem('formspreeEndpoint', endpoint);
    hideSetupBanner();
    alert('✅ Formspree configured successfully! You can now send emails directly.');
}

// Show/hide setup banner
function hideSetupBanner() {
    document.getElementById('setupBanner').style.display = 'none';
}

function showSetupBanner() {
    document.getElementById('setupBanner').style.display = 'block';
}

// ============================================
// STATE MANAGEMENT
// ============================================
let contacts = [];
let editingIndex = -1;
let draggedIndex = null;
let currentEmailContact = null;

// DOM elements
const form = document.getElementById('contactForm');
const nameInput = document.getElementById('name');
const emailInput = document.getElementById('email');
const phoneInput = document.getElementById('phone');
const contactsList = document.getElementById('contactsList');
const contactCount = document.getElementById('contactCount');
const searchInput = document.getElementById('searchInput');
const submitBtn = document.getElementById('submitBtn');

// Email DOM elements
const emailSection = document.getElementById('emailSection');
const emailContactName = document.getElementById('emailContactName');
const emailForm = document.getElementById('emailForm');
const emailToInput = document.getElementById('emailTo');
const hiddenEmailTo = document.getElementById('hiddenEmailTo');
const hiddenSubject = document.getElementById('hiddenSubject');
const emailSubjectInput = document.getElementById('emailSubject');
const emailMessageInput = document.getElementById('emailMessage');
const sendBtn = document.getElementById('sendBtn');
const sendBtnText = document.getElementById('sendBtnText');
const sendBtnLoading = document.getElementById('sendBtnLoading');

// ============================================
// CONTACT MANAGEMENT
// ============================================

// Load contacts from localStorage on page load
function loadContacts() {
    const stored = localStorage.getItem('contacts');
    if (stored) {
        contacts = JSON.parse(stored);
    }
    renderContacts();
}

// Save contacts to localStorage
function saveContacts() {
    localStorage.setItem('contacts', JSON.stringify(contacts));
}

// Validate form inputs
function validateForm() {
    let isValid = true;
    
    // Reset error states
    [nameInput, emailInput, phoneInput].forEach(input => {
        input.classList.remove('error');
        document.getElementById(input.id + 'Error').style.display = 'none';
    });

    // Validate name
    if (!nameInput.value.trim()) {
        nameInput.classList.add('error');
        document.getElementById('nameError').style.display = 'block';
        isValid = false;
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailInput.value.trim() || !emailRegex.test(emailInput.value)) {
        emailInput.classList.add('error');
        document.getElementById('emailError').style.display = 'block';
        isValid = false;
    }

    // Validate phone
    if (!phoneInput.value.trim()) {
        phoneInput.classList.add('error');
        document.getElementById('phoneError').style.display = 'block';
        isValid = false;
    }

    return isValid;
}

// Add or update contact
form.addEventListener('submit', (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    const contact = {
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        phone: phoneInput.value.trim(),
        id: editingIndex >= 0 ? contacts[editingIndex].id : Date.now()
    };

    if (editingIndex >= 0) {
        // Update existing contact
        contacts[editingIndex] = contact;
        editingIndex = -1;
        submitBtn.textContent = 'Add Contact';
    } else {
        // Add new contact
        contacts.push(contact);
    }

    saveContacts();
    renderContacts();
    form.reset();
});

// Edit contact
function editContact(index) {
    const contact = contacts[index];
    nameInput.value = contact.name;
    emailInput.value = contact.email;
    phoneInput.value = contact.phone;
    editingIndex = index;
    submitBtn.textContent = 'Update Contact';
    nameInput.focus();
    
    // Scroll to form
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Delete contact
function deleteContact(index) {
    if (confirm(`Are you sure you want to delete ${contacts[index].name}?`)) {
        const contactId = contacts[index].id;
        
        contacts.splice(index, 1);
        saveContacts();
        renderContacts();
        
        // Reset editing state if deleting the contact being edited
        if (editingIndex === index) {
            editingIndex = -1;
            submitBtn.textContent = 'Add Contact';
            form.reset();
        }
        
        // Close email section if this contact was being emailed
        if (currentEmailContact && currentEmailContact.id === contactId) {
            closeEmailSection();
        }
    }
}

// Drag and drop functionality
function handleDragStart(e, index) {
    draggedIndex = index;
    e.currentTarget.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
}

function handleDrop(e, dropIndex) {
    e.preventDefault();
    
    if (draggedIndex !== null && draggedIndex !== dropIndex) {
        const draggedItem = contacts[draggedIndex];
        contacts.splice(draggedIndex, 1);
        contacts.splice(dropIndex, 0, draggedItem);
        saveContacts();
        renderContacts();
    }
}

function handleDragEnd(e) {
    e.currentTarget.classList.remove('dragging');
    draggedIndex = null;
}

// Render contacts list
function renderContacts(filteredContacts = null) {
    const displayContacts = filteredContacts || contacts;
    
    contactCount.textContent = displayContacts.length;

    if (displayContacts.length === 0) {
        contactsList.innerHTML = `
            <div class="empty-state">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path>
                </svg>
                <h3>No contacts yet</h3>
                <p>Add your first contact using the form above</p>
            </div>
        `;
        return;
    }

    contactsList.innerHTML = displayContacts.map((contact, index) => {
        const actualIndex = filteredContacts ? contacts.indexOf(contact) : index;
        const isEditing = actualIndex === editingIndex;
        
        return `
            <div 
                class="contact-item ${isEditing ? 'editing-mode' : ''}" 
                draggable="true"
                data-index="${actualIndex}"
            >
                <div class="contact-info">
                    <div class="contact-field">
                        <span class="contact-label">Name</span>
                        <span class="contact-value">${contact.name}</span>
                    </div>
                    <div class="contact-field">
                        <span class="contact-label">Email</span>
                        <span class="contact-value">${contact.email}</span>
                    </div>
                    <div class="contact-field">
                        <span class="contact-label">Phone</span>
                        <span class="contact-value">${contact.phone}</span>
                    </div>
                </div>
                <div class="contact-actions">
                    <button class="btn btn-edit" onclick="editContact(${actualIndex})">
                        ✏️ Edit
                    </button>
                    <button class="btn btn-email" onclick="openEmailSection(${actualIndex})">
                        📧 Email
                    </button>
                    <button class="btn btn-delete" onclick="deleteContact(${actualIndex})">
                        🗑️ Delete
                    </button>
                </div>
            </div>
        `;
    }).join('');

    // Add drag and drop event listeners
    document.querySelectorAll('.contact-item').forEach((item, index) => {
        const actualIndex = parseInt(item.dataset.index);
        item.addEventListener('dragstart', (e) => handleDragStart(e, actualIndex));
        item.addEventListener('dragover', handleDragOver);
        item.addEventListener('drop', (e) => handleDrop(e, actualIndex));
        item.addEventListener('dragend', handleDragEnd);
    });
}

// Search functionality
searchInput.addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase().trim();
    
    if (!searchTerm) {
        renderContacts();
        return;
    }

    const filtered = contacts.filter(contact => 
        contact.name.toLowerCase().includes(searchTerm) ||
        contact.email.toLowerCase().includes(searchTerm)
    );

    renderContacts(filtered);
});

// ============================================
// EMAIL FUNCTIONALITY WITH FORMSPREE
// ============================================

function openEmailSection(index) {
    // Check if Formspree is configured
    if (!formspreeEndpoint) {
        alert('⚠️ Please configure Formspree first to send emails!');
        showSetupBanner();
        document.getElementById('formspreeEndpoint').focus();
        return;
    }

    const contact = contacts[index];
    currentEmailContact = contact;
    
    emailContactName.textContent = `Send email to ${contact.name}`;
    emailToInput.value = contact.email;
    hiddenEmailTo.value = contact.email;
    emailSubjectInput.value = '';
    emailMessageInput.value = '';
    
    emailSection.style.display = 'block';
    
    // Scroll to email section
    emailSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    
    // Focus on subject input
    emailSubjectInput.focus();
}

function closeEmailSection() {
    emailSection.style.display = 'none';
    currentEmailContact = null;
    emailForm.reset();
}

// Validate email form
function validateEmailForm() {
    let isValid = true;
    
    // Reset error states
    emailSubjectInput.classList.remove('error');
    emailMessageInput.classList.remove('error');
    document.getElementById('subjectError').style.display = 'none';
    document.getElementById('messageError').style.display = 'none';

    // Validate subject
    if (!emailSubjectInput.value.trim()) {
        emailSubjectInput.classList.add('error');
        document.getElementById('subjectError').style.display = 'block';
        isValid = false;
    }

    // Validate message
    if (!emailMessageInput.value.trim()) {
        emailMessageInput.classList.add('error');
        document.getElementById('messageError').style.display = 'block';
        isValid = false;
    }

    return isValid;
}

// Handle email form submission with Formspree
emailForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!validateEmailForm()) return;

    // Show loading state
    sendBtn.disabled = true;
    sendBtnText.style.display = 'none';
    sendBtnLoading.style.display = 'inline';

    // Update hidden fields
    hiddenSubject.value = `[To: ${currentEmailContact.name}] ${emailSubjectInput.value.trim()}`;

    const formData = new FormData(emailForm);
    
    // Add recipient info to the message
    const originalMessage = emailMessageInput.value.trim();
    formData.set('message', `To: ${currentEmailContact.name} (${currentEmailContact.email})\n\n${originalMessage}`);

    try {
        const response = await fetch(formspreeEndpoint, {
            method: 'POST',
            body: formData,
            headers: {
                'Accept': 'application/json'
            }
        });

        if (response.ok) {
            alert(`✅ Email sent successfully to ${currentEmailContact.name}!`);
            closeEmailSection();
        } else {
            const data = await response.json();
            throw new Error(data.error || 'Failed to send email');
        }
        
    } catch (error) {
        console.error('Failed to send email:', error);
        alert(`❌ Failed to send email: ${error.message}\n\nPlease check your Formspree configuration.`);
        
    } finally {
        // Reset button state
        sendBtn.disabled = false;
        sendBtnText.style.display = 'inline';
        sendBtnLoading.style.display = 'none';
    }
});

// ============================================
// INITIALIZE
// ============================================
loadFormspreeConfig();
loadContacts();