import React, { useId, useRef } from 'react';
import {
  AlertCircle,
  FileText,
  Image as ImageIcon,
  Minus,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { UploadedDocumentMeta } from '../../types/visa';
import { formatApplicantsLabel, formatFileSize } from '../../utils/formatters';
import { VISA_SERVICE_CONFIG } from '../../constants/brand';
import { Button } from './Button';
import { NashkaIcon } from './NashkaIcon';

interface TextFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string;
  hint?: React.ReactNode;
  error?: string;
  requiredMark?: boolean;
  inputDir?: 'rtl' | 'ltr';
}

export function TextField({
  label,
  hint,
  error,
  requiredMark = false,
  inputDir,
  className = '',
  ...rest
}: TextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  return (
    <div className="w-full">
      <label
        htmlFor={id}
        className="block type-label text-[var(--color-text-primary)] mb-[var(--form-label-gap)]"
      >
        {label}
        {requiredMark && (
          <span className="text-[var(--color-error-text)] mr-[var(--space-1)]" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <input
        id={id}
        dir={inputDir}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className={[
          'w-full min-h-[var(--comp-input-min-h)] h-[var(--comp-input-min-h)] px-[var(--comp-input-px)] py-0 rounded-[var(--comp-input-radius)] border bg-[var(--comp-input-bg)] type-input text-[var(--comp-input-text)] placeholder:text-[var(--comp-input-placeholder)]',
          'transition-colors duration-[var(--motion-duration-fast)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/18 focus:border-[var(--comp-input-border-focus)]',
          error
            ? 'border-[var(--comp-input-border-error)] bg-[var(--color-error-bg)]/50'
            : 'border-[var(--comp-input-border)] hover:border-[var(--color-primary)]/45',
          inputDir === 'ltr' ? 'text-right font-nums tabular-nums' : '',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...rest}
      />
      {hint && !error && (
        <p
          id={hintId}
          className="mt-[var(--form-error-gap)] type-helper text-[color:var(--color-text-secondary)]"
        >
          {hint}
        </p>
      )}
      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-[var(--form-error-gap)] flex items-center gap-[var(--space-2)] type-error"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

interface SelectFieldProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  label: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  hint?: React.ReactNode;
  error?: string;
  requiredMark?: boolean;
}

export function SelectField({
  label,
  options,
  hint,
  error,
  requiredMark = false,
  className = '',
  id: providedId,
  ...rest
}: SelectFieldProps & { id?: string }) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  return (
    <div className="w-full">
      <label
        htmlFor={id}
        className="block type-label text-[var(--color-text-primary)] mb-[var(--form-label-gap)]"
      >
        {label}
        {requiredMark && (
          <span className="text-[var(--color-error-text)] mr-[var(--space-1)]" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <select
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className={[
          'w-full min-h-[var(--comp-input-min-h)] h-[var(--comp-input-min-h)] px-[var(--comp-input-px)] py-0 rounded-[var(--comp-input-radius)] border bg-[var(--comp-input-bg)] type-input text-[var(--comp-input-text)]',
          'transition-colors duration-[var(--motion-duration-fast)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/18 focus:border-[var(--comp-input-border-focus)]',
          error
            ? 'border-[var(--comp-input-border-error)] bg-[var(--color-error-bg)]/50'
            : 'border-[var(--comp-input-border)] hover:border-[var(--color-primary)]/45',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...rest}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {hint && !error && (
        <p
          id={hintId}
          className="mt-[var(--form-error-gap)] type-helper text-[color:var(--color-text-secondary)]"
        >
          {hint}
        </p>
      )}
      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-[var(--form-error-gap)] flex items-center gap-[var(--space-2)] type-error"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

interface TextAreaFieldProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  label: string;
  hint?: string;
  error?: string;
  requiredMark?: boolean;
}

export function TextAreaField({
  label,
  hint,
  error,
  requiredMark = false,
  className = '',
  rows = 4,
  ...rest
}: TextAreaFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  return (
    <div className="w-full">
      <label
        htmlFor={id}
        className="block type-label text-[var(--color-text-primary)] mb-[var(--form-label-gap)]"
      >
        {label}
        {requiredMark && (
          <span className="text-[var(--color-error-text)] mr-[var(--space-1)]" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <textarea
        id={id}
        rows={rows}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className={[
          'w-full px-[var(--comp-input-px)] py-[var(--space-3)] rounded-[var(--comp-input-radius)] border bg-[var(--comp-input-bg)] type-input !leading-[var(--line-height-body)] text-[var(--comp-input-text)] placeholder:text-[var(--comp-input-placeholder)]',
          'transition-colors duration-[var(--motion-duration-fast)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/18 focus:border-[var(--comp-input-border-focus)]',
          error
            ? 'border-[var(--comp-input-border-error)] bg-[var(--color-error-bg)]/50'
            : 'border-[var(--comp-input-border)] hover:border-[var(--color-primary)]/45',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...rest}
      />
      {hint && !error && (
        <p id={hintId} className="mt-[var(--form-error-gap)] type-helper text-[color:var(--color-text-secondary)]">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-[var(--form-error-gap)] flex items-center gap-[var(--space-2)] type-error"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

interface ApplicantCounterProps {
  value: number;
  onIncrement: () => void;
  onDecrement: () => void;
  error?: string;
}

export function ApplicantCounter({
  value,
  onIncrement,
  onDecrement,
  error,
}: ApplicantCounterProps) {
  const canDecrement = value > VISA_SERVICE_CONFIG.minApplicants;
  const canIncrement = value < VISA_SERVICE_CONFIG.maxApplicantsPerSubmission;

  return (
    <div className="w-full">
      <span className="block type-label text-[var(--color-text-primary)] mb-[var(--form-label-gap)]">
        عدد المتقدمين
        <span className="text-[var(--color-error-text)] mr-[var(--space-1)]" aria-hidden="true">
          *
        </span>
      </span>
      <div className="flex items-center justify-between gap-[var(--space-2)] px-[var(--space-1)] py-[var(--space-1)] rounded-[var(--comp-input-radius)] border border-[var(--comp-input-border)] bg-[var(--comp-input-bg)] min-h-[var(--comp-input-min-h)]">
        <button
          type="button"
          onClick={onIncrement}
          disabled={!canIncrement}
          aria-label="زيادة عدد المتقدمين"
          className="w-11 h-11 min-w-[var(--btn-h-sm)] min-h-[var(--btn-h-sm)] rounded-[var(--radius-sm)] bg-[var(--color-sky-surface)] text-[var(--color-primary)] hover:bg-[var(--color-secondary)] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        >
          <NashkaIcon icon={Plus} size="md" tone="primary" />
        </button>

        <div className="flex items-baseline justify-center gap-[var(--space-2)] text-center px-[var(--space-2)]">
          <span
            data-testid="applicants-count-value"
            dir="ltr"
            className="inline-block type-numeral text-lg text-[var(--color-primary)]"
          >
            {value}
          </span>
          <span className="type-desc !font-semibold text-[var(--color-text-secondary)]">
            {formatApplicantsLabel(value)}
          </span>
        </div>

        <button
          type="button"
          onClick={onDecrement}
          disabled={!canDecrement}
          aria-label="تقليل عدد المتقدمين"
          className="w-11 h-11 min-w-[var(--btn-h-sm)] min-h-[var(--btn-h-sm)] rounded-[var(--radius-sm)] bg-[var(--comp-input-bg-subtle)] text-[var(--color-text-primary)] hover:bg-[var(--color-border-hairline)] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        >
          <NashkaIcon icon={Minus} size="md" tone="black" />
        </button>
      </div>
      {error && (
        <p
          role="alert"
          className="mt-[var(--form-error-gap)] flex items-center gap-[var(--space-2)] type-error"
        >
          <NashkaIcon icon={AlertCircle} size="sm" tone="destructive" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

interface FileUploadFieldProps {
  label: string;
  description: string;
  accept: string;
  name?: string;
  document: UploadedDocumentMeta | null;
  error?: string;
  onSelectFile: (file: File | null) => void;
}

export function FileUploadField({
  label,
  description,
  accept,
  name,
  document,
  error,
  onSelectFile,
}: FileUploadFieldProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] || null;
    if (selected) {
      onSelectFile(selected);
    }
    e.target.value = '';
  };

  const triggerFilePicker = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full h-full flex flex-col rounded-[var(--comp-card-radius)] border border-[var(--comp-card-border)] bg-[var(--comp-card-subtle-bg)] p-[var(--comp-card-padding)] gap-[var(--card-content-gap)]">
      <div>
        <label
          htmlFor={inputId}
          className="block type-label text-[var(--color-text-primary)] mb-[var(--card-title-desc-gap)]"
        >
          {label}
          <span className="text-[var(--color-error-text)] mr-[var(--space-1)]" aria-hidden="true">
            *
          </span>
        </label>
        <p className="m-0 type-desc text-[var(--color-text-secondary)]">
          {description}
        </p>
      </div>

      <input
        ref={fileInputRef}
        id={inputId}
        name={name}
        type="file"
        accept={accept}
        onChange={handleInputChange}
        className="sr-only"
      />

      {!document ? (
        <button
          type="button"
          onClick={triggerFilePicker}
          className={[
            'w-full flex-1 min-h-[112px] sm:min-h-[124px] p-[var(--form-upload-padding)] rounded-[var(--comp-input-radius)] border-[1.5px] border-dashed flex flex-col items-center justify-center gap-[var(--space-3)] text-center transition-colors cursor-pointer bg-[var(--comp-input-bg)]',
            error
              ? 'border-[var(--comp-input-border-error)] bg-[var(--color-error-bg)]/50 hover:bg-[var(--color-error-bg)]/80'
              : 'border-[var(--color-primary)]/25 hover:border-[var(--color-primary)] hover:bg-[var(--royal-50)]/60',
          ].join(' ')}
        >
          <div className="w-11 h-11 rounded-[var(--comp-input-radius)] bg-[var(--royal-50)] border border-[var(--color-secondary)] flex items-center justify-center text-[var(--color-primary)]">
            <NashkaIcon icon={Upload} size="md" tone="primary" />
          </div>
          <span className="type-label text-[var(--color-primary)] text-center">
            اضغط لاختيار الملف من الجهاز
          </span>
        </button>
      ) : (
        <div className="flex-1 p-[var(--comp-card-padding)] rounded-[var(--comp-input-radius)] border border-[var(--royal-200)] bg-[var(--comp-input-bg)] flex flex-col justify-between gap-[var(--card-content-gap)]">
          <div className="flex items-center gap-[var(--space-3)] min-w-0 w-full">
            {document.previewUrl ? (
              <img
                src={document.previewUrl}
                alt={`معاينة ${label}`}
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-[var(--radius-sm)] object-cover border border-[var(--comp-input-border)] shrink-0 bg-[var(--comp-input-bg)]"
              />
            ) : (
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-[var(--radius-sm)] bg-[var(--royal-50)] border border-[var(--color-secondary)] flex items-center justify-center text-[var(--color-primary)] shrink-0">
                {document.mimeType === 'application/pdf' ? (
                  <NashkaIcon icon={FileText} size="lg" tone="primary" />
                ) : (
                  <NashkaIcon icon={ImageIcon} size="lg" tone="primary" />
                )}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p
                className="m-0 type-label text-[var(--color-text-primary)] truncate font-nums [unicode-bidi:isolate] text-right"
                dir="ltr"
              >
                {document.fileName}
              </p>
              <p className="m-0 type-caption text-[var(--color-success-text)] !font-semibold mt-[var(--space-1)] tabular-nums">
                {formatFileSize(document.fileSize)} · جاهز للإرسال
              </p>
            </div>
          </div>

          <div className="flex items-center gap-[var(--space-3)] w-full">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={triggerFilePicker}
              aria-label={`استبدال ${label}`}
              leadingIcon={RefreshCw}
              className="flex-1"
            >
              <span>استبدال</span>
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => onSelectFile(null)}
              aria-label={`حذف ${label}`}
              leadingIcon={Trash2}
              className="flex-1"
            >
              <span>حذف</span>
            </Button>
          </div>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="mt-[var(--form-error-gap)] flex items-center gap-[var(--space-2)] type-error"
        >
          <NashkaIcon icon={AlertCircle} size="sm" tone="destructive" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
