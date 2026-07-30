const mongoose = require('mongoose');

const AuditLogSchema = new mongoose.Schema({
  staffId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff'
  },
  staffName: { type: String, default: 'System' },
  action: {
    type: String,
    enum: [
      'LOGIN', 'LOGOUT',
      'CREATE_RESIDENT', 'UPDATE_RESIDENT', 'DELETE_RESIDENT',
      'CREATE_CARE_RECORD', 'DELETE_CARE_RECORD',
      'CREATE_ALERT', 'RESOLVE_ALERT',
      'CREATE_NOTE', 'DELETE_NOTE',
      'CREATE_STAFF', 'UPDATE_STAFF', 'DEACTIVATE_STAFF',
      'CREATE_MEDICATION', 'RECORD_DOSE', 'DELETE_MEDICATION',
      'SEND_MESSAGE',
      'AUTO_EVAL'
    ],
    required: true
  },
  entity: { type: String, default: '' },
  entityId: { type: String, default: '' },
  details: { type: String, default: '' },
  ipAddress: { type: String, default: '' },
  timestamp: { type: Date, default: Date.now }
}, { timestamps: false });

module.exports = mongoose.model('AuditLog', AuditLogSchema);