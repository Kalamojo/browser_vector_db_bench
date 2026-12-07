import { useEffect, useState } from 'react';
import { Route, Routes } from "react-router";
import type { PGliteWithLive } from "@electric-sql/pglite/live";
import { PGliteProvider } from "@electric-sql/pglite-react";
import { RxDatabaseProvider } from 'rxdb/plugins/react';
import { AsyncDuckDB } from "@duckdb/duckdb-wasm";
import { Surreal } from 'surrealdb';
import { DuckDbProvider } from "./wrappers/providers/DuckDbProvider.tsx";
import { SurrealDbProvider } from "./wrappers/providers/SurrealDbProvider.tsx";
import { OramaProvider } from "./wrappers/providers/OramaProvider.tsx";
import type { MainOrama } from "./types/database/orama.ts";
import { initPglite, initRxDb, initDuckDb, initSurrealDb, initOrama } from "./utils/setup/init.ts";
import type { MainRxDatabase } from "./types/database/rxdb.ts";
import Loader from "./pages/loader/Loader.tsx";
import Benchmark from "./pages/benchmark/Benchmark.tsx";
import PhotoLibrary from "./pages/library/PhotoLibrary.tsx";
import './App.css';


const App = () => {
    const [pgliteDatabase, setPgliteDatabase] = useState<PGliteWithLive | null>(null);
    const [rxDbDatabase, setRxDbDatabase] = useState<MainRxDatabase | null>(null);
    const [duckDbDatabase, setDuckDbDatabase] = useState<AsyncDuckDB | null>(null);
    const [surrealDbDatabase, setSurrealDbDatabase] = useState<Surreal | null>(null);
    const [oramaDatabase, setOramaDatabase] = useState<MainOrama | null>(null);

    useEffect(() => {
        const initDbs = async () => {
            const pgliteTask = initPglite();
            const rxDbTask = initRxDb();
            const duckDbTask = initDuckDb();
            const surrealDbTask = initSurrealDb();
            const oramaTask = initOrama();
            // duckdb doesn't have indexeddb
            // orama (only in memory)
            setPgliteDatabase(await pgliteTask);
            setRxDbDatabase(await rxDbTask);
            setDuckDbDatabase(await duckDbTask);
            setSurrealDbDatabase(await surrealDbTask);
            setOramaDatabase(await oramaTask);
        };
        initDbs();
    }, []);

    if (
        pgliteDatabase === null ||
        rxDbDatabase === null ||
        duckDbDatabase === null ||
        surrealDbDatabase === null ||
        oramaDatabase === null
    ) {
        return <Loader />;
    }

    return (
        <PGliteProvider db={pgliteDatabase}>
            <RxDatabaseProvider database={rxDbDatabase}>
                <DuckDbProvider db={duckDbDatabase}>
                    <SurrealDbProvider db={surrealDbDatabase}>
                        <OramaProvider db={oramaDatabase}>
                            <Routes>
                                <Route index element={<Benchmark />} />
                                <Route path="/library" element={<PhotoLibrary />} />
                                <Route path="*" element={<p>There's nothing here: 404!</p>} />
                            </Routes>
                        </OramaProvider>
                    </SurrealDbProvider>
                </DuckDbProvider>
            </RxDatabaseProvider>
        </PGliteProvider>
    )
}

export default App
