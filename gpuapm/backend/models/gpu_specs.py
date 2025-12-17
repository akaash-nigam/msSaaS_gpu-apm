"""GPU specifications for different GPU types"""

GPU_SPECS = {
    'A100-40GB': {
        'memory_gb': 40,
        'memory_bandwidth_gbps': 1555,
        'power_limit_w': 400,
        'compute_capability': '8.0',
        'tensor_cores': 432,
        'cuda_cores': 6912,
        'base_clock_mhz': 1410,
    },
    'A100-80GB': {
        'memory_gb': 80,
        'memory_bandwidth_gbps': 2039,
        'power_limit_w': 400,
        'compute_capability': '8.0',
        'tensor_cores': 432,
        'cuda_cores': 6912,
        'base_clock_mhz': 1410,
    },
    'H100-80GB': {
        'memory_gb': 80,
        'memory_bandwidth_gbps': 3350,
        'power_limit_w': 700,
        'compute_capability': '9.0',
        'tensor_cores': 528,
        'cuda_cores': 16896,
        'base_clock_mhz': 1830,
    },
    'V100-32GB': {
        'memory_gb': 32,
        'memory_bandwidth_gbps': 900,
        'power_limit_w': 300,
        'compute_capability': '7.0',
        'tensor_cores': 640,
        'cuda_cores': 5120,
        'base_clock_mhz': 1380,
    },
    'V100-16GB': {
        'memory_gb': 16,
        'memory_bandwidth_gbps': 900,
        'power_limit_w': 300,
        'compute_capability': '7.0',
        'tensor_cores': 640,
        'cuda_cores': 5120,
        'base_clock_mhz': 1380,
    },
    'RTX4090': {
        'memory_gb': 24,
        'memory_bandwidth_gbps': 1008,
        'power_limit_w': 450,
        'compute_capability': '8.9',
        'tensor_cores': 512,
        'cuda_cores': 16384,
        'base_clock_mhz': 2520,
    },
    'RTX3090': {
        'memory_gb': 24,
        'memory_bandwidth_gbps': 936,
        'power_limit_w': 350,
        'compute_capability': '8.6',
        'tensor_cores': 328,
        'cuda_cores': 10496,
        'base_clock_mhz': 1695,
    },
}

def get_gpu_spec(gpu_type):
    """Get specifications for a GPU type"""
    return GPU_SPECS.get(gpu_type, None)

def get_all_gpu_types():
    """Get list of all supported GPU types"""
    return list(GPU_SPECS.keys())
