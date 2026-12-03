import { useEffect, useMemo, useState } from 'react';
import {
  EquipmentItem,
  InteractiveModuleId,
  MaintenanceRule,
} from '../../types/electrohub';
import { EmptyState, FilterChipBar, PageHeader, SearchInput } from '../ui';
import { EquipmentCard } from './equipment/EquipmentCard';
import { EquipmentDetailPage } from './equipment/EquipmentDetailPage';

interface EquipmentViewProps {
  equipment: EquipmentItem[];
  rules: MaintenanceRule[];
  highlightedId?: string | null;
  resetNonce?: number;
  onOpenModule: (moduleId: InteractiveModuleId) => void;
  onOpenDocument: (docId: string) => void;
}

export function EquipmentView({
  equipment,
  rules,
  highlightedId,
  resetNonce,
  onOpenModule,
  onOpenDocument,
}: EquipmentViewProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string | null>(null);

  useEffect(() => {
    if (resetNonce && resetNonce > 0) {
      setSelectedEquipmentId(null);
    }
  }, [resetNonce]);

  useEffect(() => {
    if (!highlightedId) return;
    const matched = equipment.find((e) => e.id === highlightedId);
    if (matched) {
      setQuery('');
      setCategoryFilter('all');
      setSelectedEquipmentId(matched.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [highlightedId, equipment]);

  const categories = useMemo(
    () => Array.from(new Set(equipment.map((e) => e.category))),
    [equipment]
  );

  const selectedItem = useMemo(
    () => equipment.find((e) => e.id === selectedEquipmentId) ?? null,
    [equipment, selectedEquipmentId]
  );

  const linkedRules = useMemo(() => {
    if (!selectedItem?.scheduleSystem) return [];
    return rules.filter((r) => r.system === selectedItem.scheduleSystem);
  }, [rules, selectedItem]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return equipment.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      const unitText = (item.units ?? [])
        .map((u) => `${u.name} ${u.location} ${u.serialNumber ?? ''}`)
        .join(' ');
      return [
        item.name,
        item.catalogCode,
        item.serialNumber,
        item.department,
        item.location,
        item.manufacturer,
        item.category,
        item.description ?? '',
        unitText,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [equipment, query, categoryFilter]);

  if (selectedItem) {
    return (
      <EquipmentDetailPage
        item={selectedItem}
        linkedRules={linkedRules}
        onBack={() => setSelectedEquipmentId(null)}
        onOpenModule={onOpenModule}
        onOpenDocument={onOpenDocument}
      />
    );
  }

  const filterOptions = [
    { id: 'all', label: 'הכל', count: equipment.length },
    ...categories.map((cat) => ({ id: cat, label: cat })),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="ציוד ומערכות"
        count={filtered.length}
        actions={
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="שם, מק״ט, מספר סידורי או מחלקה..."
            ariaLabel="סינון ציוד ומערכות"
            className="w-full lg:w-72"
          />
        }
        bottomBar={
          <FilterChipBar
            options={filterOptions}
            activeId={categoryFilter}
            onChange={setCategoryFilter}
          />
        }
        divider
      />

      {filtered.length === 0 ? (
        <EmptyState message="לא נמצא ציוד התואם לסינון הנוכחי." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => (
            <EquipmentCard
              key={item.id}
              item={item}
              onSelect={(id) => {
                setSelectedEquipmentId(id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenModule={onOpenModule}
            />
          ))}
        </div>
      )}
    </div>
  );
}
