import { useState } from 'react';
import { Shield, Bell, Settings, Lock, Smartphone, Monitor, Clock, HelpCircle, Save, CheckCircle2 } from 'lucide-react';
import { useUIStore } from '@/stores/uiStore';
import { motion } from 'framer-motion';

export default function AccountSettingsPage() {
  const [activeTab, setActiveTab] = useState<'security' | 'notifications' | 'preferences' | 'retention'>('retention');
  const { addToast } = useUIStore();
  const [retentionPeriod, setRetentionPeriod] = useState('1 Years');

  const handleSave = () => {
    addToast({ title: 'Settings Saved', description: 'Your account settings have been updated successfully.', variant: 'success' });
  };

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-8 animate-in fade-in duration-500">
      
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Account Settings</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Manage your security, notifications, and system preferences.</p>
      </div>

      <div className="flex flex-col md:flex-row gap-8">
        
        {/* SIDEBAR TABS */}
        <div className="w-full md:w-64 shrink-0 space-y-1">
          {[
            { id: 'security', label: 'Security & Login', icon: Lock },
            { id: 'notifications', label: 'Notifications', icon: Bell },
            { id: 'preferences', label: 'Preferences', icon: Settings },
            { id: 'retention', label: 'System Retention', icon: Shield },
          ].map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                  isActive 
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400' 
                    : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <tab.icon size={18} className={isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB CONTENT */}
        <div className="flex-1 min-w-0">
          
          {/* SECURITY TAB (Placeholder for structure) */}
          {activeTab === 'security' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Security & Authentication</h2>
              <div className="glass-card p-6 border border-slate-200 dark:border-slate-800">
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Password</h3>
                    <p className="text-xs text-slate-500 mt-1">Last changed 3 months ago</p>
                  </div>
                  <button className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 transition-colors">Change Password</button>
                </div>
                <hr className="my-5 border-slate-200 dark:border-slate-700/50" />
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Two-Factor Authentication (2FA)</h3>
                    <p className="text-xs text-slate-500 mt-1">Protect your account with an extra layer of security.</p>
                  </div>
                  <button className="px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors">Enable 2FA</button>
                </div>
              </div>
            </motion.div>
          )}

          {/* RETENTION TAB (The requested design) */}
          {activeTab === 'retention' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              
              <div>
                <h2 className="text-2xl font-black text-slate-200" style={{ textShadow: '0px 1px 2px rgba(0,0,0,0.05)' }}>System Retention Settings</h2>
                <p className="text-sm font-medium mt-1 text-slate-500">Configure global data governance, backup rules, and security retention periods</p>
              </div>

              <div className="bg-white rounded-[20px] shadow-sm border border-slate-200 p-6 md:p-8">
                
                {/* Header */}
                <div className="flex items-center gap-2 mb-4">
                  <Shield size={18} className="text-indigo-400" />
                  <h3 className="text-sm font-bold tracking-wide text-slate-300 uppercase">Employee Data Retention Policy</h3>
                </div>
                
                <hr className="mb-6 border-slate-700" />

                <p className="text-[13px] leading-relaxed text-slate-500 font-medium mb-8">
                  Define the minimum number of years that employee profiles, audit registries, document uploads, and payroll transactions are retained after an employee has exited (resigned/terminated). Exiting this period unlocks permanent lifecycle deletion operations in the database registry.
                </p>

                {/* Dark Row */}
                <div className="bg-[#0f111a] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 border border-slate-800">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center bg-indigo-900/30 shrink-0">
                      <Clock size={18} className="text-indigo-400" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">Data Retention Period</h4>
                      <p className="text-xs text-indigo-200/60 font-medium mt-0.5">Applies to resigned, terminated, and archived personnel records</p>
                    </div>
                  </div>
                  <div className="shrink-0">
                    <select 
                      className="bg-[#1a1d29] text-white border border-slate-700 text-sm font-bold rounded-xl px-4 py-2.5 outline-none focus:border-indigo-500 min-w-[140px] appearance-none"
                      value={retentionPeriod}
                      onChange={(e) => setRetentionPeriod(e.target.value)}
                      style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/200.0/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23ffffff' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center' }}
                    >
                      <option value="0 Years">0 Years</option>
                      <option value="1 Years">1 Years</option>
                      <option value="3 Years">3 Years</option>
                      <option value="5 Years">5 Years</option>
                      <option value="7 Years">7 Years</option>
                    </select>
                  </div>
                </div>

                {/* Info Box */}
                <div className="bg-[#f1f1f5] rounded-2xl p-5 border border-[#e2e2ec] mb-8">
                  <div className="flex items-center gap-2 mb-3">
                    <HelpCircle size={16} className="text-indigo-400" />
                    <h4 className="text-xs font-bold text-indigo-400">Retention Period Details:</h4>
                  </div>
                  <ul className="space-y-2 pl-6 list-disc text-xs font-medium text-slate-500 leading-relaxed">
                    <li>Setting to <strong>0 Years</strong> allows immediate permanent deletion of exited/archived personnel.</li>
                    <li>The global default is <strong>7 Years</strong> to satisfy legal audit trail compliances.</li>
                    <li>Data deletion cannot be executed unless the backup step is successfully download-validated.</li>
                  </ul>
                </div>

                <hr className="mb-6 border-slate-700" />

                <div className="flex justify-end">
                  <button 
                    onClick={handleSave}
                    className="flex items-center gap-2 px-6 py-2.5 bg-[#4F46E5] hover:bg-indigo-600 text-white text-sm font-bold rounded-full transition-colors shadow-sm"
                  >
                    <Save size={16} /> Save Settings
                  </button>
                </div>

              </div>
            </motion.div>
          )}

          {/* OTHER TABS (Placeholders) */}
          {activeTab === 'notifications' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Notification Preferences</h2>
              <div className="glass-card p-6 border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
                Email and push notification settings will appear here.
              </div>
            </motion.div>
          )}

          {activeTab === 'preferences' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>System Preferences</h2>
              <div className="glass-card p-6 border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
                Language, Timezone, and theme options will appear here.
              </div>
            </motion.div>
          )}

        </div>
      </div>
    </div>
  );
}
