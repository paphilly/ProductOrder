# Optional Redis read cache

The cache is disabled by default. To enable it locally, run Redis and set
`PRODUCTORDER_CACHE_ENABLED=true`, `SPRING_REDIS_HOST` (default `localhost`),
and `SPRING_REDIS_PORT` (default `6379`) when starting the Java application.
For Docker Compose, set `PRODUCTORDER_CACHE_ENABLED=true`; the application
connects to the included Redis service on port 6379. No port is published to
the host by Compose. The Redis timeout defaults to 250 ms and can be changed
with `SPRING_REDIS_TIMEOUT`.

Successful authenticated vendor-list, product-order catalog, reference-item,
and sales-history responses are cached per user and query (excluding jQuery's numeric `_` timestamp) for 15
seconds. Catalog includes inventory, so external database changes can take up
to 15 seconds to appear. Order commits and vendor item writes invalidate the
cache; in-flight reads cannot repopulate the current generation. Redis errors
fall back to database reads. If invalidation fails while Redis is unavailable,
an earlier entry may be visible after recovery until its 15-second expiry.
Sales database errors are returned as errors rather than cached as empty sales.
Redis is an optional performance aid, not a source of truth.
