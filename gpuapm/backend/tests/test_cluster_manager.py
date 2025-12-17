"""Tests for ClusterManager"""
import pytest
from services.cluster_manager import ClusterManager
from models.run import RunStatus


class TestClusterManagerNodes:
    """Test ClusterManager node operations"""

    def test_register_node(self):
        """Test registering a node"""
        cm = ClusterManager()

        gpu_configs = [
            {'gpu_id': 0, 'gpu_type': 'A100-40GB'},
            {'gpu_id': 1, 'gpu_type': 'A100-40GB'},
        ]
        node = cm.register_node('node-1', 'gpu-node-1', gpu_configs)

        assert node.node_id == 'node-1'
        assert len(node.gpus) == 2
        assert cm.get_node('node-1') is not None

    def test_register_duplicate_node_fails(self):
        """Test that registering duplicate node fails"""
        cm = ClusterManager()

        gpu_configs = [{'gpu_id': 0, 'gpu_type': 'A100-40GB'}]
        cm.register_node('node-1', 'gpu-node-1', gpu_configs)

        with pytest.raises(ValueError):
            cm.register_node('node-1', 'gpu-node-1-duplicate', gpu_configs)

    def test_get_all_nodes(self):
        """Test getting all nodes"""
        cm = ClusterManager()

        cm.register_node('node-1', 'gpu-node-1', [{'gpu_id': 0, 'gpu_type': 'A100-40GB'}])
        cm.register_node('node-2', 'gpu-node-2', [{'gpu_id': 0, 'gpu_type': 'H100-80GB'}])

        nodes = cm.get_all_nodes()
        assert len(nodes) == 2

    def test_remove_node(self):
        """Test removing a node"""
        cm = ClusterManager()

        cm.register_node('node-1', 'gpu-node-1', [{'gpu_id': 0, 'gpu_type': 'A100-40GB'}])
        cm.remove_node('node-1')

        assert cm.get_node('node-1') is None

    def test_remove_node_with_allocated_gpus_fails(self):
        """Test that removing node with allocated GPUs fails"""
        cm = ClusterManager()

        cm.register_node('node-1', 'gpu-node-1', [{'gpu_id': 0, 'gpu_type': 'A100-40GB'}])
        cm.create_run('run-1', 'test', 'owner-1')
        cm.allocate_resources_to_run('run-1', [{'node_id': 'node-1', 'gpu_ids': [0]}])

        with pytest.raises(ValueError):
            cm.remove_node('node-1')


class TestClusterManagerRuns:
    """Test ClusterManager run operations"""

    def test_create_run(self):
        """Test creating a run"""
        cm = ClusterManager()

        run = cm.create_run('run-1', 'my-training', 'team-1')

        assert run.run_id == 'run-1'
        assert run.name == 'my-training'
        assert run.owner == 'team-1'
        assert cm.get_run('run-1') is not None

    def test_create_duplicate_run_fails(self):
        """Test that creating duplicate run fails"""
        cm = ClusterManager()

        cm.create_run('run-1', 'my-training', 'team-1')

        with pytest.raises(ValueError):
            cm.create_run('run-1', 'another-training', 'team-2')

    def test_get_runs_by_status(self):
        """Test getting runs by status"""
        cm = ClusterManager()

        cm.create_run('run-1', 'training-1', 'team-1')
        cm.create_run('run-2', 'training-2', 'team-1')

        pending_runs = cm.get_runs_by_status(RunStatus.PENDING)
        assert len(pending_runs) == 2

    def test_get_runs_by_owner(self):
        """Test getting runs by owner"""
        cm = ClusterManager()

        cm.create_run('run-1', 'training-1', 'team-1')
        cm.create_run('run-2', 'training-2', 'team-1')
        cm.create_run('run-3', 'training-3', 'team-2')

        team1_runs = cm.get_runs_by_owner('team-1')
        assert len(team1_runs) == 2

    def test_delete_run(self):
        """Test deleting a run"""
        cm = ClusterManager()

        cm.create_run('run-1', 'my-training', 'team-1')
        cm.delete_run('run-1')

        assert cm.get_run('run-1') is None

    def test_delete_running_run_fails(self):
        """Test that deleting running run fails"""
        cm = ClusterManager()

        cm.register_node('node-1', 'gpu-node-1', [{'gpu_id': 0, 'gpu_type': 'A100-40GB'}])
        cm.create_run('run-1', 'my-training', 'team-1')
        cm.allocate_resources_to_run('run-1', [{'node_id': 'node-1', 'gpu_ids': [0]}])

        run = cm.get_run('run-1')
        run.start()

        with pytest.raises(ValueError):
            cm.delete_run('run-1')


class TestClusterManagerAllocation:
    """Test ClusterManager resource allocation"""

    def test_allocate_resources(self):
        """Test allocating resources to a run"""
        cm = ClusterManager()

        cm.register_node('node-1', 'gpu-node-1', [
            {'gpu_id': 0, 'gpu_type': 'A100-40GB'},
            {'gpu_id': 1, 'gpu_type': 'A100-40GB'},
        ])
        cm.create_run('run-1', 'my-training', 'team-1')

        cm.allocate_resources_to_run('run-1', [
            {'node_id': 'node-1', 'gpu_ids': [0, 1]}
        ])

        run = cm.get_run('run-1')
        assert run.get_total_gpu_count() == 2

        node = cm.get_node('node-1')
        assert len(node.get_allocated_gpus()) == 2
        assert len(node.get_available_gpus()) == 0

    def test_allocate_already_allocated_gpu_fails(self):
        """Test that allocating already-allocated GPU fails"""
        cm = ClusterManager()

        cm.register_node('node-1', 'gpu-node-1', [{'gpu_id': 0, 'gpu_type': 'A100-40GB'}])
        cm.create_run('run-1', 'training-1', 'team-1')
        cm.create_run('run-2', 'training-2', 'team-1')

        cm.allocate_resources_to_run('run-1', [{'node_id': 'node-1', 'gpu_ids': [0]}])

        with pytest.raises(ValueError):
            cm.allocate_resources_to_run('run-2', [{'node_id': 'node-1', 'gpu_ids': [0]}])

    def test_deallocate_resources(self):
        """Test deallocating resources"""
        cm = ClusterManager()

        cm.register_node('node-1', 'gpu-node-1', [{'gpu_id': 0, 'gpu_type': 'A100-40GB'}])
        cm.create_run('run-1', 'my-training', 'team-1')
        cm.allocate_resources_to_run('run-1', [{'node_id': 'node-1', 'gpu_ids': [0]}])

        cm.deallocate_run_resources('run-1')

        node = cm.get_node('node-1')
        assert len(node.get_available_gpus()) == 1

        run = cm.get_run('run-1')
        assert run.get_total_gpu_count() == 0

    def test_find_available_gpus_same_node(self):
        """Test finding available GPUs on same node"""
        cm = ClusterManager()

        cm.register_node('node-1', 'gpu-node-1', [
            {'gpu_id': 0, 'gpu_type': 'A100-40GB'},
            {'gpu_id': 1, 'gpu_type': 'A100-40GB'},
            {'gpu_id': 2, 'gpu_type': 'A100-40GB'},
        ])

        allocations = cm.find_available_gpus(2, prefer_same_node=True)

        assert len(allocations) == 1
        assert allocations[0]['node_id'] == 'node-1'
        assert len(allocations[0]['gpu_ids']) == 2

    def test_find_available_gpus_across_nodes(self):
        """Test finding available GPUs across multiple nodes"""
        cm = ClusterManager()

        cm.register_node('node-1', 'gpu-node-1', [{'gpu_id': 0, 'gpu_type': 'A100-40GB'}])
        cm.register_node('node-2', 'gpu-node-2', [{'gpu_id': 0, 'gpu_type': 'A100-40GB'}])

        allocations = cm.find_available_gpus(2, prefer_same_node=True)

        assert len(allocations) == 2

    def test_find_available_gpus_by_type(self):
        """Test finding available GPUs of specific type"""
        cm = ClusterManager()

        cm.register_node('node-1', 'gpu-node-1', [
            {'gpu_id': 0, 'gpu_type': 'A100-40GB'},
            {'gpu_id': 1, 'gpu_type': 'H100-80GB'},
        ])

        allocations = cm.find_available_gpus(1, gpu_type='H100-80GB')

        assert len(allocations) == 1
        node = cm.get_node(allocations[0]['node_id'])
        gpu_id = allocations[0]['gpu_ids'][0]
        assert node.gpus[gpu_id].gpu_type == 'H100-80GB'

    def test_find_available_gpus_insufficient_fails(self):
        """Test that finding more GPUs than available fails"""
        cm = ClusterManager()

        cm.register_node('node-1', 'gpu-node-1', [{'gpu_id': 0, 'gpu_type': 'A100-40GB'}])

        with pytest.raises(ValueError):
            cm.find_available_gpus(5)


class TestClusterManagerStats:
    """Test ClusterManager statistics"""

    def test_get_cluster_stats(self):
        """Test getting cluster statistics"""
        cm = ClusterManager()

        cm.register_node('node-1', 'gpu-node-1', [
            {'gpu_id': 0, 'gpu_type': 'A100-40GB'},
            {'gpu_id': 1, 'gpu_type': 'H100-80GB'},
        ])
        cm.create_run('run-1', 'training-1', 'team-1')
        cm.allocate_resources_to_run('run-1', [{'node_id': 'node-1', 'gpu_ids': [0]}])

        stats = cm.get_cluster_stats()

        assert stats['nodes']['total'] == 1
        assert stats['gpus']['total'] == 2
        assert stats['gpus']['allocated'] == 1
        assert stats['gpus']['available'] == 1
        assert 'A100-40GB' in stats['gpus']['by_type']
        assert 'H100-80GB' in stats['gpus']['by_type']
        assert stats['runs']['total'] == 1
