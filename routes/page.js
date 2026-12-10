const router = require('express').Router();
const db = require('../db');
const { upload, fileUrl } = require('../upload');
const { SECTION_TYPES, FONTS, moveRow, nextPosition } = require('../helpers');

function findSection(req, res, next) {
  const section = db.prepare('SELECT * FROM sections WHERE id = ? AND event_id = ?').get(req.params.sid, req.event.id);
  if (!section) return res.status(404).render('error', { message: 'Section not found' });
  req.section = section;
  next();
}

function back(req, res, sectionId) {
  res.redirect(`/events/${req.event.id}/page${sectionId ? '#section-' + sectionId : ''}`);
}

router.get('/', (req, res) => {
  const sections = db.prepare('SELECT * FROM sections WHERE event_id = ? ORDER BY position, id').all(req.event.id);
  res.render('page_builder', { title: 'Landing page', step: 'page', sections });
});

router.post('/appearance', upload.single('banner'), (req, res) => {
  const color = /^#[0-9a-fA-F]{6}$/.test(req.body.theme_color) ? req.body.theme_color : req.event.theme_color;
  const font = FONTS[req.body.font] ? req.body.font : req.event.font;
  const template = ['classic', 'bold'].includes(req.body.template) ? req.body.template : req.event.template;

  db.prepare(`
    UPDATE events SET headline = ?, highlights = ?, template = ?, theme_color = ?, font = ?, banner = ?
    WHERE id = ?
  `).run(
    (req.body.headline || '').trim() || null,
    (req.body.highlights || '').trim() || null,
    template, color, font,
    fileUrl(req.file) || req.event.banner,
    req.event.id
  );

  req.session.flash = { type: 'ok', message: 'Appearance saved' };
  back(req, res);
});

router.post('/sections', (req, res) => {
  const type = req.body.type;
  if (!SECTION_TYPES[type]) {
    req.session.flash = { type: 'error', message: 'Choose a section type' };
    return back(req, res);
  }

  const info = db.prepare('INSERT INTO sections (event_id, type, title, body, position) VALUES (?, ?, ?, ?, ?)')
    .run(req.event.id, type, SECTION_TYPES[type].title, '', nextPosition('sections', req.event.id));
  back(req, res, info.lastInsertRowid);
});

router.post('/sections/:sid', findSection, upload.single('image'), (req, res) => {
  const title = (req.body.title || '').trim();
  if (!title) {
    req.session.flash = { type: 'error', message: 'A section needs a heading' };
    return back(req, res, req.section.id);
  }

  const image = req.body.remove_image ? null : fileUrl(req.file) || req.section.image;
  db.prepare('UPDATE sections SET title = ?, body = ?, image = ? WHERE id = ?')
    .run(title, (req.body.body || '').trim(), image, req.section.id);

  req.session.flash = { type: 'ok', message: `"${title}" saved` };
  back(req, res, req.section.id);
});

router.post('/sections/:sid/move', findSection, (req, res) => {
  moveRow('sections', req.section.id, req.event.id, req.body.dir === 'up' ? 'up' : 'down');
  back(req, res, req.section.id);
});

router.post('/sections/:sid/delete', findSection, (req, res) => {
  db.prepare('DELETE FROM sections WHERE id = ?').run(req.section.id);
  back(req, res);
});

module.exports = router;
