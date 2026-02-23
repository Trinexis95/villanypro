import axios from "axios";

const API_URL = process.env.REACT_APP_BACKEND_URL;

const getAuthHeader = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Dashboard
export const getDashboardStats = () =>
  axios.get(`${API_URL}/api/dashboard/stats`, { headers: getAuthHeader() });

export const getRecentJobs = (limit = 5) =>
  axios.get(`${API_URL}/api/dashboard/recent-jobs?limit=${limit}`, { headers: getAuthHeader() });

export const getRevenueChart = () =>
  axios.get(`${API_URL}/api/dashboard/revenue-chart`, { headers: getAuthHeader() });

// Customers
export const getCustomers = () =>
  axios.get(`${API_URL}/api/customers`, { headers: getAuthHeader() });

export const getCustomer = (id) =>
  axios.get(`${API_URL}/api/customers/${id}`, { headers: getAuthHeader() });

export const createCustomer = (data) =>
  axios.post(`${API_URL}/api/customers`, data, { headers: getAuthHeader() });

export const updateCustomer = (id, data) =>
  axios.put(`${API_URL}/api/customers/${id}`, data, { headers: getAuthHeader() });

export const deleteCustomer = (id) =>
  axios.delete(`${API_URL}/api/customers/${id}`, { headers: getAuthHeader() });

// Jobs
export const getJobs = (status) => {
  const params = status ? `?status=${status}` : "";
  return axios.get(`${API_URL}/api/jobs${params}`, { headers: getAuthHeader() });
};

export const getJob = (id) =>
  axios.get(`${API_URL}/api/jobs/${id}`, { headers: getAuthHeader() });

export const createJob = (data) =>
  axios.post(`${API_URL}/api/jobs`, data, { headers: getAuthHeader() });

export const updateJob = (id, data) =>
  axios.put(`${API_URL}/api/jobs/${id}`, data, { headers: getAuthHeader() });

export const deleteJob = (id) =>
  axios.delete(`${API_URL}/api/jobs/${id}`, { headers: getAuthHeader() });

// Quotes
export const getQuotes = () =>
  axios.get(`${API_URL}/api/quotes`, { headers: getAuthHeader() });

export const getQuote = (id) =>
  axios.get(`${API_URL}/api/quotes/${id}`, { headers: getAuthHeader() });

export const createQuote = (data) =>
  axios.post(`${API_URL}/api/quotes`, data, { headers: getAuthHeader() });

export const updateQuoteStatus = (id, status) =>
  axios.put(`${API_URL}/api/quotes/${id}/status?status=${status}`, {}, { headers: getAuthHeader() });

export const deleteQuote = (id) =>
  axios.delete(`${API_URL}/api/quotes/${id}`, { headers: getAuthHeader() });

export const generateAIQuote = (jobDescription, customerId) =>
  axios.post(`${API_URL}/api/quotes/generate-ai`, { job_description: jobDescription, customer_id: customerId }, { headers: getAuthHeader() });

// Invoices
export const getInvoices = (status) => {
  const params = status ? `?status=${status}` : "";
  return axios.get(`${API_URL}/api/invoices${params}`, { headers: getAuthHeader() });
};

export const getInvoice = (id) =>
  axios.get(`${API_URL}/api/invoices/${id}`, { headers: getAuthHeader() });

export const createInvoice = (data) =>
  axios.post(`${API_URL}/api/invoices`, data, { headers: getAuthHeader() });

export const updateInvoiceStatus = (id, status) =>
  axios.put(`${API_URL}/api/invoices/${id}/status?status=${status}`, {}, { headers: getAuthHeader() });

export const deleteInvoice = (id) =>
  axios.delete(`${API_URL}/api/invoices/${id}`, { headers: getAuthHeader() });

// Inventory
export const getInventory = (category, lowStock) => {
  const params = new URLSearchParams();
  if (category) params.append("category", category);
  if (lowStock) params.append("low_stock", "true");
  const queryString = params.toString();
  return axios.get(`${API_URL}/api/inventory${queryString ? `?${queryString}` : ""}`, { headers: getAuthHeader() });
};

export const getInventoryItem = (id) =>
  axios.get(`${API_URL}/api/inventory/${id}`, { headers: getAuthHeader() });

export const createInventoryItem = (data) =>
  axios.post(`${API_URL}/api/inventory`, data, { headers: getAuthHeader() });

export const updateInventoryItem = (id, data) =>
  axios.put(`${API_URL}/api/inventory/${id}`, data, { headers: getAuthHeader() });

export const deleteInventoryItem = (id) =>
  axios.delete(`${API_URL}/api/inventory/${id}`, { headers: getAuthHeader() });

// Workers
export const getWorkers = () =>
  axios.get(`${API_URL}/api/workers`, { headers: getAuthHeader() });

export const createWorker = (data) =>
  axios.post(`${API_URL}/api/workers`, data, { headers: getAuthHeader() });

export const deleteWorker = (id) =>
  axios.delete(`${API_URL}/api/workers/${id}`, { headers: getAuthHeader() });

// Time Tracking
export const getTimeEntries = (workerId, jobId) => {
  const params = new URLSearchParams();
  if (workerId) params.append("worker_id", workerId);
  if (jobId) params.append("job_id", jobId);
  const queryString = params.toString();
  return axios.get(`${API_URL}/api/time-entries${queryString ? `?${queryString}` : ""}`, { headers: getAuthHeader() });
};

export const createTimeEntry = (data) =>
  axios.post(`${API_URL}/api/time-entries`, data, { headers: getAuthHeader() });

export const deleteTimeEntry = (id) =>
  axios.delete(`${API_URL}/api/time-entries/${id}`, { headers: getAuthHeader() });

// Calendar
export const getCalendarEvents = (startDate, endDate) => {
  const params = new URLSearchParams();
  if (startDate) params.append("start_date", startDate);
  if (endDate) params.append("end_date", endDate);
  const queryString = params.toString();
  return axios.get(`${API_URL}/api/calendar/events${queryString ? `?${queryString}` : ""}`, { headers: getAuthHeader() });
};
