#!/usr/bin/env python3
"""Seed the database with demo data for GPU Cluster Manager"""

from database import engine, SessionLocal
from models import GPUNode, Job, Template, Team
from datetime import datetime, timedelta
import random

def seed_demo_data():
    db = SessionLocal()

    try:
        # Clear existing data (except users)
        db.query(Job).delete()
        db.query(GPUNode).delete()
        db.query(Template).delete()
        db.query(Team).delete()
        db.commit()

        print("Creating demo GPU nodes...")

        # Create GPU nodes
        gpu_nodes = [
            # RunnerElite nodes
            GPUNode(
                node_id="node-re-001",
                name="RunnerElite-01",
                status="idle",
                gpu_type="A100-80GB",
                gpu_count=4,
                memory_gb=320,
                utilization=0.0,
                temperature=42.0,
                power_draw=85.0
            ),
            GPUNode(
                node_id="node-re-002",
                name="RunnerElite-02",
                status="running",
                gpu_type="A100-80GB",
                gpu_count=4,
                memory_gb=320,
                utilization=87.5,
                temperature=68.0,
                power_draw=295.0
            ),
            # Lambda nodes
            GPUNode(
                node_id="node-lambda-001",
                name="Lambda-GPU-01",
                status="idle",
                gpu_type="H100-80GB",
                gpu_count=4,
                memory_gb=320,
                utilization=12.0,
                temperature=45.0,
                power_draw=120.0
            ),
            GPUNode(
                node_id="node-lambda-002",
                name="Lambda-GPU-02",
                status="running",
                gpu_type="H100-80GB",
                gpu_count=4,
                memory_gb=320,
                utilization=92.3,
                temperature=71.0,
                power_draw=385.0
            ),
            # AWS nodes
            GPUNode(
                node_id="node-aws-001",
                name="AWS-p4d-01",
                status="running",
                gpu_type="V100-32GB",
                gpu_count=2,
                memory_gb=128,
                utilization=65.0,
                temperature=59.0,
                power_draw=185.0
            ),
            GPUNode(
                node_id="node-aws-002",
                name="AWS-p4d-02",
                status="idle",
                gpu_type="V100-32GB",
                gpu_count=2,
                memory_gb=128,
                utilization=0.0,
                temperature=38.0,
                power_draw=72.0
            ),
            # GCP nodes
            GPUNode(
                node_id="node-gcp-001",
                name="GCP-a2-01",
                status="idle",
                gpu_type="A100-40GB",
                gpu_count=2,
                memory_gb=160,
                utilization=0.0,
                temperature=40.0,
                power_draw=78.0
            ),
        ]

        for node in gpu_nodes:
            db.add(node)

        print(f"Created {len(gpu_nodes)} GPU nodes")

        # Create training jobs
        print("Creating demo training jobs...")

        jobs = [
            Job(
                job_id="job-llama-ft-001",
                name="LLaMA-7B Fine-tuning",
                user_id=1,
                status="running",
                priority=8,
                gpu_count=4,
                docker_image="pytorch/pytorch:2.0.1-cuda11.7-cudnn8-runtime",
                command="python train.py --model llama-7b --epochs 10",
                env_vars={"WANDB_PROJECT": "llama-finetuning", "BATCH_SIZE": "32"},
                created_at=datetime.utcnow() - timedelta(hours=2),
                started_at=datetime.utcnow() - timedelta(hours=1, minutes=45)
            ),
            Job(
                job_id="job-bert-pre-001",
                name="BERT Pretraining",
                user_id=1,
                status="running",
                priority=7,
                gpu_count=4,
                docker_image="nvcr.io/nvidia/pytorch:23.04-py3",
                command="python pretrain_bert.py --dataset wikipedia",
                env_vars={"MASTER_PORT": "29500", "WORLD_SIZE": "4"},
                created_at=datetime.utcnow() - timedelta(hours=5),
                started_at=datetime.utcnow() - timedelta(hours=4, minutes=30)
            ),
            Job(
                job_id="job-stable-diff-001",
                name="Stable Diffusion Training",
                user_id=2,
                status="queued",
                priority=6,
                gpu_count=2,
                docker_image="pytorch/pytorch:2.0.1-cuda11.7-cudnn8-runtime",
                command="python train_sd.py --config configs/sd_v2.yaml",
                env_vars={"PRECISION": "fp16"},
                created_at=datetime.utcnow() - timedelta(minutes=30)
            ),
            Job(
                job_id="job-gpt-rlhf-001",
                name="GPT-3 RLHF Training",
                user_id=1,
                status="completed",
                priority=9,
                gpu_count=8,
                docker_image="deepspeed/deepspeed:latest",
                command="deepspeed train_rlhf.py --model gpt3-6.7b",
                env_vars={"DEEPSPEED_CONFIG": "ds_config.json"},
                created_at=datetime.utcnow() - timedelta(days=1),
                started_at=datetime.utcnow() - timedelta(days=1),
                completed_at=datetime.utcnow() - timedelta(hours=8),
                duration_seconds=57600
            ),
            Job(
                job_id="job-yolo-train-001",
                name="YOLOv8 Object Detection",
                user_id=2,
                status="failed",
                priority=5,
                gpu_count=1,
                docker_image="ultralytics/yolov8:latest",
                command="yolo train model=yolov8n.pt data=coco.yaml epochs=100",
                env_vars={},
                created_at=datetime.utcnow() - timedelta(hours=12),
                started_at=datetime.utcnow() - timedelta(hours=11),
                completed_at=datetime.utcnow() - timedelta(hours=10),
                duration_seconds=3600
            ),
        ]

        for job in jobs:
            db.add(job)

        print(f"Created {len(jobs)} training jobs")

        # Create job templates
        print("Creating job templates...")

        templates = [
            Template(
                name="PyTorch DDP Training",
                description="Distributed Data Parallel training with PyTorch",
                category="training",
                framework="PyTorch",
                gpu_count=4,
                memory_gb=128,
                docker_image="pytorch/pytorch:2.0.1-cuda11.7-cudnn8-runtime",
                command="torchrun --nproc_per_node=4 train.py --config config.yaml",
                env_vars={"NCCL_DEBUG": "INFO"},
                volumes=["/data:/workspace/data", "/models:/workspace/models"],
                created_by="admin",
                usage_count=24
            ),
            Template(
                name="DeepSpeed ZeRO-3",
                description="Large model training with DeepSpeed ZeRO-3 optimization",
                category="training",
                framework="DeepSpeed",
                gpu_count=8,
                memory_gb=256,
                docker_image="deepspeed/deepspeed:latest",
                command="deepspeed train.py --deepspeed_config ds_config.json",
                env_vars={"CUDA_VISIBLE_DEVICES": "0,1,2,3,4,5,6,7"},
                volumes=["/data:/workspace/data"],
                created_by="admin",
                usage_count=15
            ),
            Template(
                name="vLLM Inference Server",
                description="High-throughput LLM inference with vLLM",
                category="inference",
                framework="vLLM",
                gpu_count=2,
                memory_gb=80,
                docker_image="vllm/vllm-openai:latest",
                command="python -m vllm.entrypoints.openai.api_server --model meta-llama/Llama-2-7b-hf",
                env_vars={"VLLM_WORKER_MULTIPROC_METHOD": "spawn"},
                volumes=["/models:/models"],
                created_by="admin",
                usage_count=42
            ),
            Template(
                name="TensorFlow Horovod",
                description="Distributed training with TensorFlow and Horovod",
                category="training",
                framework="TensorFlow",
                gpu_count=4,
                memory_gb=128,
                docker_image="tensorflow/tensorflow:latest-gpu",
                command="horovodrun -np 4 python train_horovod.py",
                env_vars={"TF_GPU_ALLOCATOR": "cuda_malloc_async"},
                volumes=["/data:/workspace/data"],
                created_by="admin",
                usage_count=18
            ),
        ]

        for template in templates:
            db.add(template)

        print(f"Created {len(templates)} job templates")

        # Create teams
        print("Creating teams...")

        teams = [
            Team(
                name="ML Research",
                members=12,
                gpu_quota=32,
                gpu_used=18,
                cost_budget=50000.0,
                cost_used=28750.50
            ),
            Team(
                name="Computer Vision",
                members=8,
                gpu_quota=16,
                gpu_used=8,
                cost_budget=30000.0,
                cost_used=12450.25
            ),
            Team(
                name="NLP Engineering",
                members=15,
                gpu_quota=48,
                gpu_used=32,
                cost_budget=75000.0,
                cost_used=48920.00
            ),
        ]

        for team in teams:
            db.add(team)

        print(f"Created {len(teams)} teams")

        # Commit all changes
        db.commit()

        print("\n✅ Demo data seeded successfully!")
        print(f"   - {len(gpu_nodes)} GPU nodes")
        print(f"   - {len(jobs)} training jobs")
        print(f"   - {len(templates)} job templates")
        print(f"   - {len(teams)} teams")

    except Exception as e:
        print(f"❌ Error seeding data: {e}")
        db.rollback()
        raise
    finally:
        db.close()

if __name__ == "__main__":
    seed_demo_data()
