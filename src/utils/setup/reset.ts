import type { PGliteWithLive } from "@electric-sql/pglite/live";
import { AsyncDuckDB } from "@duckdb/duckdb-wasm";
import { Surreal, Table } from 'surrealdb';
import { removeMultiple, search, count } from "@orama/orama";
import type { MainRxDatabase } from "../../types/database/rxdb.ts";
import type { MainOrama } from "../../types/database/orama.ts";
import type { Document } from "../../types/bench/document.ts";
import type { DbBench } from "../../types/database/dbBench.ts";


let pglitePromise: Promise<void> | null = null;
let rxDbPromise: Promise<void> | null = null;
let duckDbPromise: Promise<void> | null = null;
let surrealDbPromise: Promise<void> | null = null;
let oramaPromise: Promise<void> | null = null;

const resetPGlite = (db: PGliteWithLive) => {
    if (pglitePromise !== null) {
        return pglitePromise;
    }

    pglitePromise = Promise.resolve().then(async () => {
        await db.exec(`
            TRUNCATE TABLE documents;
            DROP INDEX IF EXISTS hnsw_cos_idx;
        `);
    }).finally(() => {
        pglitePromise = null;
    });

    return pglitePromise;
}

const resetRxDb = (db: MainRxDatabase) => {
    if (rxDbPromise !== null) {
        return rxDbPromise;
    }

    rxDbPromise = Promise.resolve().then(async () => {
        // delete all documents
        await db.documents.find().remove();
        // purge all deleted documents
        await db.documents.cleanup(0);
        //console.log("Resetting uncreated rxdb vector index:", db.vectorIndex);
        if (db.vectorIndex !== undefined) {
            await db.vectorIndex.remove();
        }
    }).finally(() => {
        rxDbPromise = null;
    });

    return rxDbPromise;
}

const resetDuckDb = (db: AsyncDuckDB) => {
    if (duckDbPromise !== null) {
        return duckDbPromise;
    }

    duckDbPromise = Promise.resolve().then(async () => {
        const conn = await db.connect();
        await conn.query(`
            TRUNCATE TABLE documents;
            DROP INDEX IF EXISTS hnsw_cos_idx;
        `);
    }).finally(() => {
        duckDbPromise = null;
    });

    return duckDbPromise;
}

const resetSurrealDb = (db: Surreal) => {
    if (surrealDbPromise !== null) {
        return surrealDbPromise;
    }

    surrealDbPromise = Promise.resolve().then(async () => {
        await db.delete(new Table<Document>('documents'));
        await db.query(`
            REMOVE INDEX IF EXISTS hnsw_cos_idx ON TABLE documents;
        `);
    }).finally(() => {
        surrealDbPromise = null;
    });

    return surrealDbPromise;
}

const resetOrama = (db: MainOrama) => {
    if (oramaPromise !== null) {
        return oramaPromise;
    }

    oramaPromise = Promise.resolve().then(async () => {
        const docCount = count(db);
        const fullRes = await search(db, { includeVectors: true, limit: docCount }); // synchronous call
        const all_ids = fullRes.hits.map(item => item.document.id);
        await removeMultiple(db, all_ids); // synchronous call
    }).finally(() => {
        oramaPromise = null;
    });

    return oramaPromise;
}

const reset = (bench: DbBench) => {
    switch (bench.dbName) {
        case "pglite":
            return resetPGlite(bench.db);
        case "rxdb":
            return resetRxDb(bench.db);
        case "duckdb":
            return resetDuckDb(bench.db);
        case "surrealdb":
            return resetSurrealDb(bench.db);
        case "orama":
            return resetOrama(bench.db);
        default:
            throw new TypeError("Unsupported database");
    }
}

export { reset };
