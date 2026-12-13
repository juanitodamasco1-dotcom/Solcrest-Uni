'use client';

import React from 'react';
import { NameParts } from '@/lib/portal-data';

interface NamePartsFieldsProps {
  value: NameParts;
  onChange: (next: NameParts) => void;
  idPrefix: string;
  labelPrefix?: string;
  required?: boolean;
  compact?: boolean;
}

const SUFFIX_PRESETS = ['', 'Jr.', 'Sr.', 'II', 'III', 'IV'];

export function NamePartsFields({
  value,
  onChange,
  idPrefix,
  labelPrefix = '',
  required = true,
  compact = false,
}: NamePartsFieldsProps) {
  const prefix = labelPrefix ? `${labelPrefix} ` : '';
  const inputClass = compact
    ? 'w-full rounded-lg border border-light-outline-variant bg-white px-3 py-2 font-body text-[13px] text-light-on-surface placeholder:text-light-on-surface-variant/60 focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary/15'
    : 'w-full rounded-lg border border-light-outline-variant bg-white px-3.5 py-2.5 font-body text-[14px] text-light-on-surface placeholder:text-light-on-surface-variant/60 focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary/15';

  const labelClass = compact
    ? 'block font-label text-[11px] font-semibold text-light-on-surface mb-1'
    : 'block font-label text-[12px] font-semibold text-light-on-surface mb-1.5';

  return (
    <div className={compact ? 'grid grid-cols-1 sm:grid-cols-2 gap-2.5' : 'grid grid-cols-1 sm:grid-cols-2 gap-3'}>
      <div>
        <label htmlFor={`${idPrefix}-first`} className={labelClass}>
          {prefix}First Name {required && <span className="text-red-500">*</span>}
        </label>
        <input
          id={`${idPrefix}-first`}
          type="text"
          required={required}
          maxLength={50}
          autoComplete="given-name"
          value={value.firstName}
          onChange={(e) => onChange({ ...value, firstName: e.target.value })}
          placeholder="e.g., Camille"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor={`${idPrefix}-middle`} className={labelClass}>
          {prefix}Middle Name{' '}
          <span className="font-normal normal-case text-slate-400">(Optional)</span>
        </label>
        <input
          id={`${idPrefix}-middle`}
          type="text"
          maxLength={50}
          autoComplete="additional-name"
          value={value.middleName || ''}
          onChange={(e) => onChange({ ...value, middleName: e.target.value })}
          placeholder="e.g., Reyes"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor={`${idPrefix}-last`} className={labelClass}>
          {prefix}Last Name {required && <span className="text-red-500">*</span>}
        </label>
        <input
          id={`${idPrefix}-last`}
          type="text"
          required={required}
          maxLength={50}
          autoComplete="family-name"
          value={value.lastName}
          onChange={(e) => onChange({ ...value, lastName: e.target.value })}
          placeholder="e.g., Mendoza"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor={`${idPrefix}-suffix`} className={labelClass}>
          {prefix}Suffix{' '}
          <span className="font-normal normal-case text-slate-400">(Optional)</span>
        </label>
        <select
          id={`${idPrefix}-suffix`}
          value={SUFFIX_PRESETS.includes(value.suffix || '') ? value.suffix || '' : value.suffix || ''}
          onChange={(e) => onChange({ ...value, suffix: e.target.value })}
          className={inputClass}
        >
          <option value="">None</option>
          <option value="Jr.">Jr.</option>
          <option value="Sr.">Sr.</option>
          <option value="II">II</option>
          <option value="III">III</option>
          <option value="IV">IV</option>
        </select>
      </div>
    </div>
  );
}
