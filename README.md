# Phanic Computer Hub - Enhanced Website

A comprehensive, modern digital skills training platform built with pure HTML, CSS, JavaScript (no frontend frameworks), and a Node.js/Express backend connected to MySQL. Features include user authentication (with Google OAuth), shopping cart functionality, payment processing, and a polished responsive UI.

## Table of Contents

- [Features](#features)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [MySQL Database Setup](#mysql-database-setup)
- [Environment Variables](#environment-variables)
- [Running the Application](#running-the-application)
- [API Endpoints](#api-endpoints)
- [Accessing User Data in MySQL](#accessing-user-data-in-mysql)
- [Google OAuth Configuration](#google-oauth-configuration)
- [Cart & Payment Flow](#cart--payment-flow)
- [UI/UX Improvements](#uiux-improvements)
- [Troubleshooting](#troubleshooting)

---

## Features

### Frontend
- **Loading Screen**: Animated progress indicator before the site loads
- **Responsive Design**: Fully mobile-first responsive layout
- **Dark/Light Mode**: Toggle between themes with persistence
- **Auth Modal**: Login/Signup popup appears 10 seconds after page load
- **Google OAuth**: One-click sign-in with Google accounts
- **Shopping Cart**: Add multiple courses, quantity management, price calculation
- **Checkout Flow**: 3-step process (Review → Payment → Confirmation)
- **Toast Notifications**: Non-blocking user feedback
- **Smooth Animations**: AOS scroll animations, hover effects, transitions
- **Course Detail Modals**: Video previews with physical/online pricing
- **Review Carousel**: Touch-friendly testimonial slider

### Backend
- **MySQL Database**: Robust relational database for users, carts, and orders
- **JWT Authentication**: Secure token-based auth with 7-day expiry
- **Password Hashing**: bcryptjs with salt rounds
- **Cart API**: RESTful endpoints for cart CRUD operations
- **Order Management**: Save and retrieve user orders
- **Google Auth Integration**: Server-side token verification
- **Health Check**: Database connectivity monitoring

---

## Project Structure

```
phanichub/
├── backend/
│   ├── .env                 # Environment variables (not in git)
│   ├── package.json         # Node.js dependencies
│   └── server.js            # Express server & API routes
├── frontend/
│   ├── index.html           # Main HTML page
│   ├── styles.css           # All styles (responsive, dark mode)
│   ├── script.js            # All JavaScript functionality
│   ├── assets/
│   │   └── images/          # Logo and images
│   └── pdf/
│       └── brochure.pdf     # Course brochure
└── README.md                # This file
```

---

## Prerequisites

Before starting, ensure you have:

1. **Node.js** (v18 or higher) - [Download here](https://nodejs.org/)
2. **MySQL** (v8.0 or higher) - [Download here](https://dev.mysql.com/downloads/mysql/)
3. **A Google Cloud project** (for OAuth) - [Google Cloud Console](https://console.cloud.google.com/)

Verify installations:
```bash
node --version    # Should show v18.x.x or higher
npm --version     # Should show 9.x.x or higher
mysql --version   # Should show 8.0.x
```

---

## Installation

### Step 1: Clone/Navigate to Project

```bash
cd phanichub
```

### Step 2: Install Backend Dependencies

```bash
cd backend
npm install
```

This installs:
- `express` - Web framework
- `mysql2` - MySQL driver with Promise support
- `bcryptjs` - Password hashing
- `jsonwebtoken` - JWT token handling
- `cors` - Cross-origin resource sharing
- `dotenv` - Environment variable management



### Step 3: Configure MySQL

1. Start MySQL service:
   ```bash
   # Windows
   net start MySQL80

   # macOS (Homebrew)
   brew services start mysql

   # Linux
   sudo systemctl start mysql
   ```

2. Log into MySQL as root:
   ```bash
   mysql -u root -p
   ```
   Enter your MySQL root password when prompted.

3. Create the database:
   ```sql
   CREATE DATABASE phanichub;
   ```

4. Exit MySQL:
   ```sql
   exit
   ```

### Step 4: Set Up Environment Variables

Create `.env` in the `backend` folder (if not already present):

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=phanichub
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
PORT=3000
```

**Important:** Replace `your_mysql_password` with your actual MySQL root password.

### Step 5: Initialize Database Tables

1. Start the backend server:
   ```bash
   cd backend
   npm start
   ```

2. In a browser or via curl, hit the setup endpoint:
   ```
   http://localhost:3000/api/setup
   ```

   Or in terminal:
   ```bash
   curl http://localhost:3000/api/setup
   ```

   This creates four tables:
   - `users` - User accounts (local + Google)
   - `cart_items` - Shopping cart entries
   - `orders` - Purchase orders
   - `order_items` - Individual line items per order

---

## MySQL Database Setup

### Accessing MySQL

You can access your MySQL database using any of these methods:

#### Method 1: Command Line (mysql client)

```bash
mysql -u root -p
```
Then:
```sql
USE phanichub;
SHOW TABLES;
DESCRIBE users;
SELECT * FROM users;
```

#### Method 2: MySQL Workbench (GUI)

1. Download [MySQL Workbench](https://dev.mysql.com/downloads/workbench/)
2. Create a new connection:
   - Connection Name: `PhanicHub`
   - Hostname: `localhost`
   - Port: `3306`
   - Username: `root`
   - Password: `[your password]`
3. Click "Test Connection" then "OK"
4. Open the connection and run queries in the query editor

#### Method 3: phpMyAdmin (Web-based)

If you have XAMPP/WAMP/MAMP:
1. Start Apache and MySQL
2. Visit `http://localhost/phpmyadmin`
3. Select `phanichub` database
4. Browse tables and run queries

#### Method 4: VS Code Extension

Install "MySQL" or "Database Client" extension in VS Code:
1. Press `Ctrl+Shift+X` (or `Cmd+Shift+X` on Mac)
2. Search "MySQL"
3. Install an extension like "MySQL" by Jun Han or "Database Client"
4. Add connection with host=`localhost`, user=`root`, password=`[your password]`

### Common SQL Queries for User Data

```sql
-- View all registered users
SELECT id, first_name, last_name, email, phone, auth_method, created_at, last_login, is_active
FROM users
ORDER BY created_at DESC;

-- Search user by email
SELECT * FROM users WHERE email = 'user@example.com';

-- Count total users
SELECT COUNT(*) as total_users FROM users;

-- Count users by auth method
SELECT auth_method, COUNT(*) as count FROM users GROUP BY auth_method;

-- View users who logged in today
SELECT * FROM users WHERE DATE(last_login) = CURDATE();

-- View inactive users
SELECT * FROM users WHERE is_active = FALSE;
```

### Common SQL Queries for Cart & Orders

```sql
-- View all cart items with user info
SELECT c.id, u.first_name, u.last_name, u.email, c.course_name, c.price_type, c.price_amount, c.quantity
FROM cart_items c
JOIN users u ON c.user_id = u.id
ORDER BY c.created_at DESC;

-- View all orders
SELECT o.id, u.email, o.total_amount, o.status, o.payment_method, o.created_at
FROM orders o
JOIN users u ON o.user_id = u.id
ORDER BY o.created_at DESC;

-- View order details
SELECT oi.*, o.user_id, o.status
FROM order_items oi
JOIN orders o ON oi.order_id = o.id
WHERE o.id = 1;
```

---

## Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `DB_HOST` | MySQL server host | `localhost` |
| `DB_USER` | MySQL username | `root` |
| `DB_PASSWORD` | MySQL password | `mysecretpassword` |
| `DB_NAME` | Database name | `phanichub` |
| `JWT_SECRET` | Secret key for JWT tokens | `random-long-string-here` |
| `PORT` | Server port | `3000` |

---

## Running the Application

### Terminal 1 - Backend Server

```bash
cd phanichub/backend
npm start
```

You should see:
```
============================================
  Phanic Computer Hub API Server
  Running on http://localhost:3000
============================================
```

### Terminal 2 - Frontend (Static File Server)

For development, serve the frontend files:

```bash
cd phanichub/frontend

# Using Python (Python 3)
python -m http.server 8080

# Using Node.js (if installed)
npx serve .

# Using PHP
php -S localhost:8080
```

Then open: `http://localhost:8080`

**Note:** The frontend expects the backend at `http://localhost:3000`. If you change the backend port, update `API_BASE_URL` in `script.js`.

---

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create new account |
| POST | `/api/auth/login` | Login with email/password |
| POST | `/api/auth/google` | Login with Google |
| GET | `/api/auth/profile` | Get user profile (requires token) |
| PUT | `/api/auth/profile` | Update profile (requires token) |

### Cart
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/cart` | Get user's cart |
| POST | `/api/cart` | Add item to cart |
| PUT | `/api/cart/:id` | Update quantity |
| DELETE | `/api/cart/:id` | Remove item |
| DELETE | `/api/cart` | Clear cart |

### Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/orders` | Create new order |
| GET | `/api/orders` | Get user's orders |

### Admin/Utility
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Server health check |
| GET | `/api/setup` | Create database tables |
| GET | `/api/users` | List all users |

---

## Google OAuth Configuration

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Navigate to **APIs & Services > Credentials**
4. Click **Create Credentials > OAuth client ID**
5. Configure consent screen (External for testing)
6. Add authorized JavaScript origins:
   - `http://localhost:8080`
   - `http://localhost:3000`
7. Copy the Client ID
8. Replace `GOOGLE_CLIENT_ID` in `script.js` with your actual Client ID

---

## Cart & Payment Flow

1. **Browse Courses**: User views course cards with physical and online pricing
2. **Add to Cart**: Click "Add to Cart" on any course card
3. **View Cart**: Click cart icon in navbar
4. **Adjust Quantities**: Use +/- buttons in cart sidebar
5. **Checkout**: Click "Proceed to Checkout"
6. **Review Order**: Step 1 shows order summary with auto-calculated discount:
   - 2 courses: 10% off
   - 3+ courses: 15% off
7. **Payment**: Step 2 shows bank details (UBA Account: 1027754169)
8. **Confirmation**: Step 3 shows success message
9. **Send Receipt**: User sends WhatsApp message with payment proof

---

## UI/UX Improvements

### Mobile Fixes
- **Hero Gap**: Eliminated excessive spacing between hero video and next section
- **Social Icons**: Resized from 44px to 38px with smaller SVGs for mobile
- **WhatsApp FAB**: Added WhatsApp logo SVG with tooltip and pulse animation

### New Features
- **Loading Screen**: Multi-ring spinner with progress bar and percentage
- **Auth Modal**: Tab-based login/signup with form validation
- **Cart Sidebar**: Slide-out panel with quantity controls and pricing
- **Checkout Modal**: 3-step wizard with progress indicator
- **User Menu**: Dropdown for logged-in users (avatar, profile, logout)
- **Toast Notifications**: Animated feedback messages

### Design Enhancements
- **Glassmorphism**: Floating cards with backdrop blur
- **Gradient Accents**: Maroon gradient backgrounds and text
- **Micro-interactions**: Hover lifts, scale effects, color transitions
- **Typography**: Inter font with improved hierarchy
- **Spacing**: Consistent 8px grid system

---

## Troubleshooting

### "Cannot connect to MySQL"
- Ensure MySQL service is running: `sudo systemctl start mysql`
- Check credentials in `.env` file
- Verify port 3306 is not blocked

### "API requests failing"
- Ensure backend is running on port 3000
- Check CORS settings in `server.js`
- Verify `API_BASE_URL` in `script.js` matches your backend URL

### "Google login not working"
- Verify Client ID is correct
- Check authorized origins in Google Cloud Console
- Ensure domain matches exactly (http vs https)

### "Cart not persisting"
- For guests: cart is saved to localStorage
- For logged-in users: cart syncs with MySQL
- Check browser console for API errors

---

## License

This project is proprietary to Phanic Computer Hub.

## Support

For technical support or questions:
- Email: phaniccomputerhub1@gmail.com
- WhatsApp: +234 808 037 7904
