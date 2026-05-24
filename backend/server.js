const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const https = require('https');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '1032022260073-1vbo2g6lgqpe3qtmj6n9f1ekr9pqv0fe.apps.googleusercontent.com';

// Middleware
app.use(cors());
app.use(express.json());

// MySQL Connection Pool
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'phanichub',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production';

async function verifyGoogleToken(idToken) {
    const tokenInfoUrl = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`;

    return new Promise((resolve, reject) => {
        https.get(tokenInfoUrl, (res) => {
            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });
            res.on('end', () => {
                if (res.statusCode !== 200) {
                    return reject(new Error(`Google token verification failed with status ${res.statusCode}`));
                }

                try {
                    const payload = JSON.parse(data);
                    resolve(payload);
                } catch (error) {
                    reject(error);
                }
            });
        }).on('error', (error) => {
            reject(error);
        });
    });
}

// Middleware to verify JWT token
const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: 'Access denied. No token provided.' });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(403).json({ message: 'Invalid or expired token.' });
    }
};

// ============================================
// DATABASE SETUP ROUTE
// ============================================
app.get('/api/setup', async (req, res) => {
    try {
        const connection = await pool.getConnection();

        // Users table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                first_name VARCHAR(100) NOT NULL,
                last_name VARCHAR(100) NOT NULL,
                email VARCHAR(255) UNIQUE NOT NULL,
                password_hash VARCHAR(255),
                google_id VARCHAR(255) UNIQUE,
                phone VARCHAR(20),
                auth_method ENUM('local', 'google') DEFAULT 'local',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                last_login TIMESTAMP NULL,
                is_active BOOLEAN DEFAULT TRUE
            )
        `);

        // Cart items table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS cart_items (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                course_key VARCHAR(100) NOT NULL,
                course_name VARCHAR(255) NOT NULL,
                price_type ENUM('physical', 'online') NOT NULL,
                price_amount DECIMAL(10,2) NOT NULL,
                quantity INT DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                UNIQUE KEY unique_cart_item (user_id, course_key, price_type)
            )
        `);

        // Course orders table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS orders (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                total_amount DECIMAL(10,2) NOT NULL,
                status ENUM('pending', 'paid', 'cancelled') DEFAULT 'pending',
                payment_method VARCHAR(50),
                payment_reference VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // Order items table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS order_items (
                id INT AUTO_INCREMENT PRIMARY KEY,
                order_id INT NOT NULL,
                course_key VARCHAR(100) NOT NULL,
                course_name VARCHAR(255) NOT NULL,
                price_type ENUM('physical', 'online') NOT NULL,
                price_amount DECIMAL(10,2) NOT NULL,
                quantity INT DEFAULT 1,
                FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
            )
        `);

        connection.release();

        res.json({
            success: true,
            message: 'Database tables created successfully',
            tables: ['users', 'cart_items', 'orders', 'order_items']
        });
    } catch (error) {
        console.error('Setup error:', error);
        res.status(500).json({ success: false, message: 'Database setup failed', error: error.message });
    }
});

// ============================================
// AUTH ROUTES
// ============================================

// Register
app.post('/api/auth/register', async (req, res) => {
    try {
        const { firstName, lastName, email, password, phone } = req.body;

        // Validation
        if (!firstName || !lastName || !email || !password) {
            return res.status(400).json({ message: 'All fields are required.' });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ message: 'Invalid email format.' });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters.' });
        }

        const connection = await pool.getConnection();

        // Check if email exists
        const [existingUsers] = await connection.query(
            'SELECT id FROM users WHERE email = ?',
            [email]
        );

        if (existingUsers.length > 0) {
            connection.release();
            return res.status(409).json({ message: 'Email already registered.' });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        // Insert user
        const [result] = await connection.query(
            'INSERT INTO users (first_name, last_name, email, password_hash, phone, auth_method) VALUES (?, ?, ?, ?, ?, ?)',
            [firstName, lastName, email, passwordHash, phone || null, 'local']
        );

        connection.release();

        // Generate JWT
        const token = jwt.sign(
            { userId: result.insertId, email, firstName },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.status(201).json({
            success: true,
            message: 'Registration successful.',
            token,
            user: {
                id: result.insertId,
                firstName,
                lastName,
                email,
                phone: phone || null
            }
        });
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ message: 'Server error during registration.' });
    }
});

// Login
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required.' });
        }

        const connection = await pool.getConnection();

        // Find user
        const [users] = await connection.query(
            'SELECT id, first_name, last_name, email, password_hash, phone, auth_method, is_active FROM users WHERE email = ?',
            [email]
        );

        if (users.length === 0) {
            connection.release();
            return res.status(401).json({ message: 'Invalid email or password.' });
        }

        const user = users[0];

        if (!user.is_active) {
            connection.release();
            return res.status(403).json({ message: 'Account is deactivated.' });
        }

        // Check password (only for local auth)
        if (user.auth_method === 'local') {
            const isValidPassword = await bcrypt.compare(password, user.password_hash);
            if (!isValidPassword) {
                connection.release();
                return res.status(401).json({ message: 'Invalid email or password.' });
            }
        }

        // Update last login
        await connection.query(
            'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?',
            [user.id]
        );

        connection.release();

        // Generate JWT
        const token = jwt.sign(
            { userId: user.id, email: user.email, firstName: user.first_name },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({
            success: true,
            message: 'Login successful.',
            token,
            user: {
                id: user.id,
                firstName: user.first_name,
                lastName: user.last_name,
                email: user.email,
                phone: user.phone
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Server error during login.' });
    }
});

// Google Auth
app.post('/api/auth/google', async (req, res) => {
    try {
        const { credential } = req.body;

        if (!credential) {
            return res.status(400).json({ message: 'Google credential token is required.' });
        }

        const payload = await verifyGoogleToken(credential);
        const audMatches = payload && (payload.aud === GOOGLE_CLIENT_ID || (Array.isArray(payload.aud) && payload.aud.includes(GOOGLE_CLIENT_ID)));
        const emailVerified = payload && (payload.email_verified === 'true' || payload.email_verified === true || payload.email_verified === '1' || payload.email_verified === 1);

        if (!audMatches) {
            return res.status(400).json({ message: 'Invalid Google credential.' });
        }

        if (!emailVerified) {
            return res.status(400).json({ message: 'Google email is not verified.' });
        }

        const googleId = payload.sub;
        const email = payload.email;
        const firstName = payload.given_name || payload.name?.split(' ')[0] || '';
        const lastName = payload.family_name || payload.name?.split(' ').slice(1).join(' ') || '';
        const picture = payload.picture || null;

        const connection = await pool.getConnection();

        // Check if user exists by google_id
        let [users] = await connection.query(
            'SELECT id, first_name, last_name, email, phone, is_active FROM users WHERE google_id = ?',
            [googleId]
        );

        let user;
        let isNewUser = false;

        if (users.length > 0) {
            user = users[0];
            // Update last login
            await connection.query(
                'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?',
                [user.id]
            );
        } else {
            // Check if email exists for local user
            const [localUsers] = await connection.query(
                'SELECT id FROM users WHERE email = ?',
                [email]
            );

            if (localUsers.length > 0) {
                // Link Google to existing account
                await connection.query(
                    'UPDATE users SET google_id = ?, auth_method = ? WHERE id = ?',
                    [googleId, 'google', localUsers[0].id]
                );
                user = { id: localUsers[0].id, first_name: firstName, last_name: lastName, email, phone: null };
            } else {
                // Create new Google user
                const [result] = await connection.query(
                    'INSERT INTO users (first_name, last_name, email, google_id, auth_method) VALUES (?, ?, ?, ?, ?)',
                    [firstName, lastName, email, googleId, 'google']
                );
                user = { id: result.insertId, first_name: firstName, last_name: lastName, email, phone: null };
                isNewUser = true;
            }
        }

        connection.release();

        const token = jwt.sign(
            { userId: user.id, email: user.email, firstName: user.first_name },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.status(isNewUser ? 201 : 200).json({
            success: true,
            message: isNewUser ? 'Account created with Google.' : 'Google login successful.',
            token,
            user: {
                id: user.id,
                firstName: user.first_name,
                lastName: user.last_name,
                email: user.email,
                phone: user.phone
            }
        });
    } catch (error) {
        console.error('Google auth error:', error);
        const message = error.message?.includes('Google token verification failed') ? 'Invalid Google credential.' : 'Server error during Google authentication.';
        res.status(500).json({ message });
    }
});

// Get Profile
app.get('/api/auth/profile', authenticateToken, async (req, res) => {
    try {
        const connection = await pool.getConnection();
        const [users] = await connection.query(
            'SELECT id, first_name, last_name, email, phone, auth_method, created_at, last_login FROM users WHERE id = ?',
            [req.user.userId]
        );
        connection.release();

        if (users.length === 0) {
            return res.status(404).json({ message: 'User not found.' });
        }

        const user = users[0];
        res.json({
            success: true,
            user: {
                id: user.id,
                firstName: user.first_name,
                lastName: user.last_name,
                email: user.email,
                phone: user.phone,
                authMethod: user.auth_method,
                createdAt: user.created_at,
                lastLogin: user.last_login
            }
        });
    } catch (error) {
        console.error('Profile error:', error);
        res.status(500).json({ message: 'Server error fetching profile.' });
    }
});

// Update Profile
app.put('/api/auth/profile', authenticateToken, async (req, res) => {
    try {
        const { firstName, lastName, phone } = req.body;
        const connection = await pool.getConnection();

        await connection.query(
            'UPDATE users SET first_name = ?, last_name = ?, phone = ? WHERE id = ?',
            [firstName, lastName, phone, req.user.userId]
        );

        connection.release();
        res.json({ success: true, message: 'Profile updated successfully.' });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ message: 'Server error updating profile.' });
    }
});

// ============================================
// CART ROUTES
// ============================================

// Get cart
app.get('/api/cart', authenticateToken, async (req, res) => {
    try {
        const connection = await pool.getConnection();
        const [items] = await connection.query(
            'SELECT id, course_key, course_name, price_type, price_amount, quantity FROM cart_items WHERE user_id = ? ORDER BY created_at DESC',
            [req.user.userId]
        );
        connection.release();

        const total = items.reduce((sum, item) => sum + (item.price_amount * item.quantity), 0);

        res.json({ success: true, items, total: total.toFixed(2), count: items.length });
    } catch (error) {
        console.error('Get cart error:', error);
        res.status(500).json({ message: 'Server error fetching cart.' });
    }
});

// Add to cart
app.post('/api/cart', authenticateToken, async (req, res) => {
    try {
        const { courseKey, courseName, priceType, priceAmount } = req.body;

        if (!courseKey || !courseName || !priceType || !priceAmount) {
            return res.status(400).json({ message: 'All cart fields are required.' });
        }

        const connection = await pool.getConnection();

        // Check if item already exists
        const [existing] = await connection.query(
            'SELECT id, quantity FROM cart_items WHERE user_id = ? AND course_key = ? AND price_type = ?',
            [req.user.userId, courseKey, priceType]
        );

        if (existing.length > 0) {
            // Increment quantity
            await connection.query(
                'UPDATE cart_items SET quantity = quantity + 1 WHERE id = ?',
                [existing[0].id]
            );
        } else {
            // Insert new item
            await connection.query(
                'INSERT INTO cart_items (user_id, course_key, course_name, price_type, price_amount) VALUES (?, ?, ?, ?, ?)',
                [req.user.userId, courseKey, courseName, priceType, priceAmount]
            );
        }

        connection.release();
        res.json({ success: true, message: 'Item added to cart.' });
    } catch (error) {
        console.error('Add to cart error:', error);
        res.status(500).json({ message: 'Server error adding to cart.' });
    }
});

// Update cart quantity
app.put('/api/cart/:id', authenticateToken, async (req, res) => {
    try {
        const { quantity } = req.body;
        const connection = await pool.getConnection();

        if (quantity <= 0) {
            await connection.query('DELETE FROM cart_items WHERE id = ? AND user_id = ?', [req.params.id, req.user.userId]);
        } else {
            await connection.query(
                'UPDATE cart_items SET quantity = ? WHERE id = ? AND user_id = ?',
                [quantity, req.params.id, req.user.userId]
            );
        }

        connection.release();
        res.json({ success: true, message: 'Cart updated.' });
    } catch (error) {
        console.error('Update cart error:', error);
        res.status(500).json({ message: 'Server error updating cart.' });
    }
});

// Remove from cart
app.delete('/api/cart/:id', authenticateToken, async (req, res) => {
    try {
        const connection = await pool.getConnection();
        await connection.query('DELETE FROM cart_items WHERE id = ? AND user_id = ?', [req.params.id, req.user.userId]);
        connection.release();
        res.json({ success: true, message: 'Item removed from cart.' });
    } catch (error) {
        console.error('Remove cart error:', error);
        res.status(500).json({ message: 'Server error removing item.' });
    }
});

// Clear cart
app.delete('/api/cart', authenticateToken, async (req, res) => {
    try {
        const connection = await pool.getConnection();
        await connection.query('DELETE FROM cart_items WHERE user_id = ?', [req.user.userId]);
        connection.release();
        res.json({ success: true, message: 'Cart cleared.' });
    } catch (error) {
        console.error('Clear cart error:', error);
        res.status(500).json({ message: 'Server error clearing cart.' });
    }
});

// ============================================
// ORDER ROUTES
// ============================================

// Create order
app.post('/api/orders', authenticateToken, async (req, res) => {
    try {
        const { paymentMethod, paymentReference, items } = req.body;

        const connection = await pool.getConnection();
        await connection.beginTransaction();

        try {
            const totalAmount = items.reduce((sum, item) => sum + (item.priceAmount * item.quantity), 0);

            // Create order
            const [orderResult] = await connection.query(
                'INSERT INTO orders (user_id, total_amount, status, payment_method, payment_reference) VALUES (?, ?, ?, ?, ?)',
                [req.user.userId, totalAmount, 'pending', paymentMethod, paymentReference]
            );

            const orderId = orderResult.insertId;

            // Insert order items
            for (const item of items) {
                await connection.query(
                    'INSERT INTO order_items (order_id, course_key, course_name, price_type, price_amount, quantity) VALUES (?, ?, ?, ?, ?, ?)',
                    [orderId, item.courseKey, item.courseName, item.priceType, item.priceAmount, item.quantity]
                );
            }

            await connection.commit();
            connection.release();

            res.status(201).json({
                success: true,
                message: 'Order created successfully.',
                orderId,
                totalAmount: totalAmount.toFixed(2)
            });
        } catch (err) {
            await connection.rollback();
            throw err;
        }
    } catch (error) {
        console.error('Create order error:', error);
        res.status(500).json({ message: 'Server error creating order.' });
    }
});

// Get user orders
app.get('/api/orders', authenticateToken, async (req, res) => {
    try {
        const connection = await pool.getConnection();
        const [orders] = await connection.query(
            `SELECT o.id, o.total_amount, o.status, o.payment_method, o.created_at,
                    oi.course_name, oi.price_type, oi.price_amount, oi.quantity
             FROM orders o
             LEFT JOIN order_items oi ON o.id = oi.order_id
             WHERE o.user_id = ?
             ORDER BY o.created_at DESC`,
            [req.user.userId]
        );
        connection.release();
        res.json({ success: true, orders });
    } catch (error) {
        console.error('Get orders error:', error);
        res.status(500).json({ message: 'Server error fetching orders.' });
    }
});

// ============================================
// ADMIN / UTILITY ROUTES
// ============================================

// Get all users (admin only - simplified)
app.get('/api/users', authenticateToken, async (req, res) => {
    try {
        const connection = await pool.getConnection();
        const [users] = await connection.query(
            'SELECT id, first_name, last_name, email, phone, auth_method, created_at, last_login, is_active FROM users ORDER BY created_at DESC'
        );
        connection.release();
        res.json({ success: true, users, count: users.length });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ message: 'Server error fetching users.' });
    }
});

// Health check
app.get('/api/health', async (req, res) => {
    try {
        const connection = await pool.getConnection();
        await connection.query('SELECT 1');
        connection.release();
        res.json({ status: 'OK', database: 'Connected', timestamp: new Date().toISOString() });
    } catch (error) {
        res.status(500).json({ status: 'Error', database: 'Disconnected', error: error.message });
    }
});

// ============================================
// START SERVER
// ============================================
app.listen(PORT, () => {
    console.log(`============================================`);
    console.log(`  Phanic Computer Hub API Server`);
    console.log(`  Running on http://localhost:${PORT}`);
    console.log(`============================================`);
    console.log(`  Available endpoints:`);
    console.log(`  GET  /api/health     - Health check`);
    console.log(`  GET  /api/setup      - Create database tables`);
    console.log(`  POST /api/auth/register  - Register new user`);
    console.log(`  POST /api/auth/login     - Login user`);
    console.log(`  POST /api/auth/google    - Google OAuth`);
    console.log(`  GET  /api/auth/profile   - Get user profile`);
    console.log(`  PUT  /api/auth/profile   - Update profile`);
    console.log(`  GET  /api/cart       - Get cart items`);
    console.log(`  POST /api/cart       - Add to cart`);
    console.log(`  PUT  /api/cart/:id   - Update quantity`);
    console.log(`  DELETE /api/cart/:id - Remove item`);
    console.log(`  POST /api/orders     - Create order`);
    console.log(`  GET  /api/orders     - Get orders`);
    console.log(`  GET  /api/users      - List all users`);
    console.log(`============================================`);
});
