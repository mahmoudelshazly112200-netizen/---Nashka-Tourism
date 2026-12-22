import React, { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Inbox,
  Rows3,
  Rows4,
} from 'lucide-react';
import { AdminButton, EmptyState, ErrorState, LoadingState } from '../../../components/admin';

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
  errorMessage?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  toolbar?: React.ReactNode;
  bulkToolbar?: React.ReactNode;
  enableSelection?: boolean;
  selectedKeys?: Set<string>;
  onToggleSelectKey?: (key: string) => void;
  onToggleSelectPage?: (pageKeys: string[], selectAll: boolean) => void;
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
  errorMessage = null,
  onRetry,
  emptyTitle = 'لا توجد نتائج مطابقة',
  emptyDescription = 'جرّب تعديل معايير البحث أو إزالة الفلاتر الحالية.',
  toolbar,
  bulkToolbar,
  enableSelection = false,
  selectedKeys,
  onToggleSelectKey,
  onToggleSelectPage,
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

  const pageKeys = useMemo(() => pageSlice.map((row) => getRowKey(row)), [pageSlice, getRowKey]);
  const allPageSelected =
    enableSelection &&
    pageKeys.length > 0 &&
    Boolean(selectedKeys) &&
    pageKeys.every((k) => selectedKeys!.has(k));

  // §11 Table Row Heights (44px compact, 48px comfortable)
  const rowHeightClass = density === 'compact' ? 'h-[44px]' : 'h-[48px]';
  const cellPadClass = density === 'compact' ? 'px-3 py-1.5' : 'px-3.5 py-2';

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
    <div className="admin-card overflow-hidden">
      {/* Unified Table Control Bar */}
      <div className="p-4 border-b border-[var(--admin-border)] bg-[var(--admin-surface-muted)] flex flex-col gap-3">
        {toolbar && <div className="w-full">{toolbar}</div>}
        {bulkToolbar && <div className="w-full">{bulkToolbar}</div>}

        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--admin-text-secondary)]">
          <div className="flex items-center gap-2">
            <span className="font-semibold">
              إجمالي السجلات:{' '}
              <strong className="font-nums text-[var(--admin-primary-dark)]">{totalItems}</strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 relative">
            {/* Density Switcher */}
            <div
              className="hidden md:inline-flex items-center rounded-[var(--admin-radius-btn)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-0.5"
              role="group"
              aria-label="كثافة الجدول"
            >
              <button
                type="button"
                onClick={() => toggleDensity('comfortable')}
                className={[
                  'px-2.5 py-1 rounded text-[12px] font-semibold flex items-center gap-1 cursor-pointer admin-transition',
                  density === 'comfortable'
                    ? 'bg-[var(--admin-primary)] text-white'
                    : 'text-[var(--admin-text-secondary)] hover:bg-[var(--admin-surface-subtle)]',
                ].join(' ')}
                title="عرض مريح"
              >
                <Rows3 size={14} aria-hidden="true" />
                <span>مريح</span>
              </button>
              <button
                type="button"
                onClick={() => toggleDensity('compact')}
                className={[
                  'px-2.5 py-1 rounded text-[12px] font-semibold flex items-center gap-1 cursor-pointer admin-transition',
                  density === 'compact'
                    ? 'bg-[var(--admin-primary)] text-white'
                    : 'text-[var(--admin-text-secondary)] hover:bg-[var(--admin-surface-subtle)]',
                ].join(' ')}
                title="عرض مضغوط"
              >
                <Rows4 size={14} aria-hidden="true" />
                <span>مكثف</span>
              </button>
            </div>

            {/* Secondary Optional Column Visibility Picker */}
            {optionalColumns.length > 0 && (
              <div className="hidden md:block relative">
                <button
                  type="button"
                  onClick={() => setColumnsPopoverOpen((prev) => !prev)}
                  className="px-2.5 py-1.5 min-h-[34px] rounded-[var(--admin-radius-btn)] border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-subtle)] text-[12px] font-semibold text-[var(--admin-primary-dark)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Columns3 size={14} aria-hidden="true" />
                  <span>الأعمدة</span>
                </button>
                {columnsPopoverOpen && (
                  <div className="absolute left-0 top-full mt-1.5 w-56 rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-[var(--admin-shadow-popover)] p-2.5 z-40 space-y-1.5 text-right">
                    <p className="text-[12px] font-bold text-[var(--admin-text-secondary)] pb-1 border-b border-[var(--admin-border)]">
                      إظهار / إخفاء الأعمدة الاختيارية
                    </p>
                    {optionalColumns.map((col) => {
                      const visible = !hiddenColumns[col.key];
                      return (
                        <label
                          key={col.key}
                          className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-[var(--admin-radius-btn)] hover:bg-[var(--admin-surface-muted)] cursor-pointer text-[13px] font-semibold text-[var(--admin-text-primary)]"
                        >
                          <span>{col.header}</span>
                          <input
                            type="checkbox"
                            checked={visible}
                            onChange={() => toggleColumnVisibility(col.key)}
                            className="w-4 h-4 accent-[var(--admin-primary)] rounded"
                          />
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Page Size Selector */}
            <label className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--admin-text-secondary)]">
              <span>عرض:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  const val = Number(e.target.value) as 15 | 25 | 50 | 100;
                  setPageSize(val);
                  setCurrentPage(1);
                }}
                className="admin-select-rtl h-8 rounded-[var(--admin-radius-btn)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-2 text-[12px] font-bold font-nums text-[var(--admin-primary-dark)]"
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

      {/* Explicit States: Error / Loading / Empty / Data */}
      {errorMessage ? (
        <div className="p-5">
          <ErrorState message={errorMessage} onRetry={onRetry} />
        </div>
      ) : isLoading ? (
        <LoadingState label={loadingText} rows={5} />
      ) : totalItems === 0 ? (
        <EmptyState icon={Inbox} title={emptyTitle} description={emptyDescription} />
      ) : (
        <>
          {/* Mobile Cards Fallback (< 768px) */}
          {renderMobileCard && (
            <div className="md:hidden divide-y divide-[var(--admin-border)]">
              {pageSlice.map((row) => {
                const rowKey = getRowKey(row);
                return (
                  <div key={rowKey} className="p-4">
                    {renderMobileCard(row)}
                  </div>
                );
              })}
            </div>
          )}

          {/* Enterprise Desktop / Tablet Table */}
          <div className={renderMobileCard ? 'hidden md:block overflow-x-auto max-h-[70vh]' : 'overflow-x-auto max-h-[70vh]'}>
            <table className="w-full table-fixed text-right border-collapse">
              <thead className="sticky top-0 z-10 bg-[var(--admin-surface-muted)]">
                <tr className="border-b border-[var(--admin-border)] text-[12px] font-bold text-[var(--admin-text-secondary)]">
                  {enableSelection && (
                    <th className="w-[44px] px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        aria-label="تحديد جميع سجلات الصفحة"
                        checked={allPageSelected}
                        onChange={(e) => onToggleSelectPage?.(pageKeys, e.target.checked)}
                        className="w-4 h-4 accent-[var(--admin-primary)] rounded cursor-pointer"
                      />
                    </th>
                  )}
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
                            className="inline-flex items-center gap-1 hover:text-[var(--admin-primary)] cursor-pointer"
                          >
                            <span>{col.header}</span>
                            <ArrowDownUp
                              size={14}
                              className={
                                isSorted
                                  ? 'text-[var(--admin-primary)]'
                                  : 'text-[var(--admin-text-secondary)]'
                              }
                              aria-hidden="true"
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
              <tbody className="divide-y divide-[var(--admin-border)]">
                {pageSlice.map((row) => {
                  const rowKey = getRowKey(row);
                  const checked = Boolean(selectedKeys?.has(rowKey));
                  const selected = checked || (isRowSelected ? isRowSelected(row) : false);
                  return (
                    <tr
                      key={rowKey}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      className={[
                        rowHeightClass,
                        'text-[13px] admin-transition',
                        onRowClick ? 'cursor-pointer' : '',
                        selected
                          ? 'bg-[var(--admin-primary-tint)]'
                          : 'hover:bg-[var(--admin-surface-muted)]',
                      ].join(' ')}
                    >
                      {enableSelection && (
                        <td
                          className="w-[44px] px-3 py-2 text-center align-middle"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            aria-label="تحديد الصف"
                            checked={checked}
                            onChange={() => onToggleSelectKey?.(rowKey)}
                            className="w-4 h-4 accent-[var(--admin-primary)] rounded cursor-pointer"
                          />
                        </td>
                      )}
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
            <div className="px-4 py-3 border-t border-[var(--admin-border)] bg-[var(--admin-surface-muted)] flex flex-wrap items-center justify-between gap-3 text-[12px] text-[var(--admin-text-secondary)]">
              <p className="font-medium font-nums">
                عرض {(safePage - 1) * pageSize + 1} – {Math.min(safePage * pageSize, totalItems)} من{' '}
                {totalItems}
              </p>
              <div className="flex items-center gap-1.5">
                <AdminButton
                  variant="secondary"
                  size="sm"
                  leadingIcon={ChevronRight}
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  السابق
                </AdminButton>
                <span className="px-2.5 font-nums font-bold text-[var(--admin-primary-dark)]">
                  {safePage} / {totalPages}
                </span>
                <AdminButton
                  variant="secondary"
                  size="sm"
                  trailingIcon={ChevronLeft}
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                >
                  التالي
                </AdminButton>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
