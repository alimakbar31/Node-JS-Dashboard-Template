export function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.redirect('/auth/login.html');
  }
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'admin') {
    return res.redirect('/auth/login.html');
  }
  next();
}

export function requireEmployee(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'karyawan') {
    return res.redirect('/auth/login.html');
  }
  next();
}
