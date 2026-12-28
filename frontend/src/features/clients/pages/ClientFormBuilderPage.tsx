import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Sliders } from 'lucide-react';
import FormSchemaEditor from '@/features/form-builder/FormSchemaEditor';

export default function ClientFormBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  if (!id) {
    return (
      <div className="p-6 text-center text-red-400">
        Error: Client ID is missing.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="page-header flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(`/clients/${id}`)}
            className="p-2 rounded-xl hover:bg-black/10 transition-colors"
          >
            <ArrowLeft size={16} style={{ color: 'var(--text-secondary)' }} />
          </button>
          <div>
            <h1 className="page-title flex items-center gap-2">
              <Sliders size={20} className="text-indigo-500" />
              Dynamic Form Builder
            </h1>
            <p className="page-subtitle">Configure custom onboarding fields and documentation requirements</p>
          </div>
        </div>
      </div>

      <div className="glass-card p-6">
        <FormSchemaEditor
          clientId={id}
          onSaveSuccess={() => navigate(`/clients/${id}`)}
        />
      </div>
    </div>
  );
}
