'use client';

import { useState } from 'react';

interface Template {
  id: string;
  name: string;
  description: string;
  category: 'training' | 'inference' | 'preprocessing' | 'custom';
  framework: string;
  gpu_count: number;
  memory_gb: number;
  docker_image: string;
  command: string;
  env_vars: Record<string, string>;
  volumes: string[];
  created_by: string;
  usage_count: number;
  avg_runtime: string;
  success_rate: number;
}

export default function TemplatesPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const templates: Template[] = [
    {
      id: '1',
      name: 'PyTorch Distributed Training',
      description: 'Multi-GPU distributed training template for PyTorch models with automatic mixed precision',
      category: 'training',
      framework: 'PyTorch 2.1',
      gpu_count: 4,
      memory_gb: 320,
      docker_image: 'pytorch/pytorch:2.1.0-cuda12.1-cudnn8-runtime',
      command: 'torchrun --nproc_per_node=4 train.py --config config.yaml',
      env_vars: { 'NCCL_DEBUG': 'INFO', 'CUDA_VISIBLE_DEVICES': '0,1,2,3' },
      volumes: ['/data:/workspace/data', '/models:/workspace/models'],
      created_by: 'admin',
      usage_count: 145,
      avg_runtime: '2.3 hrs',
      success_rate: 97.2
    },
    {
      id: '2',
      name: 'TensorFlow Keras Training',
      description: 'Single or multi-GPU training template for Keras models with TensorBoard integration',
      category: 'training',
      framework: 'TensorFlow 2.15',
      gpu_count: 2,
      memory_gb: 160,
      docker_image: 'tensorflow/tensorflow:2.15.0-gpu',
      command: 'python train_keras.py --epochs 100 --batch-size 32',
      env_vars: { 'TF_FORCE_GPU_ALLOW_GROWTH': 'true' },
      volumes: ['/data:/data', '/logs:/logs'],
      created_by: 'ml_team',
      usage_count: 89,
      avg_runtime: '1.8 hrs',
      success_rate: 94.5
    },
    {
      id: '3',
      name: 'Hugging Face LLM Fine-tuning',
      description: 'Large language model fine-tuning with parameter-efficient methods (LoRA, QLoRA)',
      category: 'training',
      framework: 'Transformers 4.36',
      gpu_count: 8,
      memory_gb: 640,
      docker_image: 'huggingface/transformers-pytorch-gpu:latest',
      command: 'accelerate launch --config_file deepspeed_config.yaml train_llm.py',
      env_vars: { 'TRANSFORMERS_CACHE': '/workspace/.cache' },
      volumes: ['/datasets:/workspace/datasets'],
      created_by: 'nlp_team',
      usage_count: 67,
      avg_runtime: '6.5 hrs',
      success_rate: 91.0
    },
    {
      id: '4',
      name: 'ONNX Model Inference',
      description: 'High-performance inference server with ONNX Runtime and TensorRT optimization',
      category: 'inference',
      framework: 'ONNX Runtime',
      gpu_count: 1,
      memory_gb: 40,
      docker_image: 'mcr.microsoft.com/azureml/onnxruntime:latest-cuda',
      command: 'python serve_onnx.py --model /models/model.onnx --port 8080',
      env_vars: { 'ORT_TENSORRT_ENGINE_CACHE_ENABLE': '1' },
      volumes: ['/models:/models'],
      created_by: 'ml_ops',
      usage_count: 234,
      avg_runtime: 'continuous',
      success_rate: 99.1
    },
    {
      id: '5',
      name: 'Ray Data Preprocessing',
      description: 'Distributed data preprocessing pipeline using Ray for large-scale datasets',
      category: 'preprocessing',
      framework: 'Ray 2.9',
      gpu_count: 4,
      memory_gb: 256,
      docker_image: 'rayproject/ray:latest-gpu',
      command: 'python preprocess_data.py --input /data/raw --output /data/processed',
      env_vars: { 'RAY_MEMORY_MONITOR_ERROR_THRESHOLD': '0.95' },
      volumes: ['/data:/data'],
      created_by: 'data_eng',
      usage_count: 112,
      avg_runtime: '45 min',
      success_rate: 96.8
    },
    {
      id: '6',
      name: 'JAX Scientific Computing',
      description: 'High-performance scientific computing and ML research with JAX',
      category: 'custom',
      framework: 'JAX 0.4.23',
      gpu_count: 2,
      memory_gb: 160,
      docker_image: 'tensorflow/tensorflow:2.15.0-gpu',
      command: 'python jax_experiment.py --config config.json',
      env_vars: { 'XLA_PYTHON_CLIENT_PREALLOCATE': 'false' },
      volumes: ['/experiments:/workspace/experiments'],
      created_by: 'research',
      usage_count: 45,
      avg_runtime: '3.2 hrs',
      success_rate: 88.9
    }
  ];

  const filteredTemplates = templates.filter(template => {
    const matchesCategory = selectedCategory === 'all' || template.category === selectedCategory;
    const matchesSearch = template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         template.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      training: '#3b82f6', inference: '#22c55e', preprocessing: '#8b5cf6', custom: '#f59e0b'
    };
    return colors[category] || '#64748b';
  };

  const getCategoryIcon = (category: string) => {
    const icons: Record<string, string> = {
      training: '🎓', inference: '⚡', preprocessing: '🔄', custom: '🛠'
    };
    return icons[category] || '📦';
  };

  return (
    <div style={{ padding: '30px', maxWidth: '1600px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 600, color: '#f1f5f9' }}>Run Templates</h1>
        <button style={{ padding: '10px 20px', background: '#3b82f6', color: '#ffffff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}>
          + Create Template
        </button>
      </div>
      <p style={{ color: '#94a3b8', fontSize: '14px', marginBottom: '30px' }}>
        Reusable job templates for training, inference, and data processing workflows
      </p>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '30px' }}>
        {[
          { label: 'Total Templates', value: templates.length, icon: '📦', color: '#3b82f6' },
          { label: 'Total Runs', value: templates.reduce((sum, t) => sum + t.usage_count, 0), icon: '▶️', color: '#22c55e' },
          { label: 'Avg Success Rate', value: `${(templates.reduce((sum, t) => sum + t.success_rate, 0) / templates.length).toFixed(1)}%`, icon: '✓', color: '#8b5cf6' }
        ].map((stat, idx) => (
          <div key={idx} style={{ background: '#1e293b', borderRadius: '12px', padding: '20px', border: '1px solid #334155' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <span style={{ fontSize: '24px' }}>{stat.icon}</span>
              <p style={{ fontSize: '12px', color: '#64748b' }}>{stat.label}</p>
            </div>
            <p style={{ fontSize: '28px', fontWeight: 600, color: stat.color }}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Search and Filter */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '30px', flexWrap: 'wrap' }}>
        <input
          type="text"
          placeholder="Search templates..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ flex: 1, minWidth: '250px', padding: '10px 16px', background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#f1f5f9', fontSize: '14px', outline: 'none' }}
        />
        {['all', 'training', 'inference', 'preprocessing', 'custom'].map((category) => (
          <button
            key={category}
            onClick={() => setSelectedCategory(category)}
            style={{ padding: '10px 20px', background: selectedCategory === category ? getCategoryColor(category) : '#1e293b', color: selectedCategory === category ? '#ffffff' : '#94a3b8', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: 500, textTransform: 'capitalize' }}
          >
            {category === 'all' ? 'All' : `${getCategoryIcon(category)} ${category}`}
          </button>
        ))}
      </div>

      {/* Template Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(450px, 1fr))', gap: '20px' }}>
        {filteredTemplates.map((template) => (
          <div key={template.id} style={{ background: '#1e293b', borderRadius: '12px', padding: '24px', border: '1px solid #334155' }}>
            <div style={{ marginBottom: '12px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '8px' }}>{template.name}</h3>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span style={{ padding: '3px 10px', background: getCategoryColor(template.category), borderRadius: '12px', fontSize: '11px', color: '#ffffff', textTransform: 'uppercase', fontWeight: 600 }}>
                  {getCategoryIcon(template.category)} {template.category}
                </span>
                <span style={{ fontSize: '12px', color: '#64748b' }}>{template.framework}</span>
              </div>
            </div>
            <p style={{ fontSize: '13px', color: '#94a3b8', lineHeight: 1.6, marginBottom: '16px' }}>{template.description}</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px', padding: '12px', background: '#0f172a', borderRadius: '8px' }}>
              <div><p style={{ fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>GPUs</p><p style={{ fontSize: '14px', color: '#f1f5f9', fontWeight: 500 }}>{template.gpu_count}x</p></div>
              <div><p style={{ fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>Memory</p><p style={{ fontSize: '14px', color: '#f1f5f9', fontWeight: 500 }}>{template.memory_gb} GB</p></div>
              <div><p style={{ fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>Avg Runtime</p><p style={{ fontSize: '14px', color: '#f1f5f9', fontWeight: 500 }}>{template.avg_runtime}</p></div>
              <div><p style={{ fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>Success Rate</p><p style={{ fontSize: '14px', color: template.success_rate >= 95 ? '#22c55e' : '#f59e0b', fontWeight: 500 }}>{template.success_rate}%</p></div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '12px', borderTop: '1px solid #334155' }}>
              <div style={{ display: 'flex', gap: '16px', fontSize: '12px', color: '#64748b' }}>
                <span>Used {template.usage_count}x</span>
                <span>By {template.created_by}</span>
              </div>
              <button style={{ padding: '6px 16px', background: '#3b82f6', color: '#ffffff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: 500 }}>
                Use Template
              </button>
            </div>
            <details style={{ marginTop: '16px' }}>
              <summary style={{ cursor: 'pointer', fontSize: '12px', color: '#3b82f6', fontWeight: 500 }}>View Configuration</summary>
              <div style={{ marginTop: '12px', padding: '12px', background: '#0f172a', borderRadius: '8px', fontSize: '11px', fontFamily: 'monospace' }}>
                <div style={{ marginBottom: '8px' }}><span style={{ color: '#64748b' }}>Image:</span><span style={{ color: '#f1f5f9', marginLeft: '8px' }}>{template.docker_image}</span></div>
                <div style={{ marginBottom: '8px' }}><span style={{ color: '#64748b' }}>Command:</span><pre style={{ color: '#22c55e', margin: '4px 0', whiteSpace: 'pre-wrap' }}>{template.command}</pre></div>
                {Object.keys(template.env_vars).length > 0 && (
                  <div style={{ marginBottom: '8px' }}>
                    <span style={{ color: '#64748b' }}>Environment:</span>
                    {Object.entries(template.env_vars).map(([key, value]) => (<div key={key} style={{ color: '#f1f5f9', marginLeft: '8px' }}>{key}={value}</div>))}
                  </div>
                )}
                {template.volumes.length > 0 && (
                  <div>
                    <span style={{ color: '#64748b' }}>Volumes:</span>
                    {template.volumes.map((vol, idx) => (<div key={idx} style={{ color: '#f1f5f9', marginLeft: '8px' }}>{vol}</div>))}
                  </div>
                )}
              </div>
            </details>
          </div>
        ))}
      </div>
    </div>
  );
}
