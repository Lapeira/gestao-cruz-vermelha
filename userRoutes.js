const express = require('express');
const router = express.Router();
const db = require('../../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// Helper function to get user permissions
async function getUserPermissions(userId) {
    const [rows] = await db.query('SELECT permission FROM user_permissions WHERE user_id = ?', [userId]);
    return rows.map(row => row.permission);
}

// Get all users (admin only)
router.get('/', authenticateToken, authorizeRoles('admin'), async (req, res) => {
    try {
        const [users] = await db.query('SELECT id, name, username, role FROM users');
        res.json({ success: true, data: users });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error fetching users', error: err.message });
    }
});

// Create user with permissions (admin only)
router.post('/', authenticateToken, authorizeRoles('admin'), async (req, res) => {
    const { name, username, password, role, permissions } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const [result] = await db.query(
            'INSERT INTO users (name, username, password, role) VALUES (?, ?, ?, ?)',
            [name, username, hashedPassword, role]
        );
        const userId = result.insertId;

        // Insert permissions
        if (Array.isArray(permissions)) {
            for (const perm of permissions) {
                await db.query('INSERT INTO user_permissions (user_id, permission) VALUES (?, ?)', [userId, perm]);
            }
        }

        const [userRows] = await db.query('SELECT id, name, username, role FROM users WHERE id = ?', [userId]);
        const userPermissions = await getUserPermissions(userId);
        res.status(201).json({ success: true, user: { ...userRows[0], permissions: userPermissions } });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error creating user', error: err.message });
    }
});

// Update user and permissions (admin only)
router.put('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
    const { id } = req.params;
    const { name, username, role, permissions } = req.body;
    try {
        await db.query(
            'UPDATE users SET name = ?, username = ?, role = ? WHERE id = ?',
            [name, username, role, id]
        );

        // Update permissions: delete old and insert new
        if (Array.isArray(permissions)) {
            await db.query('DELETE FROM user_permissions WHERE user_id = ?', [id]);
            for (const perm of permissions) {
                await db.query('INSERT INTO user_permissions (user_id, permission) VALUES (?, ?)', [id, perm]);
            }
        }

        const [updatedUser] = await db.query('SELECT id, name, username, role FROM users WHERE id = ?', [id]);
        const userPermissions = await getUserPermissions(id);
        res.json({ success: true, user: { ...updatedUser[0], permissions: userPermissions } });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error updating user', error: err.message });
    }
});

// Delete user (admin only)
router.delete('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM users WHERE id = ?', [id]);
        res.json({ success: true, message: 'User deleted successfully', id });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error deleting user', error: err.message });
    }
});

// Login route
router.post('/login', async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ success: false, message: 'Username and password are required' });
    }

    try {
        const [rows] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
        if (rows.length === 0) {
            return res.status(401).json({ success: false, message: 'Invalid username or password' });
        }

        const user = rows[0];
        const passwordMatch = await bcrypt.compare(password, user.password);
        if (!passwordMatch) {
            return res.status(401).json({ success: false, message: 'Invalid username or password' });
        }

        // Get permissions
        const [permRows] = await db.query('SELECT permission FROM user_permissions WHERE user_id = ?', [user.id]);
        const permissions = permRows.map(row => row.permission);

        const tokenPayload = {
            id: user.id,
            name: user.name,
            username: user.username,
            role: user.role,
            permissions
        };

        const token = jwt.sign(tokenPayload, process.env.JWT_SECRET || 'your_jwt_secret', { expiresIn: '8h' });

        res.json({
            success: true,
            token,
            user: tokenPayload
        });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error during login', error: err.message });
    }
});

router.post('/change-password', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        return res.status(400).json({ success: false, message: 'Current and new passwords are required' });
    }

    try {
        const [rows] = await db.query('SELECT password FROM users WHERE id = ?', [userId]);
        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const user = rows[0];
        const passwordMatch = await bcrypt.compare(currentPassword, user.password);
        if (!passwordMatch) {
            return res.status(401).json({ success: false, message: 'Current password is incorrect' });
        }

        const hashedNewPassword = await bcrypt.hash(newPassword, 10);
        await db.query('UPDATE users SET password = ? WHERE id = ?', [hashedNewPassword, userId]);

        res.json({ success: true, message: 'Password changed successfully' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error changing password', error: err.message });
    }
});

module.exports = router;
