export interface PostureData {
  neck_angle: number;
  shoulder_angle: number;
  spine_angle: number;
  is_good_posture: boolean;
  feedback: string;
}

export interface EyeBlinkData {
  ear_value: number;
  is_blink: boolean;
  blink_count: number;
  blink_rate: number;
  total_blinks: number;
}

export interface DiseaseRiskData {
  cervical_spondylosis: number;
  carpal_tunnel: number;
  text_neck: number;
  scoliosis_risk: number;
  lower_back_pain: number;
  overall_risk_score: number;
  recommendations: string[];
}

export interface ScoreData {
  overall: number;
  posture: number;
  eye_blink: number;
  disease_risk: number;
  grade: string;
  breakdown: {
    posture_weight: number;
    eye_blink_weight: number;
    disease_risk_weight: number;
  };
  recommendations: string[];
}

export interface AnalysisResult {
  type: string;
  posture: PostureData;
  eye_blink: EyeBlinkData;
  disease_risk: DiseaseRiskData;
  scores: ScoreData;
  timestamp: string;
  overlay_frame?: string;
}

export interface SessionSummary {
  id: number;
  created_at: string;
  ended_at: string | null;
  duration_minutes: number;
  overall_score: number;
  notes: string | null;
}

export interface TrendData {
  date: string;
  avg_posture_score: number;
  avg_eye_blink_score: number;
  avg_disease_risk_score: number;
  avg_overall_score: number;
}

export interface ConnectionStats {
  connected: boolean;
  reconnectAttempts: number;
  lastConnected: Date | null;
}

export interface User {
  id: number;
  email: string;
  name: string;
  phone: string | null;
  is_verified: boolean;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  earned: boolean;
  earned_at: string | null;
}

export interface AchievementStats {
  current_streak: number;
  best_streak: number;
  total_sessions: number;
  total_hours: number;
}

export interface ExerciseStep {
  instruction: string;
  duration_seconds: number;
  tip: string;
}

export interface Exercise {
  id: string;
  name: string;
  category: string;
  difficulty: string;
  duration_seconds: number;
  duration_minutes: number;
  description: string;
  benefits: string[];
  steps: ExerciseStep[];
  step_count: number;
  target_conditions: string[];
  muscle_groups: string[];
  video_url: string;
  video_title: string;
  equipment_needed: string;
  calories_estimate: number;
}

export type CareKind = 'hospital' | 'clinic' | 'doctor';

export type CareFilter = 'all' | CareKind;

export interface CarePlace {
  id: string;
  name: string;
  kind: CareKind;
  specialty: string | null;
  address: string | null;
  phone: string | null;
  website: string | null;
  opening_hours: string | null;
  emergency: boolean;
  operator: string | null;
  lat: number;
  lon: number;
  distance_km: number;
  maps_url: string;
  directions_url: string;
  osm_url: string;
}

export interface SavedCareProvider {
  saved_id: number;
  id: string;
  name: string;
  kind: CareKind;
  specialty: string | null;
  address: string | null;
  phone: string | null;
  website: string | null;
  opening_hours: string | null;
  emergency: boolean;
  operator: string | null;
  lat: number;
  lon: number;
  distance_km?: number;
  maps_url: string;
  directions_url: string;
  osm_url: string;
  saved_at: string | null;
}

export interface SavedCareProviderPayload {
  place_id: string;
  name: string;
  kind: CareKind;
  specialty: string | null;
  address: string | null;
  phone: string | null;
  website: string | null;
  opening_hours: string | null;
  emergency: boolean;
  operator: string | null;
  lat: number;
  lon: number;
}

export interface EmergencyContact {
  name: string;
  relationship: string | null;
  phone: string;
}

export interface EmergencyCardData {
  full_name: string | null;
  blood_group: string | null;
  date_of_birth: string | null;
  allergies: string | null;
  medical_conditions: string | null;
  medications: string | null;
  emergency_contacts: EmergencyContact[];
  updated_at: string | null;
}

export type EmergencyCardPayload = Omit<EmergencyCardData, 'updated_at'>;

export interface NearbyCareResponse {
  location: { lat: number; lon: number };
  radius_m: number;
  care_type: CareFilter;
  results: CarePlace[];
  count: number;
  source: string;
  attribution: string;
  cached: boolean;
  disclaimer: string;
}

export interface GeocodeResult {
  display_name: string;
  lat: number;
  lon: number;
  type: string | null;
}

export interface ReverseGeocodeResult {
  label: string;
  display_name: string;
  lat: number;
  lon: number;
}

export type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';

export interface Appointment {
  id: number;
  place_id: string;
  place_name: string;
  place_kind: CareKind;
  place_address: string | null;
  place_phone: string | null;
  place_lat: number;
  place_lon: number;
  appointment_date: string;
  appointment_time: string;
  reason: string;
  notes: string | null;
  status: AppointmentStatus;
  created_at: string | null;
  updated_at: string | null;
}

export interface AppointmentCreatePayload {
  place_id: string;
  place_name: string;
  place_kind: CareKind;
  place_address: string | null;
  place_phone: string | null;
  place_lat: number;
  place_lon: number;
  appointment_date: string;
  appointment_time: string;
  reason: string;
  notes?: string | null;
}

export type AssistantRole = 'user' | 'assistant';

export interface AssistantMessage {
  id: string;
  role: AssistantRole;
  content: string;
  createdAt: string;
  suggestions?: string[];
  provider?: string;
  language?: string;
}

export interface AssistantChatResponse {
  reply: string;
  suggestions: string[];
  provider: string;
  intent: string;
}
