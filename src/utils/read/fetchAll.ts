import type { PGliteWithLive } from "@electric-sql/pglite/live";
import { AsyncDuckDB } from "@duckdb/duckdb-wasm";
import { Surreal, Table } from 'surrealdb';
import { search, count } from "@orama/orama";
import type { MainRxDatabase } from "../../types/database/rxdb.ts";
import type { MainOrama } from "../../types/database/orama.ts";
import type { Book } from "../../types/bench/book.ts";
import type { BookRow } from "../../types/database/duckdb.ts";
import type { DbBench } from "../../types/database/dbBench.ts";
import type { LatencyResult } from "../../types/bench/results.ts";


let pglitePromise: Promise<LatencyResult> | null = null;
let rxDbPromise: Promise<LatencyResult> | null = null;
let duckDbPromise: Promise<LatencyResult> | null = null;
let surrealDbPromise: Promise<LatencyResult> | null = null;
let oramaPromise: Promise<LatencyResult> | null = null;

const fetchAllPGlite = (db: PGliteWithLive) => {
    if (pglitePromise !== null) {
        return pglitePromise;
    }

    pglitePromise = Promise.resolve(performance.now()).then(async (startTime) => {
        const fullRes = await db.query<Book>(`
            SELECT * FROM books;
        `);
        const res = fullRes.rows;
        const endTime = performance.now();

        console.log("pglite res:", res);

        const latency = endTime - startTime;
        const latencyRes: LatencyResult = {
            latency: latency,
            throughput: (res.length / latency) * 1000,
            opsCount: res.length
        }

        return latencyRes;
    }).finally(() => {
        pglitePromise = null;
    });

    return pglitePromise;
}

const fetchAllRxDb = (db: MainRxDatabase) => {
    if (rxDbPromise !== null) {
        return rxDbPromise;
    }

    rxDbPromise = Promise.resolve(performance.now()).then(async (startTime) => {
        const fullRes = await db.books.find().exec();
        const res = fullRes.map(doc => doc.toJSON() as Book);
        const endTime = performance.now();

        console.log("rxdb res:", res);

        const latency = endTime - startTime;
        const latencyRes: LatencyResult = {
            latency: latency,
            throughput: (res.length / latency) * 1000,
            opsCount: res.length
        }

        return latencyRes;
    }).finally(() => {
        rxDbPromise = null;
    });

    return rxDbPromise;
}

const fetchAllDuckDb = (db: AsyncDuckDB) => {
    if (duckDbPromise !== null) {
        return duckDbPromise;
    }

    duckDbPromise = Promise.resolve(performance.now()).then(async (startTime) => {
        const conn = await db.connect();
        const fullRes = await conn.query<BookRow>(`
            SELECT * FROM books;
        `);
        const res = fullRes.toArray().map<Book>(resItem => {
            const itemJson = resItem.toJSON();
            return {
                ...itemJson,
                isbn13: Number(itemJson.isbn13),
                embedding: Array.from(itemJson.embedding.toArray())
            };
        });
        await conn.close();
        const endTime = performance.now();

        console.log("duckdb res:", res);

        const latency = endTime - startTime;
        const latencyRes: LatencyResult = {
            latency: latency,
            throughput: (res.length / latency) * 1000,
            opsCount: res.length
        }

        return latencyRes;
    }).finally(() => {
        duckDbPromise = null;
    });

    return duckDbPromise;
}

const fetchAllSurrealDb = (db: Surreal) => {
    if (surrealDbPromise !== null) {
        return surrealDbPromise;
    }

    surrealDbPromise = Promise.resolve(performance.now()).then(async (startTime) => {
        const fullRes = await db.select(new Table<Book>('books'));
        const res = fullRes.map<Book>(doc => ({
            ...doc,
            id: doc.id.id
        }));
        const endTime = performance.now();

        console.log("surrealdb res:", res);

        const latency = endTime - startTime;
        const latencyRes: LatencyResult = {
            latency: latency,
            throughput: (res.length / latency) * 1000,
            opsCount: res.length
        }

        return latencyRes;
    }).finally(() => {
        surrealDbPromise = null;
    });

    return surrealDbPromise;
}

const fetchAllOrama = (db: MainOrama) => {
    if (oramaPromise !== null) {
        return oramaPromise;
    }

    oramaPromise = Promise.resolve(performance.now()).then(async (startTime) => {
        const docCount = count(db);
        const fullRes = await search(db, { limit: docCount }); // synchronous call
        const res = fullRes.hits.map<Book>(item => ({
            ...item.document
        }));
        const endTime = performance.now();

        console.log("orama res:", res);

        const latency = endTime - startTime;
        const latencyRes: LatencyResult = {
            latency: latency,
            throughput: (res.length / latency) * 1000,
            opsCount: res.length
        }

        return latencyRes;
    }).finally(() => {
        oramaPromise = null;
    });

    return oramaPromise;
}

const fetchAll = (bench: DbBench) => {
    switch (bench.db_name) {
        case "pglite":
            return fetchAllPGlite(bench.db);
        case "rxdb":
            return fetchAllRxDb(bench.db);
        case "duckdb":
            return fetchAllDuckDb(bench.db);
        case "surrealdb":
            return fetchAllSurrealDb(bench.db);
        case "orama":
            return fetchAllOrama(bench.db);
        default:
            throw new TypeError("Unsupported database");
    }
}

export { fetchAll };
