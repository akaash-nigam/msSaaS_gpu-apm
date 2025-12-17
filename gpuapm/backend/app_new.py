"""
GPU APM - Multi-node GPU Cluster Management
Main Flask application with REST API
"""
from flask import Flask, jsonify, request
from flask_cors import CORS
from datetime import datetime
import random

from services.cluster_manager import ClusterManager
from models.run import RunStatus

app = Flask(__name__)
CORS(app)

# Global cluster manager instance
cluster = ClusterManager()


# ============================================================================
# Cluster & Statistics Endpoints
# ============================================================================

@app.route('/api/cluster/stats', methods=['GET'])
def get_cluster_stats():
    """Get overall cluster statistics"""
    return jsonify(cluster.get_cluster_stats())


@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat(),
        'nodes': len(cluster.nodes),
        'runs': len(cluster.runs)
    })


# ============================================================================
# Node Management Endpoints
# ============================================================================

@app.route('/api/nodes', methods=['GET'])
def get_nodes():
    """Get all nodes"""
    nodes = cluster.get_all_nodes()
    return jsonify([node.to_dict() for node in nodes])


@app.route('/api/nodes/<node_id>', methods=['GET'])
def get_node(node_id):
    """Get specific node"""
    node = cluster.get_node(node_id)
    if not node:
        return jsonify({'error': f'Node {node_id} not found'}), 404
    return jsonify(node.to_dict())


@app.route('/api/nodes', methods=['POST'])
def register_node():
    """
    Register a new node
    Body: {
        "node_id": "node-1",
        "hostname": "gpu-node-1.cluster",
        "gpus": [
            {"gpu_id": 0, "gpu_type": "A100-40GB"},
            {"gpu_id": 1, "gpu_type": "H100-80GB"}
        ]
    }
    """
    data = request.json
    try:
        node = cluster.register_node(
            data['node_id'],
            data['hostname'],
            data['gpus']
        )
        return jsonify(node.to_dict()), 201
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except KeyError as e:
        return jsonify({'error': f'Missing required field: {e}'}), 400


@app.route('/api/nodes/<node_id>', methods=['DELETE'])
def remove_node(node_id):
    """Remove a node"""
    try:
        cluster.remove_node(node_id)
        return jsonify({'message': f'Node {node_id} removed'}), 200
    except ValueError as e:
        return jsonify({'error': str(e)}), 400


@app.route('/api/nodes/<node_id>/heartbeat', methods=['POST'])
def node_heartbeat(node_id):
    """Update node heartbeat"""
    try:
        cluster.node_heartbeat(node_id)
        return jsonify({'message': 'Heartbeat updated'}), 200
    except ValueError as e:
        return jsonify({'error': str(e)}), 404


@app.route('/api/nodes/<node_id>/metrics', methods=['POST'])
def update_node_metrics(node_id):
    """
    Update node metrics
    Body: {
        "system_metrics": {...},
        "gpu_metrics": {
            "0": {...},
            "1": {...}
        }
    }
    """
    node = cluster.get_node(node_id)
    if not node:
        return jsonify({'error': f'Node {node_id} not found'}), 404

    data = request.json

    # Update system metrics
    if 'system_metrics' in data:
        node.update_system_metrics(data['system_metrics'])

    # Update GPU metrics
    if 'gpu_metrics' in data:
        for gpu_id_str, metrics in data['gpu_metrics'].items():
            gpu_id = int(gpu_id_str)
            gpu = node.get_gpu(gpu_id)
            if gpu:
                gpu.update_metrics(metrics)

    return jsonify({'message': 'Metrics updated'}), 200


# ============================================================================
# Run Management Endpoints
# ============================================================================

@app.route('/api/runs', methods=['GET'])
def get_runs():
    """
    Get all runs, optionally filtered
    Query params: ?status=running&owner=team-1
    """
    status_filter = request.args.get('status')
    owner_filter = request.args.get('owner')

    runs = cluster.get_all_runs()

    if status_filter:
        try:
            status = RunStatus(status_filter)
            runs = [r for r in runs if r.status == status]
        except ValueError:
            return jsonify({'error': f'Invalid status: {status_filter}'}), 400

    if owner_filter:
        runs = [r for r in runs if r.owner == owner_filter]

    return jsonify([run.to_dict() for run in runs])


@app.route('/api/runs/<run_id>', methods=['GET'])
def get_run(run_id):
    """Get specific run"""
    run = cluster.get_run(run_id)
    if not run:
        return jsonify({'error': f'Run {run_id} not found'}), 404
    return jsonify(run.to_dict())


@app.route('/api/runs', methods=['POST'])
def create_run():
    """
    Create a new run
    Body: {
        "run_id": "run-123",
        "name": "bert-pretraining",
        "owner": "ml-team-1",
        "workload_type": "training",  # optional
        "priority": 5  # optional
    }
    """
    data = request.json
    try:
        run = cluster.create_run(
            data['run_id'],
            data['name'],
            data['owner'],
            data.get('workload_type', 'training'),
            data.get('priority', 5)
        )
        return jsonify(run.to_dict()), 201
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except KeyError as e:
        return jsonify({'error': f'Missing required field: {e}'}), 400


@app.route('/api/runs/<run_id>', methods=['DELETE'])
def delete_run(run_id):
    """Delete a run"""
    try:
        cluster.delete_run(run_id)
        return jsonify({'message': f'Run {run_id} deleted'}), 200
    except ValueError as e:
        return jsonify({'error': str(e)}), 400


@app.route('/api/runs/<run_id>/start', methods=['POST'])
def start_run(run_id):
    """Start a run"""
    run = cluster.get_run(run_id)
    if not run:
        return jsonify({'error': f'Run {run_id} not found'}), 404

    try:
        run.start()
        return jsonify(run.to_dict()), 200
    except ValueError as e:
        return jsonify({'error': str(e)}), 400


@app.route('/api/runs/<run_id>/stop', methods=['POST'])
def stop_run(run_id):
    """Stop a run"""
    run = cluster.get_run(run_id)
    if not run:
        return jsonify({'error': f'Run {run_id} not found'}), 404

    try:
        run.stop()
        cluster.deallocate_run_resources(run_id)
        return jsonify(run.to_dict()), 200
    except ValueError as e:
        return jsonify({'error': str(e)}), 400


@app.route('/api/runs/<run_id>/complete', methods=['POST'])
def complete_run(run_id):
    """Mark run as completed"""
    run = cluster.get_run(run_id)
    if not run:
        return jsonify({'error': f'Run {run_id} not found'}), 404

    try:
        run.complete()
        cluster.deallocate_run_resources(run_id)
        return jsonify(run.to_dict()), 200
    except ValueError as e:
        return jsonify({'error': str(e)}), 400


@app.route('/api/runs/<run_id>/metrics', methods=['POST'])
def update_run_metrics(run_id):
    """
    Update run training metrics
    Body: {
        "training_metrics": {...},
        "cost": {...}
    }
    """
    run = cluster.get_run(run_id)
    if not run:
        return jsonify({'error': f'Run {run_id} not found'}), 404

    data = request.json

    if 'training_metrics' in data:
        run.update_training_metrics(data['training_metrics'])

    if 'cost' in data:
        run.update_cost(
            data['cost'].get('total_cost', run.total_cost),
            data['cost'].get('gpu_hours', run.gpu_hours)
        )

    return jsonify({'message': 'Metrics updated'}), 200


# ============================================================================
# Resource Allocation Endpoints
# ============================================================================

@app.route('/api/allocate', methods=['POST'])
def allocate_resources():
    """
    Allocate resources to a run
    Body: {
        "run_id": "run-123",
        "allocations": [
            {"node_id": "node-1", "gpu_ids": [0, 1]},
            {"node_id": "node-2", "gpu_ids": [0, 1, 2, 3]}
        ]
    }
    """
    data = request.json
    try:
        cluster.allocate_resources_to_run(
            data['run_id'],
            data['allocations']
        )
        run = cluster.get_run(data['run_id'])
        return jsonify(run.to_dict()), 200
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except KeyError as e:
        return jsonify({'error': f'Missing required field: {e}'}), 400


@app.route('/api/allocate/find', methods=['POST'])
def find_resources():
    """
    Find available resources
    Body: {
        "count": 4,
        "gpu_type": "A100-40GB",  # optional
        "prefer_same_node": true  # optional
    }
    """
    data = request.json
    try:
        allocations = cluster.find_available_gpus(
            data['count'],
            data.get('gpu_type'),
            data.get('prefer_same_node', True)
        )
        return jsonify({'allocations': allocations}), 200
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except KeyError as e:
        return jsonify({'error': f'Missing required field: {e}'}), 400


@app.route('/api/deallocate/<run_id>', methods=['POST'])
def deallocate_resources(run_id):
    """Deallocate all resources for a run"""
    try:
        cluster.deallocate_run_resources(run_id)
        return jsonify({'message': f'Resources deallocated for run {run_id}'}), 200
    except ValueError as e:
        return jsonify({'error': str(e)}), 404


# ============================================================================
# Demo / Mock Data Endpoints
# ============================================================================

@app.route('/api/demo/setup', methods=['POST'])
def setup_demo():
    """Setup demo cluster with mock nodes and runs"""
    # Clear existing data
    cluster.nodes.clear()
    cluster.runs.clear()

    # Create 3 demo nodes with different GPU configurations
    cluster.register_node('node-1', 'gpu-node-1.cluster', [
        {'gpu_id': 0, 'gpu_type': 'A100-80GB'},
        {'gpu_id': 1, 'gpu_type': 'A100-80GB'},
        {'gpu_id': 2, 'gpu_type': 'A100-80GB'},
        {'gpu_id': 3, 'gpu_type': 'A100-80GB'},
    ])

    cluster.register_node('node-2', 'gpu-node-2.cluster', [
        {'gpu_id': 0, 'gpu_type': 'H100-80GB'},
        {'gpu_id': 1, 'gpu_type': 'H100-80GB'},
        {'gpu_id': 2, 'gpu_type': 'H100-80GB'},
        {'gpu_id': 3, 'gpu_type': 'H100-80GB'},
    ])

    cluster.register_node('node-3', 'gpu-node-3.cluster', [
        {'gpu_id': 0, 'gpu_type': 'V100-32GB'},
        {'gpu_id': 1, 'gpu_type': 'V100-32GB'},
        {'gpu_id': 2, 'gpu_type': 'A100-40GB'},
        {'gpu_id': 3, 'gpu_type': 'A100-40GB'},
    ])

    # Create some demo runs
    run1 = cluster.create_run('run-1', 'BERT Pretraining', 'ml-team-1', 'training', 8)
    cluster.allocate_resources_to_run('run-1', [
        {'node_id': 'node-1', 'gpu_ids': [0, 1, 2, 3]}
    ])
    run1.start()

    run2 = cluster.create_run('run-2', 'GPT Fine-tuning', 'ml-team-2', 'training', 6)
    cluster.allocate_resources_to_run('run-2', [
        {'node_id': 'node-2', 'gpu_ids': [0, 1]}
    ])
    run2.start()

    cluster.create_run('run-3', 'Model Inference', 'ml-team-1', 'inference', 9)
    # Run-3 is pending (no allocation yet)

    return jsonify({
        'message': 'Demo cluster setup complete',
        'nodes': len(cluster.nodes),
        'runs': len(cluster.runs)
    }), 200


if __name__ == '__main__':
    # Setup demo data on startup
    app.run(debug=True, host='0.0.0.0', port=5001)
