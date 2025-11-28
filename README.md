# reto-tecnico

API de órdenes y pagos en Node.js + Express + Prisma + TypeScript, con validación Zod, idempotencia y outbox para eventos de dominio.

## Requisitos

- Node.js 18+
- pnpm 10.x
- Base de datos PostgreSQL con `DATABASE_URL` configurada (ver `.env.example` si aplica).

## Instalación

```bash
pnpm install
```

### Generar cliente de Prisma / migraciones

Si es la primera vez o cambió el schema:

```bash
pnpm prisma migrate dev --name init    # ó prisma db push en entornos efímeros
pnpm prisma generate
```

### Levantar DB con Docker Compose

```bash
docker-compose up -d postgres
```

Configura `DATABASE_URL` apuntando al contenedor, por ejemplo:

```
DATABASE_URL="postgresql://admin:admin@localhost:5432/ordersdb?schema=public"
```

### Variables de entorno

Usa el archivo de ejemplo y ajusta valores según tu entorno:

```bash
cp .env.example .env
# luego edita .env si necesitas cambiar puerto o credenciales
```

### Seed (datos de ejemplo)

```bash
pnpm db:seed
```

## Ejecución local (development)

API en modo watch con ts-node ESM:

```bash
pnpm dev
```

Worker de eventos (outbox + email simulado):

```bash
pnpm worker:events
```

Usa `DATABASE_URL` y procesa eventos `order_created` / `payment_succeeded` con backoff exponencial y deduplicación de correos.

## Endpoints principales

- `GET /health` – Healthcheck.
- `POST /api/orders` – Crear orden. Body: `{ userId, items: [{ productId, quantity }] }`. Header opcional `Idempotency-Key` para reintentos seguros.
- `GET /api/orders/:orderId` – Detalle de orden con items.
- `GET /api/users/:userId/orders?page=&pageSize=` – Paginado de órdenes de un usuario.
- `POST /api/orders/:orderId/pay` – Simula pago; idempotente ante dobles pagos.
- `POST /api/webhooks/payments` – Webhook externo: `{ eventId, orderId, status: "paid" | "failed" }`.

Responses usan `responseBuilder` para formato consistente.

## Decisiones técnicas y trade-offs

- **TypeScript ESM (NodeNext)**: se mantiene `.ts` en imports y `ts-node/esm` en dev para rapidez; para producción se puede compilar a JS si se prefiere.
- **Prisma + Pg adapter**: conexión configurada en `src/config/prisma.ts` usando `DATABASE_URL`.
- **Validación Zod**: middleware `validate-request` muta `req.body/params/query` sin reasignar (Express 5).
- **Idempotencia**: store en memoria para peticiones (header `Idempotency-Key`); eventos outbox con `idempotencyKey` para evitar efectos duplicados.
- **Stock atómico**: `createOrder` usa transacción Prisma; `updateMany ... stock >= quantity` evita carreras; rollback en faltante.
- **Outbox / Domain events**: tabla `DomainEvent` (statuses, backoff, retryCount) para `order_created` y `payment_succeeded`.
- **Worker separado**: `worker:events` hace polling, procesa por lotes, backoff exponencial, marca procesado/failed; evita bloquear requests. Correos simulados via `EmailService` con dedupe por tipo+usuario+orden.
- **Pagos simulados**: `PaymentService` mock con retardo y probabilidad de éxito; pagos y webhooks son transaccionales e idempotentes.
- **Rutas**: agregadas bajo `/api`, health en `/health`. Controladores sin lógica de negocio; servicios encapsulan dominio; repositorios hacen las consultas Prisma.

## Notas de operación

- Si cambias el schema (`prisma/schema.prisma`), vuelve a migrar y regenerar el cliente.
- El outbox depende del worker en ejecución para enviar notificaciones; si no corre, los eventos quedan en `DomainEvent`.
- Para ambientes sin correo real, los “emails” se registran en logs del worker. Añade un conector real si es necesario.
