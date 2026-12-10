const fs = require('fs');
const path = require('path');
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { upload, fileUrl } = require('../upload');
const { isEmail, isPhone } = require('../helpers');

router.get('/signup', (req, res) => {
  if (res.locals.org) return res.redirect('/dashboard');
  res.render('signup', { title: 'Sign up', errors: [], values: {} });
});

router.post('/signup', upload.single('logo'), (req, res) => {
  const name = (req.body.name || '').trim();
  const email = (req.body.email || '').trim().toLowerCase();
  const phone = (req.body.phone || '').trim();
  const password = req.body.password || '';
  const description = (req.body.description || '').trim();
  const errors = [];

  if (!name) errors.push('Organization name is required');
  if (!isEmail(email)) errors.push('Enter a valid email address');
  else if (db.prepare('SELECT 1 FROM organizations WHERE email = ?').get(email)) errors.push('An account with this email already exists');
  if (!isPhone(phone)) errors.push('Enter a valid phone number (10 to 15 digits)');
  if (password.length < 6) errors.push('Password must be at least 6 characters');

  if (errors.length) {
    if (req.file) fs.unlink(path.join(__dirname, '..', 'uploads', req.file.filename), () => {});
    return res.status(400).render('signup', { title: 'Sign up', errors, values: req.body });
  }

  const info = db.prepare(`
    INSERT INTO organizations (name, email, phone, password_hash, logo, description)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(name, email, phone, bcrypt.hashSync(password, 10), fileUrl(req.file), description);

  req.session.regenerate(() => {
    req.session.orgId = info.lastInsertRowid;
    req.session.flash = { type: 'ok', message: 'Your account is ready. Create your first event.' };
    res.redirect('/dashboard');
  });
});

router.get('/login', (req, res) => {
  if (res.locals.org) return res.redirect('/dashboard');
  res.render('login', { title: 'Log in', errors: [], values: {} });
});

router.post('/login', (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const org = db.prepare('SELECT * FROM organizations WHERE email = ?').get(email);

  if (!org || !bcrypt.compareSync(req.body.password || '', org.password_hash)) {
    return res.status(401).render('login', { title: 'Log in', errors: ['Email or password is incorrect'], values: req.body });
  }

  req.session.regenerate(() => {
    req.session.orgId = org.id;
    res.redirect('/dashboard');
  });
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/'));
});

module.exports = router;
