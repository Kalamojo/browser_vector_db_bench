import { useEffect, useState } from 'react';
import { Route, Routes } from "react-router";
import type { PGliteWithLive } from "@electric-sql/pglite/live";
import { AsyncDuckDB } from "@duckdb/duckdb-wasm";
import { Surreal } from 'surrealdb';
import { InferenceSession } from "onnxruntime-web/wasm";
import { CLIPTokenizer } from "@huggingface/transformers";
import { PGliteBenchProvider } from "./wrappers/providers/PGliteBenchProvider.tsx";
import { RxDbBenchProvider } from "./wrappers/providers/RxDbBenchProvider.tsx";
import { DuckDbBenchProvider } from "./wrappers/providers/DuckDbBenchProvider.tsx";
import { SurrealDbBenchProvider } from "./wrappers/providers/SurrealDbBenchProvider.tsx";
import { OramaBenchProvider } from "./wrappers/providers/OramaBenchProvider.tsx";
import { CLIPProvider } from "./wrappers/providers/CLIPProvider.tsx";
import type { MainRxDatabase } from "./types/database/rxdb.ts";
import type { MainOrama } from "./types/database/orama.ts";
import { initPGlite, initRxDb, initDuckDb, initSurrealDb, initOrama } from "./utils/setup/initDb.ts";
import { initCLIPModel, initCLIPTokenizer } from "./utils/setup/initCLIP.ts";
import Loader from "./pages/loader/Loader.tsx";
import Benchmark from "./pages/benchmark/Benchmark.tsx";
import PhotoLibrary from "./pages/library/PhotoLibrary.tsx";
import './App.css';


const App = () => {
    const [pgliteDatabase, setPGliteDatabase] = useState<PGliteWithLive | null>(null);
    const [rxDbDatabase, setRxDbDatabase] = useState<MainRxDatabase | null>(null);
    const [duckDbDatabase, setDuckDbDatabase] = useState<AsyncDuckDB | null>(null);
    const [surrealDbDatabase, setSurrealDbDatabase] = useState<Surreal | null>(null);
    const [oramaDatabase, setOramaDatabase] = useState<MainOrama | null>(null);
    const [clipModel, setCLIPModel] = useState<InferenceSession | null>(null);
    const [clipTokenizer, setCLIPTokenizer] = useState<CLIPTokenizer | null>(null);

    useEffect(() => {
        const initDbs = async () => {
            const pgliteTask = initPGlite();
            const rxDbTask = initRxDb();
            const duckDbTask = initDuckDb();
            const surrealDbTask = initSurrealDb();
            const oramaTask = initOrama();

            const clipModelTask = initCLIPModel();
            const clipTokenizerTask = initCLIPTokenizer();

            // duckdb doesn't have indexeddb
            // orama (only in memory)
            setPGliteDatabase(await pgliteTask);
            setRxDbDatabase(await rxDbTask);
            setDuckDbDatabase(await duckDbTask);
            setSurrealDbDatabase(await surrealDbTask);
            setOramaDatabase(await oramaTask);

            setCLIPModel(await clipModelTask);
            const tokenizer = await clipTokenizerTask;
            setCLIPTokenizer(() => tokenizer);
        };
        initDbs();
    }, []);

    if (
        pgliteDatabase === null ||
        rxDbDatabase === null ||
        duckDbDatabase === null ||
        surrealDbDatabase === null ||
        oramaDatabase === null ||
        clipModel === null ||
        clipTokenizer === null
    ) {
        return <Loader />;
    }

    return (
        <CLIPProvider model={clipModel} tokenizer={clipTokenizer}>
            <PGliteBenchProvider db={pgliteDatabase}>
                <RxDbBenchProvider db={rxDbDatabase}>
                    <DuckDbBenchProvider db={duckDbDatabase}>
                        <SurrealDbBenchProvider db={surrealDbDatabase}>
                            <OramaBenchProvider db={oramaDatabase}>
                                <Routes>
                                    <Route index element={<Benchmark />} />
                                    <Route path="/library" element={<PhotoLibrary />} />
                                    <Route path="*" element={<p>There's nothing here: 404!</p>} />
                                </Routes>
                            </OramaBenchProvider>
                        </SurrealDbBenchProvider>
                    </DuckDbBenchProvider>
                </RxDbBenchProvider>
            </PGliteBenchProvider>
        </CLIPProvider>
    )
}

export default App
