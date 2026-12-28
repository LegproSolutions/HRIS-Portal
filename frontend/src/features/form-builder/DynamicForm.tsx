import React from 'react';
import type { FormField } from '../../types/common';

interface DynamicFormProps {
  fields: FormField[];
  register: any;
  errors: any;
  prefix?: string; // defaults to 'customFields' to namespace client-specific data
}

export default function DynamicForm({ fields, register, errors, prefix = 'customFields' }: DynamicFormProps) {
  if (!fields || fields.length === 0) {
    return (
      <div className="text-center py-6 text-xs text-slate-400 italic">
        No client-specific custom fields configured.
      </div>
    );
  }

  // Sort fields by order
  const sortedFields = [...fields].sort((a, b) => a.order - b.order);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {sortedFields.map((field) => {
        const fieldPath = `${prefix}.${field.name}`;
        const fieldError = errors?.[prefix]?.[field.name];

        return (
          <div key={field.id} className={field.type === 'textarea' ? 'md:col-span-2' : ''}>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              {field.label} {field.required && <span className="text-red-400">*</span>}
            </label>

            {/* Input Renders */}
            {field.type === 'dropdown' ? (
              <select
                {...register(fieldPath, { required: field.required ? `${field.label} is required` : false })}
                className="input-field w-full"
              >
                <option value="">Select option</option>
                {field.options?.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ) : field.type === 'radio' ? (
              <div className="flex gap-4 py-2">
                {field.options?.map((opt) => (
                  <label key={opt.value} className="flex items-center gap-2 text-xs cursor-pointer text-slate-300">
                    <input
                      type="radio"
                      value={opt.value}
                      {...register(fieldPath, { required: field.required ? `${field.label} is required` : false })}
                      className="accent-indigo-600"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            ) : field.type === 'checkbox' ? (
              <div className="flex items-center gap-2 py-2">
                <input
                  type="checkbox"
                  id={field.id}
                  {...register(fieldPath, { required: field.required ? `${field.label} must be checked` : false })}
                  className="w-4 h-4 rounded border-slate-600 bg-slate-700 text-indigo-600 accent-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor={field.id} className="text-xs text-slate-300 cursor-pointer">
                  Confirm / Accept
                </label>
              </div>
            ) : field.type === 'textarea' ? (
              <textarea
                {...register(fieldPath, { required: field.required ? `${field.label} is required` : false })}
                placeholder={field.placeholder || `Enter ${field.label}`}
                rows={3}
                className="input-field w-full min-h-[80px]"
              />
            ) : (
              <input
                type={field.type}
                {...register(fieldPath, {
                  required: field.required ? `${field.label} is required` : false,
                  valueAsNumber: field.type === 'number',
                })}
                placeholder={field.placeholder || `Enter ${field.label}`}
                className="input-field w-full"
              />
            )}

            {field.validationHint && !fieldError && (
              <p className="text-[10px] mt-1 text-slate-400 italic">{field.validationHint}</p>
            )}

            {fieldError && (
              <p className="text-xs mt-1 text-red-400">{fieldError.message as string}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
