import { MemoryFS, PGlite } from "@electric-sql/pglite";
import { live, type LiveNamespace } from "@electric-sql/pglite/live";
import { createRxDatabase, type RxCollection, type RxDatabase } from "rxdb";
import {
    getRxStorageMemory,
    type MemoryStorageInternals,
    type RxStorageMemoryInstanceCreationOptions
} from "rxdb/plugins/storage-memory";
import * as duckdb from '@duckdb/duckdb-wasm';
import duckdb_wasm from '@duckdb/duckdb-wasm/dist/duckdb-mvp.wasm?url';
import mvp_worker from '@duckdb/duckdb-wasm/dist/duckdb-browser-mvp.worker.js?url';
import duckdb_wasm_eh from '@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url';
import eh_worker from '@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url';
import { testSchema } from "../../types/schemas/rxdb.ts";


let pglitePromise : Promise<PGlite & {
    live: LiveNamespace
}> | null = null;
let rxDbPromise: Promise<RxDatabase<{
    [key: string]: RxCollection;
}, MemoryStorageInternals<any>, RxStorageMemoryInstanceCreationOptions, unknown>> | null = null;
let duckDbPromise: Promise<duckdb.AsyncDuckDB> | null = null;

const MANUAL_DUCKDB_BUNDLES: duckdb.DuckDBBundles = {
    mvp: {
        mainModule: duckdb_wasm,
        mainWorker: mvp_worker,
    },
    eh: {
        mainModule: duckdb_wasm_eh,
        mainWorker: eh_worker,
    },
};

const initPglite = () => {
    if (pglitePromise === null) {
        pglitePromise = PGlite.create({
            extensions: { live },
            fs: new MemoryFS()
        });
    }

    return pglitePromise;
}

const initRxDb = () => {
    if (rxDbPromise === null) {
        rxDbPromise = createRxDatabase({
            name: 'benchdb',
            storage: getRxStorageMemory()
        });
        rxDbPromise.then(async (db) => {
            await db.addCollections({
                test: { schema: testSchema }
            });
            await db.test.insert({
                id: 'test1',
                name: 'Hello World',
            })
        });
    }

    return rxDbPromise;
}

const initDuckDB = () => {
    if (duckDbPromise === null) {
        duckDbPromise = duckdb.selectBundle(MANUAL_DUCKDB_BUNDLES).then(async (bundle) => {
            const worker = new Worker(bundle.mainWorker!);
            const logger = new duckdb.ConsoleLogger();
            const db = new duckdb.AsyncDuckDB(logger, worker);
            await db.instantiate(bundle.mainModule, bundle.pthreadWorker);

            await db.open({
                path: ':memory:',
            });
            return db;
        });
    }

    return duckDbPromise;
}

export { initPglite, initRxDb, initDuckDB };
