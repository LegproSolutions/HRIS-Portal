import React, { useState } from 'react';
import { Settings2, Save, X, ChevronDown, ChevronUp, Bell, Shield, Briefcase, FileText, Globe, Clock, Target } from 'lucide-react';
import { clientService } from '@/services/clientService';
import { toast } from 'sonner';

interface ClientSettingsTabProps {
  client: any;
  onUpdate?: (updatedClient: any) => void;
}

// Initial defaults to prevent undefined errors
const defaultSettings = {
  // General
  general: {
    clientStatus: 'Active',
    defaultLanguage: 'English',
    timeZone: 'Asia/Kolkata',
    dateFormat: 'DD-MM-YYYY',
    currency: 'INR',
    financialYear: 'April - March',
    workWeek: 'Monday - Saturday',
    weeklyOff: 'Sunday'
  },
  // Employee
  employee: {
    selfService: true,
    profileAccess: true,
    documentAccess: true,
    onboarding: true,
    invitation: true,
    login: true,
    profileChangeRequests: true,
    photoChange: true,
    mobileChange: true,
    bankChange: true,
    addressChange: true
  },
  // Attendance
  attendance: {
    method: 'Biometric + Excel Import',
    enabled: true,
    approvalRequired: true,
    regularization: true,
    overtime: true,
    gracePeriod: '15 Minutes',
    lateMarkRule: 'Enabled',
    halfDayRule: 'Enabled',
    holidayHandling: 'Paid',
    weeklyOffHandling: 'Paid'
  },
  // Leave
  leave: {
    management: true,
    approval: true,
    approvalLevel: 'Supervisor → HR',
    halfDayLeave: true,
    longLeave: true,
    carryForward: true,
    encashment: true,
    cancellation: true
  },
  // Payroll
  payroll: {
    enabled: true,
    cycle: 'Monthly',
    structure: 'Standard',
    pf: true,
    esic: true,
    professionalTax: true,
    tds: true,
    gratuity: true,
    overtimeIntegration: true,
    attendanceIntegration: true,
    approval: true,
    cutOffDate: '25th'
  },
  // Notifications
  notifications: {
    email: true,
    employee: true,
    hr: true,
    supervisor: true,
    approval: true,
    requestStatus: true,
    documentVerification: true,
    offerLetter: true,
    joiningLetter: true
  },
  // Security
  security: {
    passwordPolicy: 'Strict',
    sessionTimeout: '30 Mins',
    maxLoginAttempts: '5',
    otpVerification: true,
    mobileChangeOtp: true,
    sensitiveDataAccess: 'Restricted',
    documentDownload: 'Restricted',
    roleBasedAccess: true,
    auditLogging: true
  }
};

export const ClientSettingsTab: React.FC<ClientSettingsTabProps> = ({ client, onUpdate }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Load existing settings or fall back to a cloned default object (only for structure)
  // Wait, requirement says: "If a setting is not configured, show: Not Configured"
  // BUT the form needs defaults. If editing, we can initialize empty strings for missing.
  
  const [formData, setFormData] = useState<any>(client.settings || {});

  const handleChange = (section: string, field: string, value: any) => {
    setFormData((prev: any) => ({
      ...prev,
      [section]: {
        ...(prev[section] || {}),
        [field]: value
      }
    }));
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const updatedClient = await clientService.update(client.id, { settings: formData } as any);
      if (onUpdate && updatedClient) onUpdate(updatedClient);
      setIsEditing(false);
      toast.success('Settings updated successfully.');
    } catch (error) {
      console.error('Failed to update settings', error);
      toast.error('Unable to save settings. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const cancelEdit = () => {
    setFormData(client.settings || {});
    setIsEditing(false);
  };

  // Helper for toggle
  const Toggle = ({ checked, onChange, disabled }: { checked: boolean, onChange: (val: boolean) => void, disabled: boolean }) => (
    <div 
      className={`w-10 h-5 flex items-center rounded-full p-1 cursor-pointer transition-colors ${checked ? 'bg-indigo-600' : 'bg-gray-300'} ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
      onClick={() => !disabled && onChange(!checked)}
    >
      <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-300 ${checked ? 'translate-x-4' : 'translate-x-0'}`} />
    </div>
  );

  const SectionCard = ({ title, icon: Icon, children }: any) => (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">
      <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 flex items-center gap-2">
        <Icon size={18} className="text-indigo-600 dark:text-indigo-400" />
        <h3 className="font-bold text-gray-800 dark:text-gray-100">{title}</h3>
      </div>
      <div className="p-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {children}
        </div>
      </div>
    </div>
  );

  const Field = ({ label, section, field, type = 'text', options = [] }: any) => {
    const val = formData[section]?.[field];
    
    if (!isEditing) {
      let displayVal = 'Not Configured';
      if (val !== undefined && val !== null && val !== '') {
        if (type === 'toggle') displayVal = val ? 'Enabled' : 'Disabled';
        else displayVal = String(val);
      }
      return (
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">{label}</label>
          <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
            {displayVal}
          </div>
        </div>
      );
    }

    return (
      <div>
        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">{label}</label>
        {type === 'toggle' ? (
          <div className="mt-1">
            <Toggle 
              checked={!!val} 
              onChange={(v) => handleChange(section, field, v)} 
              disabled={false}
            />
          </div>
        ) : type === 'select' ? (
          <select 
            value={val || ''} 
            onChange={(e) => handleChange(section, field, e.target.value)}
            className="w-full px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-gray-800 dark:border-gray-600"
          >
            <option value="">Not Configured</option>
            {options.map((opt: string) => <option key={opt} value={opt}>{opt}</option>)}
          </select>
        ) : (
          <input 
            type="text" 
            value={val || ''} 
            onChange={(e) => handleChange(section, field, e.target.value)}
            className="w-full px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-gray-800 dark:border-gray-600"
            placeholder="Not Configured"
          />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Configuration Settings</h2>
          <p className="text-sm text-gray-500">Manage client-specific HRMS configuration and rules.</p>
        </div>
        {!isEditing ? (
          <button 
            onClick={() => setIsEditing(true)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-colors"
          >
            <Settings2 size={16} /> Edit Settings
          </button>
        ) : (
          <div className="flex gap-2">
            <button 
              onClick={cancelEdit}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-50 transition-colors"
            >
              <X size={16} /> Cancel
            </button>
            <button 
              onClick={handleSave}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 transition-colors disabled:opacity-70"
            >
              <Save size={16} /> {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        )}
      </div>

      <div className="space-y-6">
        <SectionCard title="General Settings" icon={Globe}>
          <Field section="general" field="clientStatus" label="Client Status" type="select" options={['Active', 'Inactive', 'Hold']} />
          <Field section="general" field="defaultLanguage" label="Default Language" type="select" options={['English', 'Hindi', 'Spanish', 'French']} />
          <Field section="general" field="timeZone" label="Time Zone" type="select" options={['Asia/Kolkata', 'UTC', 'US/Eastern']} />
          <Field section="general" field="dateFormat" label="Date Format" type="select" options={['DD-MM-YYYY', 'MM-DD-YYYY', 'YYYY-MM-DD']} />
          <Field section="general" field="currency" label="Currency" type="select" options={['INR', 'USD', 'EUR', 'GBP']} />
          <Field section="general" field="financialYear" label="Financial Year" type="select" options={['April - March', 'January - December']} />
          <Field section="general" field="workWeek" label="Default Work Week" type="select" options={['Monday - Friday', 'Monday - Saturday']} />
          <Field section="general" field="weeklyOff" label="Default Weekly Off" type="select" options={['Sunday', 'Saturday & Sunday']} />
        </SectionCard>

        <SectionCard title="Employee & Portal Settings" icon={Briefcase}>
          <Field section="employee" field="selfService" label="Employee Self-Service" type="toggle" />
          <Field section="employee" field="profileAccess" label="Employee Profile Access" type="toggle" />
          <Field section="employee" field="documentAccess" label="Employee Document Access" type="toggle" />
          <Field section="employee" field="onboarding" label="Employee Onboarding" type="toggle" />
          <Field section="employee" field="invitation" label="Employee Invitation" type="toggle" />
          <Field section="employee" field="login" label="Employee Login" type="toggle" />
          <Field section="employee" field="profileChangeRequests" label="Profile Change Requests" type="toggle" />
          <Field section="employee" field="photoChange" label="Profile Photo Change" type="toggle" />
          <Field section="employee" field="mobileChange" label="Mobile Number Change Request" type="toggle" />
          <Field section="employee" field="bankChange" label="Bank Account Change Request" type="toggle" />
          <Field section="employee" field="addressChange" label="Address Change Request" type="toggle" />
        </SectionCard>

        <SectionCard title="Attendance Settings" icon={Clock}>
          <Field section="attendance" field="method" label="Attendance Method" type="select" options={['Biometric', 'Face Recognition', 'HRMS', 'Excel Import', 'API Integration', 'Manual', 'Biometric + Excel Import']} />
          <Field section="attendance" field="enabled" label="Attendance Enabled" type="toggle" />
          <Field section="attendance" field="approvalRequired" label="Attendance Approval Required" type="toggle" />
          <Field section="attendance" field="regularization" label="Attendance Regularization" type="toggle" />
          <Field section="attendance" field="overtime" label="Overtime" type="toggle" />
          <Field section="attendance" field="gracePeriod" label="Grace Period" type="select" options={['None', '5 Minutes', '10 Minutes', '15 Minutes', '30 Minutes']} />
          <Field section="attendance" field="lateMarkRule" label="Late Mark Rule" type="select" options={['Enabled', 'Disabled']} />
          <Field section="attendance" field="halfDayRule" label="Half Day Rule" type="select" options={['Enabled', 'Disabled']} />
        </SectionCard>

        <SectionCard title="Leave Settings" icon={FileText}>
          <Field section="leave" field="management" label="Leave Management" type="toggle" />
          <Field section="leave" field="approval" label="Leave Approval" type="toggle" />
          <Field section="leave" field="approvalLevel" label="Approval Level" type="select" options={['Supervisor', 'HR', 'Supervisor → HR', 'Supervisor → Manager → HR']} />
          <Field section="leave" field="halfDayLeave" label="Half Day Leave" type="toggle" />
          <Field section="leave" field="longLeave" label="Long Leave" type="toggle" />
          <Field section="leave" field="carryForward" label="Carry Forward" type="toggle" />
          <Field section="leave" field="encashment" label="Leave Encashment" type="toggle" />
          <Field section="leave" field="cancellation" label="Leave Cancellation" type="toggle" />
        </SectionCard>

        <SectionCard title="Payroll Settings" icon={Target}>
          <Field section="payroll" field="enabled" label="Payroll Enabled" type="toggle" />
          <Field section="payroll" field="cycle" label="Payroll Cycle" type="select" options={['Monthly', 'Bi-Weekly', 'Weekly']} />
          <Field section="payroll" field="structure" label="Salary Structure" type="select" options={['Standard', 'Custom']} />
          <Field section="payroll" field="pf" label="PF" type="toggle" />
          <Field section="payroll" field="esic" label="ESIC" type="toggle" />
          <Field section="payroll" field="professionalTax" label="Professional Tax" type="toggle" />
          <Field section="payroll" field="tds" label="TDS" type="toggle" />
          <Field section="payroll" field="gratuity" label="Gratuity" type="toggle" />
          <Field section="payroll" field="overtimeIntegration" label="Overtime Integration" type="toggle" />
          <Field section="payroll" field="attendanceIntegration" label="Attendance Integration" type="toggle" />
          <Field section="payroll" field="cutOffDate" label="Payroll Cut-off Date" type="select" options={['20th', '25th', '28th', '30th', '31st', 'End of Month']} />
        </SectionCard>

        <SectionCard title="Notifications & Communication" icon={Bell}>
          <Field section="notifications" field="email" label="Email Notifications" type="toggle" />
          <Field section="notifications" field="employee" label="Employee Notifications" type="toggle" />
          <Field section="notifications" field="hr" label="HR Notifications" type="toggle" />
          <Field section="notifications" field="supervisor" label="Supervisor Notifications" type="toggle" />
          <Field section="notifications" field="approval" label="Approval Notifications" type="toggle" />
          <Field section="notifications" field="requestStatus" label="Request Status Notifications" type="toggle" />
          <Field section="notifications" field="documentVerification" label="Document Verification Notifications" type="toggle" />
          <Field section="notifications" field="offerLetter" label="Offer Letter Notifications" type="toggle" />
          <Field section="notifications" field="joiningLetter" label="Joining Letter Notifications" type="toggle" />
        </SectionCard>

        <SectionCard title="Security & Access Settings" icon={Shield}>
          <Field section="security" field="passwordPolicy" label="Password Policy" type="select" options={['Standard', 'Strict', 'Custom']} />
          <Field section="security" field="sessionTimeout" label="Session Timeout" type="select" options={['15 Mins', '30 Mins', '1 Hour', '4 Hours']} />
          <Field section="security" field="maxLoginAttempts" label="Maximum Login Attempts" type="select" options={['3', '5', '10']} />
          <Field section="security" field="otpVerification" label="OTP Verification" type="toggle" />
          <Field section="security" field="mobileChangeOtp" label="Mobile Number Change OTP" type="toggle" />
          <Field section="security" field="sensitiveDataAccess" label="Sensitive Data Access" type="select" options={['Open', 'Restricted', 'Admin Only']} />
          <Field section="security" field="documentDownload" label="Document Download Permission" type="select" options={['Open', 'Restricted', 'Admin Only']} />
          <Field section="security" field="roleBasedAccess" label="Role-Based Access" type="toggle" />
          <Field section="security" field="auditLogging" label="Audit Logging" type="toggle" />
        </SectionCard>

      </div>
    </div>
  );
};
