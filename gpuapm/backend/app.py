from flask import Flask, jsonify
from flask_cors import CORS
import random
import time
from datetime import datetime, timedelta
from collections import deque

app = Flask(__name__)
CORS(app)

# Mock data store (in-memory for prototype)
metrics_history = deque(maxlen=100)
loss_history = deque(maxlen=100)
alerts_history = deque(maxlen=50)

# Training state
training_start_time = datetime.now() - timedelta(minutes=30)
current_step = 0

def detect_alerts(infra, training):
    """Detect infrastructure and training alerts"""
    infra_alerts = []
    training_alerts = []
    timestamp = datetime.now().isoformat()

    # Infrastructure alerts
    for gpu in infra['gpus']:
        if gpu['temperature'] > 80:
            infra_alerts.append({
                'severity': 'warning',
                'type': 'temperature',
                'message': f"GPU {gpu['id']} temperature high: {gpu['temperature']:.1f}°C",
                'timestamp': timestamp
            })
        if gpu['utilization'] < 50:
            infra_alerts.append({
                'severity': 'info',
                'type': 'underutilization',
                'message': f"GPU {gpu['id']} underutilized: {gpu['utilization']:.1f}%",
                'timestamp': timestamp
            })
        if gpu['memory_used'] > 95:
            infra_alerts.append({
                'severity': 'critical',
                'type': 'memory',
                'message': f"GPU {gpu['id']} memory near limit: {gpu['memory_used']:.1f}%",
                'timestamp': timestamp
            })

    if infra['system']['cpu_utilization'] > 90:
        infra_alerts.append({
            'severity': 'warning',
            'type': 'cpu',
            'message': f"High CPU usage: {infra['system']['cpu_utilization']:.1f}%",
            'timestamp': timestamp
        })

    if infra['system']['ram_used'] > 90:
        infra_alerts.append({
            'severity': 'warning',
            'type': 'memory',
            'message': f"High RAM usage: {infra['system']['ram_used']:.1f}%",
            'timestamp': timestamp
        })

    # Training alerts
    if len(loss_history) > 5:
        recent_losses = [l['loss'] for l in list(loss_history)[-5:]]
        if all(recent_losses[i] < recent_losses[i+1] for i in range(len(recent_losses)-1)):
            training_alerts.append({
                'severity': 'warning',
                'type': 'loss_divergence',
                'message': f"Loss increasing for 5 consecutive steps",
                'timestamp': timestamp
            })

    if training['gradient_norm'] > 10.0:
        training_alerts.append({
            'severity': 'warning',
            'type': 'gradient',
            'message': f"High gradient norm: {training['gradient_norm']:.2f}",
            'timestamp': timestamp
        })

    if training['throughput'] < 50:
        training_alerts.append({
            'severity': 'info',
            'type': 'performance',
            'message': f"Low throughput: {training['throughput']:.1f} samples/sec",
            'timestamp': timestamp
        })

    return {
        'infrastructure': infra_alerts,
        'training': training_alerts
    }

def generate_mock_metrics():
    """Generate comprehensive mock metrics"""
    global current_step
    current_step += 1

    timestamp = datetime.now().isoformat()

    # GPU metrics
    gpus = []
    for gpu_id in range(2):
        base_util = 85 + random.uniform(-15, 10)
        base_memory = 70 + random.uniform(-10, 20)
        temp = 65 + random.uniform(-5, 15)

        gpus.append({
            'id': gpu_id,
            'name': f'NVIDIA A100-{gpu_id}',
            'utilization': max(0, min(100, base_util)),
            'memory_used': max(0, min(100, base_memory)),
            'memory_total': 40960,  # 40GB in MB
            'temperature': temp,
            'power_draw': 250 + random.uniform(-50, 100),
            'power_limit': 400,
            'clock_speed': 1410 + random.uniform(-50, 0),  # MHz
            'sm_occupancy': 75 + random.uniform(-10, 20),  # %
            'memory_bandwidth': 1200 + random.uniform(-200, 300),  # GB/s
            'pcie_bandwidth': 15 + random.uniform(-3, 3),  # GB/s
            'fan_speed': 40 + random.uniform(-10, 20)  # %
        })

    # System metrics
    system = {
        'cpu_utilization': 45 + random.uniform(-15, 25),
        'ram_used': 60 + random.uniform(-10, 20),
        'ram_total': 256,  # GB
        'disk_read': 500 + random.uniform(-100, 300),  # MB/s
        'disk_write': 100 + random.uniform(-20, 50),  # MB/s
        'network_rx': 50 + random.uniform(-10, 30),  # MB/s
        'network_tx': 50 + random.uniform(-10, 30)  # MB/s
    }

    # Training metrics
    current_epoch = min((current_step // 100) + 1, 100)
    base_loss = 2.0 * (0.85 ** current_epoch) + 0.1  # Decreasing loss
    loss = base_loss + random.uniform(-0.05, 0.05)

    loss_history.append({
        'timestamp': timestamp,
        'step': current_step,
        'loss': loss
    })

    elapsed = (datetime.now() - training_start_time).total_seconds()
    steps_per_sec = current_step / elapsed if elapsed > 0 else 0
    remaining_steps = (100 * 100) - current_step
    eta_seconds = remaining_steps / steps_per_sec if steps_per_sec > 0 else 0

    training = {
        'current_epoch': current_epoch,
        'total_epochs': 100,
        'current_step': current_step,
        'total_steps': 10000,
        'loss': loss,
        'learning_rate': 0.001 * (0.95 ** current_epoch),
        'throughput': 120 + random.uniform(-20, 20),  # samples/sec
        'gradient_norm': 0.5 + random.uniform(-0.3, 3.0),
        'validation_accuracy': min(0.95, 0.5 + (current_epoch * 0.01)),
        'step_time': 0.8 + random.uniform(-0.2, 0.3),  # seconds
        'forward_time': 0.3 + random.uniform(-0.05, 0.1),
        'backward_time': 0.4 + random.uniform(-0.05, 0.15),
        'optimizer_time': 0.1 + random.uniform(-0.02, 0.05),
        'eta_seconds': eta_seconds,
        'last_checkpoint': (datetime.now() - timedelta(minutes=5)).isoformat(),
        'checkpoint_size_mb': 450 + random.uniform(-50, 50)
    }

    # Cost metrics
    cost = {
        'gpu_cost_per_hour': 3.00,  # AWS p4d.24xlarge ~$32/hr for 8 GPUs, so ~$4/GPU
        'hours_elapsed': elapsed / 3600,
        'total_cost': (elapsed / 3600) * 6.00,  # 2 GPUs
        'cost_per_epoch': (elapsed / 3600) * 6.00 / current_epoch if current_epoch > 0 else 0,
        'energy_kwh': (elapsed / 3600) * 0.8,  # Approximate
        'co2_kg': (elapsed / 3600) * 0.8 * 0.4  # Rough estimate
    }

    infra = {
        'timestamp': timestamp,
        'gpus': gpus,
        'system': system,
        'cost': cost
    }

    # Detect alerts
    alerts = detect_alerts(infra, training)

    # Store alerts
    for alert in alerts['infrastructure'] + alerts['training']:
        alerts_history.append(alert)

    return {
        'infrastructure': infra,
        'training': training,
        'alerts': alerts
    }

@app.route('/api/metrics/current', methods=['GET'])
def get_current_metrics():
    """Get current metrics (all categories)"""
    metrics = generate_mock_metrics()

    # Store in history
    metrics_history.append(metrics)

    return jsonify(metrics)

@app.route('/api/metrics/infrastructure', methods=['GET'])
def get_infrastructure_metrics():
    """Get infrastructure-specific metrics"""
    metrics = generate_mock_metrics()
    return jsonify(metrics['infrastructure'])

@app.route('/api/metrics/training', methods=['GET'])
def get_training_metrics():
    """Get training-specific metrics"""
    metrics = generate_mock_metrics()
    return jsonify(metrics['training'])

@app.route('/api/loss/history', methods=['GET'])
def get_loss_history():
    """Get loss history"""
    return jsonify(list(loss_history))

@app.route('/api/alerts/current', methods=['GET'])
def get_current_alerts():
    """Get current alerts"""
    if metrics_history:
        latest = metrics_history[-1]
        return jsonify(latest['alerts'])
    return jsonify({'infrastructure': [], 'training': []})

@app.route('/api/alerts/history', methods=['GET'])
def get_alerts_history():
    """Get alerts history"""
    return jsonify(list(alerts_history))

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'healthy', 'timestamp': datetime.now().isoformat()})

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5001)
