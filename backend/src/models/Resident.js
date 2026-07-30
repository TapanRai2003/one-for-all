const mongoose = require('mongoose');

const ResidentSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  dateOfBirth: { type: Date, required: true },
  roomNumber: { type: String, required: true },
  allergies: { type: [String], default: [] },
  medicalConditions: { type: [String], default: [] },
  emergencyContact: {
    name: { type: String },
    phone: { type: String },
    relationship: { type: String }
  },
  dietaryRequirements: { type: String, default: 'Standard' },
  mobilityStatus: {
    type: String,
    enum: ['Independent', 'Needs Assistance', 'Wheelchair', 'Bedbound'],
    default: 'Independent'
  },
  status: {
    type: String,
    enum: ['Stable', 'Needs Attention', 'Critical'],
    default: 'Stable'
  },
  admissionDate: { type: Date, default: Date.now },
  photo: { type: String, default: '' },
  notes: { type: String, default: '' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Resident', ResidentSchema);