import { Router, Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { successResponse } from '../utils/response';

const router = Router();

router.get('/states', async (req: Request, res: Response) => {
  try {
    const states = await prisma.state.findMany({
      orderBy: { name: 'asc' },
    });
    return successResponse(res, states, 'States retrieved successfully');
  } catch (error) {
    console.error('Error fetching states:', error);
    return res.status(500).json({ error: 'Failed to fetch states' });
  }
});

router.get('/states/:stateId/districts', async (req: Request, res: Response) => {
  try {
    const { stateId } = req.params;
    const districts = await prisma.district.findMany({
      where: { stateId },
      orderBy: { name: 'asc' },
    });
    return successResponse(res, districts, 'Districts retrieved successfully');
  } catch (error) {
    console.error('Error fetching districts:', error);
    return res.status(500).json({ error: 'Failed to fetch districts' });
  }
});

router.get('/districts/:districtId/cities', async (req: Request, res: Response) => {
  try {
    const { districtId } = req.params;
    const cities = await prisma.city.findMany({
      where: { districtId },
      orderBy: { name: 'asc' },
    });
    return successResponse(res, cities, 'Cities retrieved successfully');
  } catch (error) {
    console.error('Error fetching cities:', error);
    return res.status(500).json({ error: 'Failed to fetch cities' });
  }
});

export default router;
