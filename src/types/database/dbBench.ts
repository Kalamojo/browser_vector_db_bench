import type { PGliteWithLive } from "@electric-sql/pglite/live";
import { AsyncDuckDB } from "@duckdb/duckdb-wasm";
import { Surreal } from 'surrealdb';
import type { MainRxDatabase } from "./rxdb.ts";
import type { MainOrama } from "./orama.ts";


class PGliteBench {
    db: PGliteWithLive;
    readonly dbName = "pglite";
    readonly supportsIndex = true;

    public constructor(db: PGliteWithLive) {
        this.db = db;
    }
}

class RxDbBench {
    db: MainRxDatabase;
    readonly dbName = "rxdb";
    readonly supportsIndex = true;

    public constructor(db: MainRxDatabase) {
        this.db = db;
    }
}

class DuckDbBench {
    db: AsyncDuckDB;
    readonly dbName = "duckdb";
    readonly supportsIndex = true;

    public constructor(db: AsyncDuckDB) {
        this.db = db;
    }
}

class SurrealDbBench {
    db: Surreal;
    readonly dbName = "surrealdb";
    readonly supportsIndex = true;

    public constructor(db: Surreal) {
        this.db = db;
    }
}

class OramaBench {
    db: MainOrama;
    readonly dbName = "orama";
    readonly supportsIndex = false;

    public constructor(db: MainOrama) {
        this.db = db;
    }
}

type DbBench = PGliteBench | RxDbBench | DuckDbBench | SurrealDbBench | OramaBench;

export {
    type DbBench, PGliteBench, RxDbBench, DuckDbBench, SurrealDbBench, OramaBench
};
