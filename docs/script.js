// ============================================
// PHANIC COMPUTER HUB - MAIN JAVASCRIPT
// ============================================

(function() {
    'use strict';

    // ============================================
    // CONFIGURATION
    // ============================================
    // Determine API URL based on environment
    const API_BASE_URL = window.location.hostname === 'localhost' 
        ? 'http://localhost:3000/api'
        : 'https://phanichub-backend.onrender.com/api'; // Update after deploying to Render
    const GOOGLE_CLIENT_ID = '1032022260073-1vbo2g6lgqpe3qtmj6n9f1ekr9pqv0fe.apps.googleusercontent.com';

    // ============================================
    // STATE MANAGEMENT
    // ============================================
    const state = {
        cart: [],
        user: JSON.parse(localStorage.getItem('phanichub_user') || 'null'),
        token: localStorage.getItem('phanichub_token') || null,
        currentCourse: null,
        theme: localStorage.getItem('theme') || 'light',
        authModalShown: false,
        checkoutStep: 1
    };

    // ============================================
    // LOADING SCREEN
    // ============================================
    function initLoadingScreen() {
        const loadingScreen = document.getElementById('loadingScreen');
        const progressFill = document.getElementById('loadingProgress');
        const percentage = document.getElementById('loadingPercentage');

        if (!loadingScreen) return;

        let progress = 0;
        const resources = [
            'DOM Ready',
            'Styles Loaded',
            'Scripts Executing',
            'Assets Preparing',
            'Initializing...'
        ];

        const interval = setInterval(() => {
            progress += Math.random() * 15 + 5;
            if (progress > 100) progress = 100;

            if (progressFill) progressFill.style.width = progress + '%';
            if (percentage) percentage.textContent = Math.floor(progress) + '%';

            if (progress >= 100) {
                clearInterval(interval);
                setTimeout(() => {
                    document.body.classList.add('loaded');
                    setTimeout(() => {
                        if (loadingScreen.parentNode) {
                            loadingScreen.style.display = 'none';
                        }
                    }, 600);
                }, 400);
            }
        }, 200);
    }

    // ============================================
    // TOAST NOTIFICATIONS
    // ============================================
    function showToast(message, type = 'info', duration = 3000) {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;

        let iconSvg = '';
        if (type === 'success') {
            iconSvg = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>';
        } else if (type === 'error') {
            iconSvg = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#DC143C" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>';
        } else {
            iconSvg = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>';
        }

        toast.innerHTML = `${iconSvg}<span>${message}</span>`;
        container.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('hiding');
            setTimeout(() => toast.remove(), 300);
        }, duration);
    }

    // ============================================
    // THEME MANAGEMENT
    // ============================================
    function initTheme() {
        const themeToggle = document.getElementById('themeToggle');
        document.documentElement.setAttribute('data-theme', state.theme);

        if (themeToggle) {
            themeToggle.addEventListener('click', () => {
                state.theme = state.theme === 'light' ? 'dark' : 'light';
                document.documentElement.setAttribute('data-theme', state.theme);
                localStorage.setItem('theme', state.theme);
            });
        }
    }

    // ============================================
    // NAVBAR SCROLL & MOBILE
    // ============================================
    function initNavbar() {
        const navbar = document.getElementById('navbar');
        const mobileMenuBtn = document.getElementById('mobileMenuBtn');
        const navLinks = document.getElementById('navLinks');
        const mobileCartToggle = document.getElementById('mobileCartToggle');
        const mobileAuthToggle = document.getElementById('mobileAuthToggle');

        // Scroll effect
        window.addEventListener('scroll', () => {
            if (window.scrollY > 50) {
                navbar?.classList.add('scrolled');
            } else {
                navbar?.classList.remove('scrolled');
            }
        });

        // Mobile menu toggle
        if (mobileMenuBtn && navLinks) {
            mobileMenuBtn.addEventListener('click', () => {
                mobileMenuBtn.classList.toggle('active');
                navLinks.classList.toggle('active');
            });

            // Close mobile menu on link click
            navLinks.querySelectorAll('a').forEach(link => {
                link.addEventListener('click', () => {
                    mobileMenuBtn.classList.remove('active');
                    navLinks.classList.remove('active');
                });
            });
        }

        // Mobile cart toggle
        if (mobileCartToggle) {
            mobileCartToggle.addEventListener('click', () => {
                const cartSidebar = document.getElementById('cartSidebar');
                const cartOverlay = document.getElementById('cartOverlay');
                cartSidebar?.classList.add('active');
                cartOverlay?.classList.add('active');
                document.body.style.overflow = 'hidden';
                mobileMenuBtn?.classList.remove('active');
                navLinks?.classList.remove('active');
                renderCart();
            });
        }

        // Mobile auth toggle
        if (mobileAuthToggle) {
            mobileAuthToggle.addEventListener('click', () => {
                const authModal = document.getElementById('authModal');
                if (state.user) {
                    document.getElementById('userMenuDropdown')?.classList.toggle('active');
                } else {
                    authModal?.classList.add('active');
                    authModal?.setAttribute('aria-hidden', 'false');
                    document.body.style.overflow = 'hidden';
                    mobileMenuBtn?.classList.remove('active');
                    navLinks?.classList.remove('active');
                }
            });
        }

        // Active nav link highlighting
        const sections = document.querySelectorAll('section[id]');
        const navItems = document.querySelectorAll('.nav-link');

        window.addEventListener('scroll', () => {
            let current = '';
            sections.forEach(section => {
                const sectionTop = section.offsetTop;
                if (window.scrollY >= sectionTop - 200) {
                    current = section.getAttribute('id');
                }
            });

            navItems.forEach(item => {
                item.classList.remove('active');
                if (item.getAttribute('href') === '#' + current) {
                    item.classList.add('active');
                }
            });
        });
    }

    // ============================================
    // AUTH MODAL
    // ============================================
    function initAuthModal() {
        const authModal = document.getElementById('authModal');
        const authNavBtn = document.getElementById('authNavBtn');
        const closeBtns = authModal?.querySelectorAll('[data-close-modal]');
        const tabs = authModal?.querySelectorAll('.auth-tab');
        const forms = authModal?.querySelectorAll('.auth-form');

        if (!authModal) return;

        function showAuthModal(tab = 'login') {
            authModal.classList.add('active');
            authModal.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';

            tabs?.forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
            forms?.forEach(f => f.classList.toggle('active', f.id === (tab === 'login' ? 'loginForm' : 'registerForm')));
        }

        function hideAuthModal() {
            authModal.classList.remove('active');
            authModal.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
        }

        // Tab switching
        tabs?.forEach(tab => {
            tab.addEventListener('click', () => {
                const targetTab = tab.dataset.tab;
                tabs.forEach(t => t.classList.toggle('active', t === tab));
                forms.forEach(f => f.classList.toggle('active', f.id === (targetTab === 'login' ? 'loginForm' : 'registerForm')));
            });
        });

        // Close buttons
        closeBtns?.forEach(btn => {
            btn.addEventListener('click', hideAuthModal);
        });

        // Close on overlay click
        authModal.querySelector('.modal-overlay')?.addEventListener('click', hideAuthModal);

        // Auth nav button
        if (authNavBtn) {
            authNavBtn.addEventListener('click', () => {
                if (state.user) {
                    // Toggle user menu
                    document.getElementById('userMenuDropdown')?.classList.toggle('active');
                } else {
                    showAuthModal('login');
                }
            });
        }

        // Show modal after 10 seconds
        setTimeout(() => {
            if (!state.user && !state.authModalShown) {
                state.authModalShown = true;
                showAuthModal('login');
            }
        }, 100000);

        // Escape key close
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && authModal.classList.contains('active')) {
                hideAuthModal();
            }
        });

        return { showAuthModal, hideAuthModal };
    }

    // ============================================
    // PASSWORD TOGGLE
    // ============================================
    function initPasswordToggles() {
        document.querySelectorAll('.password-toggle').forEach(btn => {
            btn.addEventListener('click', () => {
                const input = btn.previousElementSibling;
                if (input && input.type === 'password') {
                    input.type = 'text';
                    btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle><line x1="1" y1="1" x2="23" y2="23"></line></svg>';
                } else if (input) {
                    input.type = 'password';
                    btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
                }
            });
        });
    }

    // ============================================
    // AUTHENTICATION API
    // ============================================
    async function api(endpoint, options = {}) {
        const url = `${API_BASE_URL}${endpoint}`;
        const defaults = {
            headers: {
                'Content-Type': 'application/json',
                ...(state.token ? { 'Authorization': `Bearer ${state.token}` } : {})
            }
        };
        try {
            const response = await fetch(url, { ...defaults, ...options });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || 'Request failed');
            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    function setAuth(user, token) {
        state.user = user;
        state.token = token;
        localStorage.setItem('phanichub_user', JSON.stringify(user));
        localStorage.setItem('phanichub_token', token);
        updateAuthUI();
    }

    function clearAuth() {
        state.user = null;
        state.token = null;
        localStorage.removeItem('phanichub_user');
        localStorage.removeItem('phanichub_token');
        updateAuthUI();
    }

    function updateAuthUI() {
        const authNavBtn = document.getElementById('authNavBtn');
        const userMenuDropdown = document.getElementById('userMenuDropdown');

        if (state.user) {
            if (authNavBtn) {
                authNavBtn.classList.add('logged-in');
                const initials = (state.user.firstName?.[0] || '') + (state.user.lastName?.[0] || '');
                authNavBtn.innerHTML = `<span style="font-size:0.85rem;font-weight:700;">${initials || '?'}</span>`;
            }

            // Update user menu
            const nameEl = document.getElementById('userMenuName');
            const emailEl = document.getElementById('userMenuEmail');
            const initialsEl = document.getElementById('userMenuInitials');
            if (nameEl) nameEl.textContent = `${state.user.firstName || ''} ${state.user.lastName || ''}`.trim() || 'User';
            if (emailEl) emailEl.textContent = state.user.email || '';
            if (initialsEl) {
                const initials = (state.user.firstName?.[0] || '') + (state.user.lastName?.[0] || '');
                initialsEl.textContent = initials || '?';
            }

            // Load cart from server
            loadCart();
        } else {
            if (authNavBtn) {
                authNavBtn.classList.remove('logged-in');
                authNavBtn.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`;
            }
            // Load cart from localStorage for guests
            loadGuestCart();
        }
    }

    // ============================================
    // LOGIN / REGISTER FORMS
    // ============================================
    function initAuthForms() {
        const loginForm = document.getElementById('loginForm');
        const registerForm = document.getElementById('registerForm');
        const loginError = document.getElementById('loginError');
        const registerError = document.getElementById('registerError');

        if (loginForm) {
            loginForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const email = document.getElementById('loginEmail').value;
                const password = document.getElementById('loginPassword').value;
                const submitBtn = loginForm.querySelector('.auth-submit');

                submitBtn.classList.add('loading');
                loginError.textContent = '';

                try {
                    const data = await api('/auth/login', {
                        method: 'POST',
                        body: JSON.stringify({ email, password })
                    });

                    setAuth(data.user, data.token);
                    showToast('Welcome back! Login successful.', 'success');
                    document.querySelector('.auth-modal')?.classList.remove('active');
                    document.body.style.overflow = '';
                } catch (error) {
                    loginError.textContent = error.message || 'Login failed. Please try again.';
                } finally {
                    submitBtn.classList.remove('loading');
                }
            });
        }

        if (registerForm) {
            registerForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const firstName = document.getElementById('regFirstName').value;
                const lastName = document.getElementById('regLastName').value;
                const email = document.getElementById('regEmail').value;
                const phone = document.getElementById('regPhone').value;
                const password = document.getElementById('regPassword').value;
                const confirmPassword = document.getElementById('regConfirmPassword').value;
                const submitBtn = registerForm.querySelector('.auth-submit');

                if (password !== confirmPassword) {
                    registerError.textContent = 'Passwords do not match.';
                    return;
                }

                submitBtn.classList.add('loading');
                registerError.textContent = '';

                try {
                    const data = await api('/auth/register', {
                        method: 'POST',
                        body: JSON.stringify({ firstName, lastName, email, phone, password })
                    });

                    setAuth(data.user, data.token);
                    showToast('Account created successfully!', 'success');
                    document.querySelector('.auth-modal')?.classList.remove('active');
                    document.body.style.overflow = '';
                } catch (error) {
                    registerError.textContent = error.message || 'Registration failed. Please try again.';
                } finally {
                    submitBtn.classList.remove('loading');
                }
            });
        }

        // Logout
        document.getElementById('logoutBtn')?.addEventListener('click', () => {
            clearAuth();
            showToast('Logged out successfully.', 'info');
            document.getElementById('userMenuDropdown')?.classList.remove('active');
        });
    }

    // ============================================
    // GOOGLE OAUTH
    // ============================================
    function initGoogleAuth() {
        if (typeof google === 'undefined' || !google.accounts) {
            setTimeout(initGoogleAuth, 500);
            return;
        }

        try {
            google.accounts.id.initialize({
                client_id: GOOGLE_CLIENT_ID,
                callback: handleGoogleResponse,
                auto_select: false,
                cancel_on_tap_outside: true
            });

            // Sign In button
            const signInBtn = document.getElementById('googleSignInButton');
            if (signInBtn) {
                google.accounts.id.renderButton(signInBtn, {
                    theme: 'outline',
                    size: 'large',
                    width: 280,
                    text: 'signin_with'
                });
            }

            // Sign Up button
            const signUpBtn = document.getElementById('googleSignUpButton');
            if (signUpBtn) {
                google.accounts.id.renderButton(signUpBtn, {
                    theme: 'outline',
                    size: 'large',
                    width: 280,
                    text: 'signup_with'
                });
            }
        } catch (error) {
            console.warn('Google Auth initialization failed:', error);
        }
    }

    async function handleGoogleResponse(response) {
        try {
            const credential = response.credential;
            if (!credential) {
                throw new Error('Google credential not received.');
            }

            const data = await api('/auth/google', {
                method: 'POST',
                body: JSON.stringify({ credential })
            });

            setAuth(data.user, data.token);
            showToast('Google login successful!', 'success');
            document.querySelector('.auth-modal')?.classList.remove('active');
            document.body.style.overflow = '';
        } catch (error) {
            showToast('Google login failed: ' + error.message, 'error');
        }
    }

    // ============================================
    // CART FUNCTIONALITY
    // ============================================
    function initCart() {
        const cartToggle = document.getElementById('cartToggle');
        const cartSidebar = document.getElementById('cartSidebar');
        const cartOverlay = document.getElementById('cartOverlay');
        const cartClose = document.getElementById('cartClose');

        function openCart() {
            cartSidebar?.classList.add('active');
            cartOverlay?.classList.add('active');
            document.body.style.overflow = 'hidden';
            renderCart();
        }

        function closeCart() {
            cartSidebar?.classList.remove('active');
            cartOverlay?.classList.remove('active');
            document.body.style.overflow = '';
        }

        cartToggle?.addEventListener('click', openCart);
        cartClose?.addEventListener('click', closeCart);
        cartOverlay?.addEventListener('click', closeCart);

        // Continue shopping
        document.getElementById('continueShoppingBtn')?.addEventListener('click', (e) => {
            e.preventDefault();
            closeCart();
        });

        // Checkout button
        document.getElementById('checkoutBtn')?.addEventListener('click', () => {
            if (state.cart.length === 0) {
                showToast('Your cart is empty. Add some courses first!', 'info');
                return;
            }
            if (!state.user) {
                closeCart();
                showToast('Please login to proceed to checkout.', 'info');
                setTimeout(() => {
                    document.getElementById('authModal')?.classList.add('active');
                    document.body.style.overflow = 'hidden';
                }, 500);
                return;
            }
            closeCart();
            openCheckout();
        });

        // Add to cart buttons on course cards
        document.querySelectorAll('.btn-cart').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const course = btn.dataset.course;
                const name = btn.dataset.name;
                const courseCard = document.querySelector(`.course-card[data-course="${course}"]`);
                const physicalPriceAttr = courseCard?.querySelector('.price-physical')?.dataset.price;
                const onlinePriceAttr = courseCard?.querySelector('.price-online')?.dataset.price;
                const physical = physicalPriceAttr ? parseInt(physicalPriceAttr, 10) : parseInt(btn.dataset.physical, 10);
                const online = onlinePriceAttr ? parseInt(onlinePriceAttr, 10) : parseInt(btn.dataset.online, 10);

                // Add physical by default, or show modal to choose
                addToCart(course, name, 'physical', physical);
            });
        });
    }

    function addToCart(courseKey, courseName, priceType, priceAmount) {
        const existing = state.cart.find(item =>
            item.courseKey === courseKey && item.priceType === priceType
        );

        if (existing) {
            existing.quantity += 1;
        } else {
            state.cart.push({
                courseKey,
                courseName,
                priceType,
                priceAmount,
                quantity: 1,
                id: Date.now()
            });
        }

        saveCart();
        updateCartBadge();
        showToast(`${courseName} (${priceType}) added to cart!`, 'success');

        // Update button state
        document.querySelectorAll(`.btn-cart[data-course="${courseKey}"]`).forEach(btn => {
            btn.classList.add('added');
            btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg> Added`;
            setTimeout(() => {
                btn.classList.remove('added');
                btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg> Add to Cart`;
            }, 2000);
        });
    }

    function removeFromCart(itemId) {
        state.cart = state.cart.filter(item => item.id !== itemId);
        saveCart();
        updateCartBadge();
        renderCart();
    }

    function updateCartQuantity(itemId, delta) {
        const item = state.cart.find(i => i.id === itemId);
        if (!item) return;
        item.quantity += delta;
        if (item.quantity <= 0) {
            removeFromCart(itemId);
            return;
        }
        saveCart();
        renderCart();
    }

    function saveCart() {
        if (state.user) {
            // Also save to localStorage as backup
            localStorage.setItem('phanichub_cart', JSON.stringify(state.cart));
        } else {
            localStorage.setItem('phanichub_cart', JSON.stringify(state.cart));
        }
    }

    function loadGuestCart() {
        const saved = localStorage.getItem('phanichub_cart');
        if (saved) {
            state.cart = JSON.parse(saved);
        }
        updateCartBadge();
    }

    async function loadCart() {
        try {
            if (state.user && state.token) {
                const data = await api('/cart');
                if (data.items) {
                    state.cart = data.items.map(item => ({
                        id: item.id,
                        courseKey: item.course_key,
                        courseName: item.course_name,
                        priceType: item.price_type,
                        priceAmount: parseFloat(item.price_amount),
                        quantity: item.quantity
                    }));
                }
            } else {
                loadGuestCart();
            }
        } catch (error) {
            console.warn('Failed to load cart:', error);
            loadGuestCart();
        }
        updateCartBadge();
    }

    function updateCartBadge() {
        const badge = document.getElementById('cartBadge');
        const mobileBadge = document.getElementById('mobileCartBadge');
        const totalItems = state.cart.reduce((sum, item) => sum + item.quantity, 0);
        if (badge) {
            badge.textContent = totalItems;
            badge.classList.toggle('active', totalItems > 0);
        }
        if (mobileBadge) {
            mobileBadge.textContent = totalItems;
            mobileBadge.classList.toggle('active', totalItems > 0);
        }
    }

    function renderCart() {
        const cartItems = document.getElementById('cartItems');
        const cartEmpty = document.getElementById('cartEmpty');
        const cartFooter = document.getElementById('cartFooter');

        if (!cartItems) return;

        if (state.cart.length === 0) {
            cartItems.innerHTML = '';
            cartItems.appendChild(cartEmpty || createEmptyCart());
            if (cartFooter) cartFooter.style.display = 'none';
            return;
        }

        cartItems.innerHTML = '';
        if (cartFooter) cartFooter.style.display = 'block';

        let subtotal = 0;

        state.cart.forEach(item => {
            const itemTotal = item.priceAmount * item.quantity;
            subtotal += itemTotal;

            const div = document.createElement('div');
            div.className = 'cart-item';
            div.innerHTML = `
                <div class="cart-item-image">${item.courseName.charAt(0)}</div>
                <div class="cart-item-info">
                    <div class="cart-item-name">${item.courseName}</div>
                    <div class="cart-item-type">${item.priceType} class</div>
                    <div class="cart-item-price">₦${itemTotal.toLocaleString()}</div>
                    <div class="cart-item-actions">
                        <button class="cart-qty-btn" onclick="window.phanicCart.updateQuantity(${item.id}, -1)">-</button>
                        <span class="cart-qty-value">${item.quantity}</span>
                        <button class="cart-qty-btn" onclick="window.phanicCart.updateQuantity(${item.id}, 1)">+</button>
                        <button class="cart-item-remove" onclick="window.phanicCart.remove(${item.id})">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </button>
                    </div>
                </div>
            `;
            cartItems.appendChild(div);
        });

        const subtotalEl = document.getElementById('cartSubtotal');
        const totalEl = document.getElementById('cartTotal');
        if (subtotalEl) subtotalEl.textContent = `₦${subtotal.toLocaleString()}`;
        if (totalEl) totalEl.textContent = `₦${subtotal.toLocaleString()}`;
    }

    function createEmptyCart() {
        const div = document.createElement('div');
        div.className = 'cart-empty';
        div.innerHTML = `
            <div class="cart-empty-icon">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <circle cx="9" cy="21" r="1"></circle>
                    <circle cx="20" cy="21" r="1"></circle>
                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                </svg>
            </div>
            <p>Your cart is empty</p>
            <span>Browse our courses and add some to get started!</span>
        `;
        return div;
    }

    // Expose cart methods globally for inline onclick handlers
    window.phanicCart = {
        updateQuantity: updateCartQuantity,
        remove: removeFromCart
    };

    // ============================================
    // CHECKOUT MODAL
    // ============================================
    function initCheckout() {
        const toPaymentBtn = document.getElementById('toPaymentBtn');
        const backToReviewBtn = document.getElementById('backToReviewBtn');
        const sendReceiptBtn = document.getElementById('sendReceiptBtn');

        toPaymentBtn?.addEventListener('click', () => {
            setCheckoutStep(2);
        });

        backToReviewBtn?.addEventListener('click', () => {
            setCheckoutStep(1);
        });

        // Copy button for account number
        document.querySelectorAll('.copy-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const text = btn.dataset.copy;
                navigator.clipboard.writeText(text).then(() => {
                    btn.classList.add('copied');
                    btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>';
                    setTimeout(() => {
                        btn.classList.remove('copied');
                        btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
                    }, 2000);
                });
            });
        });

        // Close on overlay click for all modals
        document.querySelectorAll('.modal').forEach(modal => {
            const overlay = modal.querySelector('.modal-overlay');
            overlay?.addEventListener('click', () => {
                if (modal.id !== 'authModal') {
                    modal.classList.remove('active');
                }
            });
        });
    }

    function openCheckout() {
        const modal = document.getElementById('checkoutModal');
        if (!modal) return;

        setCheckoutStep(1);
        renderCheckoutItems();
        modal.classList.add('active');
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }

    function setCheckoutStep(step) {
        state.checkoutStep = step;

        document.querySelectorAll('.checkout-step').forEach((el, i) => {
            el.classList.remove('active', 'completed');
            if (i + 1 < step) el.classList.add('completed');
            else if (i + 1 === step) el.classList.add('active');
        });

        document.querySelectorAll('.checkout-step-connector').forEach((el, i) => {
            el.classList.toggle('active', i + 1 < step);
        });

        document.querySelectorAll('.checkout-panel').forEach((el, i) => {
            el.classList.toggle('active', i + 1 === step);
        });
    }

    function renderCheckoutItems() {
        const container = document.getElementById('checkoutItems');
        const subtotalEl = document.getElementById('checkoutSubtotal');
        const discountEl = document.getElementById('checkoutDiscount');
        const totalEl = document.getElementById('checkoutGrandTotal');

        if (!container) return;

        let subtotal = 0;
        let discount = 0;

        // Calculate discount: 10% off for 2+ courses, 15% for 3+
        const totalQty = state.cart.reduce((s, i) => s + i.quantity, 0);
        const discountRate = totalQty >= 3 ? 0.15 : totalQty >= 2 ? 0.1 : 0;

        container.innerHTML = '';
        state.cart.forEach(item => {
            const itemTotal = item.priceAmount * item.quantity;
            subtotal += itemTotal;

            const div = document.createElement('div');
            div.className = 'checkout-item';
            div.innerHTML = `
                <div class="checkout-item-info">
                    <div class="checkout-item-name">${item.courseName}</div>
                    <div class="checkout-item-meta">${item.priceType} class x${item.quantity}</div>
                </div>
                <div class="checkout-item-price">₦${itemTotal.toLocaleString()}</div>
            `;
            container.appendChild(div);
        });

        discount = Math.floor(subtotal * discountRate);
        const total = subtotal - discount;

        if (subtotalEl) subtotalEl.textContent = `₦${subtotal.toLocaleString()}`;
        if (discountEl) discountEl.textContent = discount > 0 ? `-₦${discount.toLocaleString()}` : '₦0';
        if (totalEl) totalEl.textContent = `₦${total.toLocaleString()}`;

        // Store for order creation
        state.checkoutTotal = total;
    }

    // ============================================
    // COURSE MODALS
    // ============================================
    function initCourseModals() {
        const courseModal = document.getElementById('courseModal');
        const closeBtns = courseModal?.querySelectorAll('[data-close-modal]');

        closeBtns?.forEach(btn => {
            btn.addEventListener('click', () => {
                courseModal?.classList.remove('active');
                const video = document.getElementById('modalVideo');
                if (video) video.pause();
            });
        });

        // Course card click
        document.querySelectorAll('.course-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (e.target.closest('.btn-cart')) return;
                const course = card.dataset.course;
                openCourseModal(course);
            });
        });

        // Modal add to cart buttons
        document.querySelectorAll('.modal-add-cart').forEach(btn => {
            btn.addEventListener('click', () => {
                if (!state.currentCourse) return;
                const type = btn.dataset.type;
                const price = type === 'physical'
                    ? parseInt(document.getElementById('modalPricePhysical').dataset.raw)
                    : parseInt(document.getElementById('modalPriceOnline').dataset.raw);

                addToCart(
                    state.currentCourse.key,
                    state.currentCourse.name,
                    type,
                    price
                );

                courseModal?.classList.remove('active');
                showToast(`${state.currentCourse.name} added to cart!`, 'success');
            });
        });
    }

    const courseData = {
        'basic-computer': {
            name: 'Introduction to Computer',
            description: 'Foundation course covering essential computer operations, MS Office suite (Word, Excel, PowerPoint), internet fundamentals, email management, and basic troubleshooting. Perfect for beginners with no prior experience.',
            video: '',
            duration: '1 Month',
            physical: 60000,
            online: 50000
        },
        'graphics-design': {
            name: 'Graphics Design',
            description: 'Master design principles, color theory, typography, and industry-standard tools including Adobe Photoshop, Illustrator, and Canva. Create logos, flyers, social media graphics, and professional branding materials.',
            video: '',
            duration: '2 Months',
            physical: 80000,
            online: 40000
        },
        'ui-ux': {
            name: 'UI/UX Design',
            description: 'Learn user interface and experience design using Figma, prototyping techniques, wireframing, user research, design systems, and accessibility standards. Build portfolio-worthy case studies.',
            video: '',
            duration: '2 Months',
            physical: 200000,
            online: 100000
        },
        'ai-mastery': {
            name: 'AI Mastery',
            description: 'Explore artificial intelligence tools, prompt engineering, AI-powered productivity workflows, content generation, data analysis with AI, and automation using cutting-edge AI platforms.',
            video: '',
            duration: '1 Month',
            physical: 20000,
            online: 10000
        },
        'video-editing': {
            name: 'Mobile Video Editing',
            description: 'Create professional videos using mobile apps like CapCut, InShot, and more. Perfect for content creators, social media managers, and anyone looking to produce high-quality video content on the go.',
            video: '',
            duration: '1 Month',
            physical: 20000,
            online: 10000
        },
        'knowledge-money': {
            name: 'Knowledge Money',
            description: 'Monetize your expertise through digital products, online courses, coaching, consulting services, and membership platforms. Learn marketing, sales funnels, and scaling your knowledge business.',
            video: '',
            duration: '1 Month',
            physical: 20000,
            online: 10000
        },
        'social-media': {
            name: 'Social Media Marketing',
            description: 'Master social media strategy, content creation, paid advertising, analytics, community management, and platform-specific tactics for Instagram, Facebook, TikTok, LinkedIn, and X.',
            video: '',
            duration: '2 Months',
            physical: 80000,
            online: 50000
        },
        'web-design-nocode': {
            name: 'Web Design (No Coding)',
            description: 'Build beautiful, responsive websites using WordPress, Webflow, and other no-code tools. Learn SEO basics, hosting, domain setup, and launching client-ready websites without programming.',
            video: '',
            duration: '2 Months',
            physical: 120000,
            online: 72000
        },
        'frontend-dev': {
            name: 'Frontend Web Development',
            description: 'Learn HTML5, CSS3, JavaScript ES6+, React.js, responsive design, Git version control, API integration, and deployment. Build real-world projects for your portfolio.',
            video: '',
            duration: '3 Months',
            physical: 150000,
            online: 90000
        },
        'fullstack-dev': {
            name: 'Fullstack Web Development',
            description: 'Complete web development covering frontend (React), backend (Node.js/Express), databases (MongoDB/MySQL), authentication, REST APIs, and cloud deployment. Become a complete developer.',
            video: '',
            duration: '6 Months',
            physical: 250000,
            online: 150000
        },
        'mobile-app-dev': {
            name: 'Mobile App Development',
            description: 'Learn to build cross-platform mobile applications using React Native. From concept to deployment.',
            video: '',
            duration: '6 Months',
            physical: 450000,
            online: 250000
        },
        'content-creation': {
            name: 'Content Creation',
            description: 'Learn the art of creating compelling content for digital platforms. From writing to video production.',
            video: '',
            duration: '6 Months',
            physical: 100000,
            online: 60000
        }
    };

    function openCourseModal(courseKey) {
        const modal = document.getElementById('courseModal');
        const data = courseData[courseKey];
        if (!modal || !data) return;

        const courseCard = document.querySelector(`.course-card[data-course="${courseKey}"]`);
        const physicalPriceAttr = courseCard?.querySelector('.price-physical')?.dataset.price;
        const onlinePriceAttr = courseCard?.querySelector('.price-online')?.dataset.price;
        const physicalPrice = physicalPriceAttr ? parseInt(physicalPriceAttr, 10) : data.physical;
        const onlinePrice = onlinePriceAttr ? parseInt(onlinePriceAttr, 10) : data.online;

        state.currentCourse = {
            key: courseKey,
            ...data,
            physical: physicalPrice,
            online: onlinePrice
        };

        document.getElementById('modalTitle').textContent = data.name;
        document.getElementById('modalDescription').textContent = data.description;
        document.getElementById('modalDuration').textContent = data.duration;

        const physicalEl = document.getElementById('modalPricePhysical');
        const onlineEl = document.getElementById('modalPriceOnline');
        physicalEl.textContent = `₦${physicalPrice.toLocaleString()}`;
        physicalEl.dataset.raw = physicalPrice;
        onlineEl.textContent = `₦${onlinePrice.toLocaleString()}`;
        onlineEl.dataset.raw = onlinePrice;

        modal.classList.add('active');
        modal.setAttribute('aria-hidden', 'false');
    }

    // ============================================
    // REVIEWS CAROUSEL
    // ============================================
    function initReviewsCarousel() {
        const track = document.getElementById('reviewCarouselTrack');
        const slides = document.querySelectorAll('.review-carousel-slide');
        const prevBtn = document.getElementById('reviewPrev');
        const nextBtn = document.getElementById('reviewNext');
        const dots = document.querySelectorAll('.review-carousel-dot');
        const currentEl = document.getElementById('reviewCounterCurrent');

        if (!track || slides.length === 0) return;

        let currentIndex = 0;
        const totalSlides = slides.length;

        function updateCarousel() {
            track.style.transform = `translateX(-${currentIndex * 100}%)`;
            dots.forEach((dot, i) => dot.classList.toggle('active', i === currentIndex));
            if (currentEl) currentEl.textContent = currentIndex + 1;

            if (prevBtn) prevBtn.disabled = currentIndex === 0;
            if (nextBtn) nextBtn.disabled = currentIndex === totalSlides - 1;
        }

        function goToSlide(index) {
            if (index < 0 || index >= totalSlides) return;
            currentIndex = index;
            updateCarousel();
        }

        prevBtn?.addEventListener('click', () => goToSlide(currentIndex - 1));
        nextBtn?.addEventListener('click', () => goToSlide(currentIndex + 1));

        dots.forEach((dot, i) => {
            dot.addEventListener('click', () => goToSlide(i));
        });

        // Auto-play
        let autoplay = setInterval(() => {
            goToSlide((currentIndex + 1) % totalSlides);
        }, 5000);

        track.addEventListener('mouseenter', () => clearInterval(autoplay));
        track.addEventListener('mouseleave', () => {
            autoplay = setInterval(() => goToSlide((currentIndex + 1) % totalSlides), 5000);
        });

        updateCarousel();
    }

    // ============================================
    // LEADERBOARD & PORTFOLIO MODALS
    // ============================================
    function initOtherModals() {
    // Leaderboard
    document.getElementById('leaderboardLink')?.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        document.getElementById('leaderboardModal')?.classList.add('active');
        document.body.style.overflow = 'hidden';
    });

    // Portfolio
    document.getElementById('portfolioLink')?.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        document.getElementById('portfolioModal')?.classList.add('active');
        document.body.style.overflow = 'hidden';
    });

    // Blog
    document.getElementById('phanicblog')?.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        document.getElementById('blogModal')?.classList.add('active');
        document.body.style.overflow = 'hidden';
    });

    // Close all modals on overlay/close-btn click
    document.querySelectorAll('.modal').forEach(modal => {
        const overlay = modal.querySelector('.modal-overlay');
        const closeBtn = modal.querySelector('.modal-close');

        overlay?.addEventListener('click', () => {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        });

        closeBtn?.addEventListener('click', () => {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        });
    });

    // Escape key closes all modals
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal.active').forEach(modal => {
                if (modal.id !== 'authModal') {
                    modal.classList.remove('active');
                    document.body.style.overflow = '';
                }
            });
        }
    });
}

// ============================================
// GOOGLE MAPS MODAL INTEGRATION
// ============================================
function initGoogleMapsModal() {
    const mapsLink = document.getElementById('googleMapsLink');
    const mapsModal = document.getElementById('googleMapsModal');
    const mapsFrame = document.getElementById('googleMapsFrame');
    const getDirectionsBtn = document.getElementById('getDirectionsBtn');
    const DEST_COORDS = '6.1415,6.7889';
    const DEST_ADDRESS = encodeURIComponent('65 Venn Road South, Odoakpu Onitsha, Anambra State, Nigeria');
    const MAP_URL = `https://maps.google.com/maps?q=Phanic%2BComputer%2BHub%2B(%2BEpiphanian)%2B65%2BVenn%2BRoad%2BSouth%2BOdoakpu%2BOnitsha%2BAnambra%2BState%2B&sll=${DEST_COORDS}`;

    if (mapsFrame && !mapsFrame.getAttribute('src')) {
        mapsFrame.setAttribute('src', MAP_URL);
    }

    if (mapsLink) {
        mapsLink.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (mapsModal) {
                mapsModal.classList.add('active');
                mapsModal.setAttribute('aria-hidden', 'false');
                document.body.style.overflow = 'hidden';
                // ensure iframe src is set (lazy-load)
                if (mapsFrame && !mapsFrame.getAttribute('src')) mapsFrame.setAttribute('src', MAP_URL);
            }
        });
    }

    if (getDirectionsBtn) {
        getDirectionsBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            getDirectionsBtn.disabled = true;
            const originalText = getDirectionsBtn.textContent;
            getDirectionsBtn.textContent = 'Locating...';

            function openDirections(origin) {
                let url = '';
                if (origin) {
                    url = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${DEST_COORDS}&travelmode=driving`;
                } else {
                    // fallback: open directions page with destination only
                    url = `https://www.google.com/maps/dir/?api=1&destination=${DEST_COORDS}`;
                }
                window.open(url, '_blank');
                getDirectionsBtn.textContent = originalText;
                getDirectionsBtn.disabled = false;
            }

            if (!('geolocation' in navigator)) {
                showToast('Geolocation not available in your browser.', 'error');
                openDirections(null);
                return;
            }

            navigator.geolocation.getCurrentPosition((pos) => {
                const origin = `${pos.coords.latitude},${pos.coords.longitude}`;
                showToast('Opening directions in Google Maps...', 'info');
                openDirections(origin);
            }, (err) => {
                showToast('Could not determine your location. Opening directions page.', 'info');
                openDirections(null);
            }, { enableHighAccuracy: true, timeout: 10000 });
        });
    }
}
    // ============================================
    // HERO VIDEO (16:9 Responsive Wrapper)
    // ============================================
function initHeroVideo() {
    const wrapper = document.getElementById('heroVideoWrapper');
    const unmuteBtn = document.getElementById('videoUnmuteBtn');
    const muteLabel = document.getElementById('videoMuteLabel');
    let isUnmuted = false;

    const videoId = 'qEo9_fnzyxg';
    let player = null;

    if (!wrapper) return;

    // Create a placeholder for the YouTube player - YT.Player will replace this node
    const placeholder = document.createElement('div');
    placeholder.id = 'heroVideoIframe';
    wrapper.appendChild(placeholder);

    function setupPlayer() {
        try {
            player = new YT.Player('heroVideoIframe', {
                videoId: videoId,
                playerVars: {
                    autoplay: 0,
                    mute: 1,
                    playsinline: 1,
                    rel: 0,
                    modestbranding: 1,
                    origin: location.origin
                },
                events: {
                    onReady: function (e) {
                        try { e.target.mute(); } catch (err) {}
                        wrapper.classList.add('video-loaded');
                    },
                    onStateChange: function (e) {
                        const S = YT?.PlayerState || {};
                        if (e.data === (S?.PLAYING ?? 1)) {
                            muteLabel && (muteLabel.textContent = 'Playing');
                            unmuteBtn && unmuteBtn.classList.add('unmuted');
                            isUnmuted = true;
                        } else if (e.data === (S?.PAUSED ?? 2)) {
                            muteLabel && (muteLabel.textContent = 'Paused');
                        } else if (e.data === (S?.ENDED ?? 0)) {
                            muteLabel && (muteLabel.textContent = 'Ended');
                        }
                    },
                    onError: function (e) { console.warn('YT Player error', e); }
                }
            });
        } catch (err) {
            console.warn('Failed to create YT.Player', err);
        }
    }

    function loadYouTubeAPIAndInit() {
        if (window.YT && window.YT.Player) {
            setupPlayer();
            return;
        }

        // Inject API script if not already added
        if (!document.getElementById('yt-iframe-api')) {
            const tag = document.createElement('script');
            tag.src = 'https://www.youtube.com/iframe_api';
            tag.id = 'yt-iframe-api';
            document.head.appendChild(tag);
        }

        // Provide global callback for API ready
        window.onYouTubeIframeAPIReady = function () {
            setupPlayer();
        };

        // Also try YT.ready if available
        if (window.YT && typeof window.YT.ready === 'function') {
            window.YT.ready(setupPlayer);
        }
    }

    // Lazy-load player when the hero comes into view
    const io = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                loadYouTubeAPIAndInit();
                obs.disconnect();
            }
        });
    }, { rootMargin: '200px' });

    io.observe(wrapper);

    // Wire unmute button to the player API with a postMessage fallback and toggle behavior
    if (unmuteBtn && muteLabel) {
        unmuteBtn.addEventListener('click', () => {
            // If player not initialized yet, ensure API is loaded and player created
            if (!player) {
                try { loadYouTubeAPIAndInit(); } catch (err) { console.warn('Failed to init player on click', err); }
            }
            if (player && typeof player.unMute === 'function') {
                try {
                    if (!isUnmuted) {
                        player.unMute();
                        if (typeof player.playVideo === 'function') player.playVideo();
                        muteLabel.textContent = 'Playing';
                        unmuteBtn.classList.add('unmuted');
                        isUnmuted = true;
                    } else {
                        player.mute();
                        if (typeof player.pauseVideo === 'function') player.pauseVideo();
                        muteLabel.textContent = 'Muted';
                        unmuteBtn.classList.remove('unmuted');
                        isUnmuted = false;
                    }
                    return;
                } catch (err) {
                    console.warn('Player control failed, falling back to postMessage', err);
                }
            }

            // Fallback: find iframe inside placeholder and postMessage commands
            const iframeEl = placeholder.querySelector('iframe') || document.getElementById('heroVideoIframe');
            if (iframeEl && iframeEl.contentWindow) {
                try {
                    if (!isUnmuted) {
                        iframeEl.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'unMute', args: [] }), '*');
                        iframeEl.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'playVideo', args: [] }), '*');
                        muteLabel.textContent = 'Playing';
                        unmuteBtn.classList.add('unmuted');
                        isUnmuted = true;
                    } else {
                        iframeEl.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'mute', args: [] }), '*');
                        iframeEl.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), '*');
                        muteLabel.textContent = 'Muted';
                        unmuteBtn.classList.remove('unmuted');
                        isUnmuted = false;
                    }
                } catch (err) {
                    console.warn('postMessage fallback failed', err);
                }
            }
        });
    }
}

    // ============================================
    // STATS COUNTER
    // ============================================
    function initStatsCounter() {
        const statNumbers = document.querySelectorAll('.stat-number[data-target]');
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const el = entry.target;
                    const target = parseInt(el.dataset.target);
                    animateCounter(el, target);
                    observer.unobserve(el);
                }
            });
        }, { threshold: 0.5 });

        statNumbers.forEach(el => observer.observe(el));
    }

    function animateCounter(el, target) {
        let current = 0;
        const increment = target / 50;
        const interval = setInterval(() => {
            current += increment;
            if (current >= target) {
                current = target;
                clearInterval(interval);
            }
            el.textContent = Math.floor(current).toLocaleString() + '+';
        }, 30);
    }

    // ============================================
    // AOS (Animate On Scroll)
    // ============================================
    function initAOS() {
        const aosElements = document.querySelectorAll('[data-aos]');
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('aos-animate');
                }
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

        aosElements.forEach(el => observer.observe(el));
    }

    // ============================================
    // CLICK OUTSIDE HANDLERS
    // ============================================
    function initClickOutside() {
        document.addEventListener('click', (e) => {
            const userMenu = document.getElementById('userMenuDropdown');
            const authBtn = document.getElementById('authNavBtn');

            if (userMenu && !userMenu.contains(e.target) && !authBtn?.contains(e.target)) {
                userMenu.classList.remove('active');
            }
        });
    }

    // ============================================
    // HERO TITLE SLIDESHOW
    // ============================================
    function initHeroSlideshow() {
        const title = document.getElementById('heroTitle');
        if (!title) return;

        const slides = [
            { line1: 'Build Strong', line2: 'Character' },
            { line1: 'Master Digital', line2: 'Skills' },
            { line1: 'Transform Your', line2: 'Future' }
        ];

        let currentSlide = 0;
        const dots = document.querySelectorAll('.hero-dots .dot');

        function updateSlide() {
            const slide = slides[currentSlide];
            title.innerHTML = `
                <span class="title-line">${slide.line1}</span>
                <span class="title-line accent">${slide.line2}</span>
            `;
            dots.forEach((dot, i) => dot.classList.toggle('active', i === currentSlide));
        }

        dots.forEach((dot, i) => {
            dot.addEventListener('click', () => {
                currentSlide = i;
                updateSlide();
            });
        });

        setInterval(() => {
            currentSlide = (currentSlide + 1) % slides.length;
            updateSlide();
        }, 5000);
    }

    // ============================================
    // USER MENU LINKS
    // ============================================
    function initUserMenuLinks() {
        document.getElementById('myCoursesLink')?.addEventListener('click', (e) => {
            e.preventDefault();
            showToast('My Courses page coming soon!', 'info');
            document.getElementById('userMenuDropdown')?.classList.remove('active');
        });

        document.getElementById('profileLink')?.addEventListener('click', (e) => {
            e.preventDefault();
            showToast('Profile page coming soon!', 'info');
            document.getElementById('userMenuDropdown')?.classList.remove('active');
        });
    }

    // ============================================
    // FLOATING NAV (TOP / BOTTOM) BUTTONS
    // ============================================
    function initNavButtons() {
        const topBtn = document.getElementById('scrollToTopBtn');
        const nextBtn = document.getElementById('scrollToNextBtn');
        if (!topBtn || !nextBtn) return;

        const SHOW_THRESHOLD = 200;

        function getNextSection() {
            const sections = Array.from(document.querySelectorAll('section[id]'));
            const currentPosition = window.scrollY + window.innerHeight * 0.5;
            return sections.find((section) => section.offsetTop > currentPosition) || sections[sections.length - 1] || null;
        }

        function updateVisibility() {
            const scrolled = window.scrollY || document.documentElement.scrollTop;
            if (scrolled > SHOW_THRESHOLD) {
                topBtn.classList.add('show');
                nextBtn.classList.add('show');
            } else {
                topBtn.classList.remove('show');
                nextBtn.classList.remove('show');
            }
        }

        // Smooth scroll handlers
        topBtn.addEventListener('click', (e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
            topBtn.blur();
        });

        nextBtn.addEventListener('click', (e) => {
            e.preventDefault();
            const nextSection = getNextSection();
            if (nextSection && nextSection.offsetTop > window.scrollY + 10) {
                nextSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
            } else {
                window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
            }
            nextBtn.blur();
        });

        // Update on scroll/resize
        window.addEventListener('scroll', updateVisibility, { passive: true });
        window.addEventListener('resize', updateVisibility);

        // initial state
        updateVisibility();
    }

    // ============================================
    // DOCUMENT READY - INITIALIZE EVERYTHING
    // ============================================
    function init() {
        initLoadingScreen();
        initTheme();
        initNavbar();
        initHeroVideo();
        initAuthModal();
        initPasswordToggles();
        initAuthForms();
        initGoogleAuth();
        initCart();
        initCheckout();
        initCourseModals();
        initReviewsCarousel();
        initOtherModals();
        initGoogleMapsModal();
        initStatsCounter();
        initAOS();
        initNavButtons();
        initClickOutside();
        initHeroSlideshow();
        initUserMenuLinks();
        initReviewExpand();  

        // Restore auth state
        updateAuthUI();
    }

    // Run on DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

// ============================================
// REVIEW EXPAND / COLLAPSE
// ============================================
function initReviewExpand() {
    const MAX_LENGTH = 180;

    document.querySelectorAll('.review-carousel-text').forEach(p => {
        const fullText = p.textContent.trim();

        if (fullText.length <= MAX_LENGTH) return;

        const shortened = fullText.slice(0, MAX_LENGTH).trimEnd() + '…';

        p.textContent = '';
        p.textContent = shortened;
        p.style.cursor = 'pointer';
        p.setAttribute('aria-expanded', 'false');
        p.classList.add('expandable-review');

        p.addEventListener('click', (e) => {
            e.stopPropagation();
            const isExpanded = p.getAttribute('aria-expanded') === 'true';

            if (isExpanded) {
                p.textContent = shortened;
                p.classList.remove('expanded');
                p.setAttribute('aria-expanded', 'false');
            } else {
                p.textContent = fullText;
                p.classList.add('expanded');
                p.setAttribute('aria-expanded', 'true');
            }
        });
    });
}

/* ============================================
   REMOTE VERIFY MODAL SNIPPET
   Copy this to phanicglobal.com to show confirmation when scanning the QR code.
============================================ */
function attachVerifyModalSnippet() {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(location.search);
  if (params.get('verify') !== 'student') return;

  const studentName = decodeURIComponent(params.get('name') || 'Unknown Student');
  const studentId = decodeURIComponent(params.get('sid') || 'Unknown ID');

  const overlay = document.createElement('div');
  overlay.id = 'verifyOverlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.75);backdrop-filter:blur(5px);z-index:9998;';

  const modal = document.createElement('div');
  modal.id = 'verifyModal';
  modal.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:#fff;border-radius:24px;padding:2.5rem;width:90%;max-width:420px;z-index:9999;box-shadow:0 25px 50px rgba(0,0,0,0.3);text-align:center;font-family:Satoshi,Inter,sans-serif;';
  modal.innerHTML = `
    <div style="width:64px;height:64px;background:#d1fae5;border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0 auto 1rem;color:#059669;">
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
    </div>
    <h3 style="font-size:1.3rem;font-weight:800;margin-bottom:0.85rem;color:#111827;">Student Verified</h3>
    <p style="font-size:1rem;line-height:1.75;color:#374151;margin-bottom:1.75rem;">
      <strong style="color:#111827;">${studentName}</strong><br />
      ID <strong style="color:#b91c3c;">${studentId}</strong><br />
      is a bonafide student of <strong>Phanic Computer Hub</strong>.
    </p>
    <button id="closeVerify" style="padding:0.9rem 1.75rem;background:linear-gradient(135deg,#9e1b32,#b91c3c);color:#fff;border:none;border-radius:14px;font-weight:700;font-size:0.95rem;cursor:pointer;">Close</button>
  `;

  document.body.appendChild(overlay);
  document.body.appendChild(modal);
  document.getElementById('closeVerify').onclick = () => {
    overlay.remove();
    modal.remove();
    window.history.replaceState({}, '', location.pathname);
  };
}

document.addEventListener('DOMContentLoaded', attachVerifyModalSnippet);

function generateQR() {
  els.qrBox.innerHTML = '';
  const url = buildVerifyUrl();
  currentQR = new QRCode(els.qrBox, {
    text: url,
    width: 120,
    height: 120,
    colorDark: '#000000',
    colorLight: '#ffffff',
    correctLevel: QRCode.CorrectLevel.H,
  });
}
