# Database migrations

`0001_init.sql` is the full initial schema (identical to `../schema.sql`). Future schema
changes should be added as new numbered files here (`0002_*.sql`, `0003_*.sql`, ...) and
applied in order — never edit an already-applied migration file.

## Applying to Turso

Install the [Turso CLI](https://docs.turso.tech/cli/installation), then:

```bash
turso auth login
turso db create notification-bridge
turso db shell notification-bridge < db/migrations/0001_init.sql
```

To apply a later migration against an existing database:

```bash
turso db shell notification-bridge < db/migrations/0002_something.sql
```

Get the connection details the backend needs:

```bash
turso db show notification-bridge --url
turso db tokens create notification-bridge
```

Put those into `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` (see `dashboard/.env.example`).
