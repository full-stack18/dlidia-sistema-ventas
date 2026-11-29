import { z } from 'zod';

const platoSchema = z.object({
    nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(120),
    descripcion: z.string().trim().max(500).optional().default(''),
    precio: z.coerce.number().finite().positive('El precio debe ser mayor que cero'),
    categoria: z.string().trim().min(1, 'La categoría es obligatoria').max(60),
    imagen_url: z.string().trim().max(500).optional(),
    precio_promocional: z
        .union([
            z.number().finite().positive('El precio promocional debe ser mayor que cero'),
            z.null()
        ])
        .optional()
        .default(null),
    promocion_activa: z.boolean().optional().default(false),
    fecha_inicio_promocion: z
        .union([
            z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha de inicio no es válida'),
            z.null()
        ])
        .optional()
        .default(null),

    fecha_fin_promocion: z
        .union([
            z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha de fin no es válida'),
            z.null()
        ])
        .optional()
        .default(null)
}).superRefine((plato, contexto) => {
    if (
        plato.precio_promocional !== null &&
        plato.precio_promocional >= plato.precio
    ) {
        contexto.addIssue({
            code: 'custom',
            path: ['precio_promocional'],
            message: 'El precio promocional debe ser menor que el precio regular.'
        });
    }

    if (plato.promocion_activa && plato.precio_promocional === null) {
        contexto.addIssue({
            code: 'custom',
            path: ['precio_promocional'],
            message: 'Ingresa un precio promocional para activar la promoción.'
        });
    }
    if (
        plato.fecha_inicio_promocion &&
        plato.fecha_fin_promocion &&
        plato.fecha_fin_promocion < plato.fecha_inicio_promocion
    ) {
        contexto.addIssue({
            code: 'custom',
            path: ['fecha_fin_promocion'],
            message: 'La fecha de fin debe ser igual o posterior a la fecha de inicio.'
        });
    }
});

export const crearPlatoSchema = platoSchema;
export const actualizarPlatoSchema = platoSchema;