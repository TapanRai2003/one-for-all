const mongoose = require('mongoose');

const TaskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  frequency: {
    type: String,
    enum: ['Daily', 'Twice Daily', 'Weekly', 'Monthly', 'As Needed'],
    default: 'Daily'
  },
  scheduledTime: { type: String, default: '' },
  category: {
    type: String,
    enum: ['medication', 'personal_care', 'meal', 'activity', 'observation', 'therapy'],
    default: 'personal_care'
  },
  isActive: { type: Boolean, default: true }
});

const CarePlanSchema = new mongoose.Schema({
  residentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resident',
    required: true,
    unique: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff',
    required: true
  },
  goals: { type: String, default: '' },
  preferences: { type: String, default: '' },
  tasks: [TaskSchema],
  reviewDate: { type: Date },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('CarePlan', CarePlanSchema);