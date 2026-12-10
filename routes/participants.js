const router = require('express').Router();
const db = require('../db');
const { csvCell } = require('../helpers');

function searchParticipants(eventId, query) {
  let sql = `
    SELECT r.*, t.name AS ticket_name FROM registrations r
    JOIN tickets t ON t.id = r.ticket_id
    WHERE r.event_id = ?`;
  const params = [eventId];

  if (query.q) {
    sql += ' AND (r.name LIKE ? OR r.email LIKE ? OR r.answers LIKE ?)';
    const like = `%${query.q}%`;
    params.push(like, like, like);
  }
  if (query.ticket) {
    sql += ' AND r.ticket_id = ?';
    params.push(query.ticket);
  }
  if (query.from) {
    sql += ' AND date(r.created_at) >= ?';
    params.push(query.from);
  }
  if (query.to) {
    sql += ' AND date(r.created_at) <= ?';
    params.push(query.to);
  }

  return db.prepare(sql + ' ORDER BY r.id DESC').all(...params);
}

router.get('/', (req, res) => {
  const tickets = db.prepare('SELECT id, name FROM tickets WHERE event_id = ?').all(req.event.id);
  const participants = searchParticipants(req.event.id, req.query);
  const exportQuery = new URLSearchParams(req.query).toString();
  res.render('participants', { title: 'Participants', step: 'participants', participants, tickets, filters: req.query, exportQuery });
});

router.get('/export', (req, res) => {
  const participants = searchParticipants(req.event.id, req.query);
  const parsed = participants.map(p => ({ ...p, data: JSON.parse(p.answers) }));

  const labels = [];
  parsed.forEach(p => Object.keys(p.data).forEach(label => {
    if (!labels.includes(label)) labels.push(label);
  }));

  const header = ['Registration ID', 'Name', 'Email', 'Ticket', 'Registered at', ...labels];
  const rows = parsed.map(p => [p.reg_code, p.name, p.email, p.ticket_name, p.created_at, ...labels.map(l => p.data[l] || '')]);
  const csv = [header, ...rows].map(row => row.map(csvCell).join(',')).join('\n');

  res.set('Content-Type', 'text/csv');
  res.set('Content-Disposition', `attachment; filename="${req.event.slug}-participants.csv"`);
  res.send(csv);
});

router.get('/:rid', (req, res) => {
  const participant = db.prepare(`
    SELECT r.*, t.name AS ticket_name FROM registrations r
    JOIN tickets t ON t.id = r.ticket_id
    WHERE r.id = ? AND r.event_id = ?
  `).get(req.params.rid, req.event.id);
  if (!participant) return res.status(404).render('error', { message: 'Participant not found' });

  res.render('participant', { title: participant.name, step: 'participants', participant, answers: JSON.parse(participant.answers) });
});

module.exports = router;
