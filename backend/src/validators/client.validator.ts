import { z } from 'zod';

export const formFieldSchema = z.object({
  key: z.string(),
  enabled: z.boolean(),
  required: z.boolean().nullable().optional(),
  format: z.string().nullable().optional(),
  label: z.string().nullable().optional(),
  type: z.string().nullable().optional(),
  sectionId: z.string().nullable().optional(),
  selectOptions: z.array(z.string()).nullable().optional(),
  options: z.array(z.string()).nullable().optional(),
}).passthrough();

export const saveFormConfigSchema = z.object({
  body: z.object({
    fields: z.array(formFieldSchema),
    sections: z.array(z.any()).optional(),
    version: z.number().optional(),
    versions: z.array(z.any()).optional(),
  }),
});

