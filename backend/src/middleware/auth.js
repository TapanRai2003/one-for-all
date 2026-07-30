const jwt = require('jsonwebtoken');
const Staff = require('../models/Staff');

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await Staff.findById(decoded.id).select('-password');
      if (!req.user) return res.status(401).json({ message: 'User not found' });
      next();
    } catch (err) {
      return res.status(401).json({ message: 'Token invalid or expired' });
    }
  } else {
    return res.status(401).json({ message: 'No token, authorisation denied' });
  }
};

// Admin and manager only
const adminOnly = (req, res, next) => {
  const allowed = ['admin', 'manager'];
  if (req.user && allowed.includes(req.user.role)) next();
  else res.status(403).json({ message: 'Access denied: admin/manager only' });
};

// Medical staff — admin, manager, nurse
const medicalOnly = (req, res, next) => {
  const allowed = ['admin', 'manager', 'nurse'];
  if (req.user && allowed.includes(req.user.role)) next();
  else res.status(403).json({ message: 'Access denied: medical staff only' });
};

// Care staff — admin, manager, nurse, care_worker
const careStaffOnly = (req, res, next) => {
  const allowed = ['admin', 'manager', 'nurse', 'care_worker'];
  if (req.user && allowed.includes(req.user.role)) next();
  else res.status(403).json({ message: 'Access denied: care staff only' });
};

// Kitchen staff access
const kitchenAccess = (req, res, next) => {
  const allowed = ['admin', 'manager', 'nurse', 'care_worker', 'kitchen_staff'];
  if (req.user && allowed.includes(req.user.role)) next();
  else res.status(403).json({ message: 'Access denied' });
};

module.exports = { protect, adminOnly, medicalOnly, careStaffOnly, kitchenAccess };