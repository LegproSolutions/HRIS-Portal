import { Request } from 'express';

export interface QueryOptions {
  skip?: number;
  take?: number;
  orderBy?: any;
  where?: any;
}

export const parseQueryParams = (req: Request, searchFields: string[] = []) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const skip = (page - 1) * limit;
  const take = limit;

  const sortBy = (req.query.sortBy as string) || 'createdAt';
  const sortOrder = (req.query.sortOrder as string) || 'desc';
  const orderBy = { [sortBy]: sortOrder };

  const where: any = {};

  // Search filter
  const search = req.query.search as string;
  if (search && searchFields.length > 0) {
    where.OR = searchFields.map((field) => ({
      [field]: {
        contains: search,
        mode: 'insensitive',
      },
    }));
  }

  // Exact match filters (e.g. status, role, departmentId)
  Object.keys(req.query).forEach((key) => {
    if (['page', 'limit', 'sortBy', 'sortOrder', 'search'].includes(key)) return;
    
    const val = req.query[key];
    if (val !== undefined && val !== '') {
      const rangeMatch = key.match(/^([a-zA-Z0-9_]+)\[(gte|lte|gt|lt)\]$/);
      if (rangeMatch) {
        const fieldName = rangeMatch[1];
        const operator = rangeMatch[2];
        if (!where[fieldName]) where[fieldName] = {};
        
        const dateVal = Date.parse(val as string);
        if (!isNaN(dateVal) && isNaN(Number(val))) {
          where[fieldName][operator] = new Date(val as string);
        } else {
          where[fieldName][operator] = val;
        }
      } else {
        if (val === 'true') where[key] = true;
        else if (val === 'false') where[key] = false;
        else {
          const isDate = Date.parse(val as string);
          if (!isNaN(isDate) && isNaN(Number(val)) && (key.toLowerCase().includes('date') || key.toLowerCase().includes('at'))) {
            where[key] = new Date(val as string);
          } else {
            where[key] = val;
          }
        }
      }
    }
  });

  return {
    skip,
    take,
    orderBy,
    where,
  };
};
