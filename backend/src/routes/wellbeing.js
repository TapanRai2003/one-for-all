const express = require('express');
const router = express.Router();
const ClinicalNote = require('../models/ClinicalNote');
const CareRecord = require('../models/CareRecord');
const { protect } = require('../middleware/auth');

// GET wellbeing score for a resident (last 7 days)
router.get('/:residentId', protect, async (req, res) => {
  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const notes = await ClinicalNote.find({
      residentId: req.params.residentId,
      timestamp: { $gte: sevenDaysAgo }
    }).sort({ timestamp: -1 });

    // Calculate daily wellbeing scores
    const dailyScores = {};
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toLocaleDateString('en-GB');
      dailyScores[dateStr] = {
        date: dateStr,
        dayLabel: date.toLocaleDateString('en-GB', { weekday: 'short' }),
        moodScore: null,
        painScore: null,
        careScore: null,
        overallScore: null,
        noteCount: 0
      };
    }

    // Fill in mood and pain from clinical notes
    notes.forEach(note => {
      const dateStr = new Date(note.timestamp).toLocaleDateString('en-GB');
      if (dailyScores[dateStr]) {
        // Mood score (Happy=10, Calm=8, Anxious=5, Agitated=4, Confused=3, Unresponsive=1)
        const moodMap = {
          'Happy': 10, 'Calm': 8, 'N/A': 7,
          'Anxious': 5, 'Agitated': 4,
          'Confused': 3, 'Unresponsive': 1
        };
        const moodVal = moodMap[note.mood] || 7;
        dailyScores[dateStr].moodScore = moodVal;

        // Pain score (inverted — 0 pain = 10 score, 10 pain = 0 score)
        dailyScores[dateStr].painScore = 10 - (note.painLevel || 0);
        dailyScores[dateStr].noteCount++;
      }
    });

    // Fill in care score from care records
    for (const dateStr of Object.keys(dailyScores)) {
      const date = new Date(dateStr.split('/').reverse().join('-'));
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);

      const recordCount = await CareRecord.countDocuments({
        residentId: req.params.residentId,
        timestamp: { $gte: date, $lt: nextDate }
      });

      // Care score: 0 records = 2, 1-2 = 6, 3-4 = 8, 5+ = 10
      dailyScores[dateStr].careScore = recordCount === 0 ? 2
        : recordCount <= 2 ? 6
        : recordCount <= 4 ? 8 : 10;
    }

    // Calculate overall score for each day
    const scoreArray = Object.values(dailyScores).map(day => {
      const scores = [day.moodScore, day.painScore, day.careScore].filter(s => s !== null);
      const overall = scores.length > 0
        ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length * 10) / 10
        : null;
      return { ...day, overallScore: overall };
    });

    // Today's summary
    const todayStr = today.toLocaleDateString('en-GB');
    const todayData = dailyScores[todayStr];
    const todayScores = [todayData?.moodScore, todayData?.painScore, todayData?.careScore].filter(s => s !== null);
    const todayOverall = todayScores.length > 0
      ? Math.round(todayScores.reduce((a, b) => a + b, 0) / todayScores.length * 10) / 10
      : null;

    // Trend (comparing today to 3 days ago)
    const threeDaysAgo = scoreArray[scoreArray.length - 4]?.overallScore;
    const trend = todayOverall !== null && threeDaysAgo !== null
      ? todayOverall > threeDaysAgo ? 'improving'
        : todayOverall < threeDaysAgo ? 'declining' : 'stable'
      : 'insufficient data';

    res.json({
      residentId: req.params.residentId,
      todayScore: todayOverall,
      trend,
      dailyScores: scoreArray,
      lastUpdated: new Date()
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST record daily wellbeing check-in
router.post('/:residentId', protect, async (req, res) => {
  try {
    const { mood, painLevel, appetite, sleep, notes: content } = req.body;

    const note = await ClinicalNote.create({
      residentId: req.params.residentId,
      staffId: req.user._id,
      noteType: 'observation',
      mood,
      painLevel: parseInt(painLevel) || 0,
      content: content || `Daily wellbeing check — Mood: ${mood}, Pain: ${painLevel}/10, Appetite: ${appetite}, Sleep: ${sleep}`,
      tags: ['wellbeing-check', appetite?.toLowerCase(), sleep?.toLowerCase()].filter(Boolean)
    });

    res.status(201).json(note);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;