const mongoose = require('mongoose');

const ClinicalNoteSchema = new mongoose.Schema({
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
  noteType: {
    type: String,
    enum: ['observation', 'behaviour', 'family_visit', 'medical', 'general'],
    default: 'general'
  },
  content: {
    type: String,
    required: true
  },
  mood: {
    type: String,
    enum: ['Happy', 'Calm', 'Anxious', 'Agitated', 'Confused', 'Unresponsive', 'N/A'],
    default: 'N/A'
  },
  painLevel: {
    type: Number,
    min: 0,
    max: 10,
    default: 0
  },
  tags: {
    type: [String],
    default: []
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

module.exports = mongoose.model('ClinicalNote', ClinicalNoteSchema);