import type { PGliteWithLive } from "@electric-sql/pglite/live";
import { AsyncDuckDB } from "@duckdb/duckdb-wasm";
import { booksSchema, type MainRxDatabase } from "../../types/database/rxdb.ts";


let pglitePromise: Promise<number> | null = null;
let rxDbPromise: Promise<number> | null = null;
let duckDbPromise: Promise<number> | null = null;

const resetPglite = (db: PGliteWithLive) => {
    if (pglitePromise !== null) {
        return pglitePromise;
    }

    const startTime = performance.now();

    pglitePromise = db.exec(`
        DROP TABLE IF EXISTS books;
    `).then(async () => {
        await db.exec(`
                CREATE TABLE IF NOT EXISTS books (
                    id TEXT PRIMARY KEY,
                    isbn13 BIGINT NOT NULL,
                    bow TEXT NOT NULL,
                    embedding vector(${import.meta.env.VITE_VECTOR_DIM}) NOT NULL,
                    updated_at NUMERIC NOT NULL
                );
            `);
        const endTime = performance.now();

        return endTime - startTime;
    }).finally(() => {
        pglitePromise = null;
    });

    return pglitePromise;
}

const resetRxDb = (db: MainRxDatabase) => {
    if (rxDbPromise !== null) {
        return rxDbPromise;
    }

    const startTime = performance.now();

    rxDbPromise = db.books.remove().then(async () => {
        await db.addCollections({
            books: { schema: booksSchema }
        });
        const endTime = performance.now();

        return endTime - startTime;
    }).finally(() => {
        rxDbPromise = null;
    });

    return rxDbPromise;
}

const resetDuckDb = (db: AsyncDuckDB) => {
    if (duckDbPromise !== null) {
        return duckDbPromise;
    }

    const startTime = performance.now();

    duckDbPromise = db.connect().then(async (conn) => {
        await conn.query(`
            DROP TABLE IF EXISTS books;
        `);
        await conn.query(`
                CREATE TABLE IF NOT EXISTS books (
                    id TEXT PRIMARY KEY,
                    isbn13 BIGINT NOT NULL,
                    bow TEXT NOT NULL,
                    embedding FLOAT[${import.meta.env.VITE_VECTOR_DIM}] NOT NULL,
                    updated_at NUMERIC NOT NULL
                );
            `);
        const endTime = performance.now();

        return endTime - startTime;
    }).finally(() => {
        duckDbPromise = null;
    });

    return duckDbPromise;
}

export { resetPglite, resetRxDb, resetDuckDb };
