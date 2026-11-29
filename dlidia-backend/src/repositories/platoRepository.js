import pool from '../config/db.js';

export const obtenerPlatosActivos = async () => {
    const query = `
        SELECT
            p.*,
            (
                p.promocion_activa = TRUE
                AND p.precio_promocional IS NOT NULL
                AND p.precio_promocional < p.precio
                AND (
                    p.fecha_inicio_promocion IS NULL
                    OR p.fecha_inicio_promocion <=
                        (CURRENT_TIMESTAMP AT TIME ZONE 'America/Lima')::date
                )
                AND (
                    p.fecha_fin_promocion IS NULL
                    OR p.fecha_fin_promocion >=
                        (CURRENT_TIMESTAMP AT TIME ZONE 'America/Lima')::date
                )
            ) AS promocion_vigente
        FROM platos p
        WHERE p.disponible = TRUE
        ORDER BY p.categoria, p.nombre;
    `;

    const result = await pool.query(query);
    return result.rows;
};

export const crearPlato = async (
    nombre,
    descripcion,
    precio,
    categoria,
    imagen_url,
    precio_promocional = null,
    promocion_activa = false,
    fecha_inicio_promocion = null,
    fecha_fin_promocion = null
) => {
    const query = `
        INSERT INTO platos (
            nombre,
            descripcion,
            precio,
            categoria,
            imagen_url,
            precio_promocional,
            promocion_activa,
            fecha_inicio_promocion,
            fecha_fin_promocion,
            disponible
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true)
        RETURNING *;
    `;

    const img = imagen_url || '/platos/default.jpg';
    const result = await pool.query(query, [
        nombre,
        descripcion,
        precio,
        categoria,
        img,
        precio_promocional ?? null,
        promocion_activa,
        fecha_inicio_promocion,
        fecha_fin_promocion
    ]);

    return result.rows[0];
};

export const actualizarPlato = async (
    id,
    nombre,
    descripcion,
    precio,
    categoria,
    imagen_url,
    precio_promocional = null,
    promocion_activa = false,
    fecha_inicio_promocion = null,
    fecha_fin_promocion = null
) => {
    const query = `
        UPDATE platos
        SET
            nombre = $1,
            descripcion = $2,
            precio = $3,
            categoria = $4,
            imagen_url = $5,
            precio_promocional = $6,
            promocion_activa = $7,
            fecha_inicio_promocion = $8,
            fecha_fin_promocion = $9
        WHERE id = $10
        RETURNING *;
    `;

    const result = await pool.query(query, [
        nombre,
        descripcion,
        precio,
        categoria,
        imagen_url,
        precio_promocional ?? null,
        promocion_activa,
        fecha_fin_promocion,
        fecha_inicio_promocion,
        id
    ]);

    return result.rows[0];
};

export const eliminarPlato = async (id) => {
    // Se oculta el plato para conservar su historial en los pedidos.
    const query = 'UPDATE platos SET disponible = false WHERE id = $1 RETURNING *;';
    const result = await pool.query(query, [id]);
    return result.rows[0];
};