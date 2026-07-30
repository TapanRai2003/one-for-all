const AuditLog = require('../models/AuditLog');

const log = async (action, options = {}) => {
  try {
    await AuditLog.create({
      staffId: options.staffId || null,
      staffName: options.staffName || 'System',
      action,
      entity: options.entity || '',
      entityId: options.entityId || '',
      details: options.details || '',
      ipAddress: options.ipAddress || '',
      timestamp: new Date()
    });
  } catch (err) {
    console.error('[AuditLog] Failed to write log:', err.message);
  }
};

module.exports = log;