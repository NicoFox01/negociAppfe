# Cambios Frontend

## SupplyRequests.jsx
- Email removido de Employees, filtro de strings vacíos en payload
- Tabla con Ver detalle, Cancelar en fila (PENDING)
- Modal detalle con Aprobar/Rechazar (COMPANY)
- Al aprobar: modal "¿Querés generar borrador de compra?" → Sí genera orden + SweetAlert "Se creó el borrador", No solo aprueba
- Crear solicitud con productos dinámicos
- Backdrop + CircularProgress para loading de acciones
- Checkboxes de selección batch eliminados

## PurchaseOrders.jsx
- Tabla con Ver detalle
- Crear orden con proveedor, fecha, notas, productos dinámicos
- Modal detalle: info orden + productos + "Cambiar estado"
- DRAFT → SENT (con fecha y notas), DRAFT → CANCELLED
- SENT → RECEIVED (auto), PARTIALLY_RECEIVED (manual), CANCELLED
- "Cambiar estado" oculto para estados terminales
- Sin precios/totales
- Backdrop + CircularProgress para loading de acciones

## Products.jsx
- Cards con Grid, filtro por tipo, borde coloreado por tipo
- RAW_MATERIAL: solo Costo, PRODUCT_ELABORATED: solo Venta, PRODUCT_PURCHASED: ambos
- PRODUCT_INTERMEDIATE: ambos (costo + venta)
- typeConfig con color púrpura #a855f7 para INTERMEDIATE
- Dropdown con nueva opción "Producto Intermedio"
- Eliminado campo `is_raw_material` del form

## Inventory.jsx
- Cards con stock (número grande + unidad)
- Bell toggle para enable_alert
- Chips Sin stock / Stock bajo / Normal
- Filtros: stock status, tipo producto, búsqueda
- typeConfig actualizado con PRODUCT_INTERMEDIATE

## Alerts.jsx
- Cards para productos con alertas
- Summary bar (Sin stock / Stock bajo / Normal)
- Agregar Alerta con selector de producto + stock mínimo
- typeConfig actualizado con PRODUCT_INTERMEDIATE

## Production.jsx
- Tabla unificada (transformaciones + mermas) con Tipo (Transformación/Merma)
- Modal transformación: output (producto no RAW) + inputs (RAW_MATERIAL + PRODUCT_INTERMEDIATE)
- Unidad mostrada junto a cantidad en output e inputs
- Validación stock insuficiente antes de transformar (SweetAlert toast)
- Modal merma: producto, cantidad, motivo
- Backdrop + CircularProgress para loading de acciones

## Home.jsx
- Dashboard alertas desde /products/ (filtro cliente)

## Spinners de carga inicial
- Agregado CircularProgress centrado mientras `loading === true` en todos los módulos:
  - PurchaseOrders.jsx, SupplyRequests.jsx, Production.jsx
  - Products.jsx, Inventory.jsx, Alerts.jsx
  - Employees.jsx, Suppliers.jsx
  - Sales.jsx, SalesCancelled.jsx, SalesChannels.jsx, ChannelPrices.jsx
  - Notifications.jsx, Subscription.jsx, Payments.jsx
  - AdminUsers.jsx, Companies.jsx

## Backend (cambios acompañantes)
- PRODUCT_INTERMEDIATE agregado a ProductType enum
- Migración Alembic: ALTER TYPE producttype ADD VALUE 'PRODUCT_INTERMEDIATE'

## Paginado en tablas
- **Sales.jsx**: paginación server-side con skip/limit, `TablePagination` agregado
- **SalesCancelled.jsx**: paginación server-side con skip/limit, `TablePagination` agregado, eliminado filtro de fecha (ahora histórico completo)
- **Production.jsx**: paginación client-side del array combinado (transformaciones + mermas), `TablePagination` agregado

## Backend (cambios acompañantes)
- `get_orders` filtrado solo para hoy + retorna `(items, total)` con `func.count()`
- `get_cancelled_orders` retorna histórico completo + `(items, total)`
- Nuevo schema `PaginatedOrdersResponse` con `items`, `total`, `skip`, `limit`
- Endpoints `/clientOrder`, `/clientOrder/cancelled`, `/clientOrder/filter` ahora devuelven `PaginatedOrdersResponse`
- Rota `/clientOrder?channel_id=X&status=Y` renombrada a `/clientOrder/filter`
- Bugfix: `datetime.now(ARG)` → `datetime.now(timezone.utc)` en `get_cancelled_orders`

## Por hacer
- **Dashboard / Inicio**: implementar métricas en la página de inicio (tarjetas con KPIs, gráficos resumen, etc.)
- **Suscripciones / Notificaciones**:
  - Notificar cuando la suscripción esté próxima a vencer
  - Si se vence la suscripción:
    - **Employee**: mensaje tipo "Problema, hable con el referente de su empresa"
    - **Company**: bloquear toda la funcionalidad, dejar únicamente la opción de pagar suscripción
  - Cambio de plan (mensual/anual → Free): setear `end_date` en `null`
  - Si `end_date` es `null` (viniendo de Free a plan pago): tomar la fecha del cambio y sumar 1 mes (o 1 año si es anual) para setear la nueva `end_date`
- **Alertas desde Employee**: ocultar/quitar el acceso al módulo de alertas desde el rol Employee (lo configura Company)
- **Órdenes desde Employee**: da 403 al acceder — Employee debería poder ver órdenes vigentes y recibir productos únicamente
- **Nuevos sistemas de notificaciones (event-driven, sin scheduler)**:
  - Solicitud de insumos creada → notificar a Company (event-driven en `POST /request/`)
  - OC recibida → notificar a Employee que los productos ya están disponibles (event-driven al pasar a `RECEIVED`)
  - Bloqueo por suscripción vencida en cada request (middleware/dependency check):
    - Company: redirige a página de pago, bloquea todo lo demás
    - Employee: banner "Problema, hable con el referente de su empresa"
  - Endpoint `GET /tenants/subscription-status` para dashboard:
    - Devuelve `plan_type`, `subscription_end`, `status` (`al_dia` / `proximo_a_vencer` / `vencida`), `days_remaining`
    - Frontend: card en Home con color según estado (verde/naranja/rojo) + fecha de vencimiento
