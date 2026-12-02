import { usePGlite } from "@electric-sql/pglite-react";
import { useRxDatabase } from 'rxdb/plugins/react';
import { useDuckDb } from "../../wrappers/providers/DuckDbProvider.tsx";


const Benchmark = () => {
    const pgDb = usePGlite();
    const rxDb = useRxDatabase();
    const duckDb = useDuckDb();

    console.log("RxDB test collection:", rxDb.test);

    const pgQuery = pgDb.live.query(`
        SELECT 'Hello world' AS message;
    `, [], (res) => {
            console.log("pglite res:", res);
        });
    console.log("PGlite live query:", pgQuery);


    const rxDbQuery = rxDb.test
        .find().$.subscribe(res => {
            console.log("rxdb res:", res);
        });
    console.log("RxDB live query:", rxDbQuery);


    const duckDbQuery = duckDb.connect().then(async (conn) => {
        const stream = await conn.send(`
            SELECT 'Hello world' AS message;
        `);
        for await (const batch of stream) {
            const res = batch.toArray().map(b => b.toJSON());
            console.log("duckdb res:", res);
        }
        await conn.close();
        return stream;
    });
    console.log("DuckDB live query:", duckDbQuery);

    return (
        <>
            <h1>Benchmark</h1>
            <p>Some Description</p>
        </>
    )
}

export default Benchmark;
