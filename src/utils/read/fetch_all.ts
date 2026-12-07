import type { PGliteWithLive } from "@electric-sql/pglite/live";
import { AsyncDuckDB } from "@duckdb/duckdb-wasm";
import { Surreal, Table } from 'surrealdb';
import { search, count } from "@orama/orama";
import type { MainRxDatabase } from "../../types/database/rxdb.ts";
import type { MainOrama } from "../../types/database/orama.ts";
import type { Book } from "../../types/data/book.ts";
import type { BookRow } from "../../types/database/duckdb.ts";


let pglitePending = false;
let rxDbPending = false;
let duckDbPending = false;
let surrealDbPending = false;
let oramaPending = false;

const fetchAllPglite = (db: PGliteWithLive, updateResults: (res: Book[], duration: number) => void) => {
    if (pglitePending) {
        return;
    }

    pglitePending = true;

    const startTime = performance.now();
    db.live.query<Book>(`
        SELECT * FROM books;
    `, [], (fullRes) => {
        const res = fullRes.rows;
        const endTime = performance.now();

        console.log("pglite res:", res);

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
        .find().$.subscribe(fullRes => {
            const res = fullRes.map(doc => doc.toJSON() as Book);
            const endTime = performance.now();

            console.log("rxdb res:", res);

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

        updateResults(res, endTime - startTime);
        duckDbPending = false;
    });
}

const fetchAllSurrealDb = (db: Surreal, updateResults: (res: Book[], duration: number) => void) => {
    if (surrealDbPending) {
        return;
    }

    surrealDbPending = true;

    const startTime = performance.now();
    db.select(new Table<Book>('books')).then((fullRes) => {
        const res = fullRes.map<Book>(doc => ({
            ...doc,
            id: doc.id.id
        }));
        const endTime = performance.now();

        console.log("surrealdb res:", res);

        updateResults(res, endTime - startTime);
        surrealDbPending = false;
    });
}

const fetchAllOrama = (db: MainOrama, updateResults: (res: Book[], duration: number) => void) => {
    if (oramaPending) {
        return;
    }

    oramaPending = true;

    const startTime = performance.now();
    Promise.resolve().then(async () => {
        const docCount = count(db);
        const fullRes = await search(db, { limit: docCount }); // synchronous call
        const res = fullRes.hits.map<Book>(item => ({
            ...item.document
        }));
        const endTime = performance.now();

        console.log("orama res:", res);

        updateResults(res, endTime - startTime);
        oramaPending = false;
    });
}

export { fetchAllPglite, fetchAllRxDb, fetchAllDuckDb, fetchAllSurrealDb, fetchAllOrama };
