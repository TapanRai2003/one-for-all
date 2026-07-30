const mongoose = require('mongoose');

const VitalSignsSchema = new mongoose.Schema({
  residentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resident',
    required: true
  },
  staffId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff',
    required: true
  },
  bloodPressureSystolic: { type: Number },
  bloodPressureDiastolic: { type: Number },
  heartRate: { type: Number },
  oxygenSaturation: { type: Number },
  temperature: { type: Number },
  respiratoryRate: { type: Number },
  weight: { type: Number },
  bloodGlucose: { type: Number },
  painLevel: { type: Number, min: 0, max: 10, default: 0 },
  notes: { type: String, default: '' },
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('VitalSigns', VitalSignsSchema);