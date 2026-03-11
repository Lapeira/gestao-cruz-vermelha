const express = require('express');
const router = express.Router();
const db = require('../../db');
const { authenticateToken } = require('../middleware/auth');

router.get('/', authenticateToken, async (req, res) => {
    try {
        const [hours] = await db.query('SELECT * FROM hours ORDER BY date DESC');
        res.json({ success: true, data: hours });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error fetching hours', error: err.message });
    }
});

router.get('/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await db.query('SELECT * FROM hours WHERE id = ?', [id]);
        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Hour record not found' });
        }
        res.json({ success: true, data: rows[0] });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error fetching hour record', error: err.message });
    }
});

router.post('/', authenticateToken, async (req, res) => {
    const { user_id, date, start_time, end_time, breaks, total_hours, overtime_hours, is_weekend } = req.body;
    try {
        const breaksString = typeof breaks === 'string' ? breaks : JSON.stringify(breaks);
        const [result] = await db.query(
            `INSERT INTO hours (user_id, date, start_time, end_time, breaks, total_hours, overtime_hours, is_weekend)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [user_id, date, start_time, end_time, breaksString, total_hours, overtime_hours, is_weekend]
        );
        const [rows] = await db.query('SELECT * FROM hours WHERE id = ?', [result.insertId]);
        res.status(201).json({ success: true, data: rows[0] });
    } catch (err) {
        console.error('Error adding hour record:', err);
        res.status(500).json({ success: false, message: 'Error adding hour record', error: err.message, stack: err.stack });
    }
});

router.put('/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { user_id, date, start_time, end_time, breaks, total_hours, overtime_hours, is_weekend } = req.body;
    try {
        const breaksString = typeof breaks === 'string' ? breaks : JSON.stringify(breaks);
        await db.query(
            `UPDATE hours SET user_id = ?, date = ?, start_time = ?, end_time = ?, breaks = ?, total_hours = ?, overtime_hours = ?, is_weekend = ? WHERE id = ?`,
            [user_id, date, start_time, end_time, breaksString, total_hours, overtime_hours, is_weekend, id]
        );
        const [rows] = await db.query('SELECT * FROM hours WHERE id = ?', [id]);
        res.json({ success: true, data: rows[0] });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error updating hour record', error: err.message });
    }
});

router.delete('/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM hours WHERE id = ?', [id]);
        res.json({ success: true, message: 'Hour record deleted successfully', id });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error deleting hour record', error: err.message });
    }
});

router.get('/count', authenticateToken, async (req, res) => {
    try {
        const [result] = await db.query('SELECT COUNT(*) as count FROM hours');
        res.json({ success: true, count: result[0].count });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error fetching hours count', error: err.message });
    }
});

module.exports = router;
