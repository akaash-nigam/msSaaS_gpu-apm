import type {
  ClusterStats,
  Node,
  Run,
  BurnRate,
  ProviderComparison,
  IdleWaste,
  Recommendation,
  CostSummary,
} from '@/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

class APIClient {
  private baseURL: string;

  constructor(baseURL: string = API_BASE) {
    this.baseURL = baseURL;
  }

  private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText}`);
    }

    return response.json();
  }

  // Cluster & Statistics
  async getClusterStats(): Promise<ClusterStats> {
    return this.request<ClusterStats>('/cluster/stats');
  }

  async getHealth(): Promise<{ status: string; timestamp: string; nodes: number; runs: number }> {
    return this.request('/health');
  }

  // Nodes
  async getNodes(): Promise<Node[]> {
    return this.request<Node[]>('/nodes');
  }

  async getNode(nodeId: string): Promise<Node> {
    return this.request<Node>(`/nodes/${nodeId}`);
  }

  async registerNode(data: {
    node_id: string;
    hostname: string;
    gpus: Array<{ gpu_id: number; gpu_type: string }>;
  }): Promise<Node> {
    return this.request<Node>('/nodes', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async removeNode(nodeId: string): Promise<{ message: string }> {
    return this.request(`/nodes/${nodeId}`, { method: 'DELETE' });
  }

  async nodeHeartbeat(nodeId: string): Promise<{ message: string }> {
    return this.request(`/nodes/${nodeId}/heartbeat`, { method: 'POST' });
  }

  async updateNodeMetrics(
    nodeId: string,
    data: {
      system_metrics?: any;
      gpu_metrics?: any;
    }
  ): Promise<{ message: string }> {
    return this.request(`/nodes/${nodeId}/metrics`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Runs
  async getRuns(filters?: { status?: string; owner?: string }): Promise<Run[]> {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.owner) params.append('owner', filters.owner);

    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request<Run[]>(`/runs${query}`);
  }

  async getRun(runId: string): Promise<Run> {
    return this.request<Run>(`/runs/${runId}`);
  }

  async createRun(data: {
    run_id: string;
    name: string;
    owner: string;
    workload_type: string;
    priority: number;
  }): Promise<Run> {
    return this.request<Run>('/runs', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async deleteRun(runId: string): Promise<{ message: string }> {
    return this.request(`/runs/${runId}`, { method: 'DELETE' });
  }

  async startRun(runId: string): Promise<Run> {
    return this.request<Run>(`/runs/${runId}/start`, { method: 'POST' });
  }

  async stopRun(runId: string): Promise<Run> {
    return this.request<Run>(`/runs/${runId}/stop`, { method: 'POST' });
  }

  async completeRun(runId: string): Promise<Run> {
    return this.request<Run>(`/runs/${runId}/complete`, { method: 'POST' });
  }

  async updateRunMetrics(
    runId: string,
    data: {
      training_metrics?: any;
      cost?: any;
    }
  ): Promise<{ message: string }> {
    return this.request(`/runs/${runId}/metrics`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Resource Allocation
  async allocateResources(data: {
    run_id: string;
    allocations: Array<{ node_id: string; gpu_ids: number[] }>;
  }): Promise<Run> {
    return this.request<Run>('/allocate', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async findResources(data: {
    count: number;
    gpu_type?: string;
    prefer_same_node?: boolean;
  }): Promise<{ allocations: Array<{ node_id: string; gpu_ids: number[] }> }> {
    return this.request('/allocate/find', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async deallocateResources(runId: string): Promise<{ message: string }> {
    return this.request(`/deallocate/${runId}`, { method: 'POST' });
  }

  // Cost Analytics
  async getCostSummary(): Promise<CostSummary> {
    return this.request<CostSummary>('/cost/summary');
  }

  async getBurnRate(): Promise<BurnRate> {
    return this.request<BurnRate>('/cost/burn-rate');
  }

  async getIdleWaste(threshold: number = 20.0): Promise<IdleWaste> {
    return this.request<IdleWaste>(`/cost/idle-waste?threshold=${threshold}`);
  }

  async getProviderComparison(): Promise<ProviderComparison[]> {
    return this.request<ProviderComparison[]>('/cost/provider-comparison');
  }

  async getRecommendations(): Promise<Recommendation[]> {
    return this.request<Recommendation[]>('/cost/recommendations');
  }

  // Demo
  async setupDemo(): Promise<{ message: string; nodes: number; runs: number }> {
    return this.request('/demo/setup', { method: 'POST' });
  }
}

export const api = new APIClient();
export default api;
