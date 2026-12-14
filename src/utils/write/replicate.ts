import type { PGliteWithLive } from "@electric-sql/pglite/live";
import { AsyncDuckDB } from "@duckdb/duckdb-wasm";
import { Surreal } from 'surrealdb';
import { upsertMultiple } from "@orama/orama";
import type { MainRxDatabase } from "../../types/database/rxdb.ts";
import type { MainOrama } from "../../types/database/orama.ts";
import { pull_all } from "../api/pull.ts";
import type { DbBench } from "../../types/database/dbBench.ts";
import type { LatencyResult } from "../../types/bench/results.ts";


let pglitePromise: Promise<LatencyResult> | null = null;
let rxDbPromise: Promise<LatencyResult> | null = null;
let duckDbPromise: Promise<LatencyResult> | null = null;
let surrealDbPromise: Promise<LatencyResult> | null = null;
let oramaPromise: Promise<LatencyResult> | null = null;

const replicatePGlite = (db: PGliteWithLive) => {
    if (pglitePromise !== null) {
        return pglitePromise;
    }

    pglitePromise = pull_all().then(async (response) => {
        const startTime = performance.now();
        await db.query(`
                INSERT INTO documents (id, bow, embedding, updated_at)
                SELECT id, bow, embedding, updated_at
                FROM jsonb_to_recordset($1::jsonb) as x(
                        id TEXT,
                        bow TEXT,
                        embedding vector(${import.meta.env.VITE_VECTOR_DIM}),
                        updated_at NUMERIC
                    )
                ON CONFLICT (id) DO
                    UPDATE SET
                        bow = EXCLUDED.bow,
                        embedding = EXCLUDED.embedding,
                        updated_at = EXCLUDED.updated_at;
            `,
            [JSON.stringify(response.documents)]
        );
        const endTime = performance.now();

        const latency = endTime - startTime;
        const latencyRes: LatencyResult = {
            latency: latency,
            throughput: (response.documents.length / latency) * 1000,
            opsCount: response.documents.length
        }

        return latencyRes;
    }).finally(() => {
        pglitePromise = null;
    });

    return pglitePromise;
}

const replicateRxDb = (db: MainRxDatabase) => {
    if (rxDbPromise !== null) {
        return rxDbPromise;
    }

    rxDbPromise = pull_all().then(async (response) => {
        const startTime = performance.now();
        await db.documents.bulkUpsert(response.documents);
        const endTime = performance.now();

        const latency = endTime - startTime;
        const latencyRes: LatencyResult = {
            latency: latency,
            throughput: (response.documents.length / latency) * 1000,
            opsCount: response.documents.length
        }

        return latencyRes;
    }).finally(() => {
        rxDbPromise = null;
    });

    return rxDbPromise;
}

const replicateDuckDb = (db: AsyncDuckDB) => {
    if (duckDbPromise !== null) {
        return duckDbPromise;
    }

    duckDbPromise = pull_all().then(async (response) => {
        const startTime = performance.now();
        const conn = await db.connect();
        const virtualFileName = 'documents.json';
        await db.registerFileText(virtualFileName, JSON.stringify(response.documents));
        await conn.query(`
            MERGE INTO documents AS target
            USING read_json_auto('${virtualFileName}') AS source
            ON target.id = source.id
            WHEN MATCHED THEN 
                UPDATE SET *
            WHEN NOT MATCHED THEN 
                INSERT BY NAME;
        `);
        const endTime = performance.now();

        const latency = endTime - startTime;
        const latencyRes: LatencyResult = {
            latency: latency,
            throughput: (response.documents.length / latency) * 1000,
            opsCount: response.documents.length
        }

        return latencyRes;
    }).finally(() => {
        duckDbPromise = null;
    });

    return duckDbPromise;
}

const replicateSurrealDb = (db: Surreal) => {
    if (surrealDbPromise !== null) {
        return surrealDbPromise;
    }

    surrealDbPromise = pull_all().then(async (response) => {
        const startTime = performance.now();
        await db.query(`
            FOR $document IN $new_documents {
                UPSERT documents CONTENT $document
            };
        `, { new_documents: response.documents });
        const endTime = performance.now();

        const latency = endTime - startTime;
        const latencyRes: LatencyResult = {
            latency: latency,
            throughput: (response.documents.length / latency) * 1000,
            opsCount: response.documents.length
        }

        return latencyRes;
    }).finally(() => {
        surrealDbPromise = null;
    });

    return surrealDbPromise;
}

const replicateOrama = (db: MainOrama) => {
    if (oramaPromise !== null) {
        return oramaPromise;
    }

    oramaPromise = pull_all().then(async (response) => {
        const startTime = performance.now();
        await upsertMultiple(db, response.documents, response.documents.length); // synchronous call
        const endTime = performance.now();

        const latency = endTime - startTime;
        const latencyRes: LatencyResult = {
            latency: latency,
            throughput: (response.documents.length / latency) * 1000,
            opsCount: response.documents.length
        }

        return latencyRes;
    }).finally(() => {
        oramaPromise = null;
    });

    return oramaPromise;
}

const replicate = (bench: DbBench) => {
    switch (bench.dbName) {
        case "pglite":
            return replicatePGlite(bench.db);
        case "rxdb":
            return replicateRxDb(bench.db);
        case "duckdb":
            return replicateDuckDb(bench.db);
        case "surrealdb":
            return replicateSurrealDb(bench.db);
        case "orama":
            return replicateOrama(bench.db);
        default:
            throw new TypeError("Unsupported database");
    }
}

export { replicate };
