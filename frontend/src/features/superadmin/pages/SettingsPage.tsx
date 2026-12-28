import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Settings, ShieldCheck, Save, Clock, HelpCircle } from 'lucide-react';
import { api } from '@/services/api';
import { useUIStore } from '@/stores/uiStore';

export default function SettingsPage() {
  const { addToast } = useUIStore();
  const [retentionYears, setRetentionYears] = useState(7);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadSettings() {
      try {
        setLoading(true);
        const res = await api.get('/super-admin/settings/retention');
        setRetentionYears(res.data.data?.retentionPeriodYears || 7);
      } catch (err: any) {
        console.error(err);
        addToast({ title: 'Failed to load retention settings from backend', variant: 'error' });
      } finally {
        setLoading(false);
      }
    }
    loadSettings();
  }, []);

  const handleSave = async () => {
    try {
      setSaving(true);
      await api.put('/super-admin/settings/retention', { years: retentionYears });
      addToast({ title: 'Data retention settings updated successfully', variant: 'success' });
    } catch (err: any) {
      addToast({ title: err.response?.data?.message || 'Failed to save retention settings', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title text-slate-200">System Retention Settings</h1>
        <p className="page-subtitle text-slate-400">Configure global data governance, backup rules, and security retention periods</p>
      </div>

      {loading ? (
        <div className="py-24 text-center text-slate-400 text-xs flex justify-center items-center gap-2">
          <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600" />
          Loading retention policy values...
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-6 space-y-6"
        >
          {/* Card Title */}
          <div className="flex items-center gap-2 pb-4 border-b border-slate-850">
            <ShieldCheck className="text-indigo-400" size={18} />
            <h2 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Employee Data Retention Policy</h2>
          </div>

          <div className="space-y-4">
            <p className="text-xs text-slate-400 leading-relaxed">
              Define the minimum number of years that employee profiles, audit registries, document uploads, and payroll transactions are retained after an employee has exited (resigned/terminated). Exiting this period unlocks permanent lifecycle deletion operations in the database registry.
            </p>

            <div className="bg-slate-950 p-4 border border-slate-850 rounded-xl flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Clock className="text-indigo-400" size={16} />
                <div>
                  <span className="block text-xs font-bold text-slate-200">Data Retention Period</span>
                  <span className="block text-[10px] text-slate-500 mt-0.5">Applies to resigned, terminated, and archived personnel records</span>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <select
                  value={retentionYears}
                  onChange={(e) => setRetentionYears(Number(e.target.value))}
                  className="bg-slate-900 border border-slate-800 rounded-xl text-xs px-3 py-2 text-slate-300 font-bold outline-none focus:border-indigo-500"
                >
                  {[0, 1, 2, 3, 5, 7, 10, 15].map(years => (
                    <option key={years} value={years}>
                      {years === 0 ? 'Immediate (0 Years)' : `${years} Years`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="p-4 bg-indigo-950/10 border border-indigo-900/30 rounded-xl flex gap-2.5">
              <HelpCircle className="text-indigo-400 shrink-0 mt-0.5" size={15} />
              <div className="text-[11px] text-slate-400 space-y-1">
                <span className="block font-bold text-indigo-300">Retention Period Details:</span>
                <span>• Setting to **0 Years** allows immediate permanent deletion of exited/archived personnel.</span>
                <span>• The global default is **7 Years** to satisfy legal audit trail compliances.</span>
                <span>• Data deletion cannot be executed unless the backup step is successfully download-validated.</span>
              </div>
            </div>
          </div>

          {/* Footer Save */}
          <div className="flex justify-end pt-4 border-t border-slate-850">
            <button
              onClick={handleSave}
              disabled={saving}
              className="bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50 font-bold py-2 px-5 rounded-xl text-xs flex items-center gap-1.5 transition duration-200"
            >
              {saving ? (
                <span className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white" />
              ) : (
                <Save size={14} />
              )}
              Save Settings
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
