export type PreparationItemId = 'doc-passport' | 'doc-photo';

export interface ChecklistSummary {
  totalRequiredCount: number;
  completedCount: number;
  isReadyToApply: boolean;
  progressPercent: number;
}

export const PREPARATION_REQUIRED_IDS: readonly PreparationItemId[] = [
  'doc-passport',
  'doc-photo',
] as const;

export function togglePreparationItem(
  checkedIds: readonly PreparationItemId[],
  id: PreparationItemId
): PreparationItemId[] {
  if (checkedIds.includes(id)) {
    return checkedIds.filter((item) => item !== id);
  }
  return [...checkedIds, id];
}

export function getChecklistSummary(
  checkedIds: readonly PreparationItemId[]
): ChecklistSummary {
  const uniqueValidChecked = new Set(
    checkedIds.filter((id) => PREPARATION_REQUIRED_IDS.includes(id))
  );
  const totalRequiredCount = PREPARATION_REQUIRED_IDS.length;
  const completedCount = uniqueValidChecked.size;
  const progressPercent =
    totalRequiredCount > 0 ? Math.round((completedCount / totalRequiredCount) * 100) : 0;

  return {
    totalRequiredCount,
    completedCount,
    isReadyToApply: completedCount === totalRequiredCount,
    progressPercent,
  };
}
