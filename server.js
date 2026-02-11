import express from 'express';
import session from 'express-session';
import path from 'path';
import { fileURLToPath } from 'url';

import authRoutes from './routes/auth.js';
import usersManageRoutes from './routes/usersManage.js';
import { requireAdmin, requireEmployee } from './middleware/auth.js';

const app = express();

/* ===============================
   CONFIG
================================ */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/* ===============================
   GLOBAL MIDDLEWARE
================================ */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: 'secret-dashboard',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 8 }
}));

/* ===============================
   AUTH API
================================ */
app.use('/auth', authRoutes);
app.use('/users', requireAdmin, usersManageRoutes);

/* ===============================
   AUTH CLEAN URL
================================ */
app.get('/auth/login', (req, res) => {
  if (req.session.user) {
    return req.session.user.role === 'admin'
      ? res.redirect('/admin/dashboard')
      : res.redirect('/employee/dashboard');
  }

  res.sendFile(path.join(__dirname, 'public/auth/login.html'));
});

/* BLOCK auth/*.html */
app.get('/auth/:page.html', (req, res) => {
  res.redirect('/auth/login');
});

/* AUTH STATIC (css/js/img) */
app.use('/auth', express.static(path.join(__dirname, 'public/auth')));

/* =========================================================
   ADMIN SECTION (MINI SPA)
========================================================= */

/* 🔥 STATIC ADMIN HARUS DI ATAS */
app.use(
  '/admin',
  requireAdmin,
  express.static(path.join(__dirname, 'public/admin'))
);

/* ENTRY POINT SPA */
app.get('/admin/dashboard', requireAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, 'public/admin/index.html'));
});

/* CLEAN URL (SEMUA PAGE ADMIN) */
app.get('/admin/:page', requireAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, 'public/admin/index.html'));
});

/* BLOCK admin/*.html */
app.get('/admin/:page.html', requireAdmin, (req, res) => {
  res.redirect('/admin/dashboard');
});

/* =========================================================
   EMPLOYEE SECTION
========================================================= */

/* 🔥 STATIC EMPLOYEE HARUS DI ATAS */
app.use(
  '/employee',
  requireEmployee,
  express.static(path.join(__dirname, 'public/employee'))
);

/* ENTRY POINT */
app.get('/employee/dashboard', requireEmployee, (req, res) => {
  res.sendFile(path.join(__dirname, 'public/employee/index.html'));
});
/* CLEAN URL */
app.get('/employee/:page', requireEmployee, (req, res) => {
  res.sendFile(path.join(__dirname, 'public/employee/index.html'));
});

/* BLOCK employee/*.html */
app.get('/employee/:page.html', requireEmployee, (req, res) => {
  res.redirect('/employee/dashboard');
});

/* ===============================
   ROOT
================================ */
app.get('/', (req, res) => {
  if (!req.session.user) {
    return res.redirect('/auth/login');
  }

  return req.session.user.role === 'admin'
    ? res.redirect('/admin/dashboard')
    : res.redirect('/employee/dashboard');
});

/* ===============================
   FALLBACK
================================ */
app.use((req, res) => {
  res.redirect('/auth/login');
});

/* ===============================
   SERVER
================================ */
app.listen(3000, () => {
  console.log('Server running at http://localhost:3000');
});
