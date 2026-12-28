import { z } from 'zod';

export const FormFieldConfigSchema = z.object({
  key: z.string(),
  enabled: z.boolean(),
  required: z.boolean().optional(),
  format: z.string().optional(),
  label: z.string().optional(),
  type: z.string().optional(),
});

export type FormFieldConfig = z.infer<typeof FormFieldConfigSchema>;

export const ClientFormConfigSchema = z.object({
  clientId: z.string(),
  configJson: z.object({
    fields: z.array(FormFieldConfigSchema).optional(),
    sections: z.array(z.any()).optional(),
  }),
});

export type ClientFormConfig = z.infer<typeof ClientFormConfigSchema>;

export interface GeneratedFormField {
  name: string;
  label: string;
  required: boolean;
  type: string;
  format?: string;
}

export interface GeneratedForm {
  clientId: string;
  schema: GeneratedFormField[];
}
