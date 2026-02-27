// Function to get the current Admin WhatsApp number
function getAdminWhatsapp() {
    return localStorage.getItem('mylifeline_admin_wa') || "923001234567"; // Default fallback
}

// --- Utility Functions ---
function getStorage(key) {
    return JSON.parse(localStorage.getItem(key)) || [];
}

function setStorage(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

function generateId() {
    return 'ID-' + Math.random().toString(36).substr(2, 6).toUpperCase();
}

function loadPublicDirectory() {
    const shops = getStorage('mylifeline_shops');
    const riders = getStorage('mylifeline_riders');

    const approvedShops = shops.filter(s => s.status === 'Approved');
    const approvedRiders = riders.filter(r => r.status === 'Approved');

    const shopsList = document.getElementById('publicShopsList');
    const ridersList = document.getElementById('publicRidersList');

    if (shopsList) {
        shopsList.innerHTML = '';

        // Always display these core categories
        const defaultCategories = ['Restaurant / Food', 'Grocery / Supermart', 'Pharmacy / Medical', 'Electronics / Mobile', 'Other'];
        const categorizedShops = {};

        // Initialize empty categories
        defaultCategories.forEach(cat => categorizedShops[cat] = []);

        // Group approved shops
        approvedShops.forEach(s => {
            const cat = s.category || 'Other';
            if (!categorizedShops[cat]) categorizedShops[cat] = [];
            categorizedShops[cat].push(s);
        });

        // Render each category block
        defaultCategories.forEach(cat => {
            const catShops = categorizedShops[cat];

            // Icon handling map based on category
            let catIcon = 'fa-tags';
            if (cat.includes('Food')) catIcon = 'fa-hamburger';
            if (cat.includes('Grocery')) catIcon = 'fa-shopping-basket';
            if (cat.includes('Pharmacy')) catIcon = 'fa-pills';
            if (cat.includes('Electronics')) catIcon = 'fa-laptop';

            shopsList.innerHTML += `
                <div style="margin-top: 2rem; margin-bottom: 1rem; border-bottom: 2px solid var(--border); padding-bottom: 0.5rem;">
                    <h4 style="color: var(--primary); font-size: 1.2rem; margin: 0;"><i class="fas ${catIcon}"></i> ${cat}</h4>
                </div>
            `;

            if (catShops.length === 0) {
                shopsList.innerHTML += `<p class="text-muted" style="margin-bottom: 1.5rem; font-style: italic;">No verified partners in this category yet.</p>`;
            } else {
                let categoryHTML = `<div style="display: flex; flex-direction: column; gap: 1rem; margin-bottom: 2rem;">`;

                catShops.forEach(s => {
                    let menuHTML = '';
                    if (s.menu && s.menu.length > 0) {
                        menuHTML = '<div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--border);">';
                        menuHTML += '<h5 style="margin-bottom: 0.5rem; font-size: 0.9rem;">Services / Menu:</h5>';
                        menuHTML += '<div style="display: flex; flex-direction: column; gap: 0.5rem;">';
                        s.menu.forEach(item => {
                            // Strip quotes to avoid breaking onclick handler
                            const safeItemName = item.name.replace(/'/g, "\\'").replace(/"/g, '&quot;');
                            const safeShopName = s.name.replace(/'/g, "\\'").replace(/"/g, '&quot;');

                            menuHTML += `<div style="display: flex; justify-content: space-between; align-items: center; background: var(--bg-color); padding: 0.5rem 0.75rem; border-radius: var(--radius-md); border: 1px solid var(--border);">
                                <div style="display: flex; flex-direction: column;">
                                    <span style="font-weight: 500; font-size: 0.9rem;">${item.name}</span>
                                    <span style="font-weight: 700; color: var(--primary); font-size: 0.85rem;">Rs. ${item.price}</span>
                                </div>
                                <button class="btn btn-outline btn-small" onclick="event.preventDefault(); addToCart('${safeItemName}', ${item.price}, '${safeShopName}');" style="padding: 0.25rem 0.5rem; font-size: 0.8rem;"><i class="fas fa-cart-plus"></i></button>
                            </div>`;
                        });
                        menuHTML += '</div></div>';
                    }

                    categoryHTML += `
                        <a href="#" style="text-decoration: none; color: inherit; display: block;">
                            <div style="background: var(--surface); padding: 1rem; border-radius: var(--radius-md); border: 1px solid var(--border); box-shadow: var(--shadow-sm); cursor: pointer; transition: transform 0.2s;">
                                <h4 style="margin-bottom: 0.25rem;"><i class="fas fa-store" style="color:var(--primary);"></i> ${s.name}</h4>
                                <p style="font-size: 0.9rem; color: var(--text-muted);"><i class="fas fa-phone"></i> ${s.phone}</p>
                                <p style="font-size: 0.9rem; color: var(--text-muted); margin-top: 0.25rem;"><i class="fas fa-map-marker-alt"></i> ${s.location}</p>
                                ${menuHTML}
                            </div>
                        </a>
                    `;
                });

                categoryHTML += `</div>`;
                shopsList.innerHTML += categoryHTML;
            }
        });
    }

    if (ridersList) {
        ridersList.innerHTML = approvedRiders.length ? '' : '<p class="text-muted">No verified riders available yet.</p>';
        approvedRiders.forEach(r => {
            ridersList.innerHTML += `
                <a href="https://wa.me/${r.phone.replace(/[^0-9]/g, '')}" target="_blank" style="text-decoration: none; color: inherit; display: block;">
                    <div style="background: var(--surface); padding: 1rem; border-radius: var(--radius-md); border: 1px solid var(--border); box-shadow: var(--shadow-sm); cursor: pointer; transition: transform 0.2s;">
                        <h4 style="margin-bottom: 0.25rem;"><i class="fas fa-motorcycle" style="color:var(--primary);"></i> ${r.name}</h4>
                        <p style="font-size: 0.9rem; color: var(--text-muted);"><i class="fas fa-phone"></i> ${r.phone}</p>
                        <p style="font-size: 0.9rem; color: var(--text-muted); margin-top: 0.25rem;"><i class="fas fa-id-card"></i> ${r.license || 'Verified Driver'}</p>
                    </div>
                </a>
            `;
        });
    }
}

// --- Frontend Logic (index.html) ---
let pendingRegData = null;
let pendingRegType = null;
let currentFormToReset = null;

document.addEventListener('DOMContentLoaded', () => {

    // --- Data Migration: Auto-categorize legacy shops ---
    let shops = getStorage('mylifeline_shops');
    let migrated = false;
    shops.forEach(s => {
        if (!s.category || s.category === 'Other / General' || s.category === 'Other') {
            const nameLower = s.name.toLowerCase();
            if (nameLower.includes('pharmacy') || nameLower.includes('med') || nameLower.includes('clinic')) {
                s.category = 'Pharmacy / Medical';
                migrated = true;
            } else if (nameLower.includes('mart') || nameLower.includes('store') || nameLower.includes('grocery') || nameLower.includes('super')) {
                s.category = 'Grocery / Supermart';
                migrated = true;
            } else if (nameLower.includes('food') || nameLower.includes('burger') || nameLower.includes('pizza') || nameLower.includes('cafe') || nameLower.includes('restaurant')) {
                s.category = 'Restaurant / Food';
                migrated = true;
            } else {
                s.category = 'Restaurant / Food'; // Fallback for testing
                migrated = true;
            }
        }
    });
    if (migrated) {
        setStorage('mylifeline_shops', shops);
    }
    // ---------------------------------------------------

    updateAuthNavbar();

    // --- Customer Authentication Logic ---
    const phoneSignupForm = document.getElementById('phoneSignupForm');
    const phoneLoginForm = document.getElementById('phoneLoginForm');
    const authOtpModal = document.getElementById('authOtpModal');
    const authOtpForm = document.getElementById('authOtpForm');
    const closeAuthOtpModal = document.getElementById('closeAuthOtpModal');

    let pendingAuthData = null;

    if (phoneSignupForm) {
        phoneSignupForm.addEventListener('submit', (e) => {
            e.preventDefault();
            pendingAuthData = {
                id: generateId(),
                name: document.getElementById('regName').value,
                phone: document.getElementById('regPhone').value,
                password: document.getElementById('regPass').value,
            };
            if (authOtpModal) authOtpModal.style.display = 'block';
        });
    }

    if (phoneLoginForm) {
        phoneLoginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const phone = document.getElementById('loginPhone').value;
            const pass = document.getElementById('loginPass').value;

            const users = getStorage('mylifeline_users');
            const found = users.find(u => u.phone === phone && u.password === pass);

            if (found) {
                localStorage.setItem('mylifeline_current_user', JSON.stringify(found));
                window.location.href = 'index.html';
            } else {
                alert('Invalid phone number or password. Please try again.');
            }
        });
    }

    if (authOtpModal && closeAuthOtpModal && authOtpForm) {
        closeAuthOtpModal.onclick = () => {
            authOtpModal.style.display = "none";
            pendingAuthData = null;
        };

        for (let i = 1; i <= 3; i++) {
            const input = document.getElementById(`aOtp${i}`);
            if (input) {
                input.addEventListener('input', function () {
                    if (this.value.length === 1) document.getElementById(`aOtp${i + 1}`).focus();
                });
            }
        }

        authOtpForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (pendingAuthData) {
                const users = getStorage('mylifeline_users');
                users.push(pendingAuthData);
                setStorage('mylifeline_users', users);

                // Auto login
                localStorage.setItem('mylifeline_current_user', JSON.stringify({ id: pendingAuthData.id, name: pendingAuthData.name, phone: pendingAuthData.phone }));

                alert('Registration successful!');
                window.location.href = 'index.html';
            }
        });
    }
    // -----------------------------------

    loadPublicDirectory();

    const getLocationBtn = document.getElementById('getLocationBtn');
    const custAddress = document.getElementById('custAddress');

    if (getLocationBtn && custAddress) {
        getLocationBtn.addEventListener('click', () => {
            if ("geolocation" in navigator) {
                getLocationBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Fetching...';
                navigator.geolocation.getCurrentPosition((position) => {
                    const lat = position.coords.latitude;
                    const lng = position.coords.longitude;
                    const mapsLink = `https://www.google.com/maps?q=${lat},${lng}`;
                    custAddress.value = `${custAddress.value ? custAddress.value + '\n' : ''}GPS Location: ${mapsLink}`;
                    getLocationBtn.innerHTML = '<i class="fas fa-location-crosshairs"></i> Location Added!';
                    setTimeout(() => getLocationBtn.innerHTML = '<i class="fas fa-location-crosshairs"></i> Get My Location', 3000);
                }, (error) => {
                    console.error("Error getting location:", error);
                    alert("Could not get your location. Please ensure location services are enabled.");
                    getLocationBtn.innerHTML = '<i class="fas fa-location-crosshairs"></i> Get My Location';
                }, { enableHighAccuracy: true });
            } else {
                alert("Geolocation is not supported by your browser.");
            }
        });
    }

    const orderForm = document.getElementById('orderForm');
    if (orderForm) {
        orderForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const name = document.getElementById('custName').value;
            const phone = document.getElementById('custPhone').value;
            const address = document.getElementById('custAddress').value;
            const details = document.getElementById('orderDetails').value;

            const orderId = generateId();
            const newOrder = {
                id: orderId,
                name,
                phone,
                address,
                details,
                status: 'Pending',
                assignedRider: null,
                timestamp: new Date().toISOString()
            };

            const orders = getStorage('mylifeline_orders');
            orders.push(newOrder);
            setStorage('mylifeline_orders', orders);

            // Format message for WhatsApp
            const adminNumber = getAdminWhatsapp();
            const message = `*New Order: ${orderId}*%0A%0A*Name:* ${name}%0A*Phone:* ${phone}%0A*Address:* ${address}%0A%0A*Order Details:*%0A${details}`;
            const waUrl = `https://wa.me/${adminNumber}?text=${message}`;

            alert('Order placed successfully! You will now be redirected to WhatsApp to send the details to our admin.');
            orderForm.reset();
            window.open(waUrl, '_blank');
        });
    }

    const riderForm = document.getElementById('riderForm');
    if (riderForm) {
        riderForm.addEventListener('submit', (e) => {
            e.preventDefault();
            pendingRegData = {
                id: generateId(),
                name: document.getElementById('riderName').value,
                phone: document.getElementById('riderPhone').value,
                cnic: document.getElementById('riderCnic').value,
                bike: document.getElementById('riderBike').value,
                license: document.getElementById('riderLicense').value,
                address: document.getElementById('riderAddress').value,
                emergency: document.getElementById('riderEmergency').value,
                status: 'Pending',
                timestamp: new Date().toISOString()
            };
            pendingRegType = 'rider';
            currentFormToReset = riderForm;
            document.getElementById('otpModal').style.display = 'block';
        });
    }

    const shopForm = document.getElementById('shopForm');
    if (shopForm) {
        shopForm.addEventListener('submit', (e) => {
            e.preventDefault();
            pendingRegData = {
                id: generateId(),
                name: document.getElementById('shopName').value,
                owner: document.getElementById('shopOwner').value,
                phone: document.getElementById('shopPhone').value,
                cnic: document.getElementById('shopCnic').value,
                category: document.getElementById('shopCategory').value,
                location: document.getElementById('shopLocation').value,
                hours: document.getElementById('shopHours').value,
                status: 'Pending',
                timestamp: new Date().toISOString()
            };
            pendingRegType = 'shop';
            currentFormToReset = shopForm;
            document.getElementById('otpModal').style.display = 'block';
        });
    }

    // OTP Modal Logic
    const otpModal = document.getElementById('otpModal');
    const closeOtpModal = document.getElementById('closeOtpModal');
    const otpForm = document.getElementById('otpForm');

    if (otpModal && closeOtpModal && otpForm) {
        closeOtpModal.onclick = () => {
            otpModal.style.display = "none";
            pendingRegData = null;
        };

        // Auto focus inputs for OTP
        for (let i = 1; i <= 3; i++) {
            document.getElementById(`otpInput${i}`).addEventListener('input', function () {
                if (this.value.length === 1) {
                    document.getElementById(`otpInput${i + 1}`).focus();
                }
            });
        }

        otpForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (pendingRegData && pendingRegType) {
                if (pendingRegType === 'rider') {
                    const riders = getStorage('mylifeline_riders');
                    riders.push(pendingRegData);
                    setStorage('mylifeline_riders', riders);
                    alert('Rider registered successfully! Pending Admin Approval.');
                } else if (pendingRegType === 'shop') {
                    const shops = getStorage('mylifeline_shops');
                    shops.push(pendingRegData);
                    setStorage('mylifeline_shops', shops);
                    alert('Shop registered successfully! Pending Admin Approval.');
                }
                if (currentFormToReset) currentFormToReset.reset();
                otpModal.style.display = "none";
                otpForm.reset();
                loadPublicDirectory();
            }
        });
    }

    // --- Admin Logic (admin.html) ---
    const adminLayout = document.querySelector('.admin-layout');
    if (adminLayout) {
        initAdminDashboard();
    }
});

function initAdminDashboard() {
    // Sidebar Tabs
    const tabs = document.querySelectorAll('.nav-menu li');
    const sections = document.querySelectorAll('.admin-section');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            // Remove active classes
            tabs.forEach(t => t.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active'));

            // Add active class
            tab.classList.add('active');
            const target = tab.getAttribute('data-target');
            document.getElementById(target).classList.add('active');
        });
    });

    loadAdminData();

    // Assignment Modal Setup
    const modal = document.getElementById('assignmentModal');
    const closeBtn = document.querySelector('.close-btn');

    closeBtn.onclick = () => modal.style.display = "none";
    window.onclick = (e) => {
        if (e.target == modal) modal.style.display = "none";
    };

    document.getElementById('confirmAssignmentBtn').addEventListener('click', confirmAssignment);

    // Admin Login Logic
    const adminLoginOverlay = document.getElementById('adminLoginOverlay');
    const adminLoginForm = document.getElementById('adminLoginForm');

    if (adminLoginOverlay && adminLoginForm) {
        if (sessionStorage.getItem('mylifeline_admin_logged_in') === 'true') {
            adminLoginOverlay.style.display = 'none';
        }

        adminLoginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const user = document.getElementById('adminUsername').value;
            const pass = document.getElementById('adminPassword').value;

            if (user === 'admin' && pass === 'admin123') {
                sessionStorage.setItem('mylifeline_admin_logged_in', 'true');
                adminLoginOverlay.style.display = 'none';
            } else {
                alert('Invalid details! Hint: admin / admin123');
            }
        });
    }

    // Admin Profile Form setup
    const adminProfileForm = document.getElementById('adminProfileForm');
    const adminWhatsappInput = document.getElementById('adminWhatsappInput');

    if (adminProfileForm && adminWhatsappInput) {
        // Pre-fill existing
        adminWhatsappInput.value = getAdminWhatsapp();

        adminProfileForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const newNumber = adminWhatsappInput.value.trim();
            if (newNumber) {
                localStorage.setItem('mylifeline_admin_wa', newNumber);
                alert('Admin WhatsApp number updated successfully!');
            }
        });
    }
}

let currentAssignOrderId = null;

function loadAdminData() {
    const orders = getStorage('mylifeline_orders');
    const riders = getStorage('mylifeline_riders');
    const shops = getStorage('mylifeline_shops');

    // Update Stats
    document.getElementById('totalOrders').innerText = orders.length;
    document.getElementById('totalRiders').innerText = riders.length;
    document.getElementById('totalShops').innerText = shops.length;

    // Render Orders Table
    const tbody = document.getElementById('ordersTableBody');
    tbody.innerHTML = '';

    orders.reverse().forEach(o => {
        const orderStatus = o.status || 'Pending';
        const badgeClass = orderStatus.toLowerCase();
        let assignmentText = o.assignedRider ? `Assigned to: ${o.assignedRider}` : `<button class="btn btn-outline btn-small" onclick="openAssignModal('${o.id}')">Assign Rider</button>`;

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${o.id}</strong></td>
            <td>${o.name}<br><small><i class="fas fa-phone"></i> ${o.phone}</small><br><small><i class="fas fa-map-marker-alt"></i> ${o.address}</small></td>
            <td>${o.details}</td>
            <td>
                <span class="badge ${badgeClass}">${orderStatus}</span>
            </td>
            <td>
                ${assignmentText}
                ${orderStatus === 'Assigned' ? `<button class="btn btn-small btn-primary" style="margin-top: 5px;" onclick="markCompleted('${o.id}')">Complete</button>` : ''}
            </td>
        `;
        tbody.appendChild(tr);
    });

    // Render Riders Grid
    const ridersGrid = document.getElementById('ridersGrid');
    ridersGrid.innerHTML = '';
    riders.forEach(r => {
        const status = r.status || 'Approved'; // Default backwards compatibility
        ridersGrid.innerHTML += `
            <div class="card-item" style="position: relative;">
                <span class="badge ${status.toLowerCase()}" style="position: absolute; top: 1rem; right: 1rem;">${status}</span>
                <h4><i class="fas fa-user"></i> ${r.name}</h4>
                <p><i class="fas fa-phone"></i> ${r.phone}</p>
                <p><i class="fas fa-id-card"></i> CNIC: ${r.cnic || 'N/A'}</p>
                <p><i class="fas fa-motorcycle"></i> ${r.bike}</p>
                <p><i class="far fa-id-card"></i> License: ${r.license || 'N/A'}</p>
                <p><i class="fas fa-map-marker-alt"></i> ${r.address || 'N/A'}</p>
                <p><i class="fas fa-user-shield"></i> Emergency: ${r.emergency || 'N/A'}</p>
                ${status === 'Pending' ? `<button class="btn btn-primary btn-small" style="margin-top: 1rem;" onclick="approveRider('${r.id}')">Approve Rider</button>` : ''}
            </div>
        `;
    });

    // Render Shops Grid
    const shopsGrid = document.getElementById('shopsGrid');
    shopsGrid.innerHTML = '';
    shops.forEach(s => {
        const status = s.status || 'Approved';
        shopsGrid.innerHTML += `
            <div class="card-item" style="position: relative;">
                <span class="badge ${status.toLowerCase()}" style="position: absolute; top: 1rem; right: 1rem;">${status}</span>
                <h4><i class="fas fa-store"></i> ${s.name}</h4>
                <p style="font-weight: 600; font-size: 0.9rem; color: var(--primary);"><i class="fas fa-tag"></i> ${s.category || 'Shop'}</p>
                <p><i class="fas fa-user-tie"></i> Owner: ${s.owner || 'N/A'}</p>
                <p><i class="fas fa-id-card"></i> CNIC: ${s.cnic || 'N/A'}</p>
                <p><i class="fas fa-phone"></i> ${s.phone}</p>
                <p><i class="fas fa-map-marker-alt"></i> ${s.location}</p>
                <p><i class="far fa-clock"></i> Hours: ${s.hours || 'N/A'}</p>
                ${status === 'Pending' ? `<button class="btn btn-primary btn-small" style="margin-top: 1rem;" onclick="approveShop('${s.id}')">Approve Shop</button>` : ''}
            </div>
        `;
    });
}

function openAssignModal(orderId) {
    currentAssignOrderId = orderId;
    document.getElementById('modalOrderId').innerText = orderId;

    const riders = getStorage('mylifeline_riders');
    const select = document.getElementById('riderSelectDropdown');
    select.innerHTML = '<option value="">-- Choose Rider --</option>';

    if (riders.length === 0) {
        select.innerHTML = '<option value="">No Riders Available</option>';
    } else {
        riders.forEach(r => {
            select.innerHTML += `<option value="${r.name}">${r.name} (${r.bike})</option>`;
        });
    }

    document.getElementById('assignmentModal').style.display = "block";
}

function confirmAssignment() {
    const riderName = document.getElementById('riderSelectDropdown').value;
    if (!riderName) {
        alert("Please select a rider.");
        return;
    }

    const orders = getStorage('mylifeline_orders');
    const index = orders.findIndex(o => o.id === currentAssignOrderId);
    if (index !== -1) {
        orders[index].assignedRider = riderName;
        orders[index].status = "Assigned";
        setStorage('mylifeline_orders', orders);
        alert(`Order assigned to ${riderName} successfully!`);
        document.getElementById('assignmentModal').style.display = "none";
        loadAdminData(); // Refresh UI
    }
}

function markCompleted(orderId) {
    if (confirm('Are you sure you want to mark this order as completed?')) {
        const orders = getStorage('mylifeline_orders');
        const index = orders.findIndex(o => o.id === orderId);
        if (index !== -1) {
            orders[index].status = "Completed";
            setStorage('mylifeline_orders', orders);
            loadAdminData();
        }
    }
}

// Admin Approval Logic
window.approveRider = function (id) {
    if (confirm('Approve this rider?')) {
        const riders = getStorage('mylifeline_riders');
        const index = riders.findIndex(r => r.id === id);
        if (index !== -1) {
            riders[index].status = 'Approved';
            setStorage('mylifeline_riders', riders);
            loadAdminData();
        }
    }
};

window.approveShop = function (id) {
    if (confirm('Approve this shop?')) {
        const shops = getStorage('mylifeline_shops');
        const index = shops.findIndex(s => s.id === id);
        if (index !== -1) {
            shops[index].status = 'Approved';
            setStorage('mylifeline_shops', shops);
            loadAdminData();
        }
    }
};

// --- Authentication UI Helpers ---
function updateAuthNavbar() {
    const navLinks = document.querySelector('.nav-links');
    if (!navLinks) return;

    // Remove existing if any
    const existingAuthBtn = navLinks.querySelector('.customer-auth-btn');
    if (existingAuthBtn) existingAuthBtn.remove();

    // Remove existing cart if any
    const existingCartBtn = navLinks.querySelector('.cart-btn');
    if (existingCartBtn) existingCartBtn.remove();

    const user = JSON.parse(localStorage.getItem('mylifeline_current_user'));

    // Inject Cart Button
    navLinks.innerHTML += `<a href="#" onclick="toggleCart(event)" class="cart-btn" style="margin-left:auto; display:inline-flex; align-items:center; position:relative; color:var(--text-main); text-decoration:none;"><i class="fas fa-shopping-cart" style="font-size:1.2rem;"></i><span id="cartBadge" style="position:absolute; top:-8px; right:-10px; background:var(--primary); color:white; font-size:0.7rem; font-weight:bold; height:18px; min-width:18px; border-radius:10px; display:flex; align-items:center; justify-content:center; padding:0 4px; display:none;">0</span></a>`;

    if (user) {
        navLinks.innerHTML += `<div class="customer-auth-btn" style="display:inline-flex; align-items:center; margin-left:1.5rem; padding-left:1.5rem; border-left:1px solid var(--border);">
            <a href="profile.html" style="color:var(--primary); font-weight:600; text-decoration:none;"><i class="fas fa-user-circle"></i> ${user.name.split(' ')[0]}</a>
            <a href="#" onclick="logoutUser(event)" style="font-size:0.8rem; margin-left:0.5rem; color:var(--text-muted); padding:0.25rem 0.5rem; border-radius:var(--radius-md);" title="Logout"><i class="fas fa-sign-out-alt"></i></a>
        </div>`;
    } else {
        navLinks.innerHTML += `<a href="login.html" class="btn btn-primary btn-small customer-auth-btn" style="margin-left:1.5rem; text-decoration:none;"><i class="fas fa-user"></i> Login</a>`;
    }

    initCartUI();
}

function logoutUser(e) {
    if (e) e.preventDefault();
    localStorage.removeItem('mylifeline_current_user');
    window.location.reload();
}

function socialLogin(provider, action = 'login') {
    // Mock successful social authentication
    let userName = action === 'signup' ? `New ${provider} User` : `${provider} User`;

    if (action === 'signup') {
        alert(`Successfully registered an account with ${provider}!`);
    }

    const mockUser = { id: generateId(), name: userName, phone: '03000000000', provider: provider };
    localStorage.setItem('mylifeline_current_user', JSON.stringify(mockUser));

    // Redirect logic: if they were on a specific page trying to checkout, we might want to return there, 
    // but default home is fine after auth unless specified. Let's redirect to profile for signups.
    if (action === 'signup') {
        window.location.href = 'profile.html';
    } else {
        window.location.href = 'index.html';
    }
}

// --- Shopping Cart Logic ---
let cart = JSON.parse(localStorage.getItem('mylifeline_cart')) || [];

function saveCart() {
    localStorage.setItem('mylifeline_cart', JSON.stringify(cart));
    updateCartUI();
}

function addToCart(itemName, itemPrice, shopName) {
    event.stopPropagation(); // prevent clicking the parent <a> tag
    const existing = cart.find(i => i.name === itemName && i.shop === shopName);
    if (existing) {
        existing.qty += 1;
    } else {
        cart.push({ name: itemName, price: Number(itemPrice), shop: shopName, qty: 1 });
    }
    saveCart();

    // Quick feedback
    const badge = document.getElementById('cartBadge');
    if (badge) {
        badge.style.transform = 'scale(1.5)';
        setTimeout(() => badge.style.transform = 'scale(1)', 200);
    }
}

function removeFromCart(index) {
    cart.splice(index, 1);
    saveCart();
}

function updateCartQty(index, delta) {
    if (cart[index]) {
        cart[index].qty += delta;
        if (cart[index].qty <= 0) {
            cart.splice(index, 1);
        }
        saveCart();
    }
}

function initCartUI() {
    // Check if cart slider exists, if not inject it
    if (!document.getElementById('cartSidebar')) {
        const sidebarHTML = `
            <div id="cartOverlay" style="position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.5); z-index:9998; display:none; backdrop-filter:blur(3px);" onclick="toggleCart()"></div>
            <div id="cartSidebar" style="position:fixed; top:0; right:-400px; width:100%; max-width:380px; height:100vh; background:var(--surface); z-index:9999; box-shadow:var(--shadow-xl); transition:right 0.3s ease; display:flex; flex-direction:column;">
                <div style="padding:1.5rem; border-bottom:1px solid var(--border); display:flex; justify-content:space-between; align-items:center;">
                    <h3 style="margin:0;"><i class="fas fa-shopping-cart" style="color:var(--primary);"></i> Your Cart</h3>
                    <button onclick="toggleCart()" style="background:none; border:none; font-size:1.5rem; color:var(--text-muted); cursor:pointer;">&times;</button>
                </div>
                <div id="cartItemsList" style="flex:1; overflow-y:auto; padding:1.5rem;"></div>
                <div style="padding:1.5rem; border-top:1px solid var(--border); background:var(--bg-color);">
                    <div style="display:flex; justify-content:space-between; margin-bottom:1rem; font-size:1.2rem; font-weight:700;">
                        <span>Total:</span>
                        <span id="cartTotalDisplay" style="color:var(--primary);">Rs. 0</span>
                    </div>
                    <button id="checkoutBtn" onclick="checkoutCart()" class="btn btn-primary btn-block"><i class="fab fa-whatsapp"></i> Checkout via WhatsApp</button>
                    <p id="checkoutWarning" style="color:#ef4444; font-size:0.85rem; margin-top:0.5rem; text-align:center; display:none;"><i class="fas fa-exclamation-circle"></i> Please login to checkout.</p>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', sidebarHTML);
    }
    updateCartUI();
}

function toggleCart(e) {
    if (e) e.preventDefault();
    const sidebar = document.getElementById('cartSidebar');
    const overlay = document.getElementById('cartOverlay');
    if (!sidebar) return;

    if (sidebar.style.right === '0px') {
        sidebar.style.right = '-400px';
        overlay.style.display = 'none';
        document.body.style.overflow = '';
    } else {
        sidebar.style.right = '0px';
        overlay.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }
}

function updateCartUI() {
    const list = document.getElementById('cartItemsList');
    const badge = document.getElementById('cartBadge');
    const displayTotal = document.getElementById('cartTotalDisplay');

    let totalItems = 0;
    let totalPrice = 0;

    if (list) {
        list.innerHTML = '';
        if (cart.length === 0) {
            list.innerHTML = '<div style="text-align:center; color:var(--text-muted); margin-top:3rem;"><i class="fas fa-shopping-basket" style="font-size:3rem; margin-bottom:1rem; opacity:0.5;"></i><p>Your cart is currently empty.</p></div>';
        } else {
            cart.forEach((item, index) => {
                totalItems += item.qty;
                const itemTotal = item.price * item.qty;
                totalPrice += itemTotal;

                list.innerHTML += `
                    <div style="display:flex; justify-content:space-between; align-items:center; padding-bottom:1rem; margin-bottom:1rem; border-bottom:1px solid var(--border);">
                        <div style="flex:1;">
                            <h5 style="margin:0 0 0.25rem; font-size:0.95rem;">${item.name}</h5>
                            <p style="margin:0; font-size:0.8rem; color:var(--text-muted);"><i class="fas fa-store"></i> ${item.shop}</p>
                            <p style="margin:0.25rem 0 0; font-weight:600; color:var(--primary);">Rs. ${item.price}</p>
                        </div>
                        <div style="display:flex; align-items:center; gap:0.5rem; background:var(--bg-color); border-radius:var(--radius-full); padding:0.25rem; border:1px solid var(--border);">
                            <button onclick="updateCartQty(${index}, -1)" style="width:24px; height:24px; border-radius:50%; border:none; background:white; cursor:pointer; color:var(--text-main);">-</button>
                            <span style="font-size:0.9rem; font-weight:600; min-width:1rem; text-align:center;">${item.qty}</span>
                            <button onclick="updateCartQty(${index}, 1)" style="width:24px; height:24px; border-radius:50%; border:none; background:white; cursor:pointer; color:var(--text-main);">+</button>
                        </div>
                    </div>
                `;
            });
        }
    }

    if (badge) {
        badge.innerText = totalItems;
        badge.style.display = totalItems > 0 ? 'flex' : 'none';
        badge.style.transition = 'transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
    }

    if (displayTotal) {
        displayTotal.innerText = 'Rs. ' + totalPrice;
    }
}

function checkoutCart() {
    const user = JSON.parse(localStorage.getItem('mylifeline_current_user'));

    if (!user) {
        document.getElementById('checkoutWarning').style.display = 'block';
        setTimeout(() => document.getElementById('checkoutWarning').style.display = 'none', 3000);
        return;
    }

    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    let orderDetailsText = '';
    let totalPrice = 0;

    cart.forEach(item => {
        const itemTotal = item.price * item.qty;
        totalPrice += itemTotal;
        orderDetailsText += `${item.qty}x ${item.name} (from ${item.shop}) - Rs. ${itemTotal}\n`;
    });

    const orderId = generateId();

    // Save to global orders
    const newOrder = {
        id: orderId,
        name: user.name,
        phone: user.phone,
        address: "Default Address", // Ideally grab from a form if we added one, fallback for now
        details: orderDetailsText.trim(),
        totalPrice: totalPrice,
        status: 'Pending',
        assignedRider: null,
        timestamp: new Date().toISOString()
    };

    const orders = getStorage('mylifeline_orders');
    orders.push(newOrder);
    setStorage('mylifeline_orders', orders);

    // Format message for WhatsApp
    const adminNumber = getAdminWhatsapp();
    const message = `*New Order: ${orderId}*%0A%0A*Customer:* ${user.name}%0A*Phone:* ${user.phone}%0A%0A*Cart Details:*%0A${orderDetailsText.replace(/\n/g, '%0A')}%0A*Total: Rs. ${totalPrice}*`;
    const waUrl = `https://wa.me/${adminNumber}?text=${message}`;

    // Clear cart
    cart = [];
    saveCart();
    toggleCart();

    alert('Order placed successfully! You will now be redirected to WhatsApp to confirm details.');
    window.open(waUrl, '_blank');
}
