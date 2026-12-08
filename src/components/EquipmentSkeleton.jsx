/**
 * Skeleton Shimmer card placeholder for equipment & data grids.
 * Preserves layout geometry during loading without jumping spinners.
 */
export function EquipmentSkeleton({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-[14px] border border-[var(--eh-hairline-light)] dark:border-[var(--eh-hairline-dark)] bg-light-surface-container dark:bg-dark-surface-container p-4 space-y-3 ${className}`.trim()}
    >
      <div className="h-4 w-2/3 rounded-md eh-skeleton-shimmer" />
      <div className="h-3 w-1/2 rounded-md eh-skeleton-shimmer" />
      <div className="pt-2 flex items-center justify-between gap-3">
        <div className="h-6 w-20 rounded-[10px] eh-skeleton-shimmer" />
        <div className="h-6 w-14 rounded-[10px] eh-skeleton-shimmer" />
      </div>
    </div>
  );
}

export function EquipmentSkeletonGrid({ count = 6 }) {
  return (
    <div
      role="status"
      aria-label="טוען נתונים..."
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <EquipmentSkeleton key={idx} />
      ))}
    </div>
  );
}
