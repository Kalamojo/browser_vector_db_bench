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

        fetchAllPglite(pgDb, (_, duration) => {
            console.log("Pglite fetch all duration:", duration);
        });
    });
    replicateRxDb(rxDb).then(duration => {
        console.log("RxDB replication duration:", duration);

        fetchAllRxDb(rxDb, (_, duration) => {
            console.log("RxDB fetch all duration:", duration);
        });
    });
    replicateDuckDb(duckDb).then(duration => {
        console.log("DuckDB replication duration:", duration);

        fetchAllDuckDb(duckDb, (_, duration) => {
            console.log("DuckDB fetch all duration:", duration);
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
