import type { PGliteWithLive } from "@electric-sql/pglite/live";
import { AsyncDuckDB } from "@duckdb/duckdb-wasm";
import type { MainRxDatabase } from "../../types/database/rxdb.ts";
import type { PullResponse } from "../../types/backend/pullResponse.ts";
import type { Book } from "../../types/data/book.ts";


let pglitePromise: Promise<number> | null = null;
let rxDbPromise: Promise<number> | null = null;
let duckDbPromise: Promise<number> | null = null;

const parseDocuments = (originalDocs: Book[]) => {
    return originalDocs.map<Book>(doc => ({
        id: doc.id,
        isbn13: doc.isbn13,
        bow: doc.bow,
        embedding: doc.embedding,
        updated_at: doc.updated_at,
    }));
}

const replicatePglite = (db: PGliteWithLive) => {
    if (pglitePromise !== null) {
        return pglitePromise;
    }

    const startTime = performance.now();

    const url: string = `${import.meta.env.VITE_DB_BACKEND_API}/pull`;
    pglitePromise = fetch(url).then(async (response) => {
        const result: PullResponse = await response.json();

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
            [JSON.stringify(parseDocuments(result.documents))]
        );
        const endTime = performance.now();

        return endTime - startTime;
    }).finally(() => {
        pglitePromise = null;
    });

    return pglitePromise;
}

const replicateRxDb = (db: MainRxDatabase) => {
    if (rxDbPromise !== null) {
        return rxDbPromise;
    }

    const startTime = performance.now();

    const url: string = `${import.meta.env.VITE_DB_BACKEND_API}/pull`;
    rxDbPromise = fetch(url).then(async (response) => {
        const result: PullResponse = await response.json();

        await db.books.bulkUpsert(result.documents);
        const endTime = performance.now();

        return endTime - startTime;
    }).finally(() => {
        rxDbPromise = null;
    });

    return rxDbPromise;
}

const replicateDuckDb = (db: AsyncDuckDB) => {
    if (duckDbPromise !== null) {
        return duckDbPromise;
    }

    const startTime = performance.now();

    const url: string = `${import.meta.env.VITE_DB_BACKEND_API}/pull`;
    duckDbPromise = fetch(url).then(async (response) => {
        const result: PullResponse = await response.json();

        const conn = await db.connect();
        const virtualFileName = 'documents.json';
        await db.registerFileText(virtualFileName, JSON.stringify(parseDocuments(result.documents)));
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

        return endTime - startTime;
    }).finally(() => {
        duckDbPromise = null;
    });

    return duckDbPromise;
}

export { replicatePglite, replicateRxDb, replicateDuckDb };
