import React, { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Rows3,
  Rows4,
} from 'lucide-react';
import { NashkaIcon } from '../../../components/ui/NashkaIcon';

export interface AdminTableColumn<T> {
  key: string;
  header: string;
  widthClass?: string;
  align?: 'right' | 'center' | 'left';
  optional?: boolean;
  defaultHidden?: boolean;
  sortValue?: (row: T) => string | number;
  renderCell: (row: T) => React.ReactNode;
}

export type TableDensity = 'comfortable' | 'compact';

interface AdminDataTableProps<T> {
  data: T[];
  columns: AdminTableColumn<T>[];
  getRowKey: (row: T) => string;
  isLoading?: boolean;
  loadingText?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  toolbar?: React.ReactNode;
  defaultPageSize?: 15 | 25 | 50 | 100;
  densityStorageKey?: string;
  columnsStorageKey?: string;
  onRowClick?: (row: T) => void;
  isRowSelected?: (row: T) => boolean;
  renderMobileCard?: (row: T) => React.ReactNode;
}

const PAGE_SIZE_OPTIONS: (15 | 25 | 50 | 100)[] = [15, 25, 50, 100];

export function AdminDataTable<T>({
  data,
  columns,
  getRowKey,
  isLoading = false,
  loadingText = 'جاري تحميل البيانات...',
  emptyTitle = 'لا توجد نتائج مطابقة',
  emptyDescription = 'جرّب تعديل معايير البحث أو إزالة الفلاتر الحالية.',
  toolbar,
  defaultPageSize = 25,
  densityStorageKey = 'nashka_admin_table_density_v1',
  columnsStorageKey,
  onRowClick,
  isRowSelected,
  renderMobileCard,
}: AdminDataTableProps<T>) {
  const [density, setDensity] = useState<TableDensity>(() => {
    try {
      const saved = window.localStorage.getItem(densityStorageKey);
      return saved === 'compact' ? 'compact' : 'comfortable';
    } catch {
      return 'comfortable';
    }
  });

  const [hiddenColumns, setHiddenColumns] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const col of columns) {
      if (col.defaultHidden) initial[col.key] = true;
    }
    if (columnsStorageKey) {
      try {
        const raw = window.localStorage.getItem(columnsStorageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as Record<string, boolean>;
          return { ...initial, ...parsed };
        }
      } catch {
        // Ignore invalid storage
      }
    }
    return initial;
  });

  const [columnsPopoverOpen, setColumnsPopoverOpen] = useState(false);
  const [pageSize, setPageSize] = useState<15 | 25 | 50 | 100>(defaultPageSize);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortState, setSortState] = useState<{
    key: string;
    dir: 'asc' | 'desc';
  } | null>(null);

  const toggleDensity = (next: TableDensity) => {
    setDensity(next);
    try {
      window.localStorage.setItem(densityStorageKey, next);
    } catch {
      // Non-blocking UI pref
    }
  };

  const toggleColumnVisibility = (key: string) => {
    setHiddenColumns((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (columnsStorageKey) {
        try {
          window.localStorage.setItem(columnsStorageKey, JSON.stringify(next));
        } catch {
          // Non-blocking UI pref
        }
      }
      return next;
    });
  };

  const optionalColumns = useMemo(
    () => columns.filter((c) => c.optional),
    [columns]
  );

  const visibleColumns = useMemo(
    () => columns.filter((c) => !hiddenColumns[c.key]),
    [columns, hiddenColumns]
  );

  const sortedData = useMemo(() => {
    if (!sortState) return data;
    const col = columns.find((c) => c.key === sortState.key);
    if (!col?.sortValue) return data;
    const copy = [...data];
    copy.sort((a, b) => {
      const va = col.sortValue!(a);
      const vb = col.sortValue!(b);
      let cmp = 0;
      if (typeof va === 'number' && typeof vb === 'number') {
        cmp = va - vb;
      } else {
        cmp = String(va).localeCompare(String(vb), 'ar');
      }
      return sortState.dir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [data, columns, sortState]);

  const totalItems = sortedData.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const pageSlice = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, safePage, pageSize]);

  const rowHeightClass = density === 'compact' ? 'h-[44px]' : 'h-[52px]';
  const cellPadClass = density === 'compact' ? 'px-3 py-1.5' : 'px-3.5 py-2.5';

  const handleSortClick = (col: AdminTableColumn<T>) => {
    if (!col.sortValue) return;
    setCurrentPage(1);
    setSortState((prev) => {
      if (!prev || prev.key !== col.key) return { key: col.key, dir: 'desc' };
      if (prev.dir === 'desc') return { key: col.key, dir: 'asc' };
      return null;
    });
  };

  return (
    <div className="bg-white rounded-2xl border border-[#DFE5EC] overflow-hidden shadow-[var(--shadow-card)]">
      {/* Unified Table Control Bar */}
      <div className="p-3.5 sm:p-4 border-b border-[#DFE5EC] bg-[#F7F8FB] flex flex-col gap-3">
        {toolbar && <div className="w-full">{toolbar}</div>}

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5565]">
          <div className="flex items-center gap-2">
            <span className="font-semibold">
              إجمالي السجلات: <strong className="font-nums text-[#1B1C54]">{totalItems}</strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 relative">
            {/* Density Switcher */}
            <div
              className="hidden md:inline-flex items-center rounded-xl border border-[#DFE5EC] bg-white p-0.5"
              role="group"
              aria-label="كثافة الجدول"
            >
              <button
                type="button"
                onClick={() => toggleDensity('comfortable')}
                className={[
                  'px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors',
                  density === 'comfortable'
                    ? 'bg-[#2E2F7F] text-white'
                    : 'text-[#4B5565] hover:bg-[#EDF1F6]',
                ].join(' ')}
                title="عرض مريح"
              >
                <NashkaIcon icon={Rows3} size="sm" tone="inherit" />
                <span>مريح</span>
              </button>
              <button
                type="button"
                onClick={() => toggleDensity('compact')}
                className={[
                  'px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors',
                  density === 'compact'
                    ? 'bg-[#2E2F7F] text-white'
                    : 'text-[#4B5565] hover:bg-[#EDF1F6]',
                ].join(' ')}
                title="عرض مضغوط"
              >
                <NashkaIcon icon={Rows4} size="sm" tone="inherit" />
                <span>مكثف</span>
              </button>
            </div>

            {/* Optional Column Visibility Picker */}
            {optionalColumns.length > 0 && (
              <div className="hidden md:block relative">
                <button
                  type="button"
                  onClick={() => setColumnsPopoverOpen((prev) => !prev)}
                  className="px-2.5 py-1.5 min-h-[34px] rounded-xl border border-[#DFE5EC] bg-white hover:bg-[#EDF1F6] text-[11px] font-bold text-[#1B1C54] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <NashkaIcon icon={Columns3} size="sm" tone="primary" />
                  <span>الأعمدة</span>
                </button>
                {columnsPopoverOpen && (
                  <div className="absolute left-0 top-full mt-1.5 w-56 rounded-xl border border-[#DFE5EC] bg-white shadow-xl p-2.5 z-[var(--z-dropdown)] space-y-1.5 text-right">
                    <p className="text-[11px] font-bold text-[#4B5565] pb-1 border-b border-[#EDF1F6]">
                      إظهار / إخفاء الأعمدة الاختيارية
                    </p>
                    {optionalColumns.map((col) => {
                      const visible = !hiddenColumns[col.key];
                      return (
                        <label
                          key={col.key}
                          className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-[#F7F8FB] cursor-pointer text-xs font-semibold text-[#161616]"
                        >
                          <span>{col.header}</span>
                          <input
                            type="checkbox"
                            checked={visible}
                            onChange={() => toggleColumnVisibility(col.key)}
                            className="w-4 h-4 accent-[#2E2F7F] rounded"
                          />
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Page Size Selector */}
            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#4B5565]">
              <span>عرض:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  const val = Number(e.target.value) as 15 | 25 | 50 | 100;
                  setPageSize(val);
                  setCurrentPage(1);
                }}
                className="h-8 rounded-lg border border-[#DFE5EC] bg-white px-2 text-[11px] font-bold font-nums text-[#1B1C54]"
              >
                {PAGE_SIZE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="p-10 text-center text-sm text-[#4B5565] space-y-2">
          <div className="w-8 h-8 border-2 border-[#2E2F7F]/25 border-t-[#2E2F7F] rounded-full animate-spin mx-auto" />
          <p className="font-semibold">{loadingText}</p>
        </div>
      ) : totalItems === 0 ? (
        <div className="p-10 text-center space-y-1.5">
          <p className="text-sm font-bold text-[#1B1C54]">{emptyTitle}</p>
          <p className="text-xs text-[#4B5565]">{emptyDescription}</p>
        </div>
      ) : (
        <>
          {/* Mobile Cards Fallback (< 768px) */}
          {renderMobileCard && (
            <div className="md:hidden divide-y divide-[#DFE5EC]">
              {pageSlice.map((row) => (
                <div key={getRowKey(row)} className="p-3.5">
                  {renderMobileCard(row)}
                </div>
              ))}
            </div>
          )}

          {/* Enterprise Desktop / Tablet Table (>= 768px or always if no mobile card) */}
          <div className={renderMobileCard ? 'hidden md:block overflow-x-auto' : 'overflow-x-auto'}>
            <table className="w-full table-fixed text-right border-collapse">
              <thead>
                <tr className="bg-[#F7F8FB] border-b border-[#DFE5EC] text-[12px] font-bold text-[#4B5565]">
                  {visibleColumns.map((col) => {
                    const alignClass =
                      col.align === 'center'
                        ? 'text-center'
                        : col.align === 'left'
                        ? 'text-left'
                        : 'text-right';
                    const isSorted = sortState?.key === col.key;
                    return (
                      <th
                        key={col.key}
                        className={[
                          'px-3.5 py-3 font-bold select-none',
                          alignClass,
                          col.widthClass || '',
                        ].join(' ')}
                      >
                        {col.sortValue ? (
                          <button
                            type="button"
                            onClick={() => handleSortClick(col)}
                            className="inline-flex items-center gap-1 hover:text-[#2E2F7F] cursor-pointer"
                          >
                            <span>{col.header}</span>
                            <NashkaIcon
                              icon={ArrowDownUp}
                              size="sm"
                              tone={isSorted ? 'primary' : 'muted'}
                            />
                          </button>
                        ) : (
                          col.header
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1F6]">
                {pageSlice.map((row) => {
                  const selected = isRowSelected ? isRowSelected(row) : false;
                  return (
                    <tr
                      key={getRowKey(row)}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      className={[
                        rowHeightClass,
                        'text-sm transition-colors',
                        onRowClick ? 'cursor-pointer' : '',
                        selected
                          ? 'bg-[#EEF1FA]'
                          : 'hover:bg-[#F7F8FB]',
                      ].join(' ')}
                    >
                      {visibleColumns.map((col) => {
                        const alignClass =
                          col.align === 'center'
                            ? 'text-center'
                            : col.align === 'left'
                            ? 'text-left'
                            : 'text-right';
                        return (
                          <td
                            key={col.key}
                            className={[
                              cellPadClass,
                              alignClass,
                              'align-middle',
                              col.widthClass || '',
                            ].join(' ')}
                          >
                            {col.renderCell(row)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {totalItems > pageSize || totalPages > 1 ? (
            <div className="px-4 py-3 border-t border-[#DFE5EC] bg-[#F7F8FB] flex flex-wrap items-center justify-between gap-3 text-xs text-[#4B5565]">
              <p className="font-medium font-nums">
                عرض {(safePage - 1) * pageSize + 1} – {Math.min(safePage * pageSize, totalItems)} من{' '}
                {totalItems}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1.5 min-h-[34px] rounded-lg border border-[#DFE5EC] bg-white hover:bg-[#EDF1F6] disabled:opacity-40 font-bold text-[#1B1C54] inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                >
                  <NashkaIcon icon={ChevronRight} size="sm" tone="primary" />
                  <span>السابق</span>
                </button>
                <span className="px-2.5 font-nums font-bold text-[#1B1C54]">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="px-2.5 py-1.5 min-h-[34px] rounded-lg border border-[#DFE5EC] bg-white hover:bg-[#EDF1F6] disabled:opacity-40 font-bold text-[#1B1C54] inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>التالي</span>
                  <NashkaIcon icon={ChevronLeft} size="sm" tone="primary" />
                </button>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
