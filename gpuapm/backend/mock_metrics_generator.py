"""
Mock Metrics Generator
Simulates realistic GPU cluster metrics and training progress
"""
import time
import random
import requests
from datetime import datetime

API_BASE = 'http://localhost:5001/api'

def generate_gpu_metrics(allocated=False):
    """Generate realistic GPU metrics"""
    if allocated:
        # Allocated GPUs have higher utilization
        utilization = random.uniform(75, 99)
        memory = random.uniform(60, 95)
        temp = random.uniform(65, 85)
        power = random.uniform(200, 350)
    else:
        # Idle GPUs
        utilization = random.uniform(0, 5)
        memory = random.uniform(0, 10)
        temp = random.uniform(30, 45)
        power = random.uniform(20, 50)

    return {
        'utilization': utilization,
        'memory_used_percent': memory,
        'temperature': temp,
        'power_draw': power,
        'clock_speed': random.randint(1300, 1700),
        'sm_occupancy': random.uniform(40, 95) if allocated else random.uniform(0, 5),
        'memory_bandwidth': random.uniform(400, 900),
        'pcie_bandwidth': random.uniform(10, 25),
        'fan_speed': random.uniform(30, 80)
    }

def generate_system_metrics():
    """Generate realistic system metrics"""
    return {
        'cpu_utilization': random.uniform(20, 75),
        'ram_used_percent': random.uniform(40, 85),
        'ram_total_gb': 512,
        'disk_read_mbps': random.uniform(50, 500),
        'disk_write_mbps': random.uniform(50, 300),
        'network_rx_mbps': random.uniform(100, 1000),
        'network_tx_mbps': random.uniform(100, 1000)
    }

def generate_training_metrics(epoch):
    """Generate realistic training metrics"""
    # Simulated learning curve
    base_loss = 2.5
    loss = base_loss * (0.9 ** epoch) + random.uniform(-0.05, 0.05)

    return {
        'current_epoch': epoch,
        'total_epochs': 100,
        'loss': max(0.01, loss),
        'learning_rate': 0.001 * (0.95 ** epoch),
        'gradient_norm': random.uniform(0.1, 2.0),
        'validation_accuracy': min(0.95, 0.5 + (epoch / 100) * 0.45),
        'throughput': random.uniform(80, 120),
        'step_time': random.uniform(0.5, 1.5)
    }

def update_cluster_metrics():
    """Update all cluster metrics"""
    try:
        # Get current nodes
        nodes_resp = requests.get(f'{API_BASE}/nodes', timeout=5)
        if not nodes_resp.ok:
            print(f"Failed to get nodes: {nodes_resp.status_code}")
            return

        nodes = nodes_resp.json()

        for node in nodes:
            # Update system metrics
            sys_metrics = generate_system_metrics()
            requests.post(
                f'{API_BASE}/nodes/{node["node_id"]}/metrics',
                json={'system_metrics': sys_metrics},
                timeout=5
            )

            # Update GPU metrics
            gpu_metrics = {}
            for gpu in node['gpus']:
                is_allocated = gpu.get('allocated_to') is not None
                gpu_metrics[str(gpu['id'])] = generate_gpu_metrics(is_allocated)

            requests.post(
                f'{API_BASE}/nodes/{node["node_id"]}/metrics',
                json={'gpu_metrics': gpu_metrics},
                timeout=5
            )

        # Get and update running runs
        runs_resp = requests.get(f'{API_BASE}/runs?status=running', timeout=5)
        if runs_resp.ok:
            runs = runs_resp.json()
            for run in runs:
                # Increment epoch for training simulation
                current_metrics = run.get('training_metrics', {})
                current_epoch = current_metrics.get('current_epoch', 0)
                new_epoch = current_epoch + 1 if current_epoch < 100 else current_epoch

                training_metrics = generate_training_metrics(new_epoch)

                # Update cost based on GPU count and time
                gpu_count = run.get('total_gpu_count', 0)
                gpu_hours = run.get('gpu_hours', 0) + (gpu_count * 0.01)  # ~36 seconds per update
                total_cost = gpu_hours * 2.5  # $2.5 per GPU hour

                requests.post(
                    f'{API_BASE}/runs/{run["run_id"]}/metrics',
                    json={
                        'training_metrics': training_metrics,
                        'cost': {
                            'total_cost': total_cost,
                            'gpu_hours': gpu_hours
                        }
                    },
                    timeout=5
                )

        print(f"[{datetime.now().strftime('%H:%M:%S')}] Updated metrics for {len(nodes)} nodes")

    except requests.exceptions.RequestException as e:
        print(f"Error updating metrics: {e}")
    except Exception as e:
        print(f"Unexpected error: {e}")

def main():
    """Main loop to continuously update metrics"""
    print("Mock Metrics Generator Started")
    print("Updating cluster metrics every 3 seconds...")
    print("Press Ctrl+C to stop\n")

    while True:
        try:
            update_cluster_metrics()
            time.sleep(3)
        except KeyboardInterrupt:
            print("\nStopping metrics generator...")
            break

if __name__ == '__main__':
    main()
