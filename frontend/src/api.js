import axios from 'axios';

const API = axios.create({ baseURL: '/api' });

// Attach JWT token to every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auth
export const login = (data) => API.post('/auth/login', data);
export const register = (data) => API.post('/auth/register', data);
export const getMe = () => API.get('/auth/me');
export const seedData = () => API.post('/auth/seed');

// Dashboard
export const getDashboard = () => API.get('/dashboard');

// Residents
export const getResidents = () => API.get('/residents');
export const getResident = (id) => API.get(`/residents/${id}`);
export const createResident = (data) => API.post('/residents', data);
export const updateResident = (id, data) => API.put(`/residents/${id}`, data);
export const deleteResident = (id) => API.delete(`/residents/${id}`);

// Care Records
export const getCareRecords = (params) => API.get('/carerecords', { params });
export const createCareRecord = (data) => API.post('/carerecords', data);
export const updateCareRecord = (id, data) => API.put(`/carerecords/${id}`, data);
export const deleteCareRecord = (id) => API.delete(`/carerecords/${id}`);

// Alerts
export const getAlerts = () => API.get('/alerts');
export const createAlert = (data) => API.post('/alerts', data);
export const resolveAlert = (id) => API.put(`/alerts/${id}/resolve`);

// Handover
export const getHandover = () => API.get('/handover');

// Staff
export const getStaff = () => API.get('/staff');
export const createStaff = (data) => API.post('/staff', data);
export const updateStaff = (id, data) => API.put(`/staff/${id}`, data);
export const deactivateStaff = (id) => API.delete(`/staff/${id}`);

// Messages
export const getInbox = () => API.get('/messages/inbox');
export const getSent = () => API.get('/messages/sent');
export const sendMessage = (data) => API.post('/messages', data);
export const markRead = (id) => API.put(`/messages/${id}/read`);

// Clinical Notes
export const getNotes = (residentId) => API.get(`/notes/${residentId}`);
export const createNote = (data) => API.post('/notes', data);
export const deleteNote = (id) => API.delete(`/notes/${id}`);

// Monitoring
export const getMonitoring = () => API.get('/monitoring');


// Care Plans
export const getCarePlan = (residentId) => API.get(`/careplans/${residentId}`);
export const createCarePlan = (data) => API.post('/careplans', data);
export const updateCarePlan = (residentId, data) => API.put(`/careplans/${residentId}`, data);
export const addCarePlanTask = (residentId, task) => API.post(`/careplans/${residentId}/tasks`, task);
export const deleteCarePlanTask = (residentId, taskId) => API.delete(`/careplans/${residentId}/tasks/${taskId}`);

// Medications (MAR)
export const getMedications = (residentId) => API.get(`/medications/${residentId}`);
export const addMedication = (data) => API.post('/medications', data);
export const recordDose = (id, data) => API.post(`/medications/${id}/dose`, data);
export const updateMedication = (id, data) => API.put(`/medications/${id}`, data);
export const deleteMedication = (id) => API.delete(`/medications/${id}`);

// Compliance
export const getCompliance = () => API.get('/compliance');

// Audit Logs
export const getAuditLogs = (params) => API.get('/auditlogs', { params });
export const getEntityAuditLogs = (entityId) => API.get(`/auditlogs/entity/${entityId}`);


// Wellbeing
export const getWellbeing = (residentId) => API.get(`/wellbeing/${residentId}`);
export const recordWellbeing = (residentId, data) => API.post(`/wellbeing/${residentId}`, data);

// Vital Signs
export const getVitals = (residentId) => API.get(`/vitals/${residentId}`);
export const getLatestVitals = (residentId) => API.get(`/vitals/${residentId}/latest`);
export const recordVitals = (data) => API.post('/vitals', data);
export const deleteVitals = (id) => API.delete(`/vitals/${id}`);

// Housekeeping
export const getHousekeeping = (params) => API.get('/housekeeping', { params });
export const createHousekeepingTask = (data) => API.post('/housekeeping', data);
export const updateHousekeepingTask = (id, data) => API.put(`/housekeeping/${id}`, data);
export const deleteHousekeepingTask = (id) => API.delete(`/housekeeping/${id}`);