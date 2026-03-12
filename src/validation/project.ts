import { z } from 'zod';

export const projectStatusEnum = z.enum(['active','on_hold','archived']);
export const projectTypeEnum = z.enum(['CATI','F2F']);

export const createProjectSchema = z.object({
  name: z.string().min(2, 'Le nom est requis'),
  description: z.string().optional(),
  client: z.string().optional(),
  startDate: z.string().min(1, 'Date de début requise'),
  endDate: z.string().optional(),
  status: projectStatusEnum.default('active'),
  projectType: projectTypeEnum.default('CATI'),
  isPrivate: z.boolean().optional(),
  managerId: z.string().optional(),
  members: z.array(z.string()).optional(),
  agencies: z.array(z.string()).optional(),
  quotasInitial: z.record(z.number()).optional(),
  quotasMeta: z.array(z.object({
    label: z.string().min(1),
    target: z.number(),
    socialGroup: z.string().optional(),
    socialCategory: z.string().optional(),
  })).optional(),
});

export const columnTypeEnum = z.enum(['string','number','date','boolean']);

export const columnMappingItemSchema = z.object({
  source: z.string().min(1),
  target: z.string().optional(),
  type: columnTypeEnum,
  isKey: z.boolean().optional(),
  isQuotaVar: z.boolean().optional(),
  ignore: z.boolean().optional(),
});

export const columnMappingSchema = z.object({
  items: z.array(columnMappingItemSchema).min(1),
});

export type CreateProjectSchema = z.infer<typeof createProjectSchema>;
export type ColumnMappingSchema = z.infer<typeof columnMappingSchema>;
