const express = require('express');
const router = express.Router();
const db = require('../../db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// Existing endpoints omitted for brevity...

// New endpoint: Monthly hours summary per employee
router.get('/monthly-hours', authenticateToken, authorizeRoles(['admin']), async (req, res) => {
    try {
        // Get first and last day of current month
        const now = new Date();
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

        const firstDayStr = firstDay.toISOString().split('T')[0];
        const lastDayStr = lastDay.toISOString().split('T')[0];

        // Query total hours and overtime per user for current month
        const [rows] = await db.query(`
            SELECT u.id as user_id, u.name,
                COALESCE(SUM(h.total_hours), 0) as total_hours,
                COALESCE(SUM(h.overtime_hours), 0) as overtime_hours
            FROM users u
            LEFT JOIN hours h ON u.id = h.user_id AND h.date BETWEEN ? AND ?
            WHERE u.role = 'staff'
            GROUP BY u.id, u.name
            ORDER BY u.name
        `, [firstDayStr, lastDayStr]);

        res.json({ success: true, data: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error fetching monthly hours summary', error: err.message });
    }
});

// New endpoint: Detailed hour records for a specific employee for current month
router.get('/employee-hours/:userId', authenticateToken, authorizeRoles(['admin']), async (req, res) => {
    const { userId } = req.params;
    try {
        const now = new Date();
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

        const firstDayStr = firstDay.toISOString().split('T')[0];
        const lastDayStr = lastDay.toISOString().split('T')[0];

        const [rows] = await db.query(`
            SELECT * FROM hours
            WHERE user_id = ? AND date BETWEEN ? AND ?
            ORDER BY date DESC
        `, [userId, firstDayStr, lastDayStr]);

        res.json({ success: true, data: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error fetching employee hour records', error: err.message });
    }
});

module.exports = router;
