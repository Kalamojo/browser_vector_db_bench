import { usePGlite } from "@electric-sql/pglite-react";
import { useRxDatabase } from 'rxdb/plugins/react';
import type { MainRxDatabase } from "../../types/database/rxdb.ts";
import { useDuckDb } from "../../wrappers/providers/DuckDbProvider.tsx";
import { replicatePglite, replicateRxDb, replicateDuckDb } from "../../utils/write/replicate.ts";
import { fetchAllPglite, fetchAllRxDb, fetchAllDuckDb} from "../../utils/read/fetch_all.ts";


const Benchmark = () => {
    const pgDb = usePGlite();
    const rxDb = useRxDatabase<MainRxDatabase>();
    const duckDb = useDuckDb();

    replicatePglite(pgDb).then(duration => {
        console.log("Pglite replication duration:", duration);

        fetchAllPglite(pgDb, (books, duration) => {
            console.log("Pglite fetch all latency:", duration, "throughput:", (books.length / duration) * 1000);
        });
    });
    replicateRxDb(rxDb).then(duration => {
        console.log("RxDB replication duration:", duration);

        fetchAllRxDb(rxDb, (books, duration) => {
            console.log("RxDB fetch all duration:", duration, "throughput:", (books.length / duration) * 1000);
        });
    });
    replicateDuckDb(duckDb).then(duration => {
        console.log("DuckDB replication duration:", duration);

        fetchAllDuckDb(duckDb, (books, duration) => {
            console.log("DuckDB fetch all duration:", duration, "throughput:", (books.length / duration) * 1000);
        });
    });

    return (
        <>
            <h1>Benchmark</h1>
            <p>Some Description</p>
        </>
    )
}

export default Benchmark;
