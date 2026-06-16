const jwt = require('jsonwebtoken');

const createAdminToken = (res, id) => {
  const token = jwt.sign({ id, role: 'admin' }, process.env.JWT_SECRET, {
    expiresIn: '7d', // Admin token expires in 7 days
  });

  // Set JWT as an HTTP-Only cookie
  const isProduction = process.env.NODE_ENV === 'production';
  res.cookie('admin_token', token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

module.exports = createAdminToken;
