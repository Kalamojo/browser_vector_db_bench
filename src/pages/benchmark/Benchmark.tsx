import { usePGlite } from "@electric-sql/pglite-react";
import { useRxDatabase } from 'rxdb/plugins/react';
import type { MainRxDatabase } from "../../types/database/rxdb.ts";
import { useDuckDb } from "../../wrappers/providers/DuckDbProvider.tsx";
import { useSurrealDb } from "../../wrappers/providers/SurrealDbProvider.tsx";
import { useOrama } from "../../wrappers/providers/OramaProvider.tsx";
import { replicatePglite, replicateRxDb, replicateDuckDb, replicateSurrealDb, replicateOrama } from "../../utils/write/replicate.ts";
import { fetchAllPglite, fetchAllRxDb, fetchAllDuckDb, fetchAllSurrealDb, fetchAllOrama } from "../../utils/read/fetch_all.ts";


const Benchmark = () => {
    const pgDb = usePGlite();
    const rxDb = useRxDatabase<MainRxDatabase>();
    const duckDb = useDuckDb();
    const surrealDb = useSurrealDb();
    const orama = useOrama();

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
    replicateSurrealDb(surrealDb).then(duration => {
        console.log("SurrealDB replication duration:", duration);

        fetchAllSurrealDb(surrealDb, (books, duration) => {
            console.log("SurrealDB fetch all duration:", duration, "throughput:", (books.length / duration) * 1000);
        });
    });
    replicateOrama(orama).then(duration => {
        console.log("Orama replication duration:", duration);

        fetchAllOrama(orama, (books, duration) => {
            console.log("Orama fetch all duration:", duration, "throughput:", (books.length / duration) * 1000);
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
