import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  timeout: 60000,
});

// ── Auth ──────────────────────────────────────────────────────────────────────
export const createUser = (data) => api.post('/api/users', data);
export const loginUser = (email, password) =>
  api.post(`/api/users/login?email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`);
export const getUser = (userId) => api.get(`/api/users/${userId}`);

// ── Chat ──────────────────────────────────────────────────────────────────────
export const sendChat = (data) => api.post('/api/chat', data);

// ── Study Plan ────────────────────────────────────────────────────────────────
export const createStudyPlan = (data) => api.post('/api/study-plan', data);
export const getStudyPlans = (userId) => api.get(`/api/study-plan/${userId}`);
export const markDayComplete = (planId, day, userId) =>
  api.patch(`/api/study-plan/${planId}/complete-day?day=${day}&user_id=${userId}`);

// ── Quiz ──────────────────────────────────────────────────────────────────────
export const generateQuiz = (data) => api.post('/api/quiz/generate', data);
export const submitQuiz = (data) => api.post('/api/quiz/submit', data);
export const getQuizHistory = (userId, subject) =>
  api.get(`/api/quiz/history/${userId}${subject ? `?subject=${subject}` : ''}`);

// ── Progress ──────────────────────────────────────────────────────────────────
export const getProgress = (userId) => api.get(`/api/progress/${userId}`);
export const getMotivation = (userId) => api.get(`/api/progress/${userId}/motivation`);

// ── Upload ────────────────────────────────────────────────────────────────────
export const uploadDocument = (file, userId) => {
  const form = new FormData();
  form.append('file', file);
  form.append('user_id', userId);
  return api.post('/api/upload', form);
};
export const getUserSources = (userId) => api.get(`/api/upload/${userId}/sources`);
