const router = require('express').Router();
const db = require('../db');
const { upload, uploadedUrl } = require('../upload');
const { validateEvent, eventValues, seatInfo, pageData } = require('../helpers');

const uploadFields = upload.fields([{ name: 'banner', maxCount: 1 }, { name: 'logo', maxCount: 1 }]);

const NEXT_STATUS = {
  publish: 'published',
  unpublish: 'draft',
  close: 'closed',
  reopen: 'published',
  cancel: 'cancelled'
};

router.get('/', (req, res) => {
  const seats = seatInfo(req.event);
  const perDay = db.prepare(`
    SELECT date(created_at) AS day, COUNT(*) AS n FROM registrations
    WHERE event_id = ? GROUP BY day ORDER BY day
  `).all(req.event.id);
  const busiest = Math.max(1, ...perDay.map(d => d.n));
  const publicUrl = `${req.protocol}://${req.get('host')}/event/${req.event.slug}`;

  res.render('overview', { title: req.event.name, step: 'publish', seats, perDay, busiest, publicUrl });
});

router.get('/edit', (req, res) => {
  res.render('event_form', { title: 'Edit details', mode: 'edit', step: 'details', values: req.event, errors: [] });
});

router.post('/edit', uploadFields, (req, res) => {
  const errors = validateEvent(req.body);
  if (errors.length) {
    return res.status(400).render('event_form', {
      title: 'Edit details', mode: 'edit', step: 'details', values: { ...req.event, ...req.body }, errors
    });
  }

  db.prepare(`
    UPDATE events SET name = @name, description = @description, category = @category, event_date = @event_date,
      start_time = @start_time, end_time = @end_time, mode = @mode, venue = @venue,
      organizer_name = @organizer_name, contact_email = @contact_email, contact_phone = @contact_phone,
      banner = @banner, logo = @logo
    WHERE id = @id
  `).run({
    ...eventValues(req.body),
    id: req.event.id,
    banner: uploadedUrl(req, 'banner') || req.event.banner,
    logo: uploadedUrl(req, 'logo') || req.event.logo
  });

  req.session.flash = { type: 'ok', message: 'Event details saved' };
  res.redirect(`/events/${req.event.id}`);
});

router.post('/status', (req, res) => {
  const status = NEXT_STATUS[req.body.action];
  if (!status) return res.redirect(`/events/${req.event.id}`);

  if (status === 'published' && seatInfo(req.event).tickets.length === 0) {
    req.session.flash = { type: 'error', message: 'Add at least one ticket category before publishing' };
    return res.redirect(`/events/${req.event.id}/tickets`);
  }

  db.prepare('UPDATE events SET status = ? WHERE id = ?').run(status, req.event.id);
  req.session.flash = { type: 'ok', message: `Event status is now ${status === 'draft' ? 'unpublished (draft)' : status}` };
  res.redirect(`/events/${req.event.id}`);
});

router.post('/delete', (req, res) => {
  db.prepare('DELETE FROM events WHERE id = ? AND org_id = ?').run(req.event.id, req.session.orgId);
  req.session.flash = { type: 'ok', message: 'Event deleted' };
  res.redirect('/dashboard');
});

router.get('/preview', (req, res) => {
  res.render('event_page', { title: req.event.name, preview: true, errors: [], values: {}, ...pageData(req.event) });
});

module.exports = router;
