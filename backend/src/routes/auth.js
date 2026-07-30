const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Staff = require('../models/Staff');
const { protect } = require('../middleware/auth');

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

// @POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, contactNumber, shiftSchedule } = req.body;
    const existing = await Staff.findOne({ email });
    if (existing) return res.status(400).json({ message: 'Email already in use' });
    const staff = await Staff.create({ name, email, password, role, contactNumber, shiftSchedule });
    res.status(201).json({
      _id: staff._id, name: staff.name, email: staff.email,
      role: staff.role, token: generateToken(staff._id)
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const log = require('../middleware/audit');
    const { email, password } = req.body;
    const staff = await Staff.findOne({ email });
    if (!staff) return res.status(401).json({ message: 'Invalid credentials' });
    const match = await staff.comparePassword(password);
    if (!match) return res.status(401).json({ message: 'Invalid credentials' });
    await log('LOGIN', {
      staffId: staff._id, staffName: staff.name,
      entity: 'Staff', entityId: staff._id.toString(),
      details: `${staff.name} logged in`, ipAddress: req.ip
    });
    res.json({
      _id: staff._id, name: staff.name, email: staff.email,
      role: staff.role, token: generateToken(staff._id)
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json(req.user);
});

// @POST /api/auth/seed
router.post('/seed', async (req, res) => {
  try {
    const Resident = require('../models/Resident');
    const CareRecord = require('../models/CareRecord');
    const Alert = require('../models/Alert');
    const ClinicalNote = require('../models/ClinicalNote');
    const Medication = require('../models/Medication');
    const Message = require('../models/Message');

    // ── Create Staff ──
    const adminExists = await Staff.findOne({ email: 'admin@oneforall.com' });
    if (!adminExists) {
      await Staff.create({
        name: 'Admin User', email: 'admin@oneforall.com',
        password: 'admin123', role: 'admin',
        contactNumber: '07700900001', shiftSchedule: 'Day'
      });
    }

    const workerExists = await Staff.findOne({ email: 'worker@oneforall.com' });
    if (!workerExists) {
      await Staff.create({
        name: 'Sarah Jones', email: 'worker@oneforall.com',
        password: 'worker123', role: 'care_worker',
        contactNumber: '07700900002', shiftSchedule: 'Night'
      });
    }

    const managerExists = await Staff.findOne({ email: 'manager@oneforall.com' });
    if (!managerExists) {
      await Staff.create({
        name: 'Dr. James Patel', email: 'manager@oneforall.com',
        password: 'manager123', role: 'manager',
        contactNumber: '07700900003', shiftSchedule: 'Day'
      });
    }

    const nurseExists = await Staff.findOne({ email: 'nurse@oneforall.com' });
    if (!nurseExists) {
      await Staff.create({
        name: 'Nurse Emily Clarke', email: 'nurse@oneforall.com',
        password: 'nurse123', role: 'nurse',
        contactNumber: '07700900004', shiftSchedule: 'Day'
      });
    }

    const kitchenExists = await Staff.findOne({ email: 'kitchen@oneforall.com' });
    if (!kitchenExists) {
      await Staff.create({
        name: 'Chef Michael Brown', email: 'kitchen@oneforall.com',
        password: 'kitchen123', role: 'kitchen_staff',
        contactNumber: '07700900005', shiftSchedule: 'Day'
      });
    }

    const housekeeperExists = await Staff.findOne({ email: 'housekeeper@oneforall.com' });
    if (!housekeeperExists) {
      await Staff.create({
        name: 'Maria Santos', email: 'housekeeper@oneforall.com',
        password: 'housekeeper123', role: 'housekeeper',
        contactNumber: '07700900006', shiftSchedule: 'Day'
      });
    }

    const count = await Resident.countDocuments();
    if (count > 0) {
      return res.json({ message: 'Data already seeded — clear collections first to reseed' });
    }

    const admin = await Staff.findOne({ email: 'admin@oneforall.com' });
    const worker = await Staff.findOne({ email: 'worker@oneforall.com' });
    const manager = await Staff.findOne({ email: 'manager@oneforall.com' });

    // ── Create Residents ──
    const residents = await Resident.insertMany([
      {
        name: 'John Smith', dateOfBirth: new Date('1940-03-15'), roomNumber: '101',
        allergies: ['Penicillin'], medicalConditions: ['Type 2 Diabetes', 'Hypertension'],
        emergencyContact: { name: 'Mary Smith', phone: '07711000001', relationship: 'Daughter' },
        dietaryRequirements: 'Diabetic', mobilityStatus: 'Needs Assistance', status: 'Stable',
        photo: 'https://randomuser.me/api/portraits/men/72.jpg',
        notes: 'Prefers to be addressed as Mr Smith. Enjoys reading and crossword puzzles.',
        dependencyScore: 35, dependencyLevel: 'Moderate'
      },
      {
        name: 'Jane Doe', dateOfBirth: new Date('1935-07-22'), roomNumber: '102',
        allergies: [], medicalConditions: ['Dementia', 'Osteoporosis'],
        emergencyContact: { name: 'Tom Doe', phone: '07711000002', relationship: 'Son' },
        dietaryRequirements: 'Soft Food', mobilityStatus: 'Wheelchair', status: 'Needs Attention',
        photo: 'https://randomuser.me/api/portraits/women/68.jpg',
        notes: 'Responds well to music therapy. Family visit every Sunday. Sundowning behaviour observed.',
        dependencyScore: 65, dependencyLevel: 'High'
      },
      {
        name: 'David Lee', dateOfBirth: new Date('1942-11-05'), roomNumber: '103',
        allergies: ['Aspirin'], medicalConditions: ['COPD', 'Heart Disease'],
        emergencyContact: { name: 'Lisa Lee', phone: '07711000003', relationship: 'Wife' },
        dietaryRequirements: 'Standard', mobilityStatus: 'Independent', status: 'Stable',
        photo: 'https://randomuser.me/api/portraits/men/65.jpg',
        notes: 'Very independent. Enjoys afternoon walks in the garden.',
        dependencyScore: 25, dependencyLevel: 'Low'
      },
      {
        name: 'Margaret Wilson', dateOfBirth: new Date('1938-04-10'), roomNumber: '104',
        allergies: ['Latex', 'Codeine'], medicalConditions: ['Parkinson\'s Disease', 'Anxiety'],
        emergencyContact: { name: 'Robert Wilson', phone: '07711000004', relationship: 'Husband' },
        dietaryRequirements: 'Standard', mobilityStatus: 'Needs Assistance', status: 'Needs Attention',
        photo: 'https://randomuser.me/api/portraits/women/72.jpg',
        notes: 'Tremors affect hand coordination. Needs assistance at mealtimes.',
        dependencyScore: 60, dependencyLevel: 'High'
      },
      {
        name: 'George Brown', dateOfBirth: new Date('1933-09-28'), roomNumber: '105',
        allergies: [], medicalConditions: ['Vascular Dementia', 'Hypertension', 'Type 2 Diabetes'],
        emergencyContact: { name: 'Carol Brown', phone: '07711000005', relationship: 'Daughter' },
        dietaryRequirements: 'Diabetic', mobilityStatus: 'Wheelchair', status: 'Critical',
        photo: 'https://randomuser.me/api/portraits/men/80.jpg',
        notes: 'Requires close monitoring. Can become agitated in the evenings.',
        dependencyScore: 85, dependencyLevel: 'Very High'
      },
      {
        name: 'Dorothy Hughes', dateOfBirth: new Date('1945-01-14'), roomNumber: '106',
        allergies: ['Penicillin', 'Sulfa drugs'], medicalConditions: ['Arthritis', 'Depression'],
        emergencyContact: { name: 'Philip Hughes', phone: '07711000006', relationship: 'Son' },
        dietaryRequirements: 'Vegetarian', mobilityStatus: 'Independent', status: 'Stable',
        photo: 'https://randomuser.me/api/portraits/women/75.jpg',
        notes: 'Enjoys art classes and socialising in the common room.',
        dependencyScore: 30, dependencyLevel: 'Low'
      },
      {
        name: 'Arthur Thompson', dateOfBirth: new Date('1937-06-03'), roomNumber: '107',
        allergies: [], medicalConditions: ['Stroke (2023)', 'Aphasia', 'Hypertension'],
        emergencyContact: { name: 'Jean Thompson', phone: '07711000007', relationship: 'Wife' },
        dietaryRequirements: 'Soft Food', mobilityStatus: 'Bedbound', status: 'Critical',
        photo: 'https://randomuser.me/api/portraits/men/77.jpg',
        notes: 'Limited verbal communication post-stroke. Responds to visual cues.',
        dependencyScore: 90, dependencyLevel: 'Very High'
      },
      {
        name: 'Patricia Evans', dateOfBirth: new Date('1943-12-19'), roomNumber: '108',
        allergies: ['NSAIDs'], medicalConditions: ['Chronic Kidney Disease', 'Anaemia'],
        emergencyContact: { name: 'Susan Evans', phone: '07711000008', relationship: 'Daughter' },
        dietaryRequirements: 'Low Sodium', mobilityStatus: 'Needs Assistance', status: 'Stable',
        photo: 'https://randomuser.me/api/portraits/women/65.jpg',
        notes: 'Fluid intake must be carefully monitored — max 1.5L per day.',
        dependencyScore: 45, dependencyLevel: 'Moderate'
      }
    ]);

    const hoursAgo = (h) => new Date(Date.now() - h * 60 * 60 * 1000);
    const daysAgo = (d) => new Date(Date.now() - d * 24 * 60 * 60 * 1000);

    // ── Create Care Records ──
    await CareRecord.insertMany([
      { residentId: residents[0]._id, staffId: admin._id, type: 'medication', notes: 'Morning insulin administered. Blood glucose 7.2 mmol/L.', medicationAdministered: 'Insulin Glargine 10 units', status: 'completed', timestamp: hoursAgo(2) },
      { residentId: residents[0]._id, staffId: worker._id, type: 'meal', notes: 'Breakfast consumed well. Good appetite this morning.', mealConsumed: 'Porridge, orange juice, toast', status: 'completed', timestamp: hoursAgo(3) },
      { residentId: residents[0]._id, staffId: worker._id, type: 'observation', notes: 'Resident alert and in good spirits. Blood pressure 128/82.', dailyAssessment: 'Good condition — stable', status: 'completed', timestamp: hoursAgo(4) },
      { residentId: residents[0]._id, staffId: admin._id, type: 'personal_care', notes: 'Morning personal care completed. Assisted with washing and dressing.', status: 'completed', timestamp: daysAgo(1) },

      { residentId: residents[1]._id, staffId: worker._id, type: 'meal', notes: 'Soft food breakfast — approximately 70%. Encouraged fluid intake.', mealConsumed: 'Soft porridge, thickened juice', status: 'completed', timestamp: hoursAgo(2) },
      { residentId: residents[1]._id, staffId: admin._id, type: 'medication', notes: 'Morning medication administered. Resident initially confused but accepted with reassurance.', medicationAdministered: 'Aricept 10mg, Calcium supplement', status: 'completed', timestamp: hoursAgo(3) },
      { residentId: residents[1]._id, staffId: admin._id, type: 'incident', notes: 'Resident became distressed at 18:30 during evening meal. Sundowning behaviour. Settled after 25 minutes with music.', status: 'completed', timestamp: daysAgo(1) },

      { residentId: residents[2]._id, staffId: worker._id, type: 'activity', notes: 'Morning garden walk — 20 minutes. Good pace, no breathlessness.', activityPerformed: 'Garden walk — 20 minutes', status: 'completed', timestamp: hoursAgo(2) },
      { residentId: residents[2]._id, staffId: admin._id, type: 'medication', notes: 'Morning inhalers administered. Peak flow 380.', medicationAdministered: 'Salbutamol inhaler, Tiotropium inhaler', status: 'completed', timestamp: hoursAgo(3) },
      { residentId: residents[2]._id, staffId: worker._id, type: 'observation', notes: 'Breathing stable. Oxygen saturation 96%. Resident chatty and engaged.', dailyAssessment: 'Good condition — COPD stable', status: 'completed', timestamp: hoursAgo(4) },

      { residentId: residents[3]._id, staffId: worker._id, type: 'personal_care', notes: 'Morning care provided. Tremors more pronounced today — took additional time.', status: 'completed', timestamp: hoursAgo(2) },
      { residentId: residents[3]._id, staffId: admin._id, type: 'medication', notes: 'Parkinson\'s medication administered on time. Critical to maintain 8am schedule.', medicationAdministered: 'Levodopa/Carbidopa 100/25mg', status: 'completed', timestamp: hoursAgo(3) },
      { residentId: residents[3]._id, staffId: worker._id, type: 'observation', notes: 'Anxiety elevated today. Expressed worry about upcoming family visit.', dailyAssessment: 'Tremors increased — anxiety noted', status: 'completed', timestamp: daysAgo(1) },

      { residentId: residents[4]._id, staffId: admin._id, type: 'medication', notes: 'Complex medication regime administered. All medications taken successfully.', medicationAdministered: 'Aricept 5mg, Amlodipine 5mg, Metformin 500mg', status: 'completed', timestamp: hoursAgo(2) },
      { residentId: residents[4]._id, staffId: worker._id, type: 'personal_care', notes: 'Full personal care. Two staff required. Resident agitated initially but calmed with music.', status: 'completed', timestamp: hoursAgo(3) },
      { residentId: residents[4]._id, staffId: admin._id, type: 'incident', notes: 'Resident attempted to exit wheelchair unsafely at 14:00. Fall prevented. Family notified.', status: 'completed', timestamp: hoursAgo(5) },
      { residentId: residents[4]._id, staffId: worker._id, type: 'observation', notes: 'Monitoring closely after incident. Blood glucose 9.1 — slightly elevated.', dailyAssessment: 'Critical — close monitoring required', status: 'completed', timestamp: hoursAgo(1) },

      { residentId: residents[5]._id, staffId: worker._id, type: 'activity', notes: 'Attended morning art class. Excellent engagement and mood. Created a landscape painting.', activityPerformed: 'Art class — watercolour painting', status: 'completed', timestamp: hoursAgo(2) },
      { residentId: residents[5]._id, staffId: admin._id, type: 'medication', notes: 'Antidepressant administered with breakfast. Resident in positive mood.', medicationAdministered: 'Sertraline 50mg', status: 'completed', timestamp: hoursAgo(3) },
      { residentId: residents[5]._id, staffId: worker._id, type: 'meal', notes: 'Full vegetarian breakfast consumed. Good appetite.', mealConsumed: 'Veggie omelette, fruit salad, herbal tea', status: 'completed', timestamp: hoursAgo(4) },

      { residentId: residents[6]._id, staffId: admin._id, type: 'personal_care', notes: 'Full personal care provided. Two staff required. Wife present.', status: 'completed', timestamp: hoursAgo(2) },
      { residentId: residents[6]._id, staffId: worker._id, type: 'medication', notes: 'Morning medications via PEG tube. All given successfully. Site clean.', medicationAdministered: 'Amlodipine 10mg, Aspirin 75mg via PEG', status: 'completed', timestamp: hoursAgo(3) },
      { residentId: residents[6]._id, staffId: admin._id, type: 'observation', notes: 'Pressure areas checked — no breakdown. Repositioned every 2 hours. Oxygen 97%.', dailyAssessment: 'Critical but stable', status: 'completed', timestamp: hoursAgo(1) },

      { residentId: residents[7]._id, staffId: worker._id, type: 'observation', notes: 'Fluid intake monitored — 650ml by 2pm. On track for 1.5L daily limit.', dailyAssessment: 'Stable — fluid balance good', status: 'completed', timestamp: hoursAgo(2) },
      { residentId: residents[7]._id, staffId: admin._id, type: 'medication', notes: 'Morning medication administered. Erythropoietin injection given.', medicationAdministered: 'Erythropoietin injection, Ferrous Sulphate 200mg', status: 'completed', timestamp: hoursAgo(3) },
      { residentId: residents[7]._id, staffId: worker._id, type: 'meal', notes: 'Low-sodium breakfast consumed fully. Fluid intake 200ml logged.', mealConsumed: 'Poached eggs, low-sodium bread, 200ml water', status: 'completed', timestamp: hoursAgo(4) },
    ]);

    // ── Create Medications ──
    await Medication.insertMany([
      { residentId: residents[0]._id, name: 'Insulin Glargine', dosage: '10 units', frequency: 'Once Daily', route: 'Injection', prescribedBy: 'Dr. Patel', stockLevel: 24, lowStockThreshold: 7, scheduledTimes: ['08:00'], notes: 'Administer subcutaneously. Rotate injection sites.', doseRecords: [{ scheduledTime: '08:00', status: 'administered', notes: 'Given without issues', timestamp: hoursAgo(2) }] },
      { residentId: residents[0]._id, name: 'Metformin', dosage: '500mg', frequency: 'Twice Daily', route: 'Oral', prescribedBy: 'Dr. Patel', stockLevel: 18, lowStockThreshold: 7, scheduledTimes: ['08:00', '20:00'], notes: 'Take with meals.', doseRecords: [{ scheduledTime: '08:00', status: 'administered', notes: '', timestamp: hoursAgo(3) }] },
      { residentId: residents[0]._id, name: 'Amlodipine', dosage: '5mg', frequency: 'Once Daily', route: 'Oral', prescribedBy: 'Dr. Patel', stockLevel: 22, lowStockThreshold: 7, scheduledTimes: ['08:00'], notes: 'Monitor blood pressure. Target <130/80.', doseRecords: [{ scheduledTime: '08:00', status: 'administered', notes: '', timestamp: hoursAgo(2) }] },
      { residentId: residents[1]._id, name: 'Donepezil (Aricept)', dosage: '10mg', frequency: 'Once Daily', route: 'Oral', prescribedBy: 'Dr. Patel', stockLevel: 15, lowStockThreshold: 7, scheduledTimes: ['20:00'], notes: 'Give at bedtime. Monitor for nausea.', doseRecords: [] },
      { residentId: residents[1]._id, name: 'Calcium + Vitamin D', dosage: '1000mg/800IU', frequency: 'Twice Daily', route: 'Oral', prescribedBy: 'Dr. Patel', stockLevel: 20, lowStockThreshold: 7, scheduledTimes: ['08:00', '20:00'], notes: 'For osteoporosis. Give with meals.', doseRecords: [{ scheduledTime: '08:00', status: 'administered', notes: '', timestamp: hoursAgo(3) }] },
      { residentId: residents[2]._id, name: 'Salbutamol Inhaler', dosage: '100mcg 2 puffs', frequency: 'Twice Daily', route: 'Inhaler', prescribedBy: 'Dr. Patel', stockLevel: 1, lowStockThreshold: 2, scheduledTimes: ['08:00', '20:00'], notes: 'VERY LOW STOCK — order immediately.', doseRecords: [{ scheduledTime: '08:00', status: 'administered', notes: 'Good technique. Peak flow 380.', timestamp: hoursAgo(3) }] },
      { residentId: residents[3]._id, name: 'Levodopa/Carbidopa', dosage: '100/25mg', frequency: 'Three Times Daily', route: 'Oral', prescribedBy: 'Dr. Patel', stockLevel: 12, lowStockThreshold: 7, scheduledTimes: ['08:00', '14:00', '20:00'], notes: 'CRITICAL — must be given on time. Delays worsen tremors.', doseRecords: [{ scheduledTime: '08:00', status: 'administered', notes: 'On time', timestamp: hoursAgo(3) }] },
      { residentId: residents[4]._id, name: 'Donepezil (Aricept)', dosage: '5mg', frequency: 'Once Daily', route: 'Oral', prescribedBy: 'Dr. Patel', stockLevel: 6, lowStockThreshold: 7, scheduledTimes: ['08:00'], notes: 'LOW STOCK — reorder required.', doseRecords: [{ scheduledTime: '08:00', status: 'administered', notes: 'Required encouragement', timestamp: hoursAgo(2) }] },
      { residentId: residents[4]._id, name: 'Metformin', dosage: '500mg', frequency: 'Twice Daily', route: 'Oral', prescribedBy: 'Dr. Patel', stockLevel: 14, lowStockThreshold: 7, scheduledTimes: ['08:00', '20:00'], notes: 'Monitor blood glucose. Target 6-8 mmol/L.', doseRecords: [{ scheduledTime: '08:00', status: 'administered', notes: '', timestamp: hoursAgo(2) }] },
      { residentId: residents[5]._id, name: 'Sertraline', dosage: '50mg', frequency: 'Once Daily', route: 'Oral', prescribedBy: 'Dr. Patel', stockLevel: 25, lowStockThreshold: 7, scheduledTimes: ['08:00'], notes: 'Antidepressant. Monitor mood.', doseRecords: [{ scheduledTime: '08:00', status: 'administered', notes: 'Good mood today', timestamp: hoursAgo(3) }] },
      { residentId: residents[7]._id, name: 'Ferrous Sulphate', dosage: '200mg', frequency: 'Twice Daily', route: 'Oral', prescribedBy: 'Dr. Patel', stockLevel: 16, lowStockThreshold: 7, scheduledTimes: ['08:00', '20:00'], notes: 'For anaemia. Monitor haemoglobin.', doseRecords: [{ scheduledTime: '08:00', status: 'administered', notes: '', timestamp: hoursAgo(3) }] },
    ]);

    // ── Create Clinical Notes ──
    await ClinicalNote.insertMany([
      { residentId: residents[0]._id, staffId: admin._id, noteType: 'observation', mood: 'Calm', painLevel: 1, content: 'Mr Smith remains settled and engaged. Completed crossword independently. Blood pressure well controlled. Slight upward trend in blood glucose this week — monitoring closely.', tags: ['diabetes-monitoring', 'blood-pressure', 'stable'], timestamp: hoursAgo(3) },
      { residentId: residents[0]._id, staffId: worker._id, noteType: 'family_visit', mood: 'Happy', painLevel: 0, content: 'Daughter Mary visited for 2 hours. Mr Smith visibly uplifted. They looked at family photographs together. Mary reports improved alertness compared to last month. Family happy with care.', tags: ['family-visit', 'positive-mood'], timestamp: daysAgo(1) },
      { residentId: residents[1]._id, staffId: admin._id, noteType: 'behaviour', mood: 'Confused', painLevel: 0, content: 'Sundowning behaviour again between 18:00-19:30. Resident distressed, asking for late husband. Intervention: dimmed lighting, Frank Sinatra music, one-to-one. Settled after 25 minutes. Recommend GP review for sundowning medication management.', tags: ['sundowning', 'dementia', 'gp-review-needed'], timestamp: daysAgo(1) },
      { residentId: residents[1]._id, staffId: worker._id, noteType: 'observation', mood: 'Calm', painLevel: 2, content: 'Morning assessment: Mrs Doe comfortable and calm. Ate 70% of soft breakfast. Recognised care staff today — positive sign. Long-term memory intact — spoke coherently about teaching career.', tags: ['dementia-assessment', 'recognition'], timestamp: hoursAgo(4) },
      { residentId: residents[3]._id, staffId: worker._id, noteType: 'observation', mood: 'Anxious', painLevel: 4, content: 'Tremors noticeably worse today. Mrs Wilson anxious about upcoming neurologist appointment. Warm compress applied to right hand — some relief. Physiotherapy booked for tomorrow.', tags: ['tremors-increased', 'anxiety', 'pain-management'], timestamp: hoursAgo(3) },
      { residentId: residents[4]._id, staffId: admin._id, noteType: 'medical', mood: 'Agitated', painLevel: 3, content: 'Incident at 14:00 — Mr Brown attempted to self-transfer from wheelchair. Fall prevented. Resident calmed with family photographs. Falls risk updated to very high. Family notified at 15:30. GP to be informed next round.', tags: ['fall-risk', 'incident', 'family-notified'], timestamp: hoursAgo(5) },
      { residentId: residents[4]._id, staffId: worker._id, noteType: 'observation', mood: 'Calm', painLevel: 2, content: 'Evening review post-incident. Blood glucose 9.1 — slightly elevated. Comfortable in bed. Two-hourly repositioning in place. No skin breakdown detected. Oxygen 95%.', tags: ['post-incident', 'blood-glucose', 'pressure-areas'], timestamp: hoursAgo(1) },
      { residentId: residents[5]._id, staffId: worker._id, noteType: 'behaviour', mood: 'Happy', painLevel: 1, content: 'Mrs Hughes in excellent spirits. Participated enthusiastically in art class — very proud of watercolour landscape. Sociable at lunch — initiated conversation with three residents. Marked improvement from last week. Antidepressant clearly effective.', tags: ['positive-mood', 'social-engagement', 'medication-effective'], timestamp: hoursAgo(2) },
      { residentId: residents[6]._id, staffId: admin._id, noteType: 'medical', mood: 'Calm', painLevel: 2, content: 'Mr Thompson bedbound following stroke. Communication via eye contact and hand pressure. Wife Jean present 4 hours — clearly comforting. PEG site clean. No respiratory infection signs. Physio assessment due next week.', tags: ['post-stroke', 'peg-care', 'family-present'], timestamp: hoursAgo(2) },
      { residentId: residents[7]._id, staffId: admin._id, noteType: 'medical', mood: 'Calm', painLevel: 1, content: 'Fluid balance: 850ml by 3pm — within 1.5L limit. Mrs Evans managing restriction very well. eGFR stable at 28. Haemoglobin 9.2 — anaemia improving. Nephrology appointment in 3 weeks.', tags: ['fluid-balance', 'kidney-disease', 'anaemia-improving'], timestamp: hoursAgo(2) },
    ]);

    // ── Create Alerts ──
    await Alert.insertMany([
      { residentId: residents[1]._id, type: 'medication_due', message: 'Evening medication due — Jane Doe, Room 102 (Donepezil 10mg at 20:00)', severity: 'high', status: 'active', timestamp: hoursAgo(1) },
      { residentId: residents[4]._id, type: 'incident', message: 'Fall prevention incident — George Brown, Room 105. Attempted unsafe transfer at 14:00. Close monitoring required.', severity: 'high', status: 'active', timestamp: hoursAgo(5) },
      { residentId: residents[3]._id, type: 'overdue_task', message: 'Physiotherapy session overdue — Margaret Wilson, Room 104', severity: 'medium', status: 'active', timestamp: hoursAgo(2) },
      { residentId: residents[2]._id, type: 'general', message: 'URGENT: Low medication stock — Salbutamol Inhaler for David Lee (Room 103). Only 1 dose remaining.', severity: 'high', status: 'active', timestamp: hoursAgo(1) },
      { residentId: residents[4]._id, type: 'general', message: 'Low medication stock — Donepezil for George Brown (Room 105). Only 6 doses remaining.', severity: 'medium', status: 'active', timestamp: hoursAgo(2) },
      { residentId: residents[6]._id, type: 'overdue_task', message: 'Pressure area repositioning due — Arthur Thompson, Room 107', severity: 'medium', status: 'active', timestamp: hoursAgo(0.5) },
    ]);

    // ── Create Messages ──
    await Message.insertMany([
      { senderId: admin._id, recipientId: worker._id, content: 'Sarah — please monitor Jane Doe (Room 102) closely this evening. She had a sundowning episode last night around 18:30. Make sure familiar music is playing from 17:00 onwards. Thank you.', isRead: false, timestamp: hoursAgo(4) },
      { senderId: worker._id, recipientId: admin._id, content: 'George Brown (Room 105) had a near-fall incident this afternoon. Care notes updated and observation frequency increased. Can you inform the family and update the falls risk assessment?', isRead: true, timestamp: hoursAgo(3) },
      { senderId: manager._id, recipientId: admin._id, content: 'Please ensure David Lee\'s Salbutamol inhaler is reordered urgently — only 1 dose left. Also arrange a GP review for George Brown\'s elevated blood glucose (9.1 this evening).', isRead: false, timestamp: hoursAgo(2) },
      { senderId: admin._id, recipientId: manager._id, content: 'Medication reorder submitted for David Lee. GP review for George Brown requested for tomorrow morning. Also noting Margaret Wilson\'s tremors have worsened — worth reviewing Levodopa timing.', isRead: false, timestamp: hoursAgo(1) },
      { senderId: worker._id, recipientId: admin._id, content: 'Evening handover: Arthur Thompson repositioned at 20:00. Patricia Evans fluid balance 1.1L — within limit. Dorothy Hughes had a great day. All residents settled. Night team briefed.', isRead: false, timestamp: hoursAgo(0.5) },
    ]);

    res.json({
      message: 'Demo data seeded successfully',
      summary: {
        residents: 8, staff: 3,
        careRecords: 25, medications: 11,
        clinicalNotes: 10, alerts: 6, messages: 5
      }
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;