import type { PGliteWithLive } from "@electric-sql/pglite/live";
import { AsyncDuckDB } from "@duckdb/duckdb-wasm";
import { Surreal } from 'surrealdb';
import { upsertMultiple } from "@orama/orama";
import type { MainRxDatabase } from "../../types/database/rxdb.ts";
import type { MainOrama } from "../../types/database/orama.ts";
import type { PullResponse } from "../../types/backend/pullResponse.ts";
import type { DbBench } from "../../types/database/dbBench.ts";
import type { SearchResult } from "../../types/bench/results.ts";


let pglitePromise: Promise<SearchResult> | null = null;
let rxDbPromise: Promise<SearchResult> | null = null;
let duckDbPromise: Promise<SearchResult> | null = null;
let surrealDbPromise: Promise<SearchResult> | null = null;
let oramaPromise: Promise<SearchResult> | null = null;

const pull_url: string = `${import.meta.env.VITE_DB_BACKEND_API}/pull`;

const vectorSearchPGlite = (db: PGliteWithLive) => {
    if (pglitePromise !== null) {
        return pglitePromise;
    }

    pglitePromise = fetch(pull_url).then(async (response) => {
        const result: PullResponse = await response.json();

        const startTime = performance.now();
        await db.query(`
                INSERT INTO books (id, isbn13, bow, embedding, updated_at)
                SELECT id, isbn13, bow, embedding, updated_at
                FROM jsonb_to_recordset($1::jsonb) as x(
                        id TEXT,
                        isbn13 BIGINT,
                        bow TEXT,
                        embedding vector(${import.meta.env.VITE_VECTOR_DIM}),
                        updated_at NUMERIC
                    )
                ON CONFLICT (id) DO
                    UPDATE SET
                        isbn13 = EXCLUDED.isbn13,
                        bow = EXCLUDED.bow,
                        embedding = EXCLUDED.embedding,
                        updated_at = EXCLUDED.updated_at;
            `,
            [JSON.stringify(result.documents)]
        );
        const endTime = performance.now();

        const latency = endTime - startTime;
        const latencyRes: SearchResult = {
            latency: latency,
            throughput: (result.documents.length / latency) * 1000,
            opsCount: result.documents.length
        }

        return latencyRes;
    }).finally(() => {
        pglitePromise = null;
    });

    return pglitePromise;
}

const vectorSearchRxDb = (db: MainRxDatabase) => {
    if (rxDbPromise !== null) {
        return rxDbPromise;
    }

    rxDbPromise = fetch(pull_url).then(async (response) => {
        const result: PullResponse = await response.json();

        const startTime = performance.now();
        await db.books.bulkUpsert(result.documents);
        const endTime = performance.now();

        const latency = endTime - startTime;
        const latencyRes: SearchResult = {
            latency: latency,
            throughput: (result.documents.length / latency) * 1000,
            opsCount: result.documents.length
        }

        return latencyRes;
    }).finally(() => {
        rxDbPromise = null;
    });

    return rxDbPromise;
}

const vectorSearchDuckDb = (db: AsyncDuckDB) => {
    if (duckDbPromise !== null) {
        return duckDbPromise;
    }

    duckDbPromise = fetch(pull_url).then(async (response) => {
        const result: PullResponse = await response.json();

        const startTime = performance.now();
        const conn = await db.connect();
        const virtualFileName = 'documents.json';
        await db.registerFileText(virtualFileName, JSON.stringify(result.documents));
        await conn.query(`
            MERGE INTO books AS target
            USING read_json_auto('${virtualFileName}') AS source
            ON target.id = source.id
            WHEN MATCHED THEN 
                UPDATE SET *
            WHEN NOT MATCHED THEN 
                INSERT BY NAME;
        `);
        const endTime = performance.now();

        const latency = endTime - startTime;
        const latencyRes: SearchResult = {
            latency: latency,
            throughput: (result.documents.length / latency) * 1000,
            opsCount: result.documents.length
        }

        return latencyRes;
    }).finally(() => {
        duckDbPromise = null;
    });

    return duckDbPromise;
}

const vectorSearchSurrealDb = (db: Surreal) => {
    if (surrealDbPromise !== null) {
        return surrealDbPromise;
    }

    surrealDbPromise = fetch(pull_url).then(async (response) => {
        const result: PullResponse = await response.json();

        const startTime = performance.now();
        await db.query(`
            FOR $book IN $new_books {
                UPSERT books CONTENT $book
            };
        `, { new_books: result.documents });
        const endTime = performance.now();

        const latency = endTime - startTime;
        const latencyRes: SearchResult = {
            latency: latency,
            throughput: (result.documents.length / latency) * 1000,
            opsCount: result.documents.length
        }

        return latencyRes;
    }).finally(() => {
        surrealDbPromise = null;
    });

    return surrealDbPromise;
}

const vectorSearchOrama = (db: MainOrama) => {
    if (oramaPromise !== null) {
        return oramaPromise;
    }

    oramaPromise = fetch(pull_url).then(async (response) => {
        const result: PullResponse = await response.json();

        const startTime = performance.now();
        await upsertMultiple(db, result.documents); // synchronous call
        const endTime = performance.now();

        const latency = endTime - startTime;
        const latencyRes: SearchResult = {
            latency: latency,
            throughput: (result.documents.length / latency) * 1000,
            opsCount: result.documents.length
        }

        return latencyRes;
    }).finally(() => {
        oramaPromise = null;
    });

    return oramaPromise;
}

const vectorSearch = (bench: DbBench) => {
    switch (bench.db_name) {
        case "pglite":
            return vectorSearchPGlite(bench.db);
        case "rxdb":
            return vectorSearchRxDb(bench.db);
        case "duckdb":
            return vectorSearchDuckDb(bench.db);
        case "surrealdb":
            return vectorSearchSurrealDb(bench.db);
        case "orama":
            return vectorSearchOrama(bench.db);
        default:
            throw new TypeError("Unsupported database");
    }
}

export { vectorSearch };
