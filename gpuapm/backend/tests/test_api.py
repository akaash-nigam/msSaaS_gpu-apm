"""Tests for FastAPI endpoints"""
import pytest
from fastapi.testclient import TestClient
from main import app


@pytest.fixture
def client():
    """Create test client"""
    return TestClient(app)


@pytest.fixture
def setup_demo(client):
    """Setup demo cluster"""
    response = client.post('/api/demo/setup')
    assert response.status_code == 200
    return response.json()


class TestHealth:
    """Test health endpoint"""

    def test_health_check(self, client):
        """Test health check endpoint"""
        response = client.get('/api/health')
        assert response.status_code == 200
        data = response.json()
        assert data['status'] == 'healthy'
        assert 'timestamp' in data


class TestNodeEndpoints:
    """Test node management endpoints"""

    def test_register_node(self, client):
        """Test registering a node"""
        payload = {
            'node_id': 'test-node-1',
            'hostname': 'test-gpu-1',
            'gpus': [
                {'gpu_id': 0, 'gpu_type': 'A100-40GB'},
                {'gpu_id': 1, 'gpu_type': 'A100-40GB'}
            ]
        }
        response = client.post('/api/nodes', json=payload)
        assert response.status_code == 201
        data = response.json()
        assert data['node_id'] == 'test-node-1'
        assert data['gpu_count'] == 2

    def test_get_nodes(self, client, setup_demo):
        """Test getting all nodes"""
        response = client.get('/api/nodes')
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 3  # From demo setup

    def test_get_node_by_id(self, client, setup_demo):
        """Test getting specific node"""
        response = client.get('/api/nodes/node-1')
        assert response.status_code == 200
        data = response.json()
        assert data['node_id'] == 'node-1'

    def test_get_nonexistent_node(self, client):
        """Test getting non-existent node"""
        response = client.get('/api/nodes/nonexistent')
        assert response.status_code == 404

    def test_update_node_metrics(self, client, setup_demo):
        """Test updating node metrics"""
        payload = {
            'system_metrics': {
                'cpu_utilization': 75.5,
                'ram_used_percent': 60.0,
                'ram_total_gb': 256
            },
            'gpu_metrics': {
                '0': {
                    'utilization': 95.0,
                    'temperature': 70.0
                }
            }
        }
        response = client.post('/api/nodes/node-1/metrics', json=payload)
        assert response.status_code == 200

        # Verify metrics were updated
        response = client.get('/api/nodes/node-1')
        data = response.json()
        assert data['system_metrics']['cpu_utilization'] == 75.5
        assert data['gpus'][0]['metrics']['utilization'] == 95.0


class TestRunEndpoints:
    """Test run management endpoints"""

    def test_create_run(self, client):
        """Test creating a run"""
        payload = {
            'run_id': 'test-run-1',
            'name': 'Test Training',
            'owner': 'test-team',
            'workload_type': 'training',
            'priority': 7
        }
        response = client.post('/api/runs', json=payload)
        assert response.status_code == 201
        data = response.json()
        assert data['run_id'] == 'test-run-1'
        assert data['priority'] == 7

    def test_get_runs(self, client, setup_demo):
        """Test getting all runs"""
        response = client.get('/api/runs')
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 3  # From demo setup

    def test_get_runs_filtered_by_status(self, client, setup_demo):
        """Test filtering runs by status"""
        response = client.get('/api/runs?status=running')
        assert response.status_code == 200
        data = response.json()
        assert all(r['status'] == 'running' for r in data)

    def test_get_runs_filtered_by_owner(self, client, setup_demo):
        """Test filtering runs by owner"""
        response = client.get('/api/runs?owner=ml-team-1')
        assert response.status_code == 200
        data = response.json()
        assert all(r['owner'] == 'ml-team-1' for r in data)

    def test_get_run_by_id(self, client, setup_demo):
        """Test getting specific run"""
        response = client.get('/api/runs/run-1')
        assert response.status_code == 200
        data = response.json()
        assert data['run_id'] == 'run-1'

    def test_start_run(self, client, setup_demo):
        """Test starting a run"""
        response = client.post('/api/runs/run-3/start')
        assert response.status_code == 200
        data = response.json()
        assert data['status'] == 'running'

    def test_stop_run(self, client, setup_demo):
        """Test stopping a run"""
        response = client.post('/api/runs/run-1/stop')
        assert response.status_code == 200
        data = response.json()
        assert data['status'] == 'stopped'

    def test_complete_run(self, client, setup_demo):
        """Test completing a run"""
        response = client.post('/api/runs/run-2/complete')
        assert response.status_code == 200
        data = response.json()
        assert data['status'] == 'completed'

    def test_update_run_metrics(self, client, setup_demo):
        """Test updating run metrics"""
        payload = {
            'training_metrics': {
                'current_epoch': 10,
                'loss': 0.25
            },
            'cost': {
                'total_cost': 45.50,
                'gpu_hours': 12.5
            }
        }
        response = client.post('/api/runs/run-1/metrics', json=payload)
        assert response.status_code == 200

        # Verify metrics were updated
        response = client.get('/api/runs/run-1')
        data = response.json()
        assert data['training_metrics']['current_epoch'] == 10
        assert data['cost']['total_cost'] == 45.50


class TestAllocationEndpoints:
    """Test resource allocation endpoints"""

    def test_allocate_resources(self, client, setup_demo):
        """Test allocating resources to a run"""
        # Create a new run
        client.post('/api/runs', json={
            'run_id': 'alloc-test-1',
            'name': 'Allocation Test',
            'owner': 'test-team'
        })

        # Allocate available GPUs
        payload = {
            'run_id': 'alloc-test-1',
            'allocations': [
                {'node_id': 'node-2', 'gpu_ids': [2, 3]}
            ]
        }
        response = client.post('/api/allocate', json=payload)
        assert response.status_code == 200
        data = response.json()
        assert data['total_gpu_count'] == 2

    def test_find_available_resources(self, client, setup_demo):
        """Test finding available resources"""
        payload = {
            'count': 2,
            'gpu_type': 'V100-32GB',
            'prefer_same_node': True
        }
        response = client.post('/api/allocate/find', json=payload)
        assert response.status_code == 200
        data = response.json()
        assert 'allocations' in data
        total_gpus = sum(len(a['gpu_ids']) for a in data['allocations'])
        assert total_gpus == 2

    def test_deallocate_resources(self, client, setup_demo):
        """Test deallocating resources"""
        response = client.post('/api/deallocate/run-1')
        assert response.status_code == 200

        # Verify GPUs are now available
        response = client.get('/api/nodes/node-1')
        data = response.json()
        assert data['gpus_available'] == 4


class TestClusterStats:
    """Test cluster statistics endpoint"""

    def test_get_cluster_stats(self, client, setup_demo):
        """Test getting cluster statistics"""
        response = client.get('/api/cluster/stats')
        assert response.status_code == 200
        data = response.json()

        assert data['nodes']['total'] == 3
        assert data['gpus']['total'] == 12
        assert data['gpus']['allocated'] > 0
        assert data['gpus']['available'] > 0
        assert 'by_type' in data['gpus']
        assert data['runs']['total'] == 3


class TestDemoSetup:
    """Test demo setup endpoint"""

    def test_demo_setup(self, client):
        """Test demo setup"""
        response = client.post('/api/demo/setup')
        assert response.status_code == 200
        data = response.json()
        assert data['nodes'] == 3
        assert data['runs'] == 3
