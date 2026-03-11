const express = require('express');
const router = express.Router();
const db = require('../../db');
const { authenticateToken } = require('../middleware/auth');

router.get('/', authenticateToken, async (req, res) => {
    try {
        const [result] = await db.query('SELECT id, name, client_code, nif FROM clients');
        res.json({ success: true, data: result });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error fetching clients', error: err.message });
    }
});

router.post('/', authenticateToken, async (req, res) => {
    const { name, client_code, nif } = req.body;
    try {
        const [insertResult] = await db.query(
            'INSERT INTO clients (name, client_code, nif) VALUES (?, ?, ?)',
            [name, client_code, nif]
        );
        const [clientRows] = await db.query('SELECT * FROM clients WHERE id = ?', [insertResult.insertId]);
        res.status(201).json({ success: true, client: clientRows[0] });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error adding client', error: err.message });
    }
});

router.put('/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { name, client_code, nif } = req.body;
    try {
        await db.query(
            'UPDATE clients SET name = ?, client_code = ?, nif = ? WHERE id = ?',
            [name, client_code, nif, id]
        );
        const [updatedResult] = await db.query('SELECT * FROM clients WHERE id = ?', [id]);
        res.json({ success: true, client: updatedResult[0] });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error updating client', error: err.message });
    }
});

router.delete('/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM clients WHERE id = ?', [id]);
        res.json({ success: true, message: 'Client deleted successfully', id });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error deleting client', error: err.message });
    }
});

module.exports = router;
