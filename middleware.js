const db = require('./db');

function requireLogin(req, res, next) {
  if (!res.locals.org) return res.redirect('/login');
  next();
}

function loadEvent(req, res, next) {
  const event = db.prepare(`
    SELECT e.*, o.name AS org_name FROM events e
    JOIN organizations o ON o.id = e.org_id
    WHERE e.id = ? AND e.org_id = ?
  `).get(req.params.id, req.session.orgId);

  if (!event) return res.status(404).render('error', { message: 'Event not found' });
  req.event = event;
  res.locals.event = event;
  next();
}

module.exports = { requireLogin, loadEvent };
