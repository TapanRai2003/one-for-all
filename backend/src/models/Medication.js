const mongoose = require('mongoose');

const DoseRecordSchema = new mongoose.Schema({
  scheduledTime: { type: String, required: true },
  status: {
    type: String,
    enum: ['administered', 'refused', 'missed', 'pending'],
    default: 'pending'
  },
  administeredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff'
  },
  notes: { type: String, default: '' },
  timestamp: { type: Date, default: Date.now }
});

const MedicationSchema = new mongoose.Schema({
  residentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resident',
    required: true
  },
  name: { type: String, required: true },
  dosage: { type: String, required: true },
  frequency: {
    type: String,
    enum: ['Once Daily', 'Twice Daily', 'Three Times Daily', 'Four Times Daily', 'As Required', 'Weekly'],
    default: 'Once Daily'
  },
  route: {
    type: String,
    enum: ['Oral', 'Topical', 'Injection', 'Inhaler', 'Patch', 'Drops'],
    default: 'Oral'
  },
  prescribedBy: { type: String, default: '' },
  startDate: { type: Date, default: Date.now },
  endDate: { type: Date },
  stockLevel: { type: Number, default: 28 },
  lowStockThreshold: { type: Number, default: 7 },
  scheduledTimes: [{ type: String }],
  doseRecords: [DoseRecordSchema],
  isActive: { type: Boolean, default: true },
  notes: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Medication', MedicationSchema);