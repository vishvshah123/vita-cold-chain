import React from 'react';
import { CASE_ZONES } from '../../config/caseData';
import {
  MAHARASHTRA_BORDER_COORDS,
  NETWORK_NODES,
  NETWORK_ROUTES,
} from '../../config/geoNetwork';
import type { ShipmentRecord, ZoneId } from '../../config/types';

interface MaharashtraNetworkMapProps {
  shipments: ShipmentRecord[];
  selectedShipmentId: string | null;
  selectedZoneId: ZoneId | null;
  onSelectShipment: (id: string) => void;
  onSelectZone: (zoneId: ZoneId) => void;
  showDemandExpansion?: boolean;
  highlightVidarbha?: boolean;
  contingencyActive?: boolean;
  dark?: boolean;
}

const LON_MIN = 72.3;
const LON_MAX = 81.2;
const LAT_MIN = 15.5;
const LAT_MAX = 22.3;
const SVG_W = 860;
const SVG_H = 540;

function project(lat: number, lon: number): { x: number; y: number } {
  const x = ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * (SVG_W - 80) + 40;
  const y = ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * (SVG_H - 60) + 30;
  return { x, y };
}

function interpolateWaypoints(
  waypoints: Array<{ lat: number; lon: number }>,
  progressPct: number
): { x: number; y: number } {
  if (waypoints.length === 0) return { x: 0, y: 0 };
  if (waypoints.length === 1) return project(waypoints[0].lat, waypoints[0].lon);

  const clamped = Math.max(0, Math.min(100, progressPct)) / 100;
  const segCount = waypoints.length - 1;
  const exact = clamped * segCount;
  const idx = Math.min(segCount - 1, Math.floor(exact));
  const frac = exact - idx;

  const p0 = waypoints[idx];
  const p1 = waypoints[idx + 1];
  const lat = p0.lat + (p1.lat - p0.lat) * frac;
  const lon = p0.lon + (p1.lon - p0.lon) * frac;
  return project(lat, lon);
}

const FRIENDLY_NODE_LABELS: Record<string, string> = {
  EXISTING_CENTRAL_HUB: 'Existing Central DC',
  EXISTING_DEMAND_CITY: 'Demand Node',
  CROSS_DOCK_CORRIDOR: 'Cross-Dock Corridor',
  PROPOSED_HUB_CANDIDATE: 'Proposed Candidate',
  CONTINGENCY_RELAY: 'Contingency Relay',
};

export const MaharashtraNetworkMap: React.FC<MaharashtraNetworkMapProps> = ({
  shipments,
  selectedShipmentId,
  selectedZoneId,
  onSelectShipment,
  onSelectZone,
  showDemandExpansion = false,
  highlightVidarbha = false,
  contingencyActive = false,
  dark = false,
}) => {
  const borderPath =
    MAHARASHTRA_BORDER_COORDS.map(([lat, lon], idx) => {
      const { x, y } = project(lat, lon);
      return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ') + ' Z';

  const bgFill = dark ? '#111419' : '#FAFBFD';
  const stateFill = dark ? '#181D24' : '#EEF2F6';
  const stateStroke = dark ? '#313945' : '#C2CBD6';
  const gridStroke = dark ? '#1E232C' : '#E8ECF1';
  const textMain = dark ? '#F1F5F9' : '#111827';
  const textMuted = dark ? '#9CA3AF' : '#6B7280';

  return (
    <div
      className={`relative w-full h-full overflow-hidden rounded-[6px] border ${
        dark ? 'border-[#282D35] bg-[#111419]' : 'border-[#E5E7EB] bg-[#FAFBFD]'
      }`}
    >
      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="w-full h-full select-none"
        role="img"
        aria-label="Maharashtra Cold Chain Geographic Network"
      >
        <rect x={0} y={0} width={SVG_W} height={SVG_H} fill={bgFill} />

        {[16, 17, 18, 19, 20, 21, 22].map((lat) => {
          const { y } = project(lat, LON_MIN);
          return (
            <g key={`lat-${lat}`}>
              <line x1={30} y1={y} x2={SVG_W - 20} y2={y} stroke={gridStroke} strokeWidth={1} />
              <text x={8} y={y + 3} fill={textMuted} fontSize="9" fontFamily="IBM Plex Sans, sans-serif">
                {lat}°N
              </text>
            </g>
          );
        })}
        {[73, 75, 77, 79, 81].map((lon) => {
          const { x } = project(LAT_MIN, lon);
          return (
            <g key={`lon-${lon}`}>
              <line x1={x} y1={20} x2={x} y2={SVG_H - 22} stroke={gridStroke} strokeWidth={1} />
              <text x={x - 10} y={SVG_H - 8} fill={textMuted} fontSize="9" fontFamily="IBM Plex Sans, sans-serif">
                {lon}°E
              </text>
            </g>
          );
        })}

        <path d={borderPath} fill={stateFill} stroke={stateStroke} strokeWidth={1.5} />

        {CASE_ZONES.map((zone) => {
          const pos = project(zone.coordinates.lat, zone.coordinates.lon);
          const isSelected = selectedZoneId === zone.id;
          const isVidarbhaHighlight = highlightVidarbha && zone.id === 'nagpur_vidarbha';
          const baseRadius = 24 + zone.existingDosesLakh * 3.5;
          const growthRadius = baseRadius + zone.additionalDosesLakh * 9;

          return (
            <g key={zone.id} className="cursor-pointer" onClick={() => onSelectZone(zone.id)}>
              {showDemandExpansion && (
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={growthRadius}
                  fill={isVidarbhaHighlight ? 'rgba(217, 119, 6, 0.12)' : 'rgba(14, 90, 109, 0.08)'}
                  stroke={isVidarbhaHighlight ? '#D97706' : '#0E5A6D'}
                  strokeWidth={isVidarbhaHighlight ? 1.6 : 1}
                  strokeDasharray="4 3"
                />
              )}
              <circle
                cx={pos.x}
                cy={pos.y}
                r={baseRadius}
                fill={
                  isSelected
                    ? 'rgba(14, 90, 109, 0.18)'
                    : isVidarbhaHighlight
                    ? 'rgba(217, 119, 6, 0.06)'
                    : 'rgba(14, 90, 109, 0.04)'
                }
                stroke={isSelected ? '#0E5A6D' : isVidarbhaHighlight ? '#D97706' : 'rgba(14, 90, 109, 0.35)'}
                strokeWidth={isSelected ? 1.8 : 1}
              />
            </g>
          );
        })}

        {NETWORK_ROUTES.map((route) => {
          const pts = route.waypoints
            .map((w, i) => {
              const { x, y } = project(w.lat, w.lon);
              return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
            })
            .join(' ');
          const isOwned = route.mode === 'OWNED_TRUNK';
          return (
            <path
              key={route.id}
              d={pts}
              fill="none"
              stroke={isOwned ? (dark ? '#38BDF8' : '#0E5A6D') : dark ? '#94A3B8' : '#6B7280'}
              strokeWidth={isOwned ? 2 : 1.5}
              strokeDasharray={isOwned ? undefined : '5 4'}
              opacity={0.75}
            />
          );
        })}

        {contingencyActive &&
          (() => {
            const jalna = NETWORK_NODES.find((n) => n.id === 'jalna_contingency');
            const sambhaji = NETWORK_NODES.find((n) => n.id === 'sambhajinagar_xdock');
            if (!jalna || !sambhaji) return null;
            const p1 = project(sambhaji.lat, sambhaji.lon);
            const p2 = project(jalna.lat, jalna.lon);
            return (
              <g>
                <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#10B981" strokeWidth={2.4} strokeDasharray="6 3" />
                <circle cx={p2.x} cy={p2.y} r={13} fill="none" stroke="#10B981" strokeWidth={1.5} />
              </g>
            );
          })()}

        {NETWORK_NODES.map((node) => {
          const { x, y } = project(node.lat, node.lon);
          const isHub = node.nodeType === 'EXISTING_CENTRAL_HUB';
          const isProposed = node.nodeType === 'PROPOSED_HUB_CANDIDATE';
          const isContingency = node.nodeType === 'CONTINGENCY_RELAY';

          return (
            <g key={node.id} className="cursor-pointer" onClick={() => onSelectZone(node.zoneId)}>
              {isHub ? (
                <rect x={x - 5.5} y={y - 5.5} width={11} height={11} rx={2} fill="#0E5A6D" stroke="#FFFFFF" strokeWidth={1.5} />
              ) : isProposed ? (
                <rect
                  x={x - 5.5}
                  y={y - 5.5}
                  width={11}
                  height={11}
                  rx={2}
                  fill={dark ? '#181D24' : '#FFFFFF'}
                  stroke="#D97706"
                  strokeWidth={1.8}
                  strokeDasharray="3 2"
                />
              ) : isContingency ? (
                <polygon
                  points={`${x},${y - 5.5} ${x + 5.5},${y + 4.5} ${x - 5.5},${y + 4.5}`}
                  fill={contingencyActive ? '#10B981' : dark ? '#4B5563' : '#9CA3AF'}
                  stroke="#FFFFFF"
                  strokeWidth={1}
                />
              ) : (
                <circle cx={x} cy={y} r={4} fill={dark ? '#9CA3AF' : '#4B5563'} stroke={dark ? '#111419' : '#FFFFFF'} strokeWidth={1.2} />
              )}

              <text x={x + 9} y={y - 2} fill={textMain} fontSize="11" fontWeight="600" fontFamily="IBM Plex Sans, sans-serif">
                {node.name}
              </text>
              <text
                x={x + 9}
                y={y + 10}
                fill={isProposed ? '#D97706' : textMuted}
                fontSize="9.5"
                fontFamily="IBM Plex Sans, sans-serif"
              >
                {FRIENDLY_NODE_LABELS[node.nodeType] ?? node.statusLabel}
              </text>
            </g>
          );
        })}

        {shipments.map((ship) => {
          const route =
            NETWORK_ROUTES.find(
              (r) =>
                (r.fromId === ship.originId && r.toId === ship.destinationId) ||
                (ship.originId === 'pune_cdc' && ship.destinationId === 'nagpur_candidate' && r.id === 'route_pune_nagpur')
            ) ?? NETWORK_ROUTES[2];

          const pos =
            ship.contingencyDestinationId === 'jalna_contingency'
              ? project(19.841, 76.42)
              : interpolateWaypoints(route.waypoints, ship.progressPct);

          const isSelected = selectedShipmentId === ship.id;
          const isAlert = ship.cargoTempC > ship.requiredMaxC;
          const isWarn = !isAlert && ship.cargoTempC >= 7.0;
          const isReleased = ship.disposition === 'RELEASE_CONDITIONAL';

          const dotColor = isAlert ? '#DC2626' : isWarn ? '#D97706' : isReleased ? '#10B981' : '#0284C7';

          return (
            <g
              key={ship.id}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onSelectShipment(ship.id);
              }}
            >
              {isSelected && <circle cx={pos.x} cy={pos.y} r={11} fill="none" stroke={dotColor} strokeWidth={1.5} opacity={0.75} />}
              <circle cx={pos.x} cy={pos.y} r={ship.isDemoPrimary ? 6 : 4.5} fill={dotColor} stroke="#FFFFFF" strokeWidth={1.5} />
              <rect
                x={pos.x + 8}
                y={pos.y - 10}
                width={ship.isDemoPrimary ? 114 : 94}
                height={19}
                rx={3}
                fill={dark ? '#181D24' : '#1F2937'}
                stroke={dotColor}
                strokeWidth={1}
              />
              <text x={pos.x + 13} y={pos.y + 3} fill="#FFFFFF" fontSize="9.5" fontFamily="IBM Plex Sans, sans-serif" fontWeight="500">
                {ship.id} · {ship.payloadTempC.toFixed(1)}°C
              </text>
            </g>
          );
        })}
      </svg>

      <div
        className={`absolute bottom-2.5 left-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-[4px] border px-3 py-1.5 text-[11px] ${
          dark ? 'border-[#282D35] bg-[#16191D]/95 text-slate-300' : 'border-[#E5E7EB] bg-white/95 text-[#4B5563]'
        }`}
      >
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#0E5A6D]" /> Existing Central Hub
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-[2px] border border-dashed border-[#D97706]" /> Proposed Candidate Hub
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 bg-[#0E5A6D]" /> Owned Trunk
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 border-t border-dashed border-[#6B7280]" /> Outsourced / Cross-Dock
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full bg-[#0284C7]" /> Active Shipment
        </span>
      </div>
    </div>
  );
};
