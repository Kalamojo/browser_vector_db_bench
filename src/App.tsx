import { useEffect, useState } from 'react';
import { Route, Routes } from "react-router";
import { type PGliteWithLive } from "@electric-sql/pglite/live";
import { PGliteProvider } from "@electric-sql/pglite-react";
import { RxDatabaseProvider } from 'rxdb/plugins/react';
import { AsyncDuckDB } from "@duckdb/duckdb-wasm";
import { DuckDbProvider } from "./wrappers/providers/DuckDbProvider.tsx";
import { initPglite, initRxDb, initDuckDB } from "./utils/setup/init.ts";
import type { MainRxDatabase } from "./types/database/rxdb.ts";
import Loader from "./pages/loader/Loader.tsx";
import Benchmark from "./pages/benchmark/Benchmark.tsx";
import PhotoLibrary from "./pages/library/PhotoLibrary.tsx";
import './App.css';


const App = () => {
    const [pgliteDatabase, setPgliteDatabase] = useState<PGliteWithLive | null>(null);
    const [rxDbDatabase, setRxDbDatabase] = useState<MainRxDatabase | null>(null);
    const [duckDbDatabase, setDuckDbDatabase] = useState<AsyncDuckDB | null>(null);

    useEffect(() => {
        const initDbs = async () => {
            const pgliteTask = initPglite();
            const rxDbTask = initRxDb();
            const duckDbTask = initDuckDB();
            // duckdb doesn't have indexeddb
            // add sqlite wasm, surreal db, and orama (only in memory)
            setPgliteDatabase(await pgliteTask);
            setRxDbDatabase(await rxDbTask);
            setDuckDbDatabase(await duckDbTask);
        };
        initDbs();
    }, []);

    if (pgliteDatabase === null || rxDbDatabase === null || duckDbDatabase === null) {
        return <Loader />;
    }

    return (
        <PGliteProvider db={pgliteDatabase}>
            <RxDatabaseProvider database={rxDbDatabase}>
                <DuckDbProvider db={duckDbDatabase}>
                    <Routes>
                        <Route index element={<Benchmark />} />
                        <Route path="/library" element={<PhotoLibrary />} />
                        <Route path="*" element={<p>There's nothing here: 404!</p>} />
                    </Routes>
                </DuckDbProvider>
            </RxDatabaseProvider>
        </PGliteProvider>
    )
}

export default App
