const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  try {
    // جيب الـ token من الـ header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'مفيش token' });
    }

    const token = authHeader.split(' ')[1];

    // تحقق من الـ token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;

    next();
  } catch (error) {
    return res.status(401).json({ message: 'token غلط أو منتهي' });
  }
};

// middleware للتحقق من الـ role
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'مش مسموحلك بالدخول' });
    }
    next();
  };
};

module.exports = { authMiddleware, requireRole };