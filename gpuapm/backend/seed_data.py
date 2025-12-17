"""
Seed Data Script
Creates sample nodes and training jobs for testing and demonstration
"""
import requests
import random
from datetime import datetime

API_BASE = 'http://localhost:5001/api'

# Sample providers and locations
PROVIDERS = ['PrimeIntellect', 'Modal', 'AWS', 'GCP', 'Azure', 'On-Premise']
LOCATIONS = ['us-east-1', 'us-west-2', 'eu-west-1', 'ap-southeast-1', 'us-central-1']
GPU_TYPES = ['A100-80GB', 'A100-40GB', 'H100-80GB', 'V100-32GB', 'A40-48GB', 'RTX-4090-24GB']
WORKLOAD_TYPES = ['training', 'inference', 'fine_tuning']
OWNERS = ['alice', 'bob', 'charlie', 'diana', 'eve', 'frank', 'grace', 'henry']
JOB_NAMES = [
    'BERT Pretraining',
    'GPT Fine-tuning',
    'LLaMA Training',
    'Stable Diffusion',
    'YOLOv8 Training',
    'ResNet-152 Training',
    'CLIP Model Training',
    'Whisper Fine-tuning',
    'T5 Training',
    'ViT Image Classification',
    'DALL-E Training',
    'Falcon LLM Training',
    'CodeLlama Fine-tuning',
    'Mixtral Training',
    'Gemma Fine-tuning'
]

def create_sample_nodes(count=30):
    """Create sample compute nodes with GPUs"""
    print(f"Creating {count} sample nodes...")
    nodes_created = 0

    for i in range(1, count + 1):
        node_id = f'node-{i:03d}'
        hostname = f'gpu-node-{i:03d}.cluster.local'
        provider = random.choice(PROVIDERS)
        location = random.choice(LOCATIONS)

        # Randomly assign 2-8 GPUs per node
        gpu_count = random.randint(2, 8)
        gpu_type = random.choice(GPU_TYPES)

        gpus = []
        for gpu_id in range(gpu_count):
            gpus.append({
                'gpu_id': gpu_id,
                'gpu_type': gpu_type
            })

        try:
            response = requests.post(
                f'{API_BASE}/nodes',
                json={
                    'node_id': node_id,
                    'hostname': hostname,
                    'gpus': gpus,
                    'provider': provider,
                    'location': location
                },
                timeout=5
            )

            if response.ok:
                nodes_created += 1
                print(f"  ✓ Created {node_id} ({provider}, {gpu_count}x {gpu_type})")
            else:
                print(f"  ✗ Failed to create {node_id}: {response.status_code}")
        except Exception as e:
            print(f"  ✗ Error creating {node_id}: {e}")

    print(f"Successfully created {nodes_created}/{count} nodes\n")
    return nodes_created

def create_sample_jobs(count=50):
    """Create sample training jobs"""
    print(f"Creating {count} sample training jobs...")
    jobs_created = 0

    # Get available nodes first to make realistic allocations
    try:
        nodes_resp = requests.get(f'{API_BASE}/nodes', timeout=5)
        nodes = nodes_resp.json() if nodes_resp.ok else []
    except:
        nodes = []

    for i in range(1, count + 1):
        run_id = f'run-{i:04d}'
        name = random.choice(JOB_NAMES)
        owner = random.choice(OWNERS)
        workload_type = random.choice(WORKLOAD_TYPES)
        priority = random.randint(1, 10)

        try:
            response = requests.post(
                f'{API_BASE}/runs',
                json={
                    'run_id': run_id,
                    'name': f'{name} ({i})',
                    'owner': owner,
                    'workload_type': workload_type,
                    'priority': priority
                },
                timeout=5
            )

            if response.ok:
                jobs_created += 1

                # Randomly allocate some jobs to nodes (about 40% of jobs)
                if nodes and random.random() < 0.4:
                    node = random.choice(nodes)
                    available_gpus = [gpu for gpu in node['gpus'] if not gpu.get('allocated_to')]

                    if available_gpus:
                        # Allocate 1-4 GPUs from this node
                        gpu_count = min(random.randint(1, 4), len(available_gpus))
                        selected_gpus = random.sample(available_gpus, gpu_count)
                        gpu_ids = [gpu['id'] for gpu in selected_gpus]

                        # Allocate resources
                        alloc_resp = requests.post(
                            f'{API_BASE}/allocate',
                            json={
                                'run_id': run_id,
                                'allocations': [{
                                    'node_id': node['node_id'],
                                    'gpu_ids': gpu_ids
                                }]
                            },
                            timeout=5
                        )

                        if alloc_resp.ok:
                            # Start the run
                            requests.post(f'{API_BASE}/runs/{run_id}/start', timeout=5)
                            print(f"  ✓ Created and started {run_id} ({gpu_count} GPUs on {node['node_id']})")

                            # Mark GPUs as allocated
                            for gpu in node['gpus']:
                                if gpu['id'] in gpu_ids:
                                    gpu['allocated_to'] = run_id
                        else:
                            print(f"  ✓ Created {run_id} (allocation failed, left pending)")
                    else:
                        print(f"  ✓ Created {run_id} (pending)")
                else:
                    print(f"  ✓ Created {run_id} (pending)")
            else:
                print(f"  ✗ Failed to create {run_id}: {response.status_code}")
        except Exception as e:
            print(f"  ✗ Error creating {run_id}: {e}")

    print(f"Successfully created {jobs_created}/{count} jobs\n")
    return jobs_created

def clear_existing_data():
    """Clear existing nodes and runs (optional)"""
    print("Clearing existing data...")
    try:
        # Get and delete all runs
        runs_resp = requests.get(f'{API_BASE}/runs', timeout=5)
        if runs_resp.ok:
            runs = runs_resp.json()
            for run in runs:
                try:
                    requests.delete(f'{API_BASE}/runs/{run["run_id"]}', timeout=5)
                except:
                    pass

        # Get and delete all nodes
        nodes_resp = requests.get(f'{API_BASE}/nodes', timeout=5)
        if nodes_resp.ok:
            nodes = nodes_resp.json()
            for node in nodes:
                try:
                    requests.delete(f'{API_BASE}/nodes/{node["node_id"]}', timeout=5)
                except:
                    pass

        print("Existing data cleared\n")
    except Exception as e:
        print(f"Error clearing data: {e}\n")

def main():
    """Main function to seed the database"""
    print("=" * 60)
    print("GPU APM - Seed Data Script")
    print("=" * 60)
    print()

    # Ask user if they want to clear existing data
    clear = input("Clear existing data first? (y/N): ").strip().lower()
    if clear == 'y':
        clear_existing_data()

    # Get user input for data counts
    print()
    node_count = input("Number of nodes to create (default 30): ").strip()
    node_count = int(node_count) if node_count else 30

    job_count = input("Number of jobs to create (default 50): ").strip()
    job_count = int(job_count) if job_count else 50

    print()
    print("=" * 60)
    print()

    # Create seed data
    nodes_created = create_sample_nodes(node_count)
    jobs_created = create_sample_jobs(job_count)

    # Summary
    print("=" * 60)
    print("Seed Data Summary")
    print("=" * 60)
    print(f"Nodes created: {nodes_created}")
    print(f"Jobs created:  {jobs_created}")
    print()
    print("You can now:")
    print("  1. View the cluster at http://localhost:8000")
    print("  2. Run mock_metrics_generator.py to simulate live metrics")
    print("=" * 60)

if __name__ == '__main__':
    main()
