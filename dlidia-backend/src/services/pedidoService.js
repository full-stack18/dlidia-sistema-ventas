import * as pedidoRepository from '../repositories/pedidoRepository.js';
import { normalizarItemsPedido } from '../utils/pedidoRules.js';
import {
    ESTADOS_PEDIDO,
    validarCambioEstado
} from '../utils/pedidoStateMachine.js';

const esFechaValida = (fecha) => {
    if (typeof fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
        return false;
    }

    const fechaNormalizada = new Date(`${fecha}T00:00:00.000Z`)
        .toISOString()
        .slice(0, 10);

    return fechaNormalizada === fecha;
};

const validarRangoFechas = (desde, hasta) => {
    if (!esFechaValida(desde) || !esFechaValida(hasta)) {
        const error = new Error(
            'Desde y hasta deben tener el formato AAAA-MM-DD y ser fechas válidas'
        );
        error.status = 400;
        throw error;
    }

    if (desde > hasta) {
        const error = new Error(
            'La fecha inicial no puede ser posterior a la fecha final'
        );
        error.status = 400;
        throw error;
    }
};



//OBSERVER
const emitirEstadoPedido = (io, pedido) => {
    // Avisar al personal de Cocina y Administración.
    io.to('role:Cocina')
        .to('role:Administradora')
        .emit('estado_actualizado', pedido);

    // Avisar solo al motorizado asignado.
    if (pedido.motorizado_id) {
        io.to(`user:${pedido.motorizado_id}`)
            .emit('estado_actualizado', pedido);
    }

    // Enviar al cliente únicamente los datos necesarios para su seguimiento.
    io.to(`pedido:${pedido.id}`).emit('estado_publico_actualizado', {
        id: pedido.id,
        estado: pedido.estado,
        tipo_entrega: pedido.tipo_entrega
    });
};

export const procesarNuevoPedido = async (datosPedido, io) => {
    const { tipoEntrega, nombreCliente, telefonoCliente, direccionEntrega } = datosPedido;
    const tiposEntregaPermitidos = ['Mesa', 'Para Llevar', 'Delivery'];

    if (!tiposEntregaPermitidos.includes(tipoEntrega)) {
        const error = new Error('El tipo de entrega no es válido');
        error.status = 400;
        throw error;
    }

    if (typeof nombreCliente !== 'string' || !nombreCliente.trim() || nombreCliente.trim().length > 100) {
        const error = new Error('El nombre del cliente es obligatorio y debe tener hasta 100 caracteres');
        error.status = 400;
        throw error;
    }

    if (tipoEntrega === 'Delivery') {
        if (typeof telefonoCliente !== 'string' || !telefonoCliente.trim() || telefonoCliente.trim().length > 20) {
            const error = new Error('El teléfono es obligatorio para delivery');
            error.status = 400;
            throw error;
        }
        if (typeof direccionEntrega !== 'string' || !direccionEntrega.trim()) {
            const error = new Error('La dirección es obligatoria para delivery');
            error.status = 400;
            throw error;
        }
    }

    const itemsNormalizados = normalizarItemsPedido(datosPedido.items);


    const nuevoPedido = await pedidoRepository.guardarPedidoConDetalles({
        usuarioId: null,
        origen: 'Portal Web',
        tipoEntrega,
        nombreCliente: nombreCliente.trim(),
        telefonoCliente: telefonoCliente?.trim() || null,
        direccionEntrega: tipoEntrega === 'Delivery' ? direccionEntrega.trim() : null,
        items: itemsNormalizados,
        consentimientoDatos: datosPedido.consentimientoDatos === true
    });

    io.to('role:Cocina')
    .to('role:Administradora')
    .emit('nuevo_pedido', nuevoPedido);
    return nuevoPedido;
};

const fechaISOValida = (fecha) => {
    if (
        typeof fecha !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(fecha)
    ) {
        return false;
    }

    const [anio, mes, dia] = fecha.split('-').map(Number);
    const fechaUTC = new Date(Date.UTC(anio, mes - 1, dia));

    return (
        fechaUTC.getUTCFullYear() === anio &&
        fechaUTC.getUTCMonth() + 1 === mes &&
        fechaUTC.getUTCDate() === dia
    );
};

export const listarPedidos = async (
    usuarioRol,
    desde,
    hasta,
    pagina,
    limite,
    estado
) => {
    if (!['Cajero', 'Administradora', 'Cocina'].includes(usuarioRol)) {
        const error = new Error(
            'No tienes permisos para consultar todos los pedidos'
        );
        error.status = 403;
        throw error;
    }

    const tieneDesde = desde !== undefined && desde !== '';
    const tieneHasta = hasta !== undefined && hasta !== '';

    if (tieneDesde !== tieneHasta) {
        const error = new Error(
            'Debes enviar ambas fechas: desde y hasta'
        );
        error.status = 400;
        throw error;
    }

    if (tieneDesde) {
        if (!fechaISOValida(desde) || !fechaISOValida(hasta)) {
            const error = new Error(
                'Las fechas deben tener el formato AAAA-MM-DD'
            );
            error.status = 400;
            throw error;
        }

        if (desde > hasta) {
            const error = new Error(
                'La fecha inicial no puede ser posterior a la fecha final'
            );
            error.status = 400;
            throw error;
        }
    }

    const estadosPermitidos = [...Object.values(ESTADOS_PEDIDO), 'Activos'];

    if (estado && !estadosPermitidos.includes(estado)) {
        const error = new Error('El filtro de estado no es válido');
        error.status = 400;
        throw error;
    }

    // Conserva la respuesta actual para las pantallas existentes.
    const solicitaPaginacion =
        pagina !== undefined || limite !== undefined;

    if (!solicitaPaginacion) {
        return pedidoRepository.obtenerTodosLosPedidos(
            tieneDesde ? desde : undefined,
            tieneHasta ? hasta : undefined,
            estado
        );
    }

    const paginaNumero = pagina === undefined ? 1 : Number(pagina);
    const limiteNumero = limite === undefined ? 20 : Number(limite);

    if (!Number.isSafeInteger(paginaNumero) || paginaNumero < 1) {
        const error = new Error('La página debe ser un entero mayor que cero');
        error.status = 400;
        throw error;
    }

    if (
        !Number.isSafeInteger(limiteNumero) ||
        limiteNumero < 1 ||
        limiteNumero > 100
    ) {
        const error = new Error('El límite debe estar entre 1 y 100');
        error.status = 400;
        throw error;
    }

    return pedidoRepository.obtenerPedidosPaginados(
        tieneDesde ? desde : undefined,
        tieneHasta ? hasta : undefined,
        paginaNumero,
        limiteNumero,
        estado
    );
};

export const cambiarEstadoPedido = async (id, nuevoEstado, io, usuarioRol, usuarioId) => {
    const pedidoActual = await pedidoRepository.obtenerPedidoPorId(id);
    if (!pedidoActual) {
        const err = new Error('Pedido no encontrado');
        err.status = 404;
        throw err;
    }

    if (
        usuarioRol === 'Motorizado' &&
        (
            pedidoActual.tipo_entrega !== 'Delivery' ||
            Number(pedidoActual.motorizado_id) !== Number(usuarioId)
        )
    ) {
        const error = new Error(
            'Solo puedes actualizar pedidos Delivery asignados a tu usuario'
        );
        error.status = 403;
        throw error;
    }

    if (nuevoEstado === 'Cancelado') {
        if (usuarioRol !== 'Administradora') {
            const error = new Error('Solo la administradora puede anular pedidos');
            error.status = 403;
            throw error;
        }

        if (['Entregado', 'Cancelado'].includes(pedidoActual.estado)) {
            const error = new Error(
                'No se puede anular un pedido entregado o ya anulado'
            );
            error.status = 409;
            throw error;
        }

        const pagado = await pedidoRepository.tienePagoConfirmado(id);

        if (pagado) {
            const error = new Error(
                'No se puede anular un pedido que ya tiene un pago confirmado'
            );
            error.status = 409;
            throw error;
        }
    }

    // Regla de negocio: solo Motorizado (o Administradora, como override) cierra un delivery
    if (pedidoActual.tipo_entrega === 'Delivery' && nuevoEstado === 'Entregado') {
        if (!['Motorizado', 'Administradora'].includes(usuarioRol)) {
            const err = new Error('Solo el motorizado puede confirmar la entrega de un pedido a domicilio');
            err.status = 403;
            throw err;
        }
    }
    //STATE
    validarCambioEstado({
        estadoActual: pedidoActual.estado,
        nuevoEstado,
        tipoEntrega: pedidoActual.tipo_entrega
    });

    const pedidoActualizado = await pedidoRepository.actualizarEstado(
        id,
        nuevoEstado,
        usuarioId,
        pedidoActual.estado
    );
    emitirEstadoPedido(io, pedidoActualizado);
    return pedidoActualizado;
};

export const listarPedidosDelivery = async (usuarioId, usuarioRol) => {
    if (usuarioRol !== 'Motorizado') {
        const error = new Error('Solo un motorizado puede consultar sus pedidos asignados');
        error.status = 403;
        throw error;
    }

    return await pedidoRepository.obtenerPedidosDelivery(usuarioId);
};

export const obtenerCajaConfirmadaDeHoy = async (usuarioRol) => {
    if (!['Cajero', 'Administradora', 'Cocina'].includes(usuarioRol)) {
        const error = new Error(
            'No tienes permisos para consultar el resumen de caja'
        );
        error.status = 403;
        throw error;
    }

    return await pedidoRepository.obtenerCajaConfirmadaDeHoy();
};

export const obtenerVentasParaCaja = async (desde, hasta) => {
    validarRangoFechas(desde, hasta);
    return await pedidoRepository.obtenerVentasDelDia(desde, hasta);
};

export const obtenerAnulacionesParaCaja = async (desde, hasta, usuarioRol) => {
    if (!['Cajero', 'Administradora'].includes(usuarioRol)) {
        const error = new Error(
            'Solo Cajero o Administradora pueden consultar las anulaciones'
        );
        error.status = 403;
        throw error;
    }
    validarRangoFechas(desde, hasta);
    return await pedidoRepository.obtenerAnulacionesDelDia(desde, hasta);
};

export const listarPedidosPendientesDePago = async (usuarioRol) => {
    if (!['Cajero', 'Administradora'].includes(usuarioRol)) {
        const error = new Error(
            'Solo Cajero o Administradora pueden consultar pagos pendientes'
        );
        error.status = 403;
        throw error;
    }

    return await pedidoRepository.obtenerPedidosPendientesDePago();
};

export const obtenerEstadoPedido = async (id) => {
    return await pedidoRepository.obtenerEstadoPorId(id);
};

export const consultarHistorialEstadosPedido = async (
    pedidoId,
    usuarioRol
) => {
    if (!['Administradora', 'Cajero', 'Cocina'].includes(usuarioRol)) {
        const error = new Error(
            'No tienes permisos para consultar el historial del pedido'
        );
        error.status = 403;
        throw error;
    }

    const id = Number(pedidoId);

    if (!Number.isSafeInteger(id) || id <= 0) {
        const error = new Error('El identificador del pedido no es válido');
        error.status = 400;
        throw error;
    }

    const pedido = await pedidoRepository.obtenerPedidoPorId(id);

    if (!pedido) {
        const error = new Error('Pedido no encontrado');
        error.status = 404;
        throw error;
    }

    return pedidoRepository.obtenerHistorialEstadosPedido(id);
};

export const listarMotorizados = async (usuarioRol) => {
    if (usuarioRol !== 'Administradora') {
        const error = new Error('Solo la administradora puede consultar los motorizados');
        error.status = 403;
        throw error;
    }

    return await pedidoRepository.listarMotorizados();
};

export const asignarMotorizado = async ({
    pedidoId,
    motorizadoId,
    usuario,
    io
}) => {
    if (usuario.rol !== 'Administradora') {
        const error = new Error('Solo la administradora puede asignar motorizados');
        error.status = 403;
        throw error;
    }

    const idPedido = Number(pedidoId);
    const idMotorizado = Number(motorizadoId);

    if (
        !Number.isInteger(idPedido) ||
        idPedido <= 0 ||
        !Number.isInteger(idMotorizado) ||
        idMotorizado <= 0
    ) {
        const error = new Error('Los identificadores del pedido y motorizado no son válidos');
        error.status = 400;
        throw error;
    }

    const pedidoActual = await pedidoRepository.obtenerPedidoPorId(idPedido);

    if (!pedidoActual) {
        const error = new Error('Pedido no encontrado');
        error.status = 404;
        throw error;
    }

    validarCambioEstado({
        estadoActual: pedidoActual.estado,
        nuevoEstado: ESTADOS_PEDIDO.ASIGNADO,
        tipoEntrega: pedidoActual.tipo_entrega
    });

    const pedidoActualizado =
        await pedidoRepository.asignarMotorizadoAPedido({
            pedidoId: idPedido,
            motorizadoId: idMotorizado,
            usuarioAdminId: usuario.id
        });

    emitirEstadoPedido(io, pedidoActualizado);
    return pedidoActualizado;
};

export const cerrarCaja = async ({
    usuarioId,
    usuarioRol,
    montoContado,
    observacion
}) => {
    if (!['Cajero', 'Administradora'].includes(usuarioRol)) {
        const error = new Error(
            'Solo Cajero o Administradora pueden registrar un cierre de caja'
        );
        error.status = 403;
        throw error;
    }

    const id = Number(usuarioId);
    const monto = Number(montoContado);

    if (!Number.isInteger(id) || id <= 0) {
        const error = new Error('El usuario no es válido');
        error.status = 400;
        throw error;
    }

    if (!Number.isFinite(monto) || monto < 0) {
        const error = new Error(
            'El monto contado debe ser un número válido mayor o igual a cero'
        );
        error.status = 400;
        throw error;
    }

    if (
        observacion !== undefined &&
        observacion !== null &&
        typeof observacion !== 'string'
    ) {
        const error = new Error('La observación debe ser texto');
        error.status = 400;
        throw error;
    }

    return await pedidoRepository.registrarCierreCaja({
        usuarioId: id,
        montoContado: monto,
        observacion: observacion?.trim() || null
    });
};

export const consultarHistorialCierresCaja = async (usuario) => {
    if (!usuario || !['Cajero', 'Administradora'].includes(usuario.rol)) {
        const error = new Error(
            'Solo Cajero o Administradora pueden consultar el historial de cierres'
        );
        error.status = 403;
        throw error;
    }

    const usuarioId = Number(usuario.id);

    if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
        const error = new Error('El usuario no es válido');
        error.status = 400;
        throw error;
    }

    return await pedidoRepository.obtenerHistorialCierresCaja(
        usuarioId,
        usuario.rol
    );
};