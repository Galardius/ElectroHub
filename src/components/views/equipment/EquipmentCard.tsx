import { Info, Play } from 'lucide-react';
import { EquipmentItem, InteractiveModuleId } from '../../../types/electrohub';
import { Button, FrequencyBadge, SurfaceCard } from '../../ui';

interface EquipmentCardProps {
  item: EquipmentItem;
  onSelect: (id: string) => void;
  onOpenModule: (moduleId: InteractiveModuleId) => void;
}

export function EquipmentCard({ item, onSelect, onOpenModule }: EquipmentCardProps) {
  return (
    <SurfaceCard
      as="article"
      padding="sm"
      data-equipment-id={item.id}
      className="flex flex-col justify-between gap-3.5"
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold txt-muted">{item.manufacturer}</span>
          <FrequencyBadge
            frequency={item.maintenanceFrequency}
            variant="dot"
            label={item.category}
          />
        </div>

        <button
          type="button"
          onClick={() => onSelect(item.id)}
          className="flex w-full items-center gap-3.5 text-right focus:outline-none cursor-pointer"
        >
          {item.iconPath && (
            <img
              src={item.iconPath}
              alt={item.name}
              className="h-22 w-22 shrink-0 object-contain drop-shadow-sm sm:h-24 sm:w-24"
            />
          )}
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold leading-snug txt-primary sm:text-lg">
              {item.name}
            </h2>
            <div className="mt-1 text-xs font-medium txt-secondary">{item.department}</div>
          </div>
        </button>

        <div className="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-theme pt-3 text-xs">
          {item.specs.slice(0, 4).map((spec) => (
            <div key={spec.label}>
              <div className="text-[11px] txt-muted">{spec.label}</div>
              <div className={`mt-0.5 font-bold txt-primary ${spec.isNumeric ? 'mono-num' : ''}`}>
                {spec.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-theme pt-3">
        <Button variant="primary" onClick={() => onSelect(item.id)} className="flex-1">
          <Info className="h-3.5 w-3.5" />
          <span>דף ציוד ומפרט</span>
        </Button>
        <Button variant="surface" onClick={() => onOpenModule(item.moduleId)}>
          <Play className="h-3.5 w-3.5 txt-accent" />
          <span>מודול הדגמה</span>
        </Button>
      </div>
    </SurfaceCard>
  );
}
