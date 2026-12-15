/**
 * API Service - Handles all communication with the backend
 * Base URL: http://127.0.0.1:8001
 */

const configuredApiUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;
const API_HOST = window.location.hostname === "localhost" ? "localhost" : "127.0.0.1";
const API_BASE_URL = (configuredApiUrl || `http://${API_HOST}:8001`).replace(/\/$/, "");

// Types
export interface OptimizationRequest {
  policy_id?: number;
  ft_max_units?: number;
  pt_max_units?: number;
  overload_limit?: number;
  specialization_required?: boolean;
  consecutive_limit?: number;
  balance_priority?: number;
  utilization_target?: number;
}

export interface AllocationDetail {
  faculty_name: string;
  section_code: string;
  subject_name: string;
  units: number;
  match_quality: number;
  match_level: "Exact" | "Partial" | "Unmatched";
  explanation: string;
  approval_status: "pending" | "approved" | "flagged";
}

export interface OptimizationResponse {
  run_id: string;
  timestamp: string;
  status: "success" | "partial" | "failed";
  allocations: AllocationDetail[];
  total_fitness: number;
  avg_match_quality: number;
  total_conflicts: number;
  facultyWithConflicts: string[];
  metrics: Record<string, any>;
}

export interface QualificationData {
  id?: number;
  faculty_id?: number;
  degree: string;
  specialization: string;
  institution: string;
  year_awarded: number;
  proficiency_level?: number;
}

export interface AvailabilityData {
  id?: number;
  faculty_id?: number;
  day_of_week: number;
  start_time: string;
  end_time: string;
  recurring?: boolean;
}

export interface FacultyCreatePayload {
  employee_id: string;
  full_name: string;
  employment_type: "full-time" | "part-time";
  tenure_status: string;
  max_units: number;
  overload_allowed: number;
  available: boolean;
  qualifications: QualificationData[];
  availability: AvailabilityData[];
}

export interface FacultyData {
  id: number;
  employee_id: string;
  full_name: string;
  employment_type: "full-time" | "part-time";
  tenure_status: string;
  max_units: number;
  available: boolean;
}

export interface FacultyProfileData extends FacultyData {
  user_id?: number | null;
  created_at?: string;
  overload_allowed: number | boolean;
  qualifications: QualificationData[];
  availability: AvailabilityData[];
}

export interface PolicyProfile {
  id: number;
  name: string;
  ft_max_units: number;
  pt_max_units: number;
  overload_limit: number;
  specialization_required: boolean;
  consecutive_limit: number;
  balance_priority: number;
  active: boolean;
  version: number;
  created_at: string;
}

export interface ScenarioRecord {
  id: number;
  name: string;
  configuration: Record<string, unknown>;
  last_result: Record<string, unknown> | null;
  last_run_id: string | null;
  created_by: number;
  created_at: string;
  updated_at: string;
}

export interface ScenarioPayload {
  name: string;
  configuration: Record<string, unknown>;
}

export interface KPIHistory {
  timestamp: string;
  faculty_utilization: number;
  avg_match_quality: number;
  conflict_frequency: number;
}

// Helper function for API calls
export interface AuthUser {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: string;
}

interface AuthResponse {
  authenticated: boolean;
  csrf_token: string;
  user: AuthUser;
}

let csrfToken: string | null = null;
let cachedUser: AuthUser | null = null;

async function apiCall<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers = new Headers(options.headers);
  const method = (options.method || "GET").toUpperCase();

  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (!["GET", "HEAD", "OPTIONS"].includes(method) && csrfToken) {
    headers.set("X-CSRF-Token", csrfToken);
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    const detail = typeof error.detail === "string"
      ? error.detail
      : `API error: ${response.status} ${response.statusText}`;
    throw new Error(detail);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

export async function login(identity: string, password: string): Promise<AuthUser> {
  const result = await apiCall<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ identity, password }),
  });

  csrfToken = result.csrf_token;
  cachedUser = result.user;
  return result.user;
}

export async function getCurrentUser(): Promise<AuthUser> {
  const result = await apiCall<AuthResponse>("/auth/me");
  csrfToken = result.csrf_token;
  cachedUser = result.user;
  return result.user;
}

export function getCachedUser(): AuthUser | null {
  return cachedUser;
}

export async function logout(): Promise<void> {
  await apiCall<{ authenticated: boolean }>("/auth/logout", {
    method: "POST",
  });

  csrfToken = null;
  cachedUser = null;
}

// Health Check
export async function getHealth() {
  return apiCall("/health");
}

// Workload Optimization
export async function runOptimization(request: OptimizationRequest) {
  return apiCall<OptimizationResponse>("/api/workload/optimize", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export async function simulateOptimization(request: OptimizationRequest) {
  return apiCall<OptimizationResponse>("/api/workload/simulate", {
    method: "POST",
    body: JSON.stringify(request),
  });
}
export async function getPolicyProfiles() {
  return apiCall<PolicyProfile[]>("/api/workload/policy-profiles");
}

export async function getScenarios() {
  return apiCall<ScenarioRecord[]>("/api/scenarios/");
}

export async function createScenario(data: ScenarioPayload) {
  return apiCall<ScenarioRecord>("/api/scenarios/", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateScenario(id: number, data: Partial<ScenarioPayload>) {
  return apiCall<ScenarioRecord>(`/api/scenarios/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteScenario(id: number) {
  return apiCall<void>(`/api/scenarios/${id}`, {
    method: "DELETE",
  });
}
export async function getAllocations(runId: string) {
  return apiCall<AllocationDetail[]>(`/api/workload/allocations?run_id=${encodeURIComponent(runId)}`);
}

export async function updateAllocationStatus(
  allocationId: number,
  status: "pending" | "approved" | "flagged"
) {
  return apiCall(`/api/workload/allocations/${allocationId}/status?status=${encodeURIComponent(status)}`, {
    method: "PUT",
  });
}

// Faculty Management
export async function getFaculty() {
  return apiCall<FacultyData[]>("/api/faculty/");
}

export async function getFacultyById(id: number) {
  return apiCall<FacultyProfileData>(`/api/faculty/${id}`);
}

export async function createFaculty(data: FacultyCreatePayload) {
  return apiCall<FacultyProfileData>("/api/faculty/", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateFaculty(id: number, data: FacultyCreatePayload) {
  return apiCall<FacultyProfileData>(`/api/faculty/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteFaculty(id: number) {
  return apiCall(`/api/faculty/${id}`, {
    method: "DELETE",
  });
}

// Curriculum
export async function getSubjects() {
  return apiCall("/api/curriculum/subjects");
}

export async function getSections(semester?: string) {
  const url = semester
    ? `/api/curriculum/sections?semester=${encodeURIComponent(semester)}`
    : "/api/curriculum/sections";
  return apiCall(url);
}

// Analytics
export async function getKPIHistory() {
  return apiCall<KPIHistory[]>("/api/analytics/kpi-history");
}

export async function getConflictAnalysis() {
  return apiCall("/api/analytics/conflict-analysis");
}

// Reports
export async function getWorkloadSummary() {
  return apiCall("/api/reports/workload-summary");
}

export async function downloadWorkloadSummary() {
  const response = await fetch(`${API_BASE_URL}/api/reports/workload-summary.csv`, { credentials: "include" });
  if (!response.ok) {
    throw new Error("Failed to download report");
  }
  return response.blob();
}

// Institutional
export async function getInstitutionalSnapshot() {
  return apiCall("/api/institutional/snapshot");
}



