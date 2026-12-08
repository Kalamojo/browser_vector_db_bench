import type { PGliteWithLive } from "@electric-sql/pglite/live";
import { AsyncDuckDB } from "@duckdb/duckdb-wasm";
import { Surreal } from 'surrealdb';
import type { MainRxDatabase } from "./rxdb.ts";
import type { MainOrama } from "./orama.ts";


class PGliteBench {
    db: PGliteWithLive;
    readonly db_name = "pglite";

    constructor(db: PGliteWithLive) {
        this.db = db;
    }
}

class RxDbBench {
    db: MainRxDatabase;
    readonly db_name = "rxdb";

    constructor(db: MainRxDatabase) {
        this.db = db;
    }
}

class DuckDbBench {
    db: AsyncDuckDB;
    readonly db_name = "duckdb";

    constructor(db: AsyncDuckDB) {
        this.db = db;
    }
}

class SurrealDbBench {
    db: Surreal;
    readonly db_name = "surrealdb";

    constructor(db: Surreal) {
        this.db = db;
    }
}

class OramaBench {
    db: MainOrama;
    readonly db_name = "orama";

    constructor(db: MainOrama) {
        this.db = db;
    }
}

type DbBench = PGliteBench | RxDbBench | DuckDbBench | SurrealDbBench | OramaBench;

export {
    type DbBench, PGliteBench, RxDbBench, DuckDbBench, SurrealDbBench, OramaBench
};
