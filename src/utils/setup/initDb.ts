import { MemoryFS, PGlite } from "@electric-sql/pglite";
import { live, type LiveNamespace } from "@electric-sql/pglite/live";
import { vector } from '@electric-sql/pglite-pgvector';
import { createRxDatabase, addRxPlugin } from "rxdb";
import { getRxStorageMemory, } from "rxdb/plugins/storage-memory";
import { RxDBCleanupPlugin } from 'rxdb/plugins/cleanup';
import { RxDBPipelinePlugin } from 'rxdb/plugins/pipeline';
import { RxDBLeaderElectionPlugin } from "rxdb/plugins/leader-election";
import { RxDBLocalDocumentsPlugin } from "rxdb/plugins/local-documents";
import * as duckdb from '@duckdb/duckdb-wasm';
import duckdb_wasm from '@duckdb/duckdb-wasm/dist/duckdb-mvp.wasm?url';
import mvp_worker from '@duckdb/duckdb-wasm/dist/duckdb-browser-mvp.worker.js?url';
import duckdb_wasm_eh from '@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url';
import eh_worker from '@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url';
import { Surreal } from 'surrealdb';
import { createWasmEngines } from '@surrealdb/wasm';
import { create } from "@orama/orama";
import { documentsSchema as rxDbDocumentsSchema, type MainRxDatabase } from "../../types/database/rxdb.ts";
import { documentsSchema as oramaDocumentsSchema, type MainOrama } from "../../types/database/orama.ts";


let pglitePromise : Promise<PGlite & {
    live: LiveNamespace
}> | null = null;
let rxDbPromise: Promise<MainRxDatabase> | null = null;
let duckDbPromise: Promise<duckdb.AsyncDuckDB> | null = null;
let surrealDbPromise: Promise<Surreal> | null = null;
let oramaPromise: Promise<MainOrama> | null = null;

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

const initPGlite = () => {
    if (pglitePromise !== null) {
        return pglitePromise;
    }

    pglitePromise = PGlite.create({
        extensions: { live, vector },
        fs: new MemoryFS()
    });

    pglitePromise.then(async (db) => {
        await db.exec(`
                CREATE EXTENSION IF NOT EXISTS vector;
            `);
        await db.exec(`
                CREATE TABLE IF NOT EXISTS documents (
                    id TEXT PRIMARY KEY,
                    bow TEXT NOT NULL,
                    embedding vector(${import.meta.env.VITE_VECTOR_DIM}) NOT NULL,
                    updated_at NUMERIC NOT NULL
                );
            `);
    }).finally(() => {
        pglitePromise = null;
    });

    return pglitePromise;
}

const initRxDb = () => {
    if (rxDbPromise !== null) {
        return rxDbPromise;
    }

    rxDbPromise = Promise.resolve().then(async () => {
        addRxPlugin(RxDBCleanupPlugin);
        addRxPlugin(RxDBPipelinePlugin);
        addRxPlugin(RxDBLeaderElectionPlugin);
        addRxPlugin(RxDBLocalDocumentsPlugin);
        const db = await createRxDatabase<MainRxDatabase>({
            name: 'benchdb',
            storage: getRxStorageMemory(),
        });
        await db.addCollections({
            documents: { schema: rxDbDocumentsSchema }
        });
        return db;
    }).finally(() => {
        rxDbPromise = null;
    });

    return rxDbPromise;
}

const initDuckDb = () => {
    if (duckDbPromise !== null) {
        return duckDbPromise;
    }

    duckDbPromise = duckdb.selectBundle(MANUAL_DUCKDB_BUNDLES).then(async (bundle) => {
        const worker = new Worker(bundle.mainWorker!);
        const logger = new duckdb.ConsoleLogger();
        const db = new duckdb.AsyncDuckDB(logger, worker);
        await db.instantiate(bundle.mainModule, bundle.pthreadWorker);

        await db.open({
            path: ':memory:',
        });

        const conn = await db.connect();
        await conn.query(`
                CREATE TABLE IF NOT EXISTS documents (
                    id TEXT PRIMARY KEY,
                    bow TEXT NOT NULL,
                    embedding FLOAT[${import.meta.env.VITE_VECTOR_DIM}] NOT NULL,
                    updated_at NUMERIC NOT NULL
                );
            `);

        return db;
    }).finally(() => {
        duckDbPromise = null;
    });

    return duckDbPromise;
}

const initSurrealDb = () => {
    if (surrealDbPromise !== null) {
        return surrealDbPromise;
    }

    const db = new Surreal({
        engines: {
            ...createWasmEngines(),
        }
    });

    surrealDbPromise = db.connect("mem://").then(async () => {
        await db.use({
            namespace: 'benchdb',
            database: 'benchdb'
        });
        await db.query(`
            DEFINE TABLE documents SCHEMAFULL;
            
            DEFINE FIELD id ON TABLE documents TYPE string;
            DEFINE FIELD bow ON TABLE documents TYPE string;
            DEFINE FIELD embedding ON TABLE documents TYPE array<float, ${import.meta.env.VITE_VECTOR_DIM}>;
            DEFINE FIELD updated_at ON TABLE documents TYPE number;
        `);

        return db;
    }).finally(() => {
        surrealDbPromise = null;
    });

    return surrealDbPromise;
}

const initOrama = () => {
    if (oramaPromise !== null) {
        return oramaPromise;
    }

    oramaPromise = Promise.resolve().then(() => {
        return create({
            schema: oramaDocumentsSchema
        });
    }).finally(() => {
        oramaPromise = null;
    });

    return oramaPromise;
}

export { initPGlite, initRxDb, initDuckDb, initSurrealDb, initOrama };
