const mongoose = require('mongoose');

const CareRecordSchema = new mongoose.Schema({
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
  type: {
    type: String,
    enum: ['medication', 'meal', 'activity', 'incident', 'personal_care', 'observation'],
    required: true
  },
  notes: { type: String, required: true },
  medicationAdministered: { type: String, default: '' },
  mealConsumed: { type: String, default: '' },
  activityPerformed: { type: String, default: '' },
  dailyAssessment: { type: String, default: '' },

 dietaryIntakePercentage: { type: Number, min: 0, max: 100, default: null },
 fluidIntakeMl: { type: Number, default: null },
 bowelMovement: { type: String, enum: ['Normal', 'Constipated', 'Diarrhoea', 'None', 'N/A'], default: 'N/A' },
 continence: { type: String, enum: ['Continent', 'Incontinent', 'Catheter', 'N/A'], default: 'N/A' },
 sleepQuality: { type: String, enum: ['Excellent', 'Good', 'Fair', 'Poor', 'Disturbed', 'N/A'], default: 'N/A' },

  status: {
    type: String,
    enum: ['completed', 'pending', 'overdue'],
    default: 'completed'
  },
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('CareRecord', CareRecordSchema);