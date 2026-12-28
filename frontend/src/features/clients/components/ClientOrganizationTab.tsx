import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Building2, MapPin, Contact2, Edit, Save, Plus, X, Globe, Fingerprint, Network, Info
} from 'lucide-react';
import { useClientStore } from '@/stores/clientStore';
import type { Client } from '@/types/client';
import { clientService } from '@/services/clientService';

interface ClientOrganizationTabProps {
  client: Client;
  onUpdate?: (updatedClient: Client) => void;
}

export const ClientOrganizationTab: React.FC<ClientOrganizationTabProps> = ({ client, onUpdate }) => {
  const { updateClientInStore } = useClientStore();
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<Partial<Client>>({});

  const handleEditClick = () => {
    setFormData({
      legalCompanyName: client.legalCompanyName || '',
      companyType: client.companyType || '',
      industry: client.industry || '',
      website: client.website || '',
      cin: client.cin || '',
      pan: client.pan || '',
      tan: client.tan || '',
      gstNumber: client.gstNumber || '',
      addressLine1: client.addressLine1 || '',
      addressLine2: client.addressLine2 || '',
      city: client.city || '',
      state: client.state || '',
      country: client.country || 'India',
      pincode: client.pincode || '',
      contactPerson: client.contactPerson || '',
      primaryContactDesignation: client.primaryContactDesignation || '',
      email: client.email || '',
      contactNumber: client.contactNumber || '',
      alternateMobile: client.alternateMobile || '',
      units: client.units || []
    });
    setIsEditing(true);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Call the API service
      const updatedClient = await clientService.update(client.id, formData as any);
      // Update local state
      updateClientInStore(client.id, updatedClient || formData);
      if (onUpdate && updatedClient) onUpdate(updatedClient);
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to update organization details', error);
      alert('Failed to update organization details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Unit management in edit modal
  const [newUnit, setNewUnit] = useState('');
  const addUnit = () => {
    if (newUnit.trim() && !formData.units?.includes(newUnit.trim())) {
      setFormData({ ...formData, units: [...(formData.units || []), newUnit.trim()] });
      setNewUnit('');
    }
  };
  const removeUnit = (u: string) => {
    setFormData({ ...formData, units: formData.units?.filter(unit => unit !== u) });
  };

  const CardHeader = ({ icon: Icon, title }: { icon: any, title: string }) => (
    <div className="flex items-center gap-2 mb-4 pb-3 border-b" style={{ borderColor: 'var(--border-color)' }}>
      <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(79,70,229,0.1)' }}>
        <Icon size={15} style={{ color: '#4F46E5' }} />
      </div>
      <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{title}</h2>
    </div>
  );

  const FieldDisplay = ({ label, value }: { label: string, value?: string | null }) => (
    <div className="mb-3">
      <div className="text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>{label}</div>
      <div className="text-sm font-medium" style={{ color: value ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
        {value || 'Not provided'}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button 
          onClick={handleEditClick}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors bg-white hover:bg-gray-50 text-gray-700 border shadow-sm"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <Edit size={16} /> Edit Organization Details
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Legal & Company Profile */}
        <div className="rounded-2xl p-6" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
          <CardHeader icon={Building2} title="Legal & Company Profile" />
          <div className="grid grid-cols-2 gap-4">
            <FieldDisplay label="Legal Entity Name" value={client.legalCompanyName || client.clientName} />
            <FieldDisplay label="Company Type" value={client.companyType} />
            <FieldDisplay label="Industry" value={client.industry} />
            <FieldDisplay label="Website" value={client.website} />
            <FieldDisplay label="CIN" value={client.cin} />
            <FieldDisplay label="PAN" value={client.pan} />
            <FieldDisplay label="TAN" value={client.tan} />
            <FieldDisplay label="GST Number" value={client.gstNumber} />
          </div>
        </div>

        {/* Registered Address */}
        <div className="rounded-2xl p-6" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
          <CardHeader icon={MapPin} title="Registered Headquarters" />
          <div className="space-y-4">
            <FieldDisplay label="Address Line 1" value={client.addressLine1} />
            <FieldDisplay label="Address Line 2" value={client.addressLine2} />
            <div className="grid grid-cols-2 gap-4">
              <FieldDisplay label="City" value={client.city} />
              <FieldDisplay label="State" value={client.state} />
              <FieldDisplay label="Country" value={client.country} />
              <FieldDisplay label="Pincode" value={client.pincode} />
            </div>
          </div>
        </div>

        {/* Key Contacts */}
        <div className="rounded-2xl p-6" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
          <CardHeader icon={Contact2} title="Key Contacts & SPOC" />
          <div className="grid grid-cols-2 gap-4">
            <FieldDisplay label="Primary Contact Name" value={client.contactPerson} />
            <FieldDisplay label="Designation" value={client.primaryContactDesignation} />
            <FieldDisplay label="Email Address" value={client.email} />
            <FieldDisplay label="Primary Phone" value={client.contactNumber} />
            <FieldDisplay label="Alternate Phone" value={client.alternateMobile} />
          </div>
        </div>

        {/* Operating Units */}
        <div className="rounded-2xl p-6" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
          <CardHeader icon={Network} title="Operating Units & Branches" />
          {client.units && client.units.length > 0 ? (
            <div className="flex flex-wrap gap-2 mt-4">
              {client.units.map((unit, idx) => (
                <div key={idx} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                  {unit}
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <Network size={30} className="text-gray-300 mb-2" />
              <p className="text-xs text-gray-500">No operational units or branches recorded.</p>
            </div>
          )}
        </div>
      </div>

      {/* Edit Modal */}
      <AnimatePresence>
        {isEditing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-4xl rounded-2xl bg-white shadow-2xl my-8 relative flex flex-col max-h-[90vh] overflow-hidden"
            >
              <div className="flex justify-between items-center px-6 py-4 border-b bg-white shrink-0">
                <h3 className="text-lg font-bold flex items-center gap-2 text-gray-800">
                  <Building2 size={20} className="text-indigo-600" /> Edit Organization Profile
                </h3>
                <button onClick={() => setIsEditing(false)} className="text-gray-400 hover:text-gray-600">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSave} className="flex flex-col flex-1 overflow-hidden">
                <div className="p-6 overflow-y-auto space-y-8 flex-1">
                  
                  {/* Legal Details Section */}
                  <section>
                    <h4 className="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2 pb-2 border-b">
                      <Fingerprint size={16} /> Legal & Identity
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Legal Company Name</label>
                        <input type="text" name="legalCompanyName" value={formData.legalCompanyName || ''} onChange={handleChange} className="w-full px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-indigo-500" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Industry</label>
                        <input type="text" name="industry" value={formData.industry || ''} onChange={handleChange} className="w-full px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-indigo-500" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Company Type</label>
                        <select name="companyType" value={formData.companyType || ''} onChange={handleChange} className="w-full px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-indigo-500">
                          <option value="">Select Type</option>
                          <option value="Private Limited">Private Limited</option>
                          <option value="Public Limited">Public Limited</option>
                          <option value="LLP">LLP</option>
                          <option value="Partnership">Partnership</option>
                          <option value="Proprietorship">Proprietorship</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Website</label>
                        <input type="url" name="website" value={formData.website || ''} onChange={handleChange} className="w-full px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-indigo-500" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">CIN</label>
                        <input type="text" name="cin" value={formData.cin || ''} onChange={handleChange} className="w-full px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-indigo-500 uppercase" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">PAN</label>
                        <input type="text" name="pan" value={formData.pan || ''} onChange={handleChange} className="w-full px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-indigo-500 uppercase" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">TAN</label>
                        <input type="text" name="tan" value={formData.tan || ''} onChange={handleChange} className="w-full px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-indigo-500 uppercase" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">GST Number</label>
                        <input type="text" name="gstNumber" value={formData.gstNumber || ''} onChange={handleChange} className="w-full px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-indigo-500 uppercase" />
                      </div>
                    </div>
                  </section>

                  {/* Address Section */}
                  <section>
                    <h4 className="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2 pb-2 border-b">
                      <MapPin size={16} /> Registered Address
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="col-span-1 md:col-span-2">
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Address Line 1</label>
                        <input type="text" name="addressLine1" value={formData.addressLine1 || ''} onChange={handleChange} className="w-full px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-indigo-500" />
                      </div>
                      <div className="col-span-1 md:col-span-2">
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Address Line 2</label>
                        <input type="text" name="addressLine2" value={formData.addressLine2 || ''} onChange={handleChange} className="w-full px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-indigo-500" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">City</label>
                        <input type="text" name="city" value={formData.city || ''} onChange={handleChange} className="w-full px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-indigo-500" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">State</label>
                        <input type="text" name="state" value={formData.state || ''} onChange={handleChange} className="w-full px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-indigo-500" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Country</label>
                        <input type="text" name="country" value={formData.country || ''} onChange={handleChange} className="w-full px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-indigo-500" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Pincode</label>
                        <input type="text" name="pincode" value={formData.pincode || ''} onChange={handleChange} className="w-full px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-indigo-500" />
                      </div>
                    </div>
                  </section>

                  {/* Contacts Section */}
                  <section>
                    <h4 className="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2 pb-2 border-b">
                      <Contact2 size={16} /> Key Contacts
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Primary Contact Name</label>
                        <input type="text" name="contactPerson" value={formData.contactPerson || ''} onChange={handleChange} className="w-full px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-indigo-500" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Designation</label>
                        <input type="text" name="primaryContactDesignation" value={formData.primaryContactDesignation || ''} onChange={handleChange} className="w-full px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-indigo-500" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Email Address</label>
                        <input type="email" name="email" value={formData.email || ''} onChange={handleChange} className="w-full px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-indigo-500" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Primary Phone</label>
                        <input type="tel" name="contactNumber" value={formData.contactNumber || ''} onChange={handleChange} className="w-full px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-indigo-500" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Alternate Phone</label>
                        <input type="tel" name="alternateMobile" value={formData.alternateMobile || ''} onChange={handleChange} className="w-full px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-indigo-500" />
                      </div>
                    </div>
                  </section>

                  {/* Units Section */}
                  <section>
                    <h4 className="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2 pb-2 border-b">
                      <Network size={16} /> Branches / Units
                    </h4>
                    <div className="mb-4">
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          value={newUnit} 
                          onChange={e => setNewUnit(e.target.value)} 
                          onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addUnit())}
                          placeholder="Add a branch or unit name..." 
                          className="flex-1 px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-indigo-500" 
                        />
                        <button type="button" onClick={addUnit} className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-semibold transition-colors">
                          Add Unit
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {formData.units?.map((unit, idx) => (
                        <div key={idx} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium bg-indigo-50 text-indigo-700 border border-indigo-100">
                          {unit}
                          <button type="button" onClick={() => removeUnit(unit)} className="text-indigo-400 hover:text-indigo-600">
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                      {(!formData.units || formData.units.length === 0) && (
                        <span className="text-sm text-gray-500 italic">No units added yet.</span>
                      )}
                    </div>
                  </section>
                </div>

                <div className="bg-white px-6 py-4 border-t flex justify-end gap-3 shrink-0">
                  <button type="button" onClick={() => setIsEditing(false)} className="px-5 py-2.5 rounded-xl text-sm font-bold text-gray-700 border hover:bg-gray-50 transition-colors">
                    Cancel
                  </button>
                  <button type="submit" disabled={loading} className="px-5 py-2.5 rounded-xl text-sm font-bold text-white flex items-center gap-2 transition-colors hover:bg-indigo-700" style={{ background: '#4F46E5', opacity: loading ? 0.7 : 1 }}>
                    {loading ? 'Saving...' : <><Save size={16} /> Save Changes</>}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
