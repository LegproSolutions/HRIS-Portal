import type { IClientAdapter } from './types';
import type { Client, CreateClientPayload, UpdateClientPayload } from '../../types/client';
import { api } from '../api';

export class MockClientAdapter implements IClientAdapter {
  async list(params?: { status?: string; search?: string }): Promise<Client[]> {
    const res = await api.get('/clients', { params });
    // In our backend successResponse, the data is returned in res.data.data or res.data directly depending on format.
    // Wait, successResponse formats as: { success: true, message: '...', data: [...] }
    // So axios response body is res.data, and the payload is res.data.data.
    return res.data; // Wait! Let's check how the controller returns the clients:
    // In ClientController.list: res.json(clients); (This does NOT use successResponse! It returns the array directly!)
    // Yes! ClientController.list does: res.json(clients). So it returns the array directly.
    // Let's verify ClientController:
    // list = async (req: Request, res: Response) => { ... res.json(clients); }
    // get = async (req: Request, res: Response) => { ... res.json(client); }
    // create = async (req: Request, res: Response) => { ... res.json(client); }
    // update = async (req: Request, res: Response) => { ... res.json(client); }
    // delete = async (req: Request, res: Response) => { ... res.json({ message: '...' }); }
    // So the client controller returns data directly!
    // Therefore, res.data is the client array/object.
  }

  async get(id: string): Promise<Client> {
    const res = await api.get(`/clients/${id}`);
    return res.data;
  }

  async create(payload: CreateClientPayload): Promise<Client> {
    const res = await api.post('/clients', payload);
    return res.data;
  }

  async update(id: string, payload: UpdateClientPayload): Promise<Client> {
    const res = await api.put(`/clients/${id}`, payload);
    return res.data;
  }

  async uploadAgreement(file: File): Promise<{ filename: string }> {
    const formData = new FormData();
    formData.append('agreement', file);
    const res = await api.post('/clients/upload-agreement', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return res.data;
  }

  async delete(id: string): Promise<any> {
    const res = await api.delete(`/clients/${id}`);
    return res.data;
  }
}
