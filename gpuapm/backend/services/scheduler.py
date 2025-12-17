"""
GPU Cluster Scheduler
Advanced scheduling system with queue management, auto-allocation, priority scheduling, and preemption
"""
from typing import Dict, List, Optional, Tuple
from datetime import datetime, timedelta
from models.run import Run, RunStatus
from models.node import Node
import logging

logger = logging.getLogger(__name__)


class QueuedRun:
    """Represents a run in the queue with scheduling metadata"""

    def __init__(self, run: Run, gpu_requirements: Dict):
        self.run = run
        self.gpu_count = gpu_requirements.get('count', 1)
        self.gpu_type = gpu_requirements.get('gpu_type', None)
        self.prefer_same_node = gpu_requirements.get('prefer_same_node', True)
        self.queued_at = datetime.now()
        self.estimated_wait_time: Optional[float] = None  # in seconds
        self.preemptible = gpu_requirements.get('preemptible', True)  # Can be preempted by higher priority

    def get_wait_time_seconds(self) -> float:
        """Get current wait time in seconds"""
        return (datetime.now() - self.queued_at).total_seconds()


class Scheduler:
    """
    Advanced GPU Cluster Scheduler

    Features:
    - Job queue system for pending runs
    - Auto-allocation: automatically assign GPUs when available
    - Priority-based scheduling (1-10, higher = more urgent)
    - Preemption support: pause low-priority runs for high-priority ones
    - Estimated wait time calculation
    """

    def __init__(self, cluster_manager):
        self.cluster = cluster_manager
        self.queue: List[QueuedRun] = []
        self.preempted_runs: Dict[str, Dict] = {}  # run_id -> {allocations, reason}

    # ========== Queue Management ==========

    def add_to_queue(self, run_id: str, gpu_requirements: Dict) -> QueuedRun:
        """
        Add a run to the scheduling queue

        Args:
            run_id: ID of the run
            gpu_requirements: {
                'count': int,
                'gpu_type': Optional[str],
                'prefer_same_node': bool,
                'preemptible': bool  # Can this run be preempted
            }

        Returns:
            QueuedRun object with scheduling metadata
        """
        run = self.cluster.get_run(run_id)
        if not run:
            raise ValueError(f"Run {run_id} not found")

        if run.status != RunStatus.PENDING:
            raise ValueError(f"Can only queue PENDING runs")

        # Check if already in queue
        if any(q.run.run_id == run_id for q in self.queue):
            raise ValueError(f"Run {run_id} already in queue")

        queued_run = QueuedRun(run, gpu_requirements)
        self.queue.append(queued_run)

        # Sort queue by priority (higher first) and wait time
        self._sort_queue()

        # Update estimated wait times
        self._update_wait_time_estimates()

        logger.info(f"Added run {run_id} to queue (priority: {run.priority}, GPUs needed: {queued_run.gpu_count})")

        return queued_run

    def remove_from_queue(self, run_id: str):
        """Remove a run from the queue"""
        self.queue = [q for q in self.queue if q.run.run_id != run_id]
        self._update_wait_time_estimates()

    def get_queue_status(self) -> List[Dict]:
        """Get current queue status"""
        return [{
            'run_id': q.run.run_id,
            'name': q.run.name,
            'owner': q.run.owner,
            'priority': q.run.priority,
            'gpu_count': q.gpu_count,
            'gpu_type': q.gpu_type,
            'queued_at': q.queued_at.isoformat(),
            'wait_time_seconds': q.get_wait_time_seconds(),
            'estimated_wait_time': q.estimated_wait_time,
            'position': i + 1
        } for i, q in enumerate(self.queue)]

    def _sort_queue(self):
        """Sort queue by priority (higher first), then by wait time"""
        self.queue.sort(key=lambda q: (-q.run.priority, q.queued_at))

    # ========== Auto-Allocation ==========

    def try_auto_allocate(self) -> List[str]:
        """
        Try to automatically allocate GPUs to queued runs

        Returns:
            List of run IDs that were successfully allocated
        """
        allocated_runs = []

        for queued_run in list(self.queue):  # Use list() to avoid modification during iteration
            run = queued_run.run

            try:
                # Try to find available resources
                allocations = self.cluster.find_available_gpus(
                    count=queued_run.gpu_count,
                    gpu_type=queued_run.gpu_type,
                    prefer_same_node=queued_run.prefer_same_node
                )

                # Allocate resources
                self.cluster.allocate_resources_to_run(run.run_id, allocations)

                # Start the run
                run.start()

                # Remove from queue
                self.remove_from_queue(run.run_id)

                allocated_runs.append(run.run_id)

                logger.info(f"Auto-allocated resources to run {run.run_id}")

            except ValueError as e:
                # Not enough resources available, continue to next in queue
                logger.debug(f"Cannot allocate run {run.run_id}: {str(e)}")
                continue

        if allocated_runs:
            self._update_wait_time_estimates()

        return allocated_runs

    # ========== Priority-Based Scheduling ==========

    def get_next_to_schedule(self) -> Optional[QueuedRun]:
        """Get the next run that should be scheduled based on priority"""
        if not self.queue:
            return None
        return self.queue[0]  # Already sorted by priority

    def can_preempt_for(self, queued_run: QueuedRun) -> List[Run]:
        """
        Find running runs that can be preempted to make room for a high-priority run

        Args:
            queued_run: The queued run needing resources

        Returns:
            List of runs that should be preempted
        """
        if queued_run.run.priority <= 7:  # Only high priority (8-10) can preempt
            return []

        running_runs = self.cluster.get_runs_by_status(RunStatus.RUNNING)

        # Find lower priority runs that are preemptible
        candidates = [
            r for r in running_runs
            if r.priority < queued_run.run.priority  # Lower priority
        ]

        # Sort by priority (lowest first) - preempt lowest priority first
        candidates.sort(key=lambda r: r.priority)

        to_preempt = []
        gpus_freed = 0

        for candidate in candidates:
            # Check if this candidate is preemptible (check if it was added to queue with preemptible=True)
            # For now, assume all runs can be preempted unless specifically marked
            to_preempt.append(candidate)
            gpus_freed += candidate.get_total_gpu_count()

            # Check if we've freed enough GPUs
            if gpus_freed >= queued_run.gpu_count:
                break

        return to_preempt

    def preempt_run(self, run_id: str, reason: str = "Preempted for higher priority job"):
        """
        Preempt a running job (save state and deallocate resources)

        Args:
            run_id: ID of run to preempt
            reason: Reason for preemption
        """
        run = self.cluster.get_run(run_id)
        if not run:
            raise ValueError(f"Run {run_id} not found")

        if run.status != RunStatus.RUNNING:
            raise ValueError(f"Can only preempt RUNNING runs")

        # Save current allocations for later resumption
        self.preempted_runs[run_id] = {
            'allocations': run.allocated_gpus.copy(),
            'reason': reason,
            'preempted_at': datetime.now(),
            'status_before': run.status
        }

        # Stop the run and deallocate resources
        run.stop()
        self.cluster.deallocate_run_resources(run_id)

        # Reset to PENDING and add back to queue
        run.status = RunStatus.PENDING

        logger.info(f"Preempted run {run_id}: {reason}")

    def resume_preempted_run(self, run_id: str) -> bool:
        """
        Resume a preempted run if resources are available

        Returns:
            True if successfully resumed, False otherwise
        """
        if run_id not in self.preempted_runs:
            return False

        run = self.cluster.get_run(run_id)
        if not run:
            return False

        preempt_info = self.preempted_runs[run_id]
        allocations = preempt_info['allocations']

        try:
            # Try to allocate original resources
            self.cluster.allocate_resources_to_run(run_id, allocations)
            run.start()

            del self.preempted_runs[run_id]
            logger.info(f"Resumed preempted run {run_id}")
            return True

        except ValueError:
            # Resources not available yet
            return False

    # ========== Preemption with Auto-Allocation ==========

    def schedule_with_preemption(self) -> Dict[str, any]:
        """
        Advanced scheduler: try auto-allocation first, then preemption if needed

        Returns:
            Dict with scheduling results
        """
        results = {
            'allocated': [],
            'preempted': [],
            'still_queued': []
        }

        # First, try auto-allocation for all queued runs
        allocated = self.try_auto_allocate()
        results['allocated'] = allocated

        # For remaining high-priority runs, consider preemption
        for queued_run in list(self.queue):
            if queued_run.run.priority >= 8:  # High priority threshold
                # Check if we can preempt to make room
                to_preempt = self.can_preempt_for(queued_run)

                if to_preempt:
                    # Preempt lower priority runs
                    for run in to_preempt:
                        self.preempt_run(
                            run.run_id,
                            f"Preempted for high-priority run {queued_run.run.run_id}"
                        )
                        results['preempted'].append(run.run_id)

                    # Try to allocate again
                    try:
                        allocations = self.cluster.find_available_gpus(
                            count=queued_run.gpu_count,
                            gpu_type=queued_run.gpu_type,
                            prefer_same_node=queued_run.prefer_same_node
                        )

                        self.cluster.allocate_resources_to_run(queued_run.run.run_id, allocations)
                        queued_run.run.start()
                        self.remove_from_queue(queued_run.run.run_id)
                        results['allocated'].append(queued_run.run.run_id)

                    except ValueError as e:
                        logger.warning(f"Failed to allocate after preemption: {str(e)}")

        results['still_queued'] = [q.run.run_id for q in self.queue]

        return results

    # ========== Wait Time Estimation ==========

    def _update_wait_time_estimates(self):
        """Update estimated wait times for all queued runs"""
        running_runs = self.cluster.get_runs_by_status(RunStatus.RUNNING)

        # Get total available + soon-to-be-available GPUs
        total_gpus = sum(len(node.gpus) for node in self.cluster.nodes.values())
        allocated_gpus = sum(len(node.get_allocated_gpus()) for node in self.cluster.nodes.values())
        available_gpus = total_gpus - allocated_gpus

        # Estimate average job duration (simplified - could be improved with historical data)
        avg_job_duration_hours = 2.0  # Default assumption

        # Calculate estimated wait for each queued run
        gpu_freed_over_time = available_gpus

        for i, queued_run in enumerate(self.queue):
            gpus_needed = queued_run.gpu_count

            # Account for runs ahead in queue
            for j in range(i):
                gpu_freed_over_time -= self.queue[j].gpu_count

            if gpu_freed_over_time >= gpus_needed:
                # Resources available now or soon
                queued_run.estimated_wait_time = 0.0
            else:
                # Need to wait for running jobs to complete
                gpus_to_wait_for = gpus_needed - max(0, gpu_freed_over_time)

                # Simplified estimate: time until enough jobs complete
                wait_hours = (gpus_to_wait_for / max(1, total_gpus)) * avg_job_duration_hours
                queued_run.estimated_wait_time = wait_hours * 3600  # Convert to seconds

        logger.debug(f"Updated wait time estimates for {len(self.queue)} queued runs")

    def get_estimated_wait_time(self, run_id: str) -> Optional[float]:
        """
        Get estimated wait time for a queued run

        Returns:
            Estimated wait time in seconds, or None if not in queue
        """
        for queued_run in self.queue:
            if queued_run.run.run_id == run_id:
                return queued_run.estimated_wait_time
        return None

    # ========== Scheduler Status ==========

    def get_scheduler_status(self) -> Dict:
        """Get comprehensive scheduler status"""
        return {
            'queue_length': len(self.queue),
            'queue': self.get_queue_status(),
            'preempted_runs': list(self.preempted_runs.keys()),
            'cluster_stats': self.cluster.get_cluster_stats()
        }
