import z from "zod";

// User schema
export const UserSchema = z.object({
  id: z.number(),
  mocha_user_id: z.string(),
  email: z.string(),
  name: z.string().nullable(),
  role: z.enum(['admin', 'almoxarife']),
  created_at: z.string(),
  updated_at: z.string(),
});

export type User = z.infer<typeof UserSchema>;

// Collaborator schema
export const CollaboratorSchema = z.object({
  id: z.number(),
  name: z.string().min(1, "Nome é obrigatório"),
  cpf: z.string().min(11, "CPF inválido"),
  company: z.enum(['Transareia', 'Mecbrun']),
  function: z.string().min(1, "Função é obrigatória"),
  sector: z.string().nullable(),
  registration: z.string().nullable(),
  admission_date: z.string().nullable(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  shirt_size: z.string().nullable(),
  pants_size: z.string().nullable(),
  shoe_size: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Collaborator = z.infer<typeof CollaboratorSchema>;

export const CollaboratorInputSchema = CollaboratorSchema.omit({ 
  id: true, 
  created_at: true, 
  updated_at: true 
});

export type CollaboratorInput = z.infer<typeof CollaboratorInputSchema>;

// EPI schema
export const EPISchema = z.object({
  id: z.number(),
  name: z.string().min(1, "Nome é obrigatório"),
  ca_number: z.string().nullable(),
  expiration_date: z.string().nullable(),
  quantity: z.number().int().min(0),
  category: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type EPI = z.infer<typeof EPISchema>;

export const EPIInputSchema = EPISchema.omit({
  id: true,
  created_at: true,
  updated_at: true,
});

export type EPIInput = z.infer<typeof EPIInputSchema>;

// Delivery schema
export const DeliverySchema = z.object({
  id: z.number(),
  collaborator_id: z.number(),
  delivery_date: z.string(),
  signature_type: z.enum(['local', 'remote']),
  signature_status: z.enum(['signed', 'pending', 'expired']),
  signature_data: z.string().nullable(),
  signature_link: z.string().nullable(),
  link_expiration: z.string().nullable(),
  pdf_url: z.string().nullable(),
  hash: z.string().nullable(),
  created_by: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Delivery = z.infer<typeof DeliverySchema>;

// Delivery item schema
export const DeliveryItemSchema = z.object({
  id: z.number(),
  delivery_id: z.number(),
  epi_id: z.number(),
  quantity: z.number().int().min(1),
  created_at: z.string(),
  updated_at: z.string(),
});

export type DeliveryItem = z.infer<typeof DeliveryItemSchema>;

// Delivery input schema
export const DeliveryInputSchema = z.object({
  collaborator_id: z.number(),
  signature_type: z.enum(['local', 'remote']),
  items: z.array(z.object({
    epi_id: z.number(),
    quantity: z.number().int().min(1),
  })).min(1),
  signature_data: z.string().nullable(),
});

export type DeliveryInput = z.infer<typeof DeliveryInputSchema>;
