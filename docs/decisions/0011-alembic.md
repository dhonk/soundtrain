# DB migrations
Date: 2026-12-20
Chose: Alembic over hand-written startup ALTERs
Because: schema changes stay versioned and reviewable, and SQLite ALTERs need batch mode anyway.
