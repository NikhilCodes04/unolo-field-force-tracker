const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticateToken, requireManager } = require('../middleware/auth');

/**
 * GET /api/reports/daily-summary
 * Get daily summary of team activity
 * Params: ?date=YYYY-MM-DD
 */
router.get('/daily-summary', authenticateToken, requireManager, async (req, res) => {
    try {
        const { date } = req.query;

        if (!date) {
            return res.status(400).json({ success: false, message: 'Date is required (YYYY-MM-DD)' });
        }

        const [employees] = await db.execute('SELECT id, name, email FROM users WHERE role = ?', ['employee']);

        const [checkins] = await db.execute(`
            SELECT ch.*, c.name as client_name, u.name as employee_name
            FROM checkins ch
            JOIN users u ON ch.employee_id = u.id
            JOIN clients c ON ch.client_id = c.id
            WHERE date(ch.checkin_time) = ?
        `, [date]);

        // Process data
        const summary = {
            date,
            total_checkins: 0,
            unique_employees: 0,
            employee_breakdown: []
        };

        const employeeMap = {};

        // Initialize all employees
        employees.forEach(emp => {
            employeeMap[emp.id] = {
                employee_id: emp.id,
                employee_name: emp.name,
                total_checkins: 0,
                total_hours: 0,
                clients_visited: []
            };
        });

        // Fill in checkin data
        checkins.forEach(ch => {
            if (employeeMap[ch.employee_id]) {
                const empStats = employeeMap[ch.employee_id];
                empStats.total_checkins++;
                empStats.clients_visited.push({
                    client_name: ch.client_name,
                    checkin_time: ch.checkin_time
                });

                if (ch.checkout_time) {
                    const duration = (new Date(ch.checkout_time) - new Date(ch.checkin_time)) / (1000 * 60 * 60); // hours
                    empStats.total_hours += duration;
                }
            }
        });

        summary.employee_breakdown = Object.values(employeeMap);

        // Calculate totals from breakdown
        summary.total_checkins = summary.employee_breakdown.reduce((sum, emp) => sum + emp.total_checkins, 0);
        summary.unique_employees = summary.employee_breakdown.filter(emp => emp.total_checkins > 0).length;

        res.json({ success: true, data: summary });

    } catch (err) {
        console.error('Report error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
