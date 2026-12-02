const { z } = require('zod');

const proveedorEnum = z.enum(['GROQ', 'ELEVENLABS', 'NVIDIA']);

const crearCuentaSchema = z
  .object({
    etiqueta: z.string().trim().min(2, 'La etiqueta debe tener al menos 2 caracteres').max(80),
    correo: z.string().trim().email('Correo electrónico inválido').optional().or(z.literal('')),
    proveedor: proveedorEnum.default('GROQ'),
    apiKey: z.string().trim().min(10, 'La API Key parece demasiado corta').max(300),
    prioridad: z.coerce.number().int().min(1).max(1000).default(100),
    activa: z.boolean().default(true),
    presupuestoTokensMensual: z.coerce.number().int().positive().nullable().optional(),
    presupuestoAudioSegundosMensual: z.coerce.number().int().positive().nullable().optional(),
    verificarAlCrear: z.boolean().default(true),
  })
  .strict();

const actualizarCuentaSchema = z
  .object({
    etiqueta: z.string().trim().min(2).max(80).optional(),
    correo: z.string().trim().email('Correo electrónico inválido').nullable().optional().or(z.literal('')),
    apiKey: z.string().trim().min(10).max(300).optional(),
    prioridad: z.coerce.number().int().min(1).max(1000).optional(),
    activa: z.boolean().optional(),
    estado: z.enum(['ACTIVA', 'ENFRIAMIENTO', 'AGOTADA', 'INVALIDA']).optional(),
    presupuestoTokensMensual: z.coerce.number().int().positive().nullable().optional(),
    presupuestoAudioSegundosMensual: z.coerce.number().int().positive().nullable().optional(),
  })
  .strict();

const idParamSchema = z.object({
  id: z.string().uuid('Identificador de cuenta inválido'),
});

module.exports = {
  crearCuentaSchema,
  actualizarCuentaSchema,
  idParamSchema,
};
