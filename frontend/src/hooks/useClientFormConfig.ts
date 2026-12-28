import { useState, useEffect, useCallback } from 'react';
import { clientFormConfigService } from '../services/clientFormConfigService';
import { ClientFormConfig, FormFieldConfig, GeneratedForm } from '../types/formConfig';

// A simple custom hook simulation for React Query
export function useGetFormConfig(clientId: string | undefined) {
  const [data, setData] = useState<ClientFormConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchConfig = useCallback(async () => {
    if (!clientId) {
      setData(null);
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    try {
      const config = await clientFormConfigService.getFormConfig(clientId);
      setData(config);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch config'));
    } finally {
      setIsLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  return { data, isLoading, error, refetch: fetchConfig };
}

export function useUpdateFormConfig() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const mutateAsync = async ({ clientId, fields, sections, version, versions }: { clientId: string; fields: FormFieldConfig[]; sections?: any[]; version?: number; versions?: any[] }) => {
    setIsLoading(true);
    try {
      const result = await clientFormConfigService.updateFormConfig(clientId, fields, sections, version, versions);
      setError(null);
      return result;
    } catch (err) {
      const e = err instanceof Error ? err : new Error('Failed to update config');
      setError(e);
      throw e;
    } finally {
      setIsLoading(false);
    }
  };

  return { mutateAsync, isLoading, error };
}

export function useGetGeneratedForm(clientId: string | undefined) {
  const [data, setData] = useState<GeneratedForm | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!clientId) {
      setData(null);
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    setIsLoading(true);

    clientFormConfigService.getGeneratedForm(clientId)
      .then(res => {
        if (isMounted) {
          setData(res);
          setError(null);
        }
      })
      .catch(err => {
        if (isMounted) setError(err instanceof Error ? err : new Error('Error'));
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => { isMounted = false; };
  }, [clientId]);

  return { data, isLoading, error };
}
