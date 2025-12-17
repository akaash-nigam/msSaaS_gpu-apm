// API client for GPU Cluster Manager authentication backend (port 8001)

const AUTH_API_BASE = process.env.NEXT_PUBLIC_AUTH_API_URL || 'http://localhost:8001';

interface ApiResponse<T> {
  data?: T;
  error?: string;
}

// Helper function to get auth token from localStorage
function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('auth_token');
}

// Helper function to make authenticated requests
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const token = getAuthToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${AUTH_API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { error: errorData.detail || `HTTP ${response.status}` };
    }

    const data = await response.json();
    return { data };
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Network error' };
  }
}

// ==================== AUTH API ====================

export interface LoginCredentials {
  username: string; // email
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
}

export interface User {
  id: number;
  email: string;
  name: string;
  role: 'admin' | 'user' | 'viewer';
  team: string;
  gpu_quota: number;
  gpu_used: number;
  status: 'active' | 'inactive';
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export const authAPI = {
  async register(data: RegisterData) {
    return apiRequest<{ message: string; user_id: number }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async login(credentials: LoginCredentials) {
    const formData = new URLSearchParams();
    formData.append('username', credentials.username);
    formData.append('password', credentials.password);

    const response = await apiRequest<LoginResponse>('/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData,
    });

    if (response.data) {
      // Store token in localStorage
      localStorage.setItem('auth_token', response.data.access_token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
    }

    return response;
  },

  async getMe() {
    return apiRequest<User>('/auth/me');
  },

  logout() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user');
    }
  },

  getCurrentUser(): User | null {
    if (typeof window === 'undefined') return null;
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },

  isAuthenticated(): boolean {
    return !!getAuthToken();
  },
};

// ==================== USERS API ====================

export interface UserListItem extends User {
  last_login: string | null;
  created_at: string;
}

export const usersAPI = {
  async getUsers() {
    return apiRequest<UserListItem[]>('/users');
  },
};

// ==================== TEAMS API ====================

export interface Team {
  id: number;
  name: string;
  members: number;
  gpu_quota: number;
  gpu_used: number;
  cost_budget: number;
  cost_used: number;
}

export const teamsAPI = {
  async getTeams() {
    return apiRequest<Team[]>('/teams');
  },
};

// ==================== GPU NODES API ====================

export interface GPUNode {
  id: number;
  node_id: string;
  name: string;
  status: 'idle' | 'running' | 'offline';
  gpu_type: string;
  gpu_count: number;
  memory_gb: number;
  utilization: number;
  temperature: number;
  power_draw: number;
}

export const nodesAPI = {
  async getNodes() {
    return apiRequest<GPUNode[]>('/nodes');
  },
};

// ==================== JOBS API ====================

export interface Job {
  id: number;
  job_id: string;
  name: string;
  user_id: number;
  user_name: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  priority: number;
  gpu_count: number;
  docker_image: string;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  duration_seconds: number | null;
}

export interface CreateJobData {
  name: string;
  gpu_count: number;
  docker_image: string;
  command: string;
  priority?: number;
}

export const jobsAPI = {
  async getJobs() {
    return apiRequest<Job[]>('/jobs');
  },

  async createJob(data: CreateJobData) {
    return apiRequest<{ message: string; job_id: string }>('/jobs', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};

// ==================== TEMPLATES API ====================

export interface Template {
  id: number;
  name: string;
  description: string;
  category: 'training' | 'inference' | 'preprocessing' | 'custom';
  framework: string;
  gpu_count: number;
  memory_gb: number;
  docker_image: string;
  command: string;
  env_vars: Record<string, string>;
  volumes: string[];
  created_by: string;
  usage_count: number;
  avg_runtime?: string;
  success_rate?: number;
}

export const templatesAPI = {
  async getTemplates() {
    return apiRequest<Template[]>('/templates');
  },
};

// ==================== MONITORING API ====================

export interface GPUMetric {
  gpu_id: string;
  name: string;
  utilization: number;
  memory_used: number;
  memory_total: number;
  temperature: number;
  power_draw: number;
  power_limit: number;
}

export interface SystemMetrics {
  cpu_percent: number;
  memory_percent: number;
  disk_usage: number;
  network_in: number;
  network_out: number;
}

export interface MonitoringMetrics {
  gpu_metrics: GPUMetric[];
  system_metrics: SystemMetrics;
}

export const monitoringAPI = {
  async getMetrics() {
    return apiRequest<MonitoringMetrics>('/monitoring/metrics');
  },
};

// ==================== ANALYTICS API ====================

export interface CostBreakdown {
  compute_cost: number;
  storage_cost: number;
  network_cost: number;
  total_cost: number;
  cost_per_gpu_hour: number;
}

export interface AnalyticsOverview {
  total_gpus: number;
  active_gpus: number;
  avg_utilization: number;
  total_jobs: number;
  completed_jobs: number;
  failed_jobs: number;
  avg_queue_time: number;
  cost_breakdown: CostBreakdown;
}

export const analyticsAPI = {
  async getOverview() {
    return apiRequest<AnalyticsOverview>('/analytics/overview');
  },
};

// ==================== HEALTH CHECK ====================

export interface HealthCheck {
  status: string;
  timestamp: string;
}

export const healthAPI = {
  async check() {
    return apiRequest<HealthCheck>('/health');
  },
};
