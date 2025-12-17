"""Tests for GPU APM models"""
import pytest
from models.node import Node, GPU
from models.run import Run, RunStatus
from models.gpu_specs import get_gpu_spec, get_all_gpu_types


class TestGPUSpecs:
    """Test GPU specifications"""

    def test_get_gpu_spec_a100(self):
        """Test getting A100 specs"""
        spec = get_gpu_spec('A100-40GB')
        assert spec is not None
        assert spec['memory_gb'] == 40
        assert spec['power_limit_w'] == 400
        assert spec['compute_capability'] == '8.0'

    def test_get_gpu_spec_h100(self):
        """Test getting H100 specs"""
        spec = get_gpu_spec('H100-80GB')
        assert spec is not None
        assert spec['memory_gb'] == 80
        assert spec['power_limit_w'] == 700
        assert spec['compute_capability'] == '9.0'

    def test_get_gpu_spec_invalid(self):
        """Test getting invalid GPU type"""
        spec = get_gpu_spec('INVALID-GPU')
        assert spec is None

    def test_get_all_gpu_types(self):
        """Test getting all GPU types"""
        types = get_all_gpu_types()
        assert len(types) > 0
        assert 'A100-40GB' in types
        assert 'H100-80GB' in types


class TestGPU:
    """Test GPU model"""

    def test_gpu_creation(self):
        """Test creating a GPU"""
        gpu = GPU(0, 'A100-40GB', 'node-1')
        assert gpu.gpu_id == 0
        assert gpu.gpu_type == 'A100-40GB'
        assert gpu.node_id == 'node-1'
        assert gpu.allocated_to is None
        assert gpu.specs is not None

    def test_gpu_allocation(self):
        """Test allocating a GPU"""
        gpu = GPU(0, 'A100-40GB', 'node-1')
        assert not gpu.is_allocated()

        gpu.allocate('run-123')
        assert gpu.is_allocated()
        assert gpu.allocated_to == 'run-123'

    def test_gpu_double_allocation_fails(self):
        """Test that double allocation raises error"""
        gpu = GPU(0, 'A100-40GB', 'node-1')
        gpu.allocate('run-123')

        with pytest.raises(ValueError):
            gpu.allocate('run-456')

    def test_gpu_deallocation(self):
        """Test deallocating a GPU"""
        gpu = GPU(0, 'A100-40GB', 'node-1')
        gpu.allocate('run-123')
        assert gpu.is_allocated()

        gpu.deallocate()
        assert not gpu.is_allocated()
        assert gpu.allocated_to is None

    def test_gpu_update_metrics(self):
        """Test updating GPU metrics"""
        gpu = GPU(0, 'A100-40GB', 'node-1')

        metrics = {
            'utilization': 85.5,
            'memory_used_percent': 70.2,
            'temperature': 65.0,
            'power_draw': 300.0
        }
        gpu.update_metrics(metrics)

        assert gpu.utilization == 85.5
        assert gpu.memory_used_percent == 70.2
        assert gpu.temperature == 65.0
        assert gpu.power_draw == 300.0

    def test_gpu_to_dict(self):
        """Test converting GPU to dict"""
        gpu = GPU(0, 'A100-40GB', 'node-1')
        gpu.update_metrics({'utilization': 85.5})

        data = gpu.to_dict()
        assert data['id'] == 0
        assert data['type'] == 'A100-40GB'
        assert data['metrics']['utilization'] == 85.5


class TestNode:
    """Test Node model"""

    def test_node_creation(self):
        """Test creating a node"""
        gpu_configs = [
            {'gpu_id': 0, 'gpu_type': 'A100-40GB'},
            {'gpu_id': 1, 'gpu_type': 'A100-40GB'},
        ]
        node = Node('node-1', 'gpu-node-1.cluster', gpu_configs)

        assert node.node_id == 'node-1'
        assert node.hostname == 'gpu-node-1.cluster'
        assert node.status == 'healthy'
        assert len(node.gpus) == 2

    def test_node_mixed_gpus(self):
        """Test node with different GPU types"""
        gpu_configs = [
            {'gpu_id': 0, 'gpu_type': 'A100-40GB'},
            {'gpu_id': 1, 'gpu_type': 'H100-80GB'},
            {'gpu_id': 2, 'gpu_type': 'V100-32GB'},
        ]
        node = Node('node-1', 'gpu-node-1.cluster', gpu_configs)

        assert len(node.gpus) == 3
        assert node.gpus[0].gpu_type == 'A100-40GB'
        assert node.gpus[1].gpu_type == 'H100-80GB'
        assert node.gpus[2].gpu_type == 'V100-32GB'

    def test_node_get_available_gpus(self):
        """Test getting available GPUs"""
        gpu_configs = [
            {'gpu_id': 0, 'gpu_type': 'A100-40GB'},
            {'gpu_id': 1, 'gpu_type': 'A100-40GB'},
        ]
        node = Node('node-1', 'gpu-node-1.cluster', gpu_configs)

        # Initially all available
        available = node.get_available_gpus()
        assert len(available) == 2

        # Allocate one
        node.gpus[0].allocate('run-123')
        available = node.get_available_gpus()
        assert len(available) == 1

    def test_node_allocate_gpus(self):
        """Test allocating GPUs on a node"""
        gpu_configs = [
            {'gpu_id': 0, 'gpu_type': 'A100-40GB'},
            {'gpu_id': 1, 'gpu_type': 'A100-40GB'},
        ]
        node = Node('node-1', 'gpu-node-1.cluster', gpu_configs)

        node.allocate_gpus([0, 1], 'run-123')

        assert node.gpus[0].allocated_to == 'run-123'
        assert node.gpus[1].allocated_to == 'run-123'
        assert len(node.get_available_gpus()) == 0

    def test_node_deallocate_gpus(self):
        """Test deallocating GPUs"""
        gpu_configs = [
            {'gpu_id': 0, 'gpu_type': 'A100-40GB'},
            {'gpu_id': 1, 'gpu_type': 'A100-40GB'},
        ]
        node = Node('node-1', 'gpu-node-1.cluster', gpu_configs)

        node.allocate_gpus([0, 1], 'run-123')
        node.deallocate_gpus([0, 1])

        assert len(node.get_available_gpus()) == 2

    def test_node_update_system_metrics(self):
        """Test updating system metrics"""
        gpu_configs = [{'gpu_id': 0, 'gpu_type': 'A100-40GB'}]
        node = Node('node-1', 'gpu-node-1.cluster', gpu_configs)

        metrics = {
            'cpu_utilization': 75.5,
            'ram_used_percent': 60.0,
            'ram_total_gb': 256,
        }
        node.update_system_metrics(metrics)

        assert node.cpu_utilization == 75.5
        assert node.ram_used_percent == 60.0
        assert node.ram_total_gb == 256

    def test_node_to_dict(self):
        """Test converting node to dict"""
        gpu_configs = [{'gpu_id': 0, 'gpu_type': 'A100-40GB'}]
        node = Node('node-1', 'gpu-node-1.cluster', gpu_configs)

        data = node.to_dict()
        assert data['node_id'] == 'node-1'
        assert data['hostname'] == 'gpu-node-1.cluster'
        assert data['gpu_count'] == 1
        assert data['gpus_available'] == 1


class TestRun:
    """Test Run model"""

    def test_run_creation(self):
        """Test creating a run"""
        run = Run('run-123', 'my-training', 'team-1')

        assert run.run_id == 'run-123'
        assert run.name == 'my-training'
        assert run.owner == 'team-1'
        assert run.status == RunStatus.PENDING
        assert run.workload_type == 'training'

    def test_run_start(self):
        """Test starting a run"""
        run = Run('run-123', 'my-training', 'team-1')

        run.start()
        assert run.status == RunStatus.RUNNING
        assert run.started_at is not None

    def test_run_start_invalid_status(self):
        """Test that starting non-pending run fails"""
        run = Run('run-123', 'my-training', 'team-1')
        run.start()

        with pytest.raises(ValueError):
            run.start()

    def test_run_complete(self):
        """Test completing a run"""
        run = Run('run-123', 'my-training', 'team-1')
        run.start()

        run.complete()
        assert run.status == RunStatus.COMPLETED
        assert run.completed_at is not None

    def test_run_fail(self):
        """Test failing a run"""
        run = Run('run-123', 'my-training', 'team-1')
        run.start()

        run.fail()
        assert run.status == RunStatus.FAILED
        assert run.completed_at is not None

    def test_run_stop(self):
        """Test stopping a run"""
        run = Run('run-123', 'my-training', 'team-1')
        run.start()

        run.stop()
        assert run.status == RunStatus.STOPPED
        assert run.completed_at is not None

    def test_run_allocate_gpus(self):
        """Test allocating GPUs to run"""
        run = Run('run-123', 'my-training', 'team-1')

        allocations = [
            {'node_id': 'node-1', 'gpu_ids': [0, 1]},
            {'node_id': 'node-2', 'gpu_ids': [0, 1, 2, 3]},
        ]
        run.allocate_gpus(allocations)

        assert len(run.allocated_gpus) == 2
        assert run.get_total_gpu_count() == 6

    def test_run_update_training_metrics(self):
        """Test updating training metrics"""
        run = Run('run-123', 'my-training', 'team-1')

        metrics = {
            'current_epoch': 5,
            'total_epochs': 100,
            'loss': 0.35,
            'throughput': 120.5
        }
        run.update_training_metrics(metrics)

        assert run.current_epoch == 5
        assert run.total_epochs == 100
        assert run.loss == 0.35
        assert run.throughput == 120.5

    def test_run_update_cost(self):
        """Test updating cost"""
        run = Run('run-123', 'my-training', 'team-1')

        run.update_cost(45.50, 12.5)
        assert run.total_cost == 45.50
        assert run.gpu_hours == 12.5

    def test_run_to_dict(self):
        """Test converting run to dict"""
        run = Run('run-123', 'my-training', 'team-1', workload_type='training', priority=8)

        data = run.to_dict()
        assert data['run_id'] == 'run-123'
        assert data['name'] == 'my-training'
        assert data['workload_type'] == 'training'
        assert data['priority'] == 8
        assert data['status'] == 'pending'
