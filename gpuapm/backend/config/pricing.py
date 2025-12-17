"""
Provider Pricing Configuration
Defines hourly rates for different GPU types across providers
"""

# Pricing in USD per hour per GPU
PROVIDER_PRICING = {
    'PrimeIntellect': {
        'A100-80GB': 2.50,
        'A100-40GB': 1.80,
        'H100-80GB': 3.50,
        'V100-32GB': 1.20,
        'V100-16GB': 0.90,
        'A6000': 1.50,
        'RTX-4090': 1.00,
    },
    'Modal': {
        'A100-80GB': 2.89,
        'A100-40GB': 2.21,
        'H100-80GB': 4.50,
        'V100-32GB': 1.46,
        'V100-16GB': 1.10,
        'A6000': 1.85,
        'RTX-4090': 1.25,
    },
    'AWS': {
        'A100-80GB': 4.10,
        'A100-40GB': 3.06,
        'H100-80GB': 5.20,
        'V100-32GB': 2.48,
        'V100-16GB': 1.88,
        'A6000': 2.20,
        'RTX-4090': 1.60,
    },
    'GCP': {
        'A100-80GB': 3.67,
        'A100-40GB': 2.95,
        'H100-80GB': 4.89,
        'V100-32GB': 2.28,
        'V100-16GB': 1.72,
        'A6000': 2.10,
        'RTX-4090': 1.55,
    },
    'Azure': {
        'A100-80GB': 3.95,
        'A100-40GB': 3.20,
        'H100-80GB': 5.10,
        'V100-32GB': 2.42,
        'V100-16GB': 1.80,
        'A6000': 2.15,
        'RTX-4090': 1.58,
    },
    'on-premise': {
        # Lower rates for on-premise (only electricity and maintenance)
        'A100-80GB': 0.50,
        'A100-40GB': 0.40,
        'H100-80GB': 0.70,
        'V100-32GB': 0.30,
        'V100-16GB': 0.25,
        'A6000': 0.35,
        'RTX-4090': 0.25,
    },
}


def get_gpu_hourly_rate(provider: str, gpu_type: str) -> float:
    """
    Get the hourly rate for a GPU type from a specific provider

    Args:
        provider: Provider name
        gpu_type: GPU type string

    Returns:
        Hourly rate in USD, or default rate if not found
    """
    # Default rate if provider or GPU type not found
    DEFAULT_RATE = 2.00

    provider_rates = PROVIDER_PRICING.get(provider, {})
    return provider_rates.get(gpu_type, DEFAULT_RATE)


def get_cheapest_provider(gpu_type: str) -> tuple:
    """
    Find the cheapest provider for a given GPU type

    Args:
        gpu_type: GPU type string

    Returns:
        Tuple of (provider_name, hourly_rate)
    """
    cheapest_provider = None
    cheapest_rate = float('inf')

    for provider, rates in PROVIDER_PRICING.items():
        if gpu_type in rates:
            rate = rates[gpu_type]
            if rate < cheapest_rate:
                cheapest_rate = rate
                cheapest_provider = provider

    return (cheapest_provider, cheapest_rate) if cheapest_provider else (None, 0)


def compare_providers(gpu_type: str) -> dict:
    """
    Compare pricing across all providers for a GPU type

    Args:
        gpu_type: GPU type string

    Returns:
        Dict of provider -> rate, sorted by price
    """
    rates = {}
    for provider, pricing in PROVIDER_PRICING.items():
        if gpu_type in pricing:
            rates[provider] = pricing[gpu_type]

    # Sort by rate (cheapest first)
    return dict(sorted(rates.items(), key=lambda x: x[1]))
