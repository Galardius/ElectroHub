import { useState } from 'react';
import { INTERACTIVE_MODULES, InteractiveModuleDescriptor } from '../../data/modules';
import { InteractiveModuleId } from '../../types/electrohub';
import { FilterChipBar, ModalShell, TelemetryStrip } from '../ui';
import { AutoclaveModule } from './AutoclaveModule';
import { HotWaterPumpsModule } from './HotWaterPumpsModule';

interface ModuleModalProps {
  moduleId: InteractiveModuleId | null;
  onSelectModule: (id: InteractiveModuleId) => void;
  onClose: () => void;
}

function ModularStageSimulator({
  descriptor,
}: {
  descriptor: InteractiveModuleDescriptor;
}) {
  const stages = descriptor.stages ?? [];
  const [idx, setIdx] = useState(0);
  const current = stages[idx];

  if (!current) return null;

  return (
    <div className="space-y-4">
      <FilterChipBar
        size="md"
        options={stages.map((st, i) => ({ id: String(i), label: st.label }))}
        activeId={String(idx)}
        onChange={(id) => setIdx(Number(id))}
      />

      <TelemetryStrip
        columnsClassName="grid-cols-1 sm:grid-cols-3"
        items={[
          {
            label: current.metric1Label,
            value: current.metric1Value,
            valueClassName: 'txt-accent',
          },
          { label: current.metric2Label, value: current.metric2Value },
          { label: current.metric3Label, value: current.metric3Value },
        ]}
      />

      <div
        className="pulse-border-surface control-radius overflow-hidden border border-theme p-4"
        style={{ background: 'var(--schematic-bg)' }}
      >
        <svg viewBox="0 0 700 180" className="h-auto w-full" role="img" aria-label={descriptor.title}>
          <path d="M 150 90 H 285" fill="none" stroke="var(--schematic-pipe)" strokeWidth="6" />
          <path d="M 150 90 H 285" fill="none" stroke="var(--accent)" strokeWidth="3" className="pipe-flow" />
          <path d="M 415 90 H 550" fill="none" stroke="var(--schematic-pipe)" strokeWidth="6" />
          <path d="M 415 90 H 550" fill="none" stroke="#10b981" strokeWidth="3" className="pipe-flow" />

          <rect x="25" y="45" width="125" height="90" rx="10" fill="var(--schematic-box-bg)" stroke="#64748b" strokeWidth="1.8" />
          <text x="87" y="84" textAnchor="middle" fill="var(--schematic-box-text)" fontSize="12" fontWeight="700">הזנה / בקרה</text>
          <text x="87" y="106" textAnchor="middle" fill="var(--schematic-box-muted)" fontSize="10">{descriptor.department}</text>

          <rect x="285" y="34" width="130" height="112" rx="12" fill="rgba(var(--accent-rgb),0.14)" stroke="var(--accent)" strokeWidth="2.2" />
          <text x="350" y="76" textAnchor="middle" fill="var(--text-primary)" fontSize="13" fontWeight="700">{current.label}</text>
          <text x="350" y="102" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill="var(--accent)" fontFamily="var(--font-mono)" fontSize="13" fontWeight="700">
            {current.metric1Value}
          </text>
          <text x="350" y="124" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill="var(--text-secondary)" fontFamily="var(--font-mono)" fontSize="10">
            {current.metric2Value}
          </text>

          <rect x="550" y="45" width="125" height="90" rx="10" fill="var(--schematic-box-bg)" stroke="#10b981" strokeWidth="1.8" />
          <text x="612" y="84" textAnchor="middle" fill="var(--schematic-box-text)" fontSize="12" fontWeight="700">יציאה / אימות</text>
          <text x="612" y="106" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill="#10b981" fontFamily="var(--font-mono)" fontSize="10">
            {current.metric3Value}
          </text>
        </svg>
      </div>

      <div className="border-r-2 border-[var(--accent)] pr-3 text-sm txt-secondary">
        <span className="font-bold txt-primary">{current.flowState}: </span>
        {current.description}
      </div>
    </div>
  );
}

export function ModuleModal({
  moduleId,
  onSelectModule,
  onClose,
}: ModuleModalProps) {
  const activeDesc =
    INTERACTIVE_MODULES.find((m) => m.id === moduleId) ?? INTERACTIVE_MODULES[0];

  return (
    <ModalShell
      open={Boolean(moduleId)}
      onClose={onClose}
      ariaLabel={`מודול הדגמה: ${activeDesc.title}`}
      title={activeDesc.title}
      subtitle={activeDesc.department}
      closeLabel="סגור מודול הדגמה"
      maxWidthClass="max-w-5xl"
    >
      <div className="border-b border-theme px-4 py-2.5 sm:px-6">
        <FilterChipBar
          options={INTERACTIVE_MODULES.map((m) => ({ id: m.id, label: m.title }))}
          activeId={moduleId ?? ''}
          onChange={(id) => onSelectModule(id as InteractiveModuleId)}
          className="flex-nowrap overflow-x-auto"
        />
      </div>

      <div className="overflow-y-auto p-4 sm:p-6">
        {moduleId === 'autoclave' ? (
          <AutoclaveModule />
        ) : moduleId === 'hot-water-pumps' ? (
          <HotWaterPumpsModule />
        ) : (
          <ModularStageSimulator key={activeDesc.id} descriptor={activeDesc} />
        )}
      </div>
    </ModalShell>
  );
}
