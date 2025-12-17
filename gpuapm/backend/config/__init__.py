"""Configuration package"""
from .pricing import (
    PROVIDER_PRICING,
    get_gpu_hourly_rate,
    get_cheapest_provider,
    compare_providers
)

__all__ = [
    'PROVIDER_PRICING',
    'get_gpu_hourly_rate',
    'get_cheapest_provider',
    'compare_providers'
]
