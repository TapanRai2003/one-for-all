const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth', require('./routes/auth'));
app.use('/api/residents', require('./routes/residents'));
app.use('/api/carerecords', require('./routes/carerecords'));
app.use('/api/alerts', require('./routes/alerts'));
app.use('/api/handover', require('./routes/handover'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/staff', require('./routes/staff'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/notes', require('./routes/notes'));
app.use('/api/monitoring', require('./routes/monitoring'));
app.use('/api/careplans', require('./routes/careplans'));
app.use('/api/medications', require('./routes/medications'));
app.use('/api/compliance', require('./routes/compliance'));
app.use('/api/auditlogs', require('./routes/auditlogs'));
app.use('/api/wellbeing', require('./routes/wellbeing'));
app.use('/api/vitals', require('./routes/vitals'));
app.use('/api/housekeeping', require('./routes/housekeeping'));

app.get('/', (req, res) => res.json({ message: 'One For All API running' }));

// ─── AUTO EVALUATION ENGINE ───
// Runs every 5 minutes and automatically:
// 1. Flags residents with no care record in the last 4 hours
// 2. Updates resident status based on recent incidents
const autoEvaluate = async () => {
  try {
    const Resident = require('./models/Resident');
    const CareRecord = require('./models/CareRecord');
    const Alert = require('./models/Alert');

    const residents = await Resident.find({ isActive: true });
    const now = new Date();
    const fourHoursAgo = new Date(now - 4 * 60 * 60 * 1000);
    const twelveHoursAgo = new Date(now - 12 * 60 * 60 * 1000);

    for (const resident of residents) {
      // Check last care record
      const lastRecord = await CareRecord.findOne({ residentId: resident._id })
        .sort({ timestamp: -1 });

      // Auto-flag if no care record in 4 hours
      if (!lastRecord || lastRecord.timestamp < fourHoursAgo) {
        const existingAlert = await Alert.findOne({
          residentId: resident._id,
          type: 'overdue_task',
          status: 'active'
        });
        if (!existingAlert) {
          await Alert.create({
            residentId: resident._id,
            type: 'overdue_task',
            message: `No care activity recorded for ${resident.name} in over 4 hours`,
            severity: 'high',
            status: 'active'
          });
          console.log(`[AutoEval] Flagged ${resident.name} — no care in 4+ hours`);
        }
      }

      // Auto-update status based on recent incidents
      const recentIncident = await CareRecord.findOne({
        residentId: resident._id,
        type: 'incident',
        timestamp: { $gte: twelveHoursAgo }
      });

      if (recentIncident && resident.status === 'Stable') {
        await Resident.findByIdAndUpdate(resident._id, { status: 'Needs Attention' });
        console.log(`[AutoEval] Updated ${resident.name} status to Needs Attention`);
      }

      // Clear overdue alert if recent care record exists
      if (lastRecord && lastRecord.timestamp >= fourHoursAgo) {
        await Alert.updateMany(
          { residentId: resident._id, type: 'overdue_task', status: 'active' },
          { status: 'resolved' }
        );
      }
    }
    console.log(`[AutoEval] Evaluation complete at ${now.toLocaleTimeString()}`);
  } catch (err) {
    console.error('[AutoEval] Error:', err.message);
  }
};

const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      // Run auto-evaluation immediately on startup, then every 5 minutes
      autoEvaluate();
      setInterval(autoEvaluate, 5 * 60 * 1000);
    });
  })
  .catch(err => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });