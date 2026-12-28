import { Request, Response } from 'express';
import { ClientService } from '../services/client.service';
import path from 'path';
import fs from 'fs';

export class ClientController {

  getWorkflows = async (req: Request, res: Response) => {
    try {
      let organizationId = (req as any).user?.organizationId;
      const { clientId } = req.params;
      
      // If mock user has no organizationId, fetch it from the client record
      if (!organizationId) {
        const prisma = require('../config/prisma').prisma;
        const client = await prisma.client.findUnique({ where: { id: clientId } });
        if (client) organizationId = client.organizationId;
      }

      if (!organizationId) {
        return res.status(401).json({ message: 'Unauthorized: No organizationId found' });
      }
      
      const workflows = await this.clientService.getWorkflows(organizationId, clientId);
      res.status(200).json(workflows);
    } catch (error: any) {
      if (error.message === 'Client not found') {
        return res.status(404).json({ message: error.message });
      }
      res.status(500).json({ message: 'Error retrieving workflows', error });
    }
  };

  private clientService = new ClientService();

  uploadAgreement = async (req: Request, res: Response) => {
    try {
      if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
      res.status(200).json({ filename: req.file.filename });
    } catch (error) {
      res.status(500).json({ message: 'Error uploading agreement', error });
    }
  };

  getAgreement = async (req: Request, res: Response) => {
    try {
      const filename = req.params.filename;
      const filePath = path.join(__dirname, '../../uploads', filename);
      if (!fs.existsSync(filePath)) return res.status(404).json({ message: 'Agreement not found' });
      
      if (req.query.download === 'true') {
        res.download(filePath);
      } else {
        res.sendFile(filePath);
      }
    } catch (error) {
      res.status(500).json({ message: 'Error retrieving agreement', error });
    }
  };

  list = async (req: Request, res: Response) => {
    try {
      const { status, search } = req.query;
      const clients = await this.clientService.listClients({
        status: status as string,
        search: search as string,
      });
      res.json(clients);
    } catch (error) {
      res.status(500).json({ message: 'Error listing clients', error });
    }
  };

  get = async (req: Request, res: Response) => {
    try {
      const client = await this.clientService.getClient(req.params.id);
      if (!client) return res.status(404).json({ message: 'Client not found' });
      res.json(client);
    } catch (error) {
      res.status(500).json({ message: 'Error retrieving client', error });
    }
  };

  create = async (req: Request, res: Response) => {
    try {
      const client = await this.clientService.createClient(req.body);
      
      // Audit log
      try {
        const { PrismaClient } = require('@prisma/client');
        const p = new PrismaClient();
        await p.auditLog.create({
          data: {
            organizationId: client.organizationId,
            userId: req.user?.id,
            action: 'CLIENT_CREATED',
            entityId: client.id,
            entityType: 'CLIENT',
            details: { clientCode: client.clientCode, ip: req.ip }
          }
        });
      } catch (e) {
        console.error('Audit log failed', e);
      }

      res.status(201).json(client);
    } catch (error) {
      res.status(500).json({ message: 'Error creating client', error });
    }
  };

  update = async (req: Request, res: Response) => {
    try {
      const client = await this.clientService.updateClient(req.params.id, req.body);
      res.json(client);
    } catch (error) {
      res.status(500).json({ message: 'Error updating client', error });
    }
  };

  delete = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const userEmail = req.user?.email || 'admin@legpro.com';
      
      // 1. Generate Backup
      const backup = await this.clientService.backupClientData(id);
      
      // 2. Perform Cascade Deletion
      const result = await this.clientService.deleteClientCascade(id, userEmail);
      
      res.json({
        message: 'Client and all associated employee records, documents, attendance, payroll data, onboarding data, and related information have been permanently deleted.',
        backupFileName: backup.fileName,
        backupData: backup.buffer.toString('base64'),
        deletedEmployeesCount: result.deletedEmployeesCount
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message || 'Error deleting client', error });
    }
  };

  getFormConfig = async (req: Request, res: Response) => {
    try {
      const { clientId } = req.params;
      const config = await this.clientService.getFormConfig(clientId);
      res.json(config);
    } catch (error) {
      res.status(500).json({ message: 'Error retrieving form config', error });
    }
  };

  updateFormConfig = async (req: Request, res: Response) => {
    try {
      const { clientId } = req.params;
      const { fields, sections, version, versions } = req.body;
      const config = await this.clientService.upsertFormConfig(clientId, fields, sections, version, versions);
      res.json(config);
    } catch (error) {
      console.error('Error in updateFormConfig controller:', error);
      res.status(500).json({ message: 'Error updating form config', error });
    }
  };

  getGeneratedForm = async (req: Request, res: Response) => {
    try {
      const { clientId } = req.params;
      const form = await this.clientService.getGeneratedForm(clientId);
      res.json(form);
    } catch (error) {
      res.status(500).json({ message: 'Error generating form', error });
    }
  };

  listPortalUsers = async (req: Request, res: Response) => {
    try {
      const { clientId } = req.params;
      const users = await this.clientService.listPortalUsers(clientId);
      res.json(users);
    } catch (error) {
      res.status(500).json({ message: 'Error listing portal users', error });
    }
  };

  createPortalUser = async (req: Request, res: Response) => {
    try {
      const { clientId } = req.params;
      const user = await this.clientService.createPortalUser(clientId, req.body);
      res.status(201).json(user);
    } catch (error) {
      res.status(500).json({ message: 'Error creating portal user', error });
    }
  };

  updatePortalUser = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const user = await this.clientService.updatePortalUser(id, req.body);
      res.json(user);
    } catch (error) {
      res.status(500).json({ message: 'Error updating portal user', error });
    }
  };

  deletePortalUser = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      await this.clientService.deletePortalUser(id);
      res.json({ message: 'Portal user deleted successfully' });
    } catch (error) {
      res.status(500).json({ message: 'Error deleting portal user', error });
    }
  };

  listDocuments = async (req: Request, res: Response) => {
    try {
      const { clientId } = req.params;
      const documents = await this.clientService.listDocuments(clientId);
      res.json(documents);
    } catch (error) {
      res.status(500).json({ message: 'Error listing client documents', error });
    }
  };

  uploadDocument = async (req: Request, res: Response) => {
    try {
      const { clientId } = req.params;
      const file = req.file;
      if (!file) {
        return res.status(400).json({ message: 'No file uploaded' });
      }

      const bodyData = {
        name: req.body.name,
        category: req.body.category,
        description: req.body.description,
        documentDate: req.body.documentDate,
        expiryDate: req.body.expiryDate,
        fileUrl: file.filename,
        fileSize: file.size,
        mimeType: file.mimetype,
        uploadedById: req.user?.id
      };

      const doc = await this.clientService.createDocument(clientId, bodyData);
      res.status(201).json(doc);
    } catch (error) {
      console.error('Error uploading client document:', error); res.status(500).json({ message: 'Error uploading client document', error: String(error) });
    }
  };

  updateDocument = async (req: Request, res: Response) => {
    try {
      const { documentId } = req.params;
      const doc = await this.clientService.updateDocument(documentId, req.body);
      res.json(doc);
    } catch (error) {
      res.status(500).json({ message: 'Error updating client document', error });
    }
  };

  deleteDocument = async (req: Request, res: Response) => {
    try {
      const { documentId } = req.params;
      await this.clientService.deleteDocument(documentId);
      res.json({ message: 'Client document deleted successfully' });
    } catch (error) {
      res.status(500).json({ message: 'Error deleting client document', error });
    }
  };

}
