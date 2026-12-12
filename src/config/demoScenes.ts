export type TwinCameraPreset =
  | 'exterior'
  | 'cutaway'
  | 'reefer'
  | 'sensor'
  | 'containers'
  | 'unloading';

export interface DemoSceneSpec {
  sceneNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  title: string;
  subtitle: string;
  guidedDurationSec: number;
  instantDurationSec: number;
  cameraPreset: TwinCameraPreset;
  narration: string;
  keyTakeaway: string;
}

export const DEMO_SCENES: DemoSceneSpec[] = [
  {
    sceneNumber: 1,
    title: 'Capacity Constraint & Growth Opportunity',
    subtitle: 'Own the Payload. Rent the Wheels. Earn the Infrastructure.',
    guidedDurationSec: 16,
    instantDurationSec: 4,
    cameraPreset: 'exterior',
    narration:
      'VitaRoute faces a 33 percent demand growth opportunity across Maharashtra while operating at 96 percent of peak capacity, with half of new demand in Nagpur and Vidarbha.',
    keyTakeaway: '12L doses · 96% peak utilization · +4L growth · Own the payload, rent the wheels, earn the infrastructure.',
  },
  {
    sceneNumber: 2,
    title: 'Dual-Scenario Disruption Starts',
    subtitle: 'Identical Route, Ambient Load & Reefer Fault',
    guidedDurationSec: 17,
    instantDurationSec: 5,
    cameraPreset: 'cutaway',
    narration:
      'Two identical shipments depart Pune for Nagpur under +34.5 degree ambient heat and encounter the exact same refrigeration fault and hospital receiving bay delay.',
    keyTakeaway: 'LEFT: Legacy VLL vs RIGHT: VITA Payload-Controlled · Independent Compartment vs Payload Core telemetry.',
  },
  {
    sceneNumber: 3,
    title: 'Legacy vs. VITA Under Disruption',
    subtitle: 'Compartment Heat Rise, Shipper Cutaway & Receiving Wait',
    guidedDurationSec: 20,
    instantDurationSec: 7,
    cameraPreset: 'containers',
    narration:
      'In the legacy workflow, compartment heat transfers directly into unmonitored cargo with a 38-minute response lag. Inside VITA’s conditioned shipper, independent payload logging and 30-minute, 60-minute, and 80-percent readiness thresholds govern escalation.',
    keyTakeaway: 'VITA zooms into the conditioned shipper: PCM coolant packs buffer payload; 60%/80% rules trigger contingency.',
  },
  {
    sceneNumber: 4,
    title: 'Interactive Intervention & Quality Workflow',
    subtitle: 'Hold → Evidence → Stability Input → Authorised QA Disposition',
    guidedDurationSec: 24,
    instantDurationSec: 8,
    cameraPreset: 'unloading',
    narration:
      'Simulation paused at the operational and quality gate. Activate contingency transfer, collect telemetry evidence, record manufacturer stability input, and execute QA-only disposition.',
    keyTakeaway: 'Operations & Commercial users cannot release held stock. Temperature recovery alone never auto-releases cargo.',
  },
  {
    sceneNumber: 5,
    title: 'Quality-Assured Delivery (QAD) & Partner Governance',
    subtitle: '7-Point Pass/Fail Score & Rent-the-Wheels Eligibility',
    guidedDurationSec: 15,
    instantDurationSec: 3,
    cameraPreset: 'sensor',
    narration:
      'Quality-Assured Delivery enforces seven mandatory gates per shipment—any critical calibration or disposition failure overrides raw scores. Third-party partners haul the wheels while VITA owns payload monitoring.',
    keyTakeaway: '7-Point QAD Score (no fabricated history) + Mandatory Partner Eligibility Enforcement.',
  },
  {
    sceneNumber: 6,
    title: 'Capital-Gate Simulator (Official vs. Scenario S)',
    subtitle: 'Reserve Capacity, Outsource, Lease or Evaluate Ownership',
    guidedDurationSec: 16,
    instantDurationSec: 3,
    cameraPreset: 'reefer',
    narration:
      'Management switches between Official Case Baseline, Scenario S sensitivity, or imported research JSON to evaluate whether to reserve partner capacity, lease modular hubs, or earn permanent infrastructure.',
    keyTakeaway: 'Official vs. Scenario S + Research JSON Ready · ₹10 Cr ceiling & explicit Missing NPV guardrails.',
  },
  {
    sceneNumber: 7,
    title: 'Executive Management Outcome',
    subtitle: 'VITA — Own the payload. Rent the wheels. Earn the infrastructure.',
    guidedDurationSec: 12,
    instantDurationSec: 2,
    cameraPreset: 'exterior',
    narration:
      'Detect the risk, protect the payload, qualify partner wheels, and earn infrastructure through verified demand. VITA: Scale the network. Not the risk.',
    keyTakeaway: 'Own the payload. Rent the wheels. Earn the infrastructure.',
  },
];
