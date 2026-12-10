const router = require('express').Router();
const db = require('../db');
const { today } = require('../helpers');

router.get('/', (req, res) => {
  const orgId = req.session.orgId;
  const now = today();

  const counts = db.prepare(`
    SELECT COUNT(*) AS total,
           COALESCE(SUM(CASE WHEN status = 'published' AND event_date >= ? THEN 1 ELSE 0 END), 0) AS active
    FROM events WHERE org_id = ?
  `).get(now, orgId);

  const totalRegistrations = db.prepare(`
    SELECT COUNT(*) AS n FROM registrations r
    JOIN events e ON e.id = r.event_id WHERE e.org_id = ?
  `).get(orgId).n;

  const listSql = `
    SELECT e.*, (SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.id) AS regs
    FROM events e WHERE e.org_id = ? AND e.event_date`;
  const upcoming = db.prepare(listSql + ' >= ? ORDER BY e.event_date ASC').all(orgId, now);
  const past = db.prepare(listSql + ' < ? ORDER BY e.event_date DESC').all(orgId, now);

  const recent = db.prepare(`
    SELECT r.*, e.name AS event_name, e.id AS event_id, t.name AS ticket_name
    FROM registrations r
    JOIN events e ON e.id = r.event_id
    JOIN tickets t ON t.id = r.ticket_id
    WHERE e.org_id = ? ORDER BY r.id DESC LIMIT 8
  `).all(orgId);

  res.render('dashboard', { title: 'Dashboard', counts, totalRegistrations, upcoming, past, recent });
});

module.exports = router;
