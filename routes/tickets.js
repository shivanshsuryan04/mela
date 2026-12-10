const router = require('express').Router();
const db = require('../db');
const { seatInfo, isDate } = require('../helpers');

function findTicket(req, res, next) {
  const ticket = db.prepare(`
    SELECT t.*, (SELECT COUNT(*) FROM registrations r WHERE r.ticket_id = t.id) AS sold
    FROM tickets t WHERE t.id = ? AND t.event_id = ?
  `).get(req.params.tid, req.event.id);
  if (!ticket) return res.status(404).render('error', { message: 'Ticket category not found' });
  req.ticket = ticket;
  next();
}

function back(req, res, type, message) {
  req.session.flash = { type, message };
  res.redirect(`/events/${req.event.id}/tickets`);
}

router.get('/', (req, res) => {
  res.render('tickets', { title: 'Tickets', step: 'tickets', seats: seatInfo(req.event) });
});

router.post('/', (req, res) => {
  const name = (req.body.name || '').trim();
  const quantity = parseInt(req.body.quantity, 10);
  if (!name) return back(req, res, 'error', 'Ticket category needs a name');
  if (!(quantity >= 1)) return back(req, res, 'error', 'Quantity must be at least 1');

  db.prepare('INSERT INTO tickets (event_id, name, quantity) VALUES (?, ?, ?)').run(req.event.id, name, quantity);
  back(req, res, 'ok', `${name} added`);
});

router.post('/limits', (req, res) => {
  const max = req.body.max_registrations ? parseInt(req.body.max_registrations, 10) : null;
  const start = req.body.reg_start || null;
  const end = req.body.reg_end || null;

  if (max !== null && !(max >= 1)) return back(req, res, 'error', 'Maximum registrations must be at least 1');
  if ((start && !isDate(start)) || (end && !isDate(end))) return back(req, res, 'error', 'Enter valid registration dates');
  if (start && end && end < start) return back(req, res, 'error', 'Registration end date must not be before the start date');

  db.prepare('UPDATE events SET max_registrations = ?, reg_start = ?, reg_end = ? WHERE id = ?')
    .run(max, start, end, req.event.id);
  back(req, res, 'ok', 'Registration limits saved');
});

router.post('/:tid', findTicket, (req, res) => {
  const name = (req.body.name || '').trim();
  const quantity = parseInt(req.body.quantity, 10);
  if (!name) return back(req, res, 'error', 'Ticket category needs a name');
  if (!(quantity >= 1)) return back(req, res, 'error', 'Quantity must be at least 1');
  if (quantity < req.ticket.sold) return back(req, res, 'error', `${req.ticket.sold} people already registered, so quantity cannot go below that`);

  db.prepare('UPDATE tickets SET name = ?, quantity = ? WHERE id = ?').run(name, quantity, req.ticket.id);
  back(req, res, 'ok', `${name} updated`);
});

router.post('/:tid/delete', findTicket, (req, res) => {
  if (req.ticket.sold > 0) return back(req, res, 'error', 'This category already has registrations, so it cannot be deleted');
  db.prepare('DELETE FROM tickets WHERE id = ?').run(req.ticket.id);
  back(req, res, 'ok', `${req.ticket.name} deleted`);
});

module.exports = router;
