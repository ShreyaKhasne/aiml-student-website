const jwt = require('jsonwebtoken');
const { get } = require('./db');

const JWT_SECRET = process.env.JWT_SECRET;
const placeholders = ['', 'change-this-to-a-long-random-secret', 'development-secret-change-me'];

if (!JWT_SECRET || placeholders.includes(JWT_SECRET)) {
  throw new Error('JWT_SECRET must be set to a strong, deployment-specific value');
}

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h'
  });
}

async function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Authentication required' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await get(
      'SELECT id, name, identifier, email, role, approved, active FROM users WHERE id = ?',
      [payload.sub]
    );
    if (!user || !user.active) return res.status(401).json({ message: 'Invalid or inactive account' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) return res.status(403).json({ message: 'Forbidden' });
    next();
  };
}

module.exports = { JWT_SECRET, signToken, authenticate, authorize };
