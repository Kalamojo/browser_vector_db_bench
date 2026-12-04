import type { PGliteWithLive } from "@electric-sql/pglite/live";
import { AsyncDuckDB } from "@duckdb/duckdb-wasm";
import type { MainRxDatabase } from "../../types/database/rxdb.ts";
import type { Book } from "../../types/data/book.ts";
import type { BookRow } from "../../types/database/duckdb.ts";


let pglitePending = false;
let rxDbPending = false;
let duckDbPending = false;

const fetchAllPglite = (db: PGliteWithLive, updateResults: (res: Book[], duration: number) => void) => {
    if (pglitePending) {
        return;
    }

    pglitePending = true;
    const startTime = performance.now();

    db.live.query<Book>(`
        SELECT
            id,
            isbn13,
            bow,
            embedding::real[] as embedding,
            updated_at
        FROM books;
    `, [], (fullRes) => {
        const res = fullRes.rows;
        console.log("pglite res:", res);

        const endTime = performance.now();
        updateResults(res, endTime - startTime);
        pglitePending = false;
    });
}

const fetchAllRxDb = (db: MainRxDatabase, updateResults: (res: Book[], duration: number) => void) => {
    if (rxDbPending) {
        return;
    }

    rxDbPending = true;
    const startTime = performance.now();

    db.books
        .find().$.subscribe(documents => {
            const res = documents.map(doc => doc.toJSON() as Book);
            console.log("rxdb res:", res);

            const endTime = performance.now();
            updateResults(res, endTime - startTime);
            rxDbPending = false;
        });
}

const fetchAllDuckDb = (db: AsyncDuckDB, updateResults: (res: Book[], duration: number) => void) => {
    if (duckDbPending) {
        return;
    }

    duckDbPending = true;
    const startTime = performance.now();

    db.connect().then(async (conn) => {
        const stream = await conn.send<BookRow>(`
            SELECT * FROM books;
        `);
        const res: Book[] = [];
        for await (const batch of stream) {
            const resItem = batch.toArray().map(b => b.toJSON());
            resItem.forEach(item => {
                res.push({
                    ...item,
                    isbn13: Number(item.isbn13),
                    embedding: Array.from(item.embedding.toArray())
                });
            });
        }
        await conn.close();

        console.log("duckdb res:", res);

        const endTime = performance.now();
        updateResults(res, endTime - startTime);
        duckDbPending = false;
    });
}

export { fetchAllPglite, fetchAllRxDb, fetchAllDuckDb };
