// Cluster Types
export interface ClusterStats {
  total_nodes: number;
  total_gpus: number;
  available_gpus: number;
  allocated_gpus: number;
  total_runs: number;
  running_runs: number;
  pending_runs: number;
  gpu_utilization: number;
}

// Node Types
export interface GPU {
  gpu_id: number;
  gpu_type: string;
  allocated: boolean;
  allocated_to: string | null;
  metrics: GPUMetrics | null;
}

export interface GPUMetrics {
  utilization: number;
  memory_used: number;
  memory_total: number;
  temperature: number;
  power_draw: number;
}

export interface SystemMetrics {
  cpu_percent: number;
  memory_percent: number;
  disk_percent: number;
}

export interface Node {
  node_id: string;
  hostname: string;
  provider: string;
  location: string | null;
  gpus: { [key: string]: GPU };
  status: string;
  last_heartbeat: string;
  system_metrics: SystemMetrics | null;
}

// Run Types
export type RunStatus = 'pending' | 'running' | 'completed' | 'failed';

export interface TrainingMetrics {
  loss: number;
  accuracy: number;
  learning_rate: number;
  epoch: number;
  step: number;
}

export interface GPUAllocation {
  node_id: string;
  gpu_ids: number[];
}

export interface Run {
  run_id: string;
  name: string;
  owner: string;
  workload_type: string;
  status: RunStatus;
  priority: number;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  allocated_gpus: GPUAllocation[];
  training_metrics: TrainingMetrics | null;
  total_cost: number;
  gpu_hours: number;
}

// Cost Analytics Types
export interface BurnRate {
  hourly: number;
  daily: number;
  monthly: number;
  active_runs: Array<{
    run_id: string;
    name: string;
    owner: string;
    hourly_cost: number;
    gpu_count: number;
  }>;
  active_run_count: number;
}

export interface ProviderComparison {
  gpu_type: string;
  providers: { [provider: string]: number };
  cheapest: {
    provider: string;
    rate: number;
  };
  most_expensive: {
    provider: string;
    rate: number;
  };
  max_savings_per_hour: number;
  max_savings_percent: number;
}

export interface IdleGPU {
  node_id: string;
  gpu_id: number;
  gpu_type: string;
  provider: string;
  allocated_to: string;
  utilization: number;
  hourly_rate: number;
  waste_per_hour: number;
}

export interface IdleWaste {
  idle_gpus: IdleGPU[];
  idle_gpu_count: number;
  waste_per_hour: number;
  waste_per_day: number;
  waste_per_month: number;
}

export interface Recommendation {
  type: string;
  severity: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  action: string;
  potential_savings: number;
}

export interface CostSummary {
  total_cost: number;
  total_gpu_hours: number;
  by_provider: { [provider: string]: number };
  by_owner: { [owner: string]: number };
  by_status: { [status: string]: number };
}
