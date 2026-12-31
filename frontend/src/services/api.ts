const API_BASE = '';

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorBody = await response.text().catch(() => 'Unknown error');
    let detail = errorBody;
    try {
      const parsed = JSON.parse(errorBody);
      detail = parsed.detail || errorBody;
    } catch {}
    throw new Error(detail);
  }
  return response.json();
}

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('token');
  if (token) {
    return { Authorization: `Bearer ${token}` };
  }
  return {};
}

export const api = {
  async register(email: string, name: string, password: string, phone?: string): Promise<any> {
    const res = await fetch(`${API_BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, name, password, phone: phone || null }),
    });
    return handleResponse(res);
  },

  async verifyOtp(email: string, otp: string): Promise<any> {
    const res = await fetch(`${API_BASE}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp }),
    });
    return handleResponse(res);
  },

  async resendOtp(email: string): Promise<any> {
    const res = await fetch(`${API_BASE}/api/auth/resend-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    return handleResponse(res);
  },

  async login(email: string, password: string): Promise<any> {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (res.status === 403) {
      const body = await res.json().catch(() => ({}));
      const err: any = new Error(body.detail || 'Email not verified');
      err.email = body.email || email;
      throw err;
    }
    return handleResponse(res);
  },

  async getMe(): Promise<any> {
    const res = await fetch(`${API_BASE}/api/auth/me`, {
      headers: { ...authHeaders() },
    });
    return handleResponse(res);
  },

  async updateProfile(data: { name?: string; phone?: string }): Promise<any> {
    const res = await fetch(`${API_BASE}/api/auth/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(data),
    });
    return handleResponse(res);
  },

  async fetchDashboardSummary(): Promise<any> {
    const res = await fetch(`${API_BASE}/api/dashboard/summary`, {
      headers: { ...authHeaders() },
    });
    const data = await handleResponse<any>(res);
    return {
      ...data,
      total_hours: (data.total_duration_minutes || 0) / 60,
      avg_score: data.average_scores?.overall || 0,
      best_score: data.best_score || data.latest_scores?.[0]?.overall_score || 0,
    };
  },

  async fetchTrends(days: number = 7): Promise<any> {
    const res = await fetch(`${API_BASE}/api/dashboard/trends?days=${days}`, {
      headers: { ...authHeaders() },
    });
    return handleResponse(res);
  },

  async fetchSessions(): Promise<any> {
    const res = await fetch(`${API_BASE}/api/history/sessions`, {
      headers: { ...authHeaders() },
    });
    const data = await handleResponse<any>(res);
    const sessions = (data.sessions || []).map((s: any) => ({
      ...s,
      duration_minutes: s.total_duration_minutes ?? s.duration_minutes ?? 0,
      overall_score: s.avg_overall_score ?? s.overall_score ?? 0,
      notes: s.notes ?? null,
    }));
    return { sessions };
  },

  async fetchSessionDetail(id: number): Promise<any> {
    const res = await fetch(`${API_BASE}/api/history/sessions/${id}`, {
      headers: { ...authHeaders() },
    });
    return handleResponse(res);
  },

  async fetchSessionPosture(id: number): Promise<any> {
    const res = await fetch(`${API_BASE}/api/history/sessions/${id}/posture`, {
      headers: { ...authHeaders() },
    });
    return handleResponse(res);
  },

  async fetchSessionBlinks(id: number): Promise<any> {
    const res = await fetch(`${API_BASE}/api/history/sessions/${id}/blinks`, {
      headers: { ...authHeaders() },
    });
    return handleResponse(res);
  },

  async deleteSession(id: number): Promise<void> {
    const res = await fetch(`${API_BASE}/api/history/sessions/${id}`, {
      method: 'DELETE',
      headers: { ...authHeaders() },
    });
    if (!res.ok) {
      throw new Error(`Failed to delete session: ${res.status}`);
    }
  },

  async updateSessionNotes(id: number, notes: string | null): Promise<any> {
    const res = await fetch(`${API_BASE}/api/history/sessions/${id}/notes`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ notes }),
    });
    return handleResponse(res);
  },

  async fetchRealtime(sessionId: number): Promise<any> {
    const res = await fetch(`${API_BASE}/api/dashboard/realtime/${sessionId}`, {
      headers: { ...authHeaders() },
    });
    return handleResponse(res);
  },

  async fetchAchievements(): Promise<any> {
    const res = await fetch(`${API_BASE}/api/achievements`, {
      headers: { ...authHeaders() },
    });
    return handleResponse(res);
  },

  async fetchAchievementStats(): Promise<any> {
    const res = await fetch(`${API_BASE}/api/achievements/stats`, {
      headers: { ...authHeaders() },
    });
    return handleResponse(res);
  },

  async checkBadges(): Promise<any> {
    const res = await fetch(`${API_BASE}/api/achievements/check`, {
      method: 'POST',
      headers: { ...authHeaders() },
    });
    return handleResponse(res);
  },

  async downloadReport(period: string): Promise<void> {
    const res = await fetch(`${API_BASE}/api/reports/generate?period=${period}`, {
      headers: { ...authHeaders() },
    });
    if (!res.ok) throw new Error('Failed to generate report');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ergoguard-report-${period}-${new Date().toISOString().split('T')[0]}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  },

  async fetchExerciseRecommendations(): Promise<any> {
    const res = await fetch(`${API_BASE}/api/exercises/recommendations`, {
      headers: { ...authHeaders() },
    });
    return handleResponse(res);
  },

  async fetchAllExercises(category?: string): Promise<any> {
    const url = category
      ? `${API_BASE}/api/exercises/all?category=${category}`
      : `${API_BASE}/api/exercises/all`;
    const res = await fetch(url);
    return handleResponse(res);
  },

  async fetchExerciseById(id: string): Promise<any> {
    const res = await fetch(`${API_BASE}/api/exercises/${id}`);
    return handleResponse(res);
  },

  async compareSessions(sessionId1: number, sessionId2: number): Promise<any> {
    const res = await fetch(`${API_BASE}/api/compare?session_id_1=${sessionId1}&session_id_2=${sessionId2}`, {
      headers: { ...authHeaders() },
    });
    return handleResponse(res);
  },

  async findNearbyCare(params: {
    lat: number;
    lon: number;
    radius?: number;
    type?: string;
  }): Promise<any> {
    const query = new URLSearchParams({
      lat: String(params.lat),
      lon: String(params.lon),
      radius: String(params.radius ?? 5000),
      care_type: params.type ?? 'all',
    });
    const res = await fetch(`${API_BASE}/api/consultation/nearby?${query}`, {
      headers: { ...authHeaders() },
    });
    return handleResponse(res);
  },

  async geocodeLocation(query: string): Promise<any> {
    const params = new URLSearchParams({ q: query });
    const res = await fetch(`${API_BASE}/api/consultation/geocode?${params}`, {
      headers: { ...authHeaders() },
    });
    return handleResponse(res);
  },

  async reverseGeocode(lat: number, lon: number): Promise<any> {
    const params = new URLSearchParams({ lat: String(lat), lon: String(lon) });
    const res = await fetch(`${API_BASE}/api/consultation/reverse?${params}`, {
      headers: { ...authHeaders() },
    });
    return handleResponse(res);
  },

  async fetchAppointments(): Promise<any> {
    const res = await fetch(`${API_BASE}/api/consultation/appointments`, {
      headers: { ...authHeaders() },
    });
    return handleResponse(res);
  },

  async createAppointment(payload: any): Promise<any> {
    const res = await fetch(`${API_BASE}/api/consultation/appointments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async cancelAppointment(id: number): Promise<any> {
    const res = await fetch(`${API_BASE}/api/consultation/appointments/${id}/cancel`, {
      method: 'PATCH',
      headers: { ...authHeaders() },
    });
    return handleResponse(res);
  },

  async deleteAppointment(id: number): Promise<any> {
    const res = await fetch(`${API_BASE}/api/consultation/appointments/${id}`, {
      method: 'DELETE',
      headers: { ...authHeaders() },
    });
    return handleResponse(res);
  },

  async fetchSavedProviders(): Promise<any> {
    const res = await fetch(`${API_BASE}/api/consultation/saved-providers`, {
      headers: { ...authHeaders() },
    });
    return handleResponse(res);
  },

  async saveCareProvider(payload: {
    place_id: string;
    name: string;
    kind: string;
    specialty: string | null;
    address: string | null;
    phone: string | null;
    website: string | null;
    opening_hours: string | null;
    emergency: boolean;
    operator: string | null;
    lat: number;
    lon: number;
  }): Promise<any> {
    const res = await fetch(`${API_BASE}/api/consultation/saved-providers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async removeSavedProvider(id: number): Promise<any> {
    const res = await fetch(`${API_BASE}/api/consultation/saved-providers/${id}`, {
      method: 'DELETE',
      headers: { ...authHeaders() },
    });
    return handleResponse(res);
  },

  async fetchEmergencyCard(): Promise<any> {
    const res = await fetch(`${API_BASE}/api/emergency-card`, {
      headers: { ...authHeaders() },
    });
    return handleResponse(res);
  },

  async updateEmergencyCard(payload: {
    full_name: string | null;
    blood_group: string | null;
    date_of_birth: string | null;
    allergies: string | null;
    medical_conditions: string | null;
    medications: string | null;
    emergency_contacts: { name: string; relationship: string | null; phone: string }[];
  }): Promise<any> {
    const res = await fetch(`${API_BASE}/api/emergency-card`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async fetchPrivacySettings(): Promise<any> {
    const res = await fetch(`${API_BASE}/api/privacy/settings`, {
      headers: { ...authHeaders() },
    });
    return handleResponse(res);
  },

  async updatePrivacySettings(data: {
    store_history?: boolean;
    allow_ai_processing?: boolean;
    data_retention_days?: number;
  }): Promise<any> {
    const res = await fetch(`${API_BASE}/api/privacy/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(data),
    });
    return handleResponse(res);
  },

  async exportMyData(format: 'json' | 'csv'): Promise<void> {
    const res = await fetch(`${API_BASE}/api/privacy/export?format=${format}`, {
      headers: { ...authHeaders() },
    });
    if (!res.ok) {
      throw new Error('Failed to export data');
    }
    const stamp = new Date().toISOString().split('T')[0];
    let blob: Blob;
    if (format === 'json') {
      const payload = await res.json();
      payload.local_preferences = {
        theme: localStorage.getItem('theme'),
        language: localStorage.getItem('ergoguard_language'),
        soundEnabled: localStorage.getItem('soundEnabled'),
        volume: localStorage.getItem('volume'),
      };
      blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    } else {
      blob = await res.blob();
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ergoguard-data-export-${stamp}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  },

  async clearHealthData(): Promise<any> {
    const res = await fetch(`${API_BASE}/api/privacy/data`, {
      method: 'DELETE',
      headers: { ...authHeaders() },
    });
    return handleResponse(res);
  },

  async deleteAccount(password: string): Promise<any> {
    const res = await fetch(`${API_BASE}/api/privacy/account`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ password }),
    });
    return handleResponse(res);
  },

  async chatWithAssistant(
    message: string,
    history: { role: string; content: string }[],
    language: string = 'en'
  ): Promise<any> {
    const res = await fetch(`${API_BASE}/api/assistant/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ message, history, language }),
    });
    return handleResponse(res);
  },
};
