BEGIN;

ALTER TABLE platos
ADD COLUMN IF NOT EXISTS precio_promocional NUMERIC(10, 2);

ALTER TABLE platos
ADD COLUMN IF NOT EXISTS promocion_activa BOOLEAN NOT NULL DEFAULT FALSE;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'platos_promocion_precio_valido'
    ) THEN
        ALTER TABLE platos
        ADD CONSTRAINT platos_promocion_precio_valido
        CHECK (
            precio_promocional IS NULL
            OR (
                precio_promocional > 0
                AND precio_promocional < precio
            )
        );
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'platos_promocion_activa_requiere_precio'
    ) THEN
        ALTER TABLE platos
        ADD CONSTRAINT platos_promocion_activa_requiere_precio
        CHECK (
            NOT promocion_activa
            OR precio_promocional IS NOT NULL
        );
    END IF;
END $$;

COMMIT;