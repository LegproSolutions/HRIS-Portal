import { Request, Response } from 'express';
import { prisma } from '../config/prisma';

export const globalSearch = async (req: Request, res: Response) => {
  try {
    const { q } = req.query;
    if (!q || typeof q !== 'string' || q.trim() === '') {
      return res.json({ employees: [], clients: [], tickets: [] });
    }

    const query = q.trim();

    // 1. Search Employees
    const employees = await prisma.employee.findMany({
      where: {
        OR: [
          { firstName: { contains: query, mode: 'insensitive' } },
          { lastName: { contains: query, mode: 'insensitive' } },
          { employeeId: { contains: query, mode: 'insensitive' } },
        ]
      },
      take: 5,
      select: {
        id: true,
        employeeId: true,
        firstName: true,
        lastName: true,
        department: { select: { name: true } },
        designation: { select: { title: true } }
      }
    });

    // 2. Search Clients
    const clients = await prisma.client.findMany({
      where: {
        OR: [
          { clientName: { contains: query, mode: 'insensitive' } },
          { clientId: { contains: query, mode: 'insensitive' } },
        ]
      },
      take: 5,
      select: {
        id: true,
        clientId: true,
        clientName: true,
        status: true
      }
    });

    // 3. Search Tickets
    const tickets = await prisma.ticket.findMany({
      where: {
        OR: [
          { subject: { contains: query, mode: 'insensitive' } },
          { ticketNumber: { contains: query, mode: 'insensitive' } },
        ]
      },
      take: 5,
      select: {
        id: true,
        ticketNumber: true,
        subject: true,
        status: true,
        priority: true
      }
    });

    res.json({ employees, clients, tickets });
  } catch (error: any) {
    console.error('Global search error:', error);
    res.status(500).json({ message: 'Internal server error during search' });
  }
};
