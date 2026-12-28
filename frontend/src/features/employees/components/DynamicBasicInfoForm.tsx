import React from 'react';
import { useFormContext } from 'react-hook-form';
import { GeneratedFormField } from '@/types/formConfig';

interface DynamicBasicInfoFormProps {
  schema: GeneratedFormField[];
}

function getValidationRules(name: string, required: boolean) {
  const rules: any = {
    required: required ? 'This field is required' : false,
  };

  // Name patterns (allows letters and spaces)
  if (['firstName', 'lastName', 'middleName', 'fullName', 'fatherName', 'emergencyName', 'bankAccountHolderName'].includes(name)) {
    rules.pattern = {
      value: /^[A-Za-z\s]+$/,
      message: 'Should contain only letters or spaces',
    };
  }

  // 10-digit mobile phone
  if (['mobile', 'emergencyMobile', 'phone'].includes(name)) {
    rules.pattern = {
      value: /^[6-9]\d{9}$/,
      message: 'Must be a valid 10-digit phone number starting with 6-9',
    };
  }

  // Email format (only accepts @gmail.com)
  if (name === 'email') {
    rules.pattern = {
      value: /^[a-zA-Z0-9._%+-]+@gmail\.com$/i,
      message: 'Only Gmail addresses are accepted (e.g. user@gmail.com)',
    };
  }

  // Aadhaar: exactly 12 digits
  if (name === 'aadhaarNumber') {
    rules.pattern = {
      value: /^\d{12}$/,
      message: 'Aadhaar must be exactly 12 digits',
    };
  }

  // PAN card pattern (5 letters, 4 numbers, 1 letter)
  if (name === 'panNumber') {
    rules.pattern = {
      value: /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i,
      message: 'Invalid PAN card format (e.g. ABCDE1234F)',
    };
  }

  // IFSC code pattern
  if (name === 'bankIfscCode') {
    rules.pattern = {
      value: /^[A-Z]{4}0[A-Z0-9]{6}$/i,
      message: 'Invalid IFSC Code (e.g. SBIN0001234)',
    };
  }

  // Bank account: digits only, 9 to 18 digits long
  if (name === 'bankAccountNumber') {
    rules.pattern = {
      value: /^\d{9,18}$/,
      message: 'Must be between 9 and 18 digits',
    };
  }

  // Passing year validation
  if (name === 'educationPassingYear') {
    rules.pattern = {
      value: /^\d{4}$/,
      message: 'Must be a valid 4-digit year',
    };
    rules.min = {
      value: 1980,
      message: 'Year must be 1980 or later',
    };
    const nextYear = new Date().getFullYear() + 1;
    rules.max = {
      value: nextYear,
      message: `Year cannot be later than ${nextYear}`,
    };
  }

  // Percentage/CGPA validation
  if (name === 'educationPercentage') {
    rules.pattern = {
      value: /^\d+(\.\d+)?%?$/,
      message: 'Must be a valid percentage/CGPA (e.g. 85% or 9.5)',
    };
  }

  return rules;
}

export function DynamicBasicInfoForm({ schema }: DynamicBasicInfoFormProps) {
  const { register, formState: { errors } } = useFormContext();

  if (!schema || schema.length === 0) {
    return (
      <div className="p-8 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
        No fields configured. Please ask your administrator to configure the onboarding form for this client.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {schema.map((field) => {
        if (field.name === 'name' && field.format === 'first_middle_last') {
          return (
            <React.Fragment key="name_fml">
              <div className="col-span-1 md:col-span-2 grid grid-cols-3 gap-4">
                {['firstName', 'middleName', 'lastName'].map((n, i) => (
                  <div key={n}>
                    <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                      {n.replace(/([A-Z])/g, ' $1').trim()} {field.required && i !== 1 && <span className="text-red-500">*</span>}
                    </label>
                    <input
                      type="text"
                      {...register(n, getValidationRules(n, field.required && i !== 1))}
                      className="input-field w-full"
                    />
                    {errors[n] && <span className="text-xs mt-1 text-red-400 block">{(errors as any)[n]?.message}</span>}
                  </div>
                ))}
              </div>
            </React.Fragment>
          );
        }

        if (field.name === 'name' && field.format === 'first_last') {
          return (
            <React.Fragment key="name_fl">
              <div className="col-span-1 md:col-span-2 grid grid-cols-2 gap-4">
                {['firstName', 'lastName'].map((n) => (
                  <div key={n}>
                    <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                      {n.replace(/([A-Z])/g, ' $1').trim()} {field.required && <span className="text-red-500">*</span>}
                    </label>
                    <input
                      type="text"
                      {...register(n, getValidationRules(n, field.required))}
                      className="input-field w-full"
                    />
                    {errors[n] && <span className="text-xs mt-1 text-red-400 block">{(errors as any)[n]?.message}</span>}
                  </div>
                ))}
              </div>
            </React.Fragment>
          );
        }

        if (field.name === 'name' && field.format === 'full_name') {
          return (
            <div key="name_full" className="col-span-1">
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Full Name {field.required && <span className="text-red-500">*</span>}
              </label>
              <input
                type="text"
                {...register('fullName', getValidationRules('fullName', field.required))}
                className="input-field w-full"
              />
              {errors.fullName && <span className="text-xs mt-1 text-red-400 block">{(errors as any).fullName?.message}</span>}
            </div>
          );
        }

        if (field.name === 'bankDetails') {
          return (
            <div key="bankDetails" className="col-span-1 md:col-span-2 p-4 rounded-xl mt-2" style={{ border: '1px solid var(--border-color)', background: 'var(--bg-secondary)' }}>
              <h4 className="text-sm font-bold mb-3" style={{ color: 'var(--text-primary)' }}>Bank Details</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {['bankAccountNumber', 'bankIfsc', 'bankName'].map((n, i) => (
                  <div key={n} className={i === 2 ? 'md:col-span-2' : ''}>
                    <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                      {n === 'bankName' ? 'Bank Name' : n === 'bankIfsc' ? 'IFSC Code' : n.replace(/bank/g, '').replace(/([A-Z])/g, ' $1').trim()} {field.required && <span className="text-red-500">*</span>}
                    </label>
                    <input
                      type="text"
                      {...register(n, getValidationRules(n, field.required))}
                      className="input-field w-full"
                    />
                    {errors[n] && <span className="text-xs mt-1 text-red-400 block">{(errors as any)[n]?.message}</span>}
                  </div>
                ))}
                <div className="col-span-1 md:col-span-2 mt-2">
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                    Bank Document (Passbook / Cancelled Cheque) {field.required && <span className="text-red-500">*</span>}
                  </label>
                  <input
                    type="file"
                    {...register('bankDocument', getValidationRules('bankDocument', field.required))}
                    className="input-field w-full"
                  />
                  {errors['bankDocument'] && <span className="text-xs mt-1 text-red-400 block">{(errors as any)['bankDocument']?.message}</span>}
                </div>
              </div>
            </div>
          );
        }

        const isFile = ['resume', 'photo', 'aadhaarDoc', 'panDoc', 'bankDoc', 'educationDoc', 'signature'].includes(field.name) || field.type === 'file';
        const isGender = field.name === 'gender';
        const isMaritalStatus = field.name === 'maritalStatus';
        const isBloodGroup = field.name === 'bloodGroup';

        return (
          <div key={field.name} className={field.name === 'address' || field.name === 'emergencyContact' ? 'col-span-1 md:col-span-2' : ''}>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              {field.label} {field.required && <span className="text-red-500">*</span>}
            </label>
            {isFile ? (
              <input
                type="file"
                {...register(field.name, getValidationRules(field.name, field.required))}
                className="input-field w-full"
              />
            ) : isGender ? (
              <select {...register(field.name, getValidationRules(field.name, field.required))} className="input-field w-full">
                <option value="">Select Gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            ) : isMaritalStatus ? (
              <select {...register(field.name, getValidationRules(field.name, field.required))} className="input-field w-full">
                <option value="">Select Status</option>
                <option value="single">Single</option>
                <option value="married">Married</option>
                <option value="divorced">Divorced</option>
                <option value="widowed">Widowed</option>
              </select>
            ) : isBloodGroup ? (
              <select {...register(field.name, getValidationRules(field.name, field.required))} className="input-field w-full">
                <option value="">Select Blood Group</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            ) : (
              <input
                type={field.type || 'text'}
                {...register(field.name, getValidationRules(field.name, field.required))}
                className="input-field w-full"
              />
            )}
            {errors[field.name] && <span className="text-xs mt-1 text-red-400 block">{(errors as any)[field.name]?.message}</span>}
          </div>
        );
      })}
    </div>
  );
}
