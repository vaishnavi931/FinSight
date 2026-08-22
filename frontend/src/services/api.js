const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

const getHeaders = (extra = {}) => {
  const token = localStorage.getItem('token');

  const headers = {
    ...extra,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return headers;
};

const handleUnauthorized = (response) => {
  if (response.status === 401) {
    localStorage.clear();
    window.location.href = '/login';
    return true;
  }

  return false;
};

export const documentService = {
  // =========================
  // LOGIN
  // =========================
  async login(username, password) {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: username.trim(),
        password,
      }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));

      throw new Error(
        errData.detail || 'Invalid username or password.'
      );
    }

    const data = await response.json();

    localStorage.setItem('token', data.token);
    localStorage.setItem('username', data.username);
    localStorage.setItem('role', data.role);

    return data;
  },

  // =========================
  // SIGN UP
  // =========================
  async signup(username, password) {
    const response = await fetch(`${API_BASE_URL}/auth/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: username.trim(),
        password,
      }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.detail || 'Unable to create account.'
      );
    }

    return data;
  },

  // =========================
  // LOGOUT
  // =========================
  async logout() {
    const token = localStorage.getItem('token');

    if (token) {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: getHeaders(),
      }).catch(() => {});
    }

    localStorage.removeItem('token');
    localStorage.removeItem('username');
    localStorage.removeItem('role');
  },

  // =========================
  // DOCUMENTS
  // =========================
  async getDocuments(type = 'All', status = 'All') {
    const params = new URLSearchParams();

    if (type !== 'All') {
      params.append('document_type', type);
    }

    if (status !== 'All') {
      params.append('validation_status', status);
    }

    const response = await fetch(
      `${API_BASE_URL}/documents?${params.toString()}`,
      {
        headers: getHeaders(),
      }
    );

    if (handleUnauthorized(response)) {
      return;
    }

    if (!response.ok) {
      throw new Error('Failed to fetch documents');
    }

    return response.json();
  },

  // =========================
  // UPLOAD DOCUMENTS
  // =========================
  async uploadDocuments(files) {
    const formData = new FormData();

    for (const file of files) {
      formData.append('files', file);
    }

    const response = await fetch(
      `${API_BASE_URL}/documents/upload`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: formData,
      }
    );

    if (handleUnauthorized(response)) {
      return;
    }

    if (!response.ok) {
      throw new Error('Failed to upload documents');
    }

    return response.json();
  },

  // =========================
  // DOCUMENT ANALYSIS
  // =========================
  async getDocumentAnalysis(id) {
    const response = await fetch(
      `${API_BASE_URL}/documents/${id}/analysis`,
      {
        headers: getHeaders(),
      }
    );

    if (handleUnauthorized(response)) {
      return;
    }

    if (!response.ok) {
      throw new Error('Failed to fetch document analysis');
    }

    return response.json();
  },

  // =========================
  // DASHBOARD
  // =========================
  async getDashboardSummary() {
    const response = await fetch(
      `${API_BASE_URL}/dashboard/summary`,
      {
        headers: getHeaders(),
      }
    );

    if (handleUnauthorized(response)) {
      return;
    }

    if (!response.ok) {
      throw new Error('Failed to fetch dashboard summary');
    }

    return response.json();
  },

  // =========================
  // VALIDATION
  // =========================
  async getValidationIssues() {
    const response = await fetch(
      `${API_BASE_URL}/validation/issues`,
      {
        headers: getHeaders(),
      }
    );

    if (handleUnauthorized(response)) {
      return;
    }

    if (!response.ok) {
      throw new Error('Failed to fetch validation issues');
    }

    return response.json();
  },

  // =========================
  // PROFILES
  // =========================
  async getProfiles() {
    const response = await fetch(
      `${API_BASE_URL}/profiles`,
      {
        headers: getHeaders(),
      }
    );

    if (handleUnauthorized(response)) {
      return;
    }

    if (!response.ok) {
      throw new Error('Failed to fetch profiles');
    }

    return response.json();
  },

  // =========================
  // DELETE DOCUMENT
  // =========================
  async deleteDocument(id) {
    const response = await fetch(
      `${API_BASE_URL}/documents/${id}`,
      {
        method: 'DELETE',
        headers: getHeaders(),
      }
    );

    if (handleUnauthorized(response)) {
      return;
    }

    if (!response.ok) {
      throw new Error('Failed to delete document');
    }

    return response.json();
  },

  // =========================
  // DELETE PROFILE
  // =========================
  async deleteProfile(id) {
    const response = await fetch(
      `${API_BASE_URL}/profiles/${id}`,
      {
        method: 'DELETE',
        headers: getHeaders(),
      }
    );

    if (handleUnauthorized(response)) {
      return;
    }

    if (!response.ok) {
      throw new Error('Failed to delete profile');
    }

    return response.json();
  },
};