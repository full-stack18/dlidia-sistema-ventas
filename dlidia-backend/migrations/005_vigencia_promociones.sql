BEGIN;

ALTER TABLE platos
ADD COLUMN IF NOT EXISTS fecha_inicio_promocion DATE;

ALTER TABLE platos
ADD COLUMN IF NOT EXISTS fecha_fin_promocion DATE;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'platos_promocion_fechas_validas'
    ) THEN
        ALTER TABLE platos
        ADD CONSTRAINT platos_promocion_fechas_validas
        CHECK (
            fecha_inicio_promocion IS NULL
            OR fecha_fin_promocion IS NULL
            OR fecha_fin_promocion >= fecha_inicio_promocion
        );
    END IF;
END $$;

COMMIT;