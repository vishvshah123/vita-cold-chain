import React, { useEffect } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Box,
  Compass,
  FileText,
  Landmark,
  Layers,
  Play,
  RotateCcw,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { GuidedSimulationOverlay } from './components/demo/GuidedSimulationOverlay';
import { AuditReportsModule } from './components/modules/AuditReportsModule';
import { DigitalTwinModule } from './components/modules/DigitalTwinModule';
import { IncidentCommandModule } from './components/modules/IncidentCommandModule';
import { InventoryBatchModule } from './components/modules/InventoryBatchModule';
import { InvestmentSimulatorModule } from './components/modules/InvestmentSimulatorModule';
import { LiveShipmentTrackingModule } from './components/modules/LiveShipmentTrackingModule';
import { NetworkOverviewModule } from './components/modules/NetworkOverviewModule';
import { PartnerQualificationModule } from './components/modules/PartnerQualificationModule';
import { PerformanceAnalyticsModule } from './components/modules/PerformanceAnalyticsModule';
import { DEMO_SHIPMENT_ID } from './config/scenarios';
import type { AppModuleId } from './config/types';
import { formatSimClock } from './engines/simulationEngine';
import { useVitaStore } from './store/useVitaStore';

const NAV_ITEMS: Array<{
  id: AppModuleId;
  label: string;
  section: 'operations' | 'governance';
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'network', label: 'Network Overview', section: 'operations', icon: Compass },
  { id: 'shipments', label: 'Live Shipment Tracking', section: 'operations', icon: Truck },
  { id: 'twin', label: 'Cold Chain Digital Twin', section: 'operations', icon: Box },
  { id: 'incidents', label: 'Incident Command', section: 'operations', icon: AlertTriangle },
  { id: 'inventory', label: 'Inventory & Batches', section: 'operations', icon: Layers },
  { id: 'partners', label: 'Partner Qualification', section: 'governance', icon: ShieldCheck },
  { id: 'investment', label: 'Capital-Gate Simulator', section: 'governance', icon: Landmark },
  { id: 'analytics', label: 'Performance & QAD', section: 'governance', icon: BarChart3 },
  { id: 'reports', label: 'Audit & Reports', section: 'governance', icon: FileText },
];

export function App() {
  const activeModule = useVitaStore((s) => s.activeModule);
  const setActiveModule = useVitaStore((s) => s.setActiveModule);
  const demoMode = useVitaStore((s) => s.demoMode);
  const startDemo = useVitaStore((s) => s.startDemo);

  const simTimeSec = useVitaStore((s) => s.simTimeSec);
  const isPaused = useVitaStore((s) => s.isPaused);
  const simSpeed = useVitaStore((s) => s.simSpeed);
  const shipments = useVitaStore((s) => s.shipments);
  const incidents = useVitaStore((s) => s.incidents);
  const statusBanner = useVitaStore((s) => s.statusBanner);

  const tick = useVitaStore((s) => s.tick);
  const togglePause = useVitaStore((s) => s.togglePause);
  const setSimSpeed = useVitaStore((s) => s.setSimSpeed);
  const restartSimulation = useVitaStore((s) => s.restartSimulation);
  const clearStatusBanner = useVitaStore((s) => s.clearStatusBanner);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const modeParam = params.get('demo');
    if (modeParam === 'guided' || modeParam === 'instant' || modeParam === 'manual') {
      startDemo(modeParam);
    }
  }, [startDemo]);

  useEffect(() => {
    const intervalMs = 200;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;
      tick(dt);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [tick]);

  const primaryShip = shipments.find((s) => s.id === DEMO_SHIPMENT_ID) ?? shipments[0];
  const openIncidentCount = incidents.filter((i) => !i.status.startsWith('CLOSED')).length;
  const isExcursion = primaryShip.cargoTempC > primaryShip.requiredMaxC;
  const isWarn = !isExcursion && primaryShip.cargoTempC >= 7.0;

  const renderNavGroup = (section: 'operations' | 'governance', heading: string) => (
    <div className="px-3 py-2">
      <div className="px-2.5 pb-1.5 text-[11px] font-medium text-[#8B949E]">{heading}</div>
      <div className="space-y-0.5">
        {NAV_ITEMS.filter((n) => n.section === section).map((item) => {
          const Icon = item.icon;
          const active = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveModule(item.id)}
              className={`flex w-full items-center justify-between rounded-[5px] px-2.5 py-2 text-left text-[13px] transition-colors ${
                active
                  ? 'bg-[#232830] font-medium text-white'
                  : 'text-[#B1BAC4] hover:bg-[#1D2128] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#38BDF8]' : 'text-[#8B949E]'}`} />
                <span>{item.label}</span>
              </span>
              {item.id === 'incidents' && openIncidentCount > 0 && (
                <span className="rounded-[3px] bg-[#DC2626] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white">
                  {openIncidentCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F8FA] text-[#111827]">
      {/* Charcoal Navigation Sidebar */}
      <aside className="no-print flex w-60 shrink-0 flex-col justify-between border-r border-[#242930] bg-[#16191D] text-slate-200">
        <div>
          <div className="border-b border-[#242930] px-5 py-4">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-[4px] bg-[#0E5A6D] text-[11px] font-semibold text-white">
                V
              </span>
              <span className="text-[15px] font-semibold tracking-tight text-white">VITA</span>
              <span className="text-[11px] text-[#8B949E]">2.0</span>
            </div>
            <div className="mt-1 text-[11.5px] leading-snug text-[#8B949E]">
              VitaRoute Life Sciences Logistics
            </div>
          </div>

          <nav className="py-2">
            {renderNavGroup('operations', 'Cold-Chain Operations')}
            {renderNavGroup('governance', 'Quality & Capital')}
          </nav>
        </div>

        <div className="border-t border-[#242930] px-4 py-3.5 text-xs">
          <div className="flex items-center justify-between text-[#8B949E]">
            <span>Simulation clock</span>
            <span className="font-mono text-[11.5px] tabular-nums text-slate-200">
              {formatSimClock(simTimeSec)}
            </span>
          </div>
          <div className="mt-2.5 flex gap-1.5">
            <button
              type="button"
              onClick={() => startDemo('instant')}
              className="flex-1 rounded-[4px] border border-[#2D333B] bg-[#1E2228] px-2 py-1.5 text-[11.5px] font-medium text-slate-200 hover:bg-[#272C34]"
            >
              30s Sprint
            </button>
            <button
              type="button"
              onClick={() => startDemo('manual')}
              className="flex-1 rounded-[4px] border border-[#2D333B] bg-[#1E2228] px-2 py-1.5 text-[11.5px] font-medium text-slate-200 hover:bg-[#272C34]"
            >
              Free Explore
            </button>
          </div>
        </div>
      </aside>

      {/* Main Operational Workspace */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] bg-white px-6 py-3">
          <div className="flex items-center gap-3">
            <h1 className="text-[15px] font-semibold text-[#111827]">
              {NAV_ITEMS.find((n) => n.id === activeModule)?.label}
            </h1>
            <span className="hidden md:inline-block h-4 w-px bg-[#E5E7EB]" />
            <span className="hidden md:inline text-[12.5px] text-[#6B7280]">
              Own the payload. Rent the wheels. Earn the infrastructure.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className={`flex items-center gap-2 rounded-[5px] border px-2.5 py-1 text-xs font-medium ${
                isExcursion
                  ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]'
                  : isWarn
                  ? 'border-[#FCD34D] bg-[#FFFBEB] text-[#92400E]'
                  : 'border-[#E5E7EB] bg-[#F9FAFB] text-[#111827]'
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              <span className="font-mono text-[11.5px]">{primaryShip.id}</span>
              <span className="text-[#6B7280]">·</span>
              <span className="font-mono text-[11.5px] font-semibold tabular-nums">
                +{primaryShip.payloadTempC.toFixed(1)}°C
              </span>
            </div>

            <div className="flex items-center rounded-[5px] border border-[#E5E7EB] bg-white text-xs">
              <button
                type="button"
                onClick={togglePause}
                className="px-2.5 py-1 font-medium text-[#374151] hover:bg-[#F3F4F6]"
              >
                {isPaused ? 'Resume' : 'Pause'}
              </button>
              <button
                type="button"
                onClick={() => setSimSpeed(simSpeed === 1 ? 2 : simSpeed === 2 ? 4 : 1)}
                className="border-l border-[#E5E7EB] px-2.5 py-1 font-mono text-[11.5px] tabular-nums text-[#0E5A6D] hover:bg-[#F3F4F6]"
                title="Cycle simulation speed"
              >
                {simSpeed}x
              </button>
              <button
                type="button"
                onClick={() => restartSimulation(false)}
                className="border-l border-[#E5E7EB] px-2 py-1 text-[#6B7280] hover:bg-[#F3F4F6]"
                title="Reset deterministic scenario"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => startDemo('guided')}
              className="flex items-center gap-1.5 rounded-[5px] bg-[#0E5A6D] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#0A4655] transition-colors"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Launch Live Simulation</span>
            </button>
          </div>
        </header>

        {statusBanner && (
          <div
            className={`no-print flex items-center justify-between border-b px-6 py-2 text-xs font-medium ${
              statusBanner.kind === 'error'
                ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]'
                : statusBanner.kind === 'warn'
                ? 'border-[#FCD34D] bg-[#FFFBEB] text-[#92400E]'
                : statusBanner.kind === 'success'
                ? 'border-[#6EE7B7] bg-[#ECFDF5] text-[#065F46]'
                : 'border-[#BAE6FD] bg-[#F0F9FF] text-[#0C4A6E]'
            }`}
          >
            <span>{statusBanner.message}</span>
            <button type="button" onClick={clearStatusBanner} className="underline ml-4">
              Dismiss
            </button>
          </div>
        )}

        <main className="flex-1 p-5 lg:p-6 overflow-y-auto">
          {activeModule === 'network' && <NetworkOverviewModule />}
          {activeModule === 'shipments' && <LiveShipmentTrackingModule />}
          {activeModule === 'twin' && <DigitalTwinModule />}
          {activeModule === 'incidents' && <IncidentCommandModule />}
          {activeModule === 'inventory' && <InventoryBatchModule />}
          {activeModule === 'partners' && <PartnerQualificationModule />}
          {activeModule === 'investment' && <InvestmentSimulatorModule />}
          {activeModule === 'analytics' && <PerformanceAnalyticsModule />}
          {activeModule === 'reports' && <AuditReportsModule />}
        </main>
      </div>

      {demoMode !== 'none' && <GuidedSimulationOverlay />}
    </div>
  );
}

export default App;
