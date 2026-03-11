const express = require('express');
const router = express.Router();
const db = require('../../db');
const { authenticateToken } = require('../middleware/auth');

router.post('/', authenticateToken, async (req, res) => {
    console.log('Received appointment creation request:', req.body);
    let { name, destination, description, date, time } = req.body;
    const employeeId = req.user.id; // Get from JWT

    if (!name || !destination) {
        console.error('Missing required fields:', { name, destination });
        return res.status(400).json({ success: false, message: 'Missing required fields: name and destination are required.' });
    }

    // Store date as received (assumed YYYY-MM-DD) without conversion to avoid timezone issues
    if (!date) {
        const now = new Date();
        date = now.toISOString().split('T')[0];
    }

    // Use current time if time not provided
    if (!time) {
        const now = new Date();
        time = now.toTimeString().slice(0,5);
    }

    try {
        // Check for duplicate appointment
        const [existingAppointmentResult] = await db.query(
            `SELECT * FROM appointments WHERE user_id = ? AND name = ? AND destination = ? AND date = ? AND time = ?`,
            [employeeId, name, destination, date, time]
        );

        if (existingAppointmentResult.length > 0) {
            return res.status(409).json({ success: false, message: 'Duplicate appointment exists for the same employee, name, destination, date, and time.' });
        }

        // Insert new appointment
        const [insertResult] = await db.query(
            `INSERT INTO appointments (user_id, name, destination, date, time, description) VALUES (?, ?, ?, ?, ?, ?)`,
            [employeeId, name, destination, date, time, description]
        );

        // Get the inserted appointment by insertId
        const [appointmentRows] = await db.query(
            `SELECT * FROM appointments WHERE id = ?`,
            [insertResult.insertId]
        );

        const appointment = appointmentRows[0];
        res.status(201).json({
            success: true,
            appointment
        });
    } catch (err) {
        console.error('Error handling appointment:', err);
        res.status(500).json({ success: false, message: 'Error handling appointment', error: err.message });
    }
});

router.get('/', authenticateToken, async (req, res) => {
    let query = `SELECT * FROM appointments`;
    const params = [];
    let whereClauses = [];

    if (req.query.start && req.query.end) {
        whereClauses.push(`date BETWEEN ? AND ?`);
        params.push(req.query.start, req.query.end);
    } else if (req.query.date) {
        whereClauses.push(`date = ?`);
        params.push(req.query.date);
    }

    if (whereClauses.length > 0) {
        query += ' WHERE ' + whereClauses.join(' AND ');
    }

    try {
        const [result] = await db.query(query, params);
        res.json({
            success: true,
            data: result.map(a => ({
                ...a,
                date: a.date // Return date as is without conversion to avoid timezone shift
            }))
        });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error fetching appointments', error: err.message });
    }
});

router.put('/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { name, destination, description, date, time } = req.body;

    try {
        await db.query(
            `UPDATE appointments SET name = ?, destination = ?, description = ?, date = ?, time = ? WHERE id = ?`,
            [name, destination, description, date, time, id]
        );

        const [updatedResult] = await db.query(
            `SELECT * FROM appointments WHERE id = ?`,
            [id]
        );

        const appointment = updatedResult[0];
        res.json({
            success: true,
            message: 'Appointment updated successfully',
            appointment
        });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error updating appointment', error: err.message });
    }
});

// Delete an appointment
router.delete('/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;

    try {
        await db.query(
            `DELETE FROM appointments WHERE id = ?`,
            [id]
        );
        res.json({
            success: true,
            message: 'Appointment deleted successfully',
            id: id
        });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error deleting appointment', error: err.message });
    }
});

module.exports = router;
