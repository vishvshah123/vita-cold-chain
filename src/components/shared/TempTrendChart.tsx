import React from 'react';
import type { TelemetryPoint } from '../../config/types';

interface TempTrendChartProps {
  history: TelemetryPoint[];
  dark?: boolean;
  height?: number;
  compact?: boolean;
}

export const TempTrendChart: React.FC<TempTrendChartProps> = ({
  history,
  dark = false,
  height = 160,
  compact = false,
}) => {
  const width = 520;
  const padL = 36;
  const padR = 14;
  const padT = 14;
  const padB = compact ? 22 : 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const minTemp = 0;
  const maxTemp = 14;

  const yForTemp = (t: number) => {
    const clamped = Math.max(minTemp, Math.min(maxTemp, t));
    return padT + ((maxTemp - clamped) / (maxTemp - minTemp)) * plotH;
  };

  const points =
    history.length > 0
      ? history
      : [
          {
            simTimeSec: 0,
            timestampLabel: '00:00',
            cargoTempC: 4.8,
            payloadTempC: 4.6,
            ambientTempC: 34.5,
            setpointC: 4.5,
            refrigerationStatus: 'NORMAL' as const,
            doorStatus: 'CLOSED' as const,
          },
        ];

  const xForIndex = (idx: number) => {
    if (points.length <= 1) return padL + plotW * 0.05;
    return padL + (idx / (points.length - 1)) * plotW;
  };

  const compPts = points
    .map((pt, i) => `${xForIndex(i).toFixed(1)},${yForTemp(pt.cargoTempC).toFixed(1)}`)
    .join(' ');

  const payloadPts = points
    .map((pt, i) => `${xForIndex(i).toFixed(1)},${yForTemp(pt.payloadTempC).toFixed(1)}`)
    .join(' ');

  const latest = points[points.length - 1];
  const latestX = xForIndex(points.length - 1);
  const latestCompY = yForTemp(latest.cargoTempC);
  const latestPayloadY = yForTemp(latest.payloadTempC);

  const compStroke =
    latest.cargoTempC > 8.0
      ? '#F87171'
      : latest.cargoTempC >= 7.0
      ? '#FBBF24'
      : dark
      ? '#94A3B8'
      : '#64748B';

  const payloadStroke =
    latest.payloadTempC > 8.0
      ? '#DC2626'
      : latest.payloadTempC >= 7.0
      ? '#D97706'
      : dark
      ? '#38BDF8'
      : '#0E5A6D';

  const gridColor = dark ? '#242932' : '#ECEFF3';
  const labelColor = dark ? '#9CA3AF' : '#6B7280';

  const y8 = yForTemp(8.0);
  const y7 = yForTemp(7.0);
  const y2 = yForTemp(2.0);

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible select-none"
        role="img"
        aria-label="Compartment vs Payload Temperature Telemetry"
      >
        <rect
          x={padL}
          y={y8}
          width={plotW}
          height={y2 - y8}
          fill={dark ? 'rgba(14, 90, 109, 0.14)' : 'rgba(14, 90, 109, 0.06)'}
        />

        {[2, 4, 6, 8, 10, 12].map((val) => {
          const y = yForTemp(val);
          return (
            <g key={val}>
              <line x1={padL} y1={y} x2={padL + plotW} y2={y} stroke={gridColor} strokeWidth={1} />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                fill={labelColor}
                fontSize="10"
                fontFamily="IBM Plex Sans, sans-serif"
              >
                {val}°
              </text>
            </g>
          );
        })}

        <line
          x1={padL}
          y1={y8}
          x2={padL + plotW}
          y2={y8}
          stroke="#DC2626"
          strokeWidth={1.1}
          strokeDasharray="4 3"
        />
        <text
          x={padL + plotW - 2}
          y={y8 - 4}
          textAnchor="end"
          fill="#DC2626"
          fontSize="9.5"
          fontFamily="IBM Plex Sans, sans-serif"
          fontWeight="500"
        >
          Upper limit +8.0°C
        </text>

        <line
          x1={padL}
          y1={y7}
          x2={padL + plotW}
          y2={y7}
          stroke="#D97706"
          strokeWidth={1}
          strokeDasharray="2 3"
        />

        <line
          x1={padL}
          y1={y2}
          x2={padL + plotW}
          y2={y2}
          stroke={dark ? '#0EA5E9' : '#0E5A6D'}
          strokeWidth={1}
          strokeDasharray="4 3"
        />

        <polyline
          fill="none"
          stroke={compStroke}
          strokeWidth={1.5}
          strokeDasharray="3 3"
          points={compPts}
        />

        <polyline
          fill="none"
          stroke={payloadStroke}
          strokeWidth={2.2}
          strokeLinejoin="round"
          strokeLinecap="round"
          points={payloadPts}
        />

        <circle cx={latestX} cy={latestCompY} r={3} fill={compStroke} />
        <circle
          cx={latestX}
          cy={latestPayloadY}
          r={4}
          fill={payloadStroke}
          stroke={dark ? '#111317' : '#FFFFFF'}
          strokeWidth={1.5}
        />

        <text x={padL} y={height - 4} fill={labelColor} fontSize="10" fontFamily="IBM Plex Sans, sans-serif">
          Compartment: +{latest.cargoTempC.toFixed(1)}°C
        </text>
        <text
          x={padL + plotW}
          y={height - 4}
          textAnchor="end"
          fill={payloadStroke}
          fontSize="10"
          fontWeight="500"
          fontFamily="IBM Plex Sans, sans-serif"
        >
          Payload core: +{latest.payloadTempC.toFixed(1)}°C ({latest.timestampLabel})
        </text>
      </svg>
    </div>
  );
};
