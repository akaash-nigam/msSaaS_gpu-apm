"""
Template Manager Service
Handles template CRUD operations, versioning, and run cloning
"""

from typing import Dict, List, Optional, Any
from datetime import datetime
import uuid
import json
import copy

from models.template import RunTemplate, EnvironmentSnapshot, TemplateType, TemplateConfig
from models.run import Run, RunStatus


class TemplateManager:
    """Manages run templates and reproducibility"""

    def __init__(self):
        self.templates: Dict[str, RunTemplate] = {}
        self.snapshots: Dict[str, EnvironmentSnapshot] = {}
        self.config = TemplateConfig()

    # ==================== Template CRUD ====================

    def create_template(
        self,
        name: str,
        description: Optional[str] = None,
        created_by: Optional[str] = None,
        template_type: TemplateType = TemplateType.RUN_CONFIG,
        tags: Optional[List[str]] = None,
        config: Optional[Dict[str, Any]] = None
    ) -> RunTemplate:
        """Create a new template"""
        template_id = f"template-{uuid.uuid4().hex[:8]}"

        template = RunTemplate(
            template_id=template_id,
            name=name,
            description=description,
            created_by=created_by,
            template_type=template_type,
            tags=tags or []
        )

        # Apply configuration if provided
        if config:
            template.update_config(config)

        self.templates[template_id] = template
        return template

    def get_template(self, template_id: str) -> Optional[RunTemplate]:
        """Get template by ID"""
        return self.templates.get(template_id)

    def list_templates(
        self,
        template_type: Optional[TemplateType] = None,
        created_by: Optional[str] = None,
        tags: Optional[List[str]] = None
    ) -> List[RunTemplate]:
        """List templates with optional filters"""
        templates = list(self.templates.values())

        # Filter by type
        if template_type:
            templates = [t for t in templates if t.template_type == template_type]

        # Filter by creator
        if created_by:
            templates = [t for t in templates if t.created_by == created_by]

        # Filter by tags
        if tags:
            templates = [
                t for t in templates
                if any(tag in t.tags for tag in tags)
            ]

        # Sort by use count (most used first)
        templates.sort(key=lambda t: t.use_count, reverse=True)

        return templates

    def update_template(
        self,
        template_id: str,
        config: Dict[str, Any]
    ) -> Optional[RunTemplate]:
        """Update template configuration"""
        template = self.templates.get(template_id)
        if not template:
            return None

        template.update_config(config)
        return template

    def delete_template(self, template_id: str) -> bool:
        """Delete a template"""
        if template_id in self.templates:
            del self.templates[template_id]
            return True
        return False

    # ==================== Template Versioning ====================

    def clone_template(
        self,
        template_id: str,
        new_name: Optional[str] = None,
        created_by: Optional[str] = None
    ) -> Optional[RunTemplate]:
        """Clone an existing template (creates a new version)"""
        source_template = self.templates.get(template_id)
        if not source_template:
            return None

        # Create new template
        new_template_id = f"template-{uuid.uuid4().hex[:8]}"
        new_template = RunTemplate(
            template_id=new_template_id,
            name=new_name or f"{source_template.name} (copy)",
            description=source_template.description,
            created_by=created_by or source_template.created_by,
            template_type=source_template.template_type,
            tags=source_template.tags.copy()
        )

        # Copy all configuration
        new_template.workload_type = source_template.workload_type
        new_template.priority = source_template.priority
        new_template.gpu_count = source_template.gpu_count
        new_template.gpu_type = source_template.gpu_type
        new_template.cpu_cores = source_template.cpu_cores
        new_template.ram_gb = source_template.ram_gb
        new_template.docker_image = source_template.docker_image
        new_template.python_version = source_template.python_version
        new_template.cuda_version = source_template.cuda_version
        new_template.dependencies = source_template.dependencies.copy()
        new_template.environment_vars = source_template.environment_vars.copy()
        new_template.hyperparameters = copy.deepcopy(source_template.hyperparameters)
        new_template.model_config = copy.deepcopy(source_template.model_config)
        new_template.dataset_config = copy.deepcopy(source_template.dataset_config)
        new_template.training_script = source_template.training_script
        new_template.command = source_template.command

        # Set parent reference
        new_template.parent_template_id = template_id

        self.templates[new_template_id] = new_template
        return new_template

    def get_template_versions(self, template_id: str) -> List[RunTemplate]:
        """Get all versions (children) of a template"""
        versions = [
            t for t in self.templates.values()
            if t.parent_template_id == template_id
        ]
        versions.sort(key=lambda t: t.created_at)
        return versions

    def get_template_lineage(self, template_id: str) -> List[RunTemplate]:
        """Get full lineage (parent chain) of a template"""
        lineage = []
        current_template = self.templates.get(template_id)

        while current_template:
            lineage.append(current_template)
            if current_template.parent_template_id:
                current_template = self.templates.get(current_template.parent_template_id)
            else:
                current_template = None

        lineage.reverse()  # Oldest first
        return lineage

    # ==================== Template from Run ====================

    def create_template_from_run(
        self,
        run: Run,
        name: str,
        description: Optional[str] = None,
        created_by: Optional[str] = None
    ) -> RunTemplate:
        """Create a template from an existing run"""
        template = self.create_template(
            name=name,
            description=description or f"Template from run {run.run_id}",
            created_by=created_by,
            template_type=TemplateType.RUN_CONFIG
        )

        # Copy run configuration
        config = {
            "workload_type": run.job_type,
            "priority": run.priority,
            "gpu_count": run.gpu_count,
            "gpu_type": run.gpu_type,
            "cpu_cores": run.cpu_cores,
            "ram_gb": run.ram_gb,
            "docker_image": run.docker_image,
            "command": run.command,
            "environment_vars": run.environment_vars.copy() if run.environment_vars else {},
            "hyperparameters": copy.deepcopy(run.hyperparameters) if hasattr(run, 'hyperparameters') else {}
        }

        template.update_config(config)

        # Create environment snapshot if enabled
        if self.config.auto_create_snapshot:
            snapshot = self.create_snapshot_from_run(run)
            template.tags.append(f"snapshot:{snapshot.snapshot_id}")

        return template

    # ==================== Run Cloning ====================

    def clone_run_from_template(
        self,
        template_id: str,
        run_name: Optional[str] = None,
        overrides: Optional[Dict[str, Any]] = None
    ) -> Optional[Dict[str, Any]]:
        """Clone a run from a template"""
        template = self.templates.get(template_id)
        if not template:
            return None

        # Increment template use count
        template.increment_use_count()

        # Create run configuration
        run_config = {
            "run_id": f"run-{uuid.uuid4().hex[:8]}",
            "name": run_name or f"Run from {template.name}",
            "job_type": template.workload_type or "training",
            "priority": template.priority,
            "gpu_count": template.gpu_count or 1,
            "gpu_type": template.gpu_type,
            "cpu_cores": template.cpu_cores or 8,
            "ram_gb": template.ram_gb or 32,
            "docker_image": template.docker_image,
            "command": template.command,
            "environment_vars": template.environment_vars.copy(),
            "hyperparameters": copy.deepcopy(template.hyperparameters),
            "model_config": copy.deepcopy(template.model_config),
            "dataset_config": copy.deepcopy(template.dataset_config),
            "created_from_template": template_id,
            "status": "pending"
        }

        # Apply overrides
        if overrides:
            run_config.update(overrides)

        # Track run in template
        template.add_run(run_config["run_id"])

        return run_config

    # ==================== Environment Snapshots ====================

    def create_snapshot(
        self,
        run_id: str,
        name: Optional[str] = None
    ) -> EnvironmentSnapshot:
        """Create a new environment snapshot"""
        snapshot_id = f"snapshot-{uuid.uuid4().hex[:8]}"

        snapshot = EnvironmentSnapshot(
            snapshot_id=snapshot_id,
            run_id=run_id,
            name=name
        )

        self.snapshots[snapshot_id] = snapshot
        return snapshot

    def create_snapshot_from_run(
        self,
        run: Run,
        name: Optional[str] = None
    ) -> EnvironmentSnapshot:
        """Create environment snapshot from a run"""
        snapshot = self.create_snapshot(
            run_id=run.run_id,
            name=name or f"Snapshot of {run.name}"
        )

        # Capture environment info from run
        if hasattr(run, 'docker_image'):
            snapshot.docker_image = run.docker_image
        if hasattr(run, 'python_version'):
            snapshot.python_version = run.python_version
        if hasattr(run, 'cuda_version'):
            snapshot.cuda_version = run.cuda_version
        if hasattr(run, 'environment_vars'):
            snapshot.environment_vars = run.environment_vars.copy()

        # Would capture more detailed info in production:
        # - Python packages with versions (pip freeze)
        # - Git commit info
        # - OS version
        # - GPU driver version
        # - File checksums

        return snapshot

    def get_snapshot(self, snapshot_id: str) -> Optional[EnvironmentSnapshot]:
        """Get snapshot by ID"""
        return self.snapshots.get(snapshot_id)

    def list_snapshots(self, run_id: Optional[str] = None) -> List[EnvironmentSnapshot]:
        """List snapshots, optionally filtered by run_id"""
        snapshots = list(self.snapshots.values())

        if run_id:
            snapshots = [s for s in snapshots if s.run_id == run_id]

        snapshots.sort(key=lambda s: s.created_at, reverse=True)
        return snapshots

    def compare_snapshots(
        self,
        snapshot_id_1: str,
        snapshot_id_2: str
    ) -> Dict[str, Any]:
        """Compare two snapshots to identify differences"""
        snap1 = self.snapshots.get(snapshot_id_1)
        snap2 = self.snapshots.get(snapshot_id_2)

        if not snap1 or not snap2:
            return {"error": "One or both snapshots not found"}

        differences = {
            "python_version": {
                "snapshot_1": snap1.python_version,
                "snapshot_2": snap2.python_version,
                "different": snap1.python_version != snap2.python_version
            },
            "cuda_version": {
                "snapshot_1": snap1.cuda_version,
                "snapshot_2": snap2.cuda_version,
                "different": snap1.cuda_version != snap2.cuda_version
            },
            "docker_image": {
                "snapshot_1": snap1.docker_image,
                "snapshot_2": snap2.docker_image,
                "different": snap1.docker_image != snap2.docker_image
            },
            "git_commit": {
                "snapshot_1": snap1.git_commit,
                "snapshot_2": snap2.git_commit,
                "different": snap1.git_commit != snap2.git_commit
            }
        }

        # Compare Python packages
        packages_1 = set(snap1.python_packages.keys())
        packages_2 = set(snap2.python_packages.keys())

        differences["python_packages"] = {
            "only_in_snapshot_1": list(packages_1 - packages_2),
            "only_in_snapshot_2": list(packages_2 - packages_1),
            "version_differences": [
                {
                    "package": pkg,
                    "snapshot_1_version": snap1.python_packages[pkg],
                    "snapshot_2_version": snap2.python_packages[pkg]
                }
                for pkg in packages_1 & packages_2
                if snap1.python_packages[pkg] != snap2.python_packages[pkg]
            ]
        }

        # Compare environment variables
        env_keys_1 = set(snap1.environment_vars.keys())
        env_keys_2 = set(snap2.environment_vars.keys())

        differences["environment_vars"] = {
            "only_in_snapshot_1": list(env_keys_1 - env_keys_2),
            "only_in_snapshot_2": list(env_keys_2 - env_keys_1),
            "value_differences": [
                {
                    "variable": key,
                    "snapshot_1_value": snap1.environment_vars[key],
                    "snapshot_2_value": snap2.environment_vars[key]
                }
                for key in env_keys_1 & env_keys_2
                if snap1.environment_vars[key] != snap2.environment_vars[key]
            ]
        }

        return differences

    # ==================== Template Search & Recommendations ====================

    def search_templates(
        self,
        query: str,
        search_fields: Optional[List[str]] = None
    ) -> List[RunTemplate]:
        """Search templates by query string"""
        if not search_fields:
            search_fields = ["name", "description", "tags"]

        query_lower = query.lower()
        results = []

        for template in self.templates.values():
            match = False

            if "name" in search_fields and template.name:
                if query_lower in template.name.lower():
                    match = True

            if "description" in search_fields and template.description:
                if query_lower in template.description.lower():
                    match = True

            if "tags" in search_fields:
                if any(query_lower in tag.lower() for tag in template.tags):
                    match = True

            if match:
                results.append(template)

        # Sort by use count
        results.sort(key=lambda t: t.use_count, reverse=True)
        return results

    def get_popular_templates(self, limit: int = 10) -> List[RunTemplate]:
        """Get most popular templates by use count"""
        templates = list(self.templates.values())
        templates.sort(key=lambda t: t.use_count, reverse=True)
        return templates[:limit]

    def get_recent_templates(self, limit: int = 10) -> List[RunTemplate]:
        """Get most recently created templates"""
        templates = list(self.templates.values())
        templates.sort(key=lambda t: t.created_at, reverse=True)
        return templates[:limit]

    def recommend_templates(
        self,
        workload_type: Optional[str] = None,
        gpu_type: Optional[str] = None,
        tags: Optional[List[str]] = None
    ) -> List[RunTemplate]:
        """Recommend templates based on criteria"""
        templates = list(self.templates.values())

        # Filter by workload type
        if workload_type:
            templates = [t for t in templates if t.workload_type == workload_type]

        # Filter by GPU type
        if gpu_type:
            templates = [t for t in templates if t.gpu_type == gpu_type]

        # Filter by tags
        if tags:
            templates = [
                t for t in templates
                if any(tag in t.tags for tag in tags)
            ]

        # Score templates by use count and recency
        scored_templates = []
        now = datetime.now()

        for template in templates:
            age_days = (now - template.created_at).days
            freshness_score = max(0, 100 - age_days)  # Newer = higher score
            popularity_score = min(100, template.use_count * 10)  # Cap at 100

            total_score = (popularity_score * 0.7) + (freshness_score * 0.3)
            scored_templates.append((template, total_score))

        # Sort by score
        scored_templates.sort(key=lambda x: x[1], reverse=True)
        return [t for t, score in scored_templates]

    # ==================== Statistics ====================

    def get_template_stats(self) -> Dict[str, Any]:
        """Get overall template statistics"""
        templates = list(self.templates.values())

        if not templates:
            return {
                "total_templates": 0,
                "total_uses": 0,
                "total_runs": 0
            }

        return {
            "total_templates": len(templates),
            "total_uses": sum(t.use_count for t in templates),
            "total_runs": sum(len(t.run_ids) for t in templates),
            "templates_by_type": {
                template_type.value: len([
                    t for t in templates if t.template_type == template_type
                ])
                for template_type in TemplateType
            },
            "most_used_template": max(templates, key=lambda t: t.use_count).to_dict(),
            "newest_template": max(templates, key=lambda t: t.created_at).to_dict()
        }

    # ==================== Import/Export ====================

    def export_template(self, template_id: str) -> Optional[Dict[str, Any]]:
        """Export template as JSON-serializable dict"""
        template = self.templates.get(template_id)
        if not template:
            return None

        return template.to_dict()

    def import_template(self, template_data: Dict[str, Any]) -> RunTemplate:
        """Import template from dict"""
        # Generate new ID to avoid conflicts
        old_id = template_data.get("template_id")
        new_id = f"template-{uuid.uuid4().hex[:8]}"

        template = RunTemplate(
            template_id=new_id,
            name=template_data.get("name", "Imported Template"),
            description=template_data.get("description"),
            created_by=template_data.get("created_by"),
            template_type=TemplateType(template_data.get("template_type", "run_config")),
            tags=template_data.get("tags", [])
        )

        # Import configuration
        config_fields = [
            "workload_type", "priority", "gpu_count", "gpu_type", "cpu_cores", "ram_gb",
            "docker_image", "python_version", "cuda_version", "dependencies",
            "environment_vars", "hyperparameters", "model_config", "dataset_config",
            "training_script", "command"
        ]

        for field in config_fields:
            if field in template_data:
                setattr(template, field, template_data[field])

        self.templates[new_id] = template
        return template
