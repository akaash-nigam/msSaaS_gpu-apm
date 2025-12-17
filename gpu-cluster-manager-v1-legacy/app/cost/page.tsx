'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import type { BurnRate, ProviderComparison, IdleWaste, Recommendation } from '@/types';

export default function CostAnalyticsPage() {
  const [burnRate, setBurnRate] = useState<BurnRate | null>(null);
  const [providerComparison, setProviderComparison] = useState<ProviderComparison[]>([]);
  const [idleWaste, setIdleWaste] = useState<IdleWaste | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [burnData, providerData, idleData, recoData] = await Promise.all([
          api.getBurnRate(),
          api.getProviderComparison(),
          api.getIdleWaste(),
          api.getRecommendations(),
        ]);
        setBurnRate(burnData);
        setProviderComparison(providerData);
        setIdleWaste(idleData);
        setRecommendations(recoData);
      } catch (error) {
        console.error('Error fetching cost analytics:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
        Loading cost analytics...
      </div>
    );
  }

  return (
    <div style={{ padding: '30px', maxWidth: '1600px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '30px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', margin: 0, paddingBottom: '10px', borderBottom: '2px solid #334155' }}>
          Cost Analytics
        </h2>
      </div>

      {/* Burn Rate Section */}
      <div style={{ marginBottom: '30px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px' }}>
          Current Burn Rate
        </h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '20px',
            marginBottom: '20px',
          }}
        >
          <BurnRateCard
            label="HOURLY BURN RATE"
            value={`$${burnRate?.hourly.toFixed(2) || '0.00'}`}
            detail={`${burnRate?.active_run_count || 0} active runs`}
          />
          <BurnRateCard
            label="DAILY BURN RATE"
            value={`$${burnRate?.daily.toFixed(2) || '0.00'}`}
            detail={`$${(burnRate?.daily ? burnRate.daily / 7 : 0).toFixed(2)}/week`}
          />
          <BurnRateCard
            label="MONTHLY PROJECTION"
            value={`$${burnRate?.monthly.toFixed(2) || '0.00'}`}
            detail="Based on current usage"
          />
        </div>

        {/* Active Runs */}
        {burnRate && burnRate.active_runs.length > 0 && (
          <div
            style={{
              background: '#1e293b',
              border: '1px solid #334155',
              borderRadius: '12px',
              padding: '20px',
            }}
          >
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#e2e8f0', marginBottom: '16px' }}>
              Active Runs ({burnRate.active_run_count})
            </h3>
            <div style={{ display: 'grid', gap: '12px' }}>
              {burnRate.active_runs.map((run) => (
                <div
                  key={run.run_id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px',
                    background: 'rgba(59, 130, 246, 0.05)',
                    borderRadius: '8px',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: '#e2e8f0' }}>
                      {run.name}
                    </div>
                    <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                      {run.owner} • {run.gpu_count} GPUs
                    </div>
                  </div>
                  <div style={{ fontSize: '16px', fontWeight: 700, color: '#f59e0b' }}>
                    ${run.hourly_cost}/hr
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Provider Comparison */}
      {providerComparison.length > 0 && (
        <div style={{ marginBottom: '30px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px' }}>
            Provider Cost Comparison
          </h2>
          <div
            style={{
              background: '#1e293b',
              border: '1px solid #334155',
              borderRadius: '12px',
              overflow: 'hidden',
            }}
          >
            {/* Table Header */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '200px 1fr 1fr 1fr',
                padding: '16px 24px',
                background: '#0f172a',
                borderBottom: '1px solid #334155',
              }}
            >
              <div style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                GPU TYPE
              </div>
              <div style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                CHEAPEST PROVIDER
              </div>
              <div style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                MOST EXPENSIVE
              </div>
              <div style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                MAX SAVINGS
              </div>
            </div>

            {/* Table Rows */}
            {providerComparison.map((comp, idx) => (
              <div
                key={comp.gpu_type}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '200px 1fr 1fr 1fr',
                  padding: '20px 24px',
                  borderBottom: idx < providerComparison.length - 1 ? '1px solid #334155' : 'none',
                }}
              >
                <div style={{ fontSize: '14px', fontWeight: 600, color: '#e2e8f0' }}>
                  {comp.gpu_type}
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', marginBottom: '4px' }}>
                    {comp.cheapest.provider}
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: '#10b981' }}>
                    ${comp.cheapest.rate.toFixed(1)}/hr
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', marginBottom: '4px' }}>
                    {comp.most_expensive.provider}
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: '#ef4444' }}>
                    ${comp.most_expensive.rate.toFixed(1)}/hr
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: '#10b981' }}>
                    ${comp.max_savings_per_hour.toFixed(1)}/hr ({comp.max_savings_percent.toFixed(1)}%)
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Idle Waste Detection */}
      {idleWaste && idleWaste.idle_gpu_count > 0 && (
        <div style={{ marginBottom: '30px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px' }}>
            Idle GPU Waste Detection
          </h2>
          <div
            style={{
              background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.1), rgba(239, 68, 68, 0.1))',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              borderRadius: '12px',
              padding: '20px',
              marginBottom: '20px',
            }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px' }}>
              <WasteStat label="Idle GPUs" value={idleWaste.idle_gpu_count} />
              <WasteStat label="Waste/Hour" value={`$${idleWaste.waste_per_hour.toFixed(2)}`} />
              <WasteStat label="Waste/Day" value={`$${idleWaste.waste_per_day.toFixed(2)}`} />
              <WasteStat label="Waste/Month" value={`$${idleWaste.waste_per_month.toFixed(2)}`} />
            </div>
          </div>

          <div style={{ display: 'grid', gap: '12px' }}>
            {idleWaste.idle_gpus.map((gpu, idx) => (
              <div
                key={idx}
                style={{
                  background: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '12px',
                  padding: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: '#e2e8f0', marginBottom: '4px' }}>
                    {gpu.node_id} - GPU {gpu.gpu_id} ({gpu.gpu_type})
                  </div>
                  <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                    <span className={`provider-badge ${gpu.provider.toLowerCase().replace(/\s+/g, '')}`}>
                      {gpu.provider}
                    </span>
                    {' • '}
                    Allocated to: {gpu.allocated_to} • Utilization: {gpu.utilization}%
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '16px', fontWeight: 700, color: '#f59e0b' }}>
                    ${gpu.waste_per_hour.toFixed(2)}/hr
                  </div>
                  <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                    ${gpu.hourly_rate.toFixed(2)}/hr rate
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px' }}>
            Optimization Recommendations
          </h2>
          <div style={{ display: 'grid', gap: '16px' }}>
            {recommendations.map((rec, idx) => (
              <RecommendationCard key={idx} recommendation={rec} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function BurnRateCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div
      style={{
        background: '#374151',
        border: '1px solid #4b5563',
        borderRadius: '12px',
        padding: '24px',
      }}
    >
      <div style={{ fontSize: '11px', color: '#9ca3af', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>
        {label}
      </div>
      <div style={{ fontSize: '36px', fontWeight: 700, color: '#f59e0b', marginBottom: '8px' }}>
        {value}
      </div>
      <div style={{ fontSize: '13px', color: '#9ca3af' }}>
        {detail}
      </div>
    </div>
  );
}

function WasteStat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <div style={{ fontSize: '24px', fontWeight: 700, color: '#f59e0b' }}>
        {value}
      </div>
      <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px' }}>
        {label}
      </div>
    </div>
  );
}

function RecommendationCard({ recommendation }: { recommendation: Recommendation }) {
  const severityColors = {
    high: { bg: 'rgba(239, 68, 68, 0.1)', border: 'rgba(239, 68, 68, 0.3)', text: '#ef4444' },
    medium: { bg: 'rgba(245, 158, 11, 0.1)', border: 'rgba(245, 158, 11, 0.3)', text: '#f59e0b' },
    low: { bg: 'rgba(59, 130, 246, 0.1)', border: 'rgba(59, 130, 246, 0.3)', text: '#3b82f6' },
  };

  const colors = severityColors[recommendation.severity];

  return (
    <div
      style={{
        background: '#1e293b',
        border: '1px solid #334155',
        borderRadius: '12px',
        padding: '20px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#e2e8f0', margin: 0 }}>
          {recommendation.title}
        </h3>
        <span
          style={{
            background: colors.bg,
            color: colors.text,
            border: `1px solid ${colors.border}`,
            padding: '4px 10px',
            borderRadius: '12px',
            fontSize: '11px',
            fontWeight: 600,
            textTransform: 'uppercase',
          }}
        >
          {recommendation.severity}
        </span>
      </div>
      <p style={{ fontSize: '14px', color: '#94a3b8', marginBottom: '8px' }}>
        {recommendation.description}
      </p>
      <div style={{ fontSize: '13px', color: '#e2e8f0', marginBottom: '12px' }}>
        <strong>Action:</strong> {recommendation.action}
      </div>
      <div style={{ fontSize: '16px', fontWeight: 700, color: '#10b981' }}>
        Potential savings: ${recommendation.potential_savings.toFixed(2)}/month
      </div>
    </div>
  );
}
