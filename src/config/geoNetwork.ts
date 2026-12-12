import type { ZoneId } from './types';

export interface NetworkNode {
  id: string;
  name: string;
  lat: number;
  lon: number;
  zoneId: ZoneId;
  nodeType:
    | 'EXISTING_CENTRAL_HUB'
    | 'EXISTING_DEMAND_CITY'
    | 'CROSS_DOCK_CORRIDOR'
    | 'PROPOSED_HUB_CANDIDATE'
    | 'CONTINGENCY_RELAY';
  statusLabel: string;
  description: string;
  isProposed?: boolean;
}

export interface NetworkRoute {
  id: string;
  fromId: string;
  toId: string;
  mode: 'OWNED_TRUNK' | 'OUTSOURCED_SPOKE' | 'CONTINGENCY_DETOUR';
  distanceKm: number;
  typicalTransitHours: number;
  waypoints: Array<{ lat: number; lon: number }>;
}

// Accurate Maharashtra state outline coordinates (simplified clean polygon in decimal degrees)
export const MAHARASHTRA_BORDER_COORDS: Array<[number, number]> = [
  [20.15, 72.75], // Dahanu / Palghar coast
  [19.07, 72.83], // Mumbai
  [18.18, 72.97], // Raigad coast
  [16.99, 73.29], // Ratnagiri
  [15.85, 73.65], // Sindhudurg south
  [15.95, 74.28], // Kolhapur south
  [16.85, 74.95], // Sangli / Solapur border
  [17.42, 75.95], // Solapur south-east
  [18.15, 76.95], // Latur / Osmanabad
  [18.75, 77.65], // Nanded
  [19.45, 78.25], // Yavatmal south
  [19.35, 79.65], // Chandrapur
  [19.48, 80.52], // Gadchiroli east
  [20.65, 80.65], // Gondia east
  [21.45, 80.35], // Bhandara / Gondia north
  [21.65, 79.22], // Nagpur north
  [21.45, 77.65], // Amravati north (Melghat)
  [21.25, 76.25], // Jalgaon / Burhanpur gap
  [21.75, 74.45], // Nandurbar north
  [21.05, 73.65], // Dhule west
  [20.38, 73.25], // Nashik west
  [20.15, 72.75],
];

export const NETWORK_NODES: NetworkNode[] = [
  {
    id: 'pune_cdc',
    name: 'Pune Central Hub',
    lat: 18.5204,
    lon: 73.8567,
    zoneId: 'pune_mumbai',
    nodeType: 'EXISTING_CENTRAL_HUB',
    statusLabel: 'EXISTING CENTRAL DC',
    description: 'Primary validated cold-storage dispatch centre anchoring Maharashtra operations.',
  },
  {
    id: 'mumbai_node',
    name: 'Mumbai Metro',
    lat: 19.076,
    lon: 72.8777,
    zoneId: 'pune_mumbai',
    nodeType: 'EXISTING_DEMAND_CITY',
    statusLabel: 'PRIMARY DEMAND NODE',
    description: 'High-density metropolitan health network within Pune–Mumbai zone (6.0L existing + 0.8L addl).',
  },
  {
    id: 'nashik_node',
    name: 'Nashik',
    lat: 19.9975,
    lon: 73.7898,
    zoneId: 'nashik_aurangabad',
    nodeType: 'EXISTING_DEMAND_CITY',
    statusLabel: 'REGIONAL DEMAND NODE',
    description: 'Northern Maharashtra distribution point served via corridor relay.',
  },
  {
    id: 'sambhajinagar_xdock',
    name: 'Chhatrapati Sambhajinagar Corridor',
    lat: 19.8762,
    lon: 75.3433,
    zoneId: 'nashik_aurangabad',
    nodeType: 'CROSS_DOCK_CORRIDOR',
    statusLabel: 'CROSS-DOCK CORRIDOR',
    description: 'Corridor-level regional cross-docking zone (exact sub-facility addresses not specified in case).',
  },
  {
    id: 'jalna_contingency',
    name: 'Jalna–Washim Qualified Relay',
    lat: 19.841,
    lon: 76.42,
    zoneId: 'nashik_aurangabad',
    nodeType: 'CONTINGENCY_RELAY',
    statusLabel: 'CONTINGENCY RELAY (SIMULATED)',
    description: 'Qualified mid-corridor backup cold-transfer bay used in contingency rerouting scenarios.',
  },
  {
    id: 'amravati_node',
    name: 'Amravati / Akola Spoke',
    lat: 20.932,
    lon: 77.7523,
    zoneId: 'nagpur_vidarbha',
    nodeType: 'CROSS_DOCK_CORRIDOR',
    statusLabel: 'VIDARBHA CORRIDOR',
    description: 'Western Vidarbha corridor serving Akola–Amravati vaccine clusters.',
  },
  {
    id: 'nagpur_candidate',
    name: 'Nagpur Regional Hub (Candidate)',
    lat: 21.1458,
    lon: 79.0882,
    zoneId: 'nagpur_vidarbha',
    nodeType: 'PROPOSED_HUB_CANDIDATE',
    statusLabel: 'PROPOSED CANDIDATE — NOT EXISTING',
    description:
      'Proposed regional cold hub under Hybrid / Owned expansion to serve Nagpur–Vidarbha (+2.0L additional demand, 50% of total growth).',
    isProposed: true,
  },
];

export const NETWORK_ROUTES: NetworkRoute[] = [
  {
    id: 'route_pune_mumbai',
    fromId: 'pune_cdc',
    toId: 'mumbai_node',
    mode: 'OWNED_TRUNK',
    distanceKm: 152,
    typicalTransitHours: 3.5,
    waypoints: [
      { lat: 18.5204, lon: 73.8567 },
      { lat: 18.75, lon: 73.41 },
      { lat: 19.076, lon: 72.8777 },
    ],
  },
  {
    id: 'route_pune_nashik',
    fromId: 'pune_cdc',
    toId: 'nashik_node',
    mode: 'OUTSOURCED_SPOKE',
    distanceKm: 212,
    typicalTransitHours: 5.0,
    waypoints: [
      { lat: 18.5204, lon: 73.8567 },
      { lat: 19.28, lon: 73.88 },
      { lat: 19.9975, lon: 73.7898 },
    ],
  },
  {
    id: 'route_pune_nagpur',
    fromId: 'pune_cdc',
    toId: 'nagpur_candidate',
    mode: 'OWNED_TRUNK',
    distanceKm: 710,
    typicalTransitHours: 14.5,
    waypoints: [
      { lat: 18.5204, lon: 73.8567 },
      { lat: 19.09, lon: 74.74 }, // Ahmednagar
      { lat: 19.8762, lon: 75.3433 }, // Chhatrapati Sambhajinagar
      { lat: 19.841, lon: 76.42 }, // Jalna-Washim corridor
      { lat: 20.7, lon: 77.01 }, // Akola south
      { lat: 20.932, lon: 77.7523 }, // Amravati
      { lat: 21.1458, lon: 79.0882 }, // Nagpur
    ],
  },
  {
    id: 'route_sambhajinagar_nagpur',
    fromId: 'sambhajinagar_xdock',
    toId: 'nagpur_candidate',
    mode: 'OUTSOURCED_SPOKE',
    distanceKm: 470,
    typicalTransitHours: 9.5,
    waypoints: [
      { lat: 19.8762, lon: 75.3433 },
      { lat: 19.841, lon: 76.42 },
      { lat: 20.932, lon: 77.7523 },
      { lat: 21.1458, lon: 79.0882 },
    ],
  },
];
