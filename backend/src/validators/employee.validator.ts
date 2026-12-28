import { z } from 'zod';
import { EmployeeStatus, EmploymentType } from '@prisma/client';

export const createEmployeeSchema = z.object({
  body: z.object({
    employeeCode: z.string().optional().nullable(),
    firstName: z.string().min(1),
    lastName: z.string().optional().nullable(),
    email: z.string().email(),
    phone: z.string().optional().nullable(),
    departmentId: z.string().uuid().optional().nullable(),
    designationId: z.string().uuid().optional().nullable(),
    joinDate: z.string().transform((val) => new Date(val)),
    status: z.nativeEnum(EmployeeStatus).optional(),
    employmentType: z.nativeEnum(EmploymentType).optional(),
    scheme: z.string().optional().nullable(),
    workLocation: z.string().optional().nullable(),
    currentSalary: z.number().optional().nullable(),
    gender: z.string().optional().nullable(),
    dob: z.string().optional().nullable(),
    skills: z.array(z.string()).optional(),
    clientId: z.string().uuid().optional().nullable(),
    attendanceSource: z.enum(['INTERNAL', 'CLIENT_UPLOAD']).optional(),
    currentAddress: z.string().optional().nullable(),
    currentAddressLine1: z.string().optional().nullable(),
    currentAddressLine2: z.string().optional().nullable(),
    currentLandmark: z.string().optional().nullable(),
    permanentAddress: z.string().optional().nullable(),
    permanentAddressLine1: z.string().optional().nullable(),
    permanentAddressLine2: z.string().optional().nullable(),
    permanentLandmark: z.string().optional().nullable(),
    city: z.string().optional().nullable(),
    state: z.string().optional().nullable(),
    district: z.string().optional().nullable(),
    country: z.string().optional().nullable(),
    pincode: z.string().optional().nullable(),
    sameAsCurrent: z.union([z.boolean(), z.enum(['true', 'false'])]).optional(),
    permanentCity: z.string().optional().nullable(),
    permanentState: z.string().optional().nullable(),
    permanentDistrict: z.string().optional().nullable(),
    permanentCountry: z.string().optional().nullable(),
    permanentPincode: z.string().optional().nullable(),
    customFields: z.record(z.unknown()).optional(),
  }),
});

export const updateEmployeeSchema = z.object({
  body: createEmployeeSchema.shape.body.partial(),
});
