import type { PGliteWithLive } from "@electric-sql/pglite/live";
import { AsyncDuckDB } from "@duckdb/duckdb-wasm";
import { Surreal } from 'surrealdb';
import { cosineSimilarity } from "rxdb/plugins/vector";
import { type MainRxDatabase, vectorIndexSchema, type VectorIndex } from "../../types/database/rxdb.ts";
import type { Document } from "../../types/bench/document.ts";
import type { DocumentRow } from "../../types/database/duckdb.ts";
import type { DbBench } from "../../types/database/dbBench.ts";
import type { LatencyResult } from "../../types/bench/results.ts";


let pglitePromise: Promise<LatencyResult> | null = null;
let rxDbPromise: Promise<LatencyResult> | null = null;
let duckDbPromise: Promise<LatencyResult> | null = null;
let surrealDbPromise: Promise<LatencyResult> | null = null;

const addIndexPGlite = (db: PGliteWithLive) => {
    if (pglitePromise !== null) {
        return pglitePromise;
    }

    pglitePromise = Promise.resolve(performance.now()).then(async (startTime) => {
        await db.query<Document>(`
            CREATE INDEX hnsw_cos_idx ON documents USING hnsw (embedding vector_cosine_ops);
        `);
        const endTime = performance.now();

        const latency = endTime - startTime;
        const latencyRes: LatencyResult = {
            latency: latency,
            throughput: (1 / latency) * 1000,
            opsCount: 1
        }

        return latencyRes;
    }).finally(() => {
        pglitePromise = null;
    });

    return pglitePromise;
}

const addIndexRxDb = (db: MainRxDatabase) => {
    if (rxDbPromise !== null) {
        return rxDbPromise;
    }

    rxDbPromise = Promise.resolve(performance.now()).then(async (startTime) => {
        const sampleCount = 5;
        const sampleVectors = await db.documents.count().exec().then(async (total) => {
            const offsets = new Set<number>();
            while (offsets.size < Math.min(sampleCount, total)) {
                offsets.add(Math.floor(Math.random() * total));
            }
            const results = await Promise.all(
                [...offsets].map((offset) =>
                    db.documents.find({ skip: offset, limit: 1 }).exec().then((docs) => docs[0].embedding)
                )
            );
            return results.filter(Boolean);
        });

        await db.addCollections({
            vectorIndex: { schema: vectorIndexSchema, localDocuments: true },
        });
        const allDocuments = await db.documents.find().exec();
        const indexDocs = allDocuments.map((doc) => {
            const indexFields: any = {};
            sampleVectors.forEach((sample, i) => {
                const distance = 1 - cosineSimilarity(sample, doc.embedding);
                indexFields['idx' + i] = distance.toFixed(8).padStart(10, '0');
            });
            const indexDoc: VectorIndex = {
                id: doc.primary,
                ...indexFields
            }
            return indexDoc;
        });

        await db.vectorIndex.bulkUpsert(indexDocs);
        await db.vectorIndex.insertLocal('sampleVectors', { vectors: sampleVectors });
        const endTime = performance.now();

        const latency = endTime - startTime;
        const latencyRes: LatencyResult = {
            latency: latency,
            throughput: (1 / latency) * 1000,
            opsCount: 1
        }

        return latencyRes;
    }).finally(() => {
        rxDbPromise = null;
    });

    return rxDbPromise;
}

const addIndexDuckDb = (db: AsyncDuckDB) => {
    if (duckDbPromise !== null) {
        return duckDbPromise;
    }

    duckDbPromise = Promise.resolve(performance.now()).then(async (startTime) => {
        const conn = await db.connect();
        await conn.query<DocumentRow>(`
            INSTALL vss;
            LOAD vss;
            CREATE INDEX hnsw_cos_idx ON documents USING HNSW (embedding)
                WITH (metric = 'cosine');
        `);
        const endTime = performance.now();

        const latency = endTime - startTime;
        const latencyRes: LatencyResult = {
            latency: latency,
            throughput: (1 / latency) * 1000,
            opsCount: 1
        }

        return latencyRes;
    }).finally(() => {
        duckDbPromise = null;
    });

    return duckDbPromise;
}

const addIndexSurrealDb = (db: Surreal) => {
    if (surrealDbPromise !== null) {
        return surrealDbPromise;
    }

    surrealDbPromise = Promise.resolve(performance.now()).then(async (startTime) => {
        await db.query(`
            DEFINE INDEX hnsw_cos_idx ON documents FIELDS embedding HNSW DIMENSION ${import.meta.env.VITE_VECTOR_DIM} DIST COSINE;
        `);
        const endTime = performance.now();

        const latency = endTime - startTime;
        const latencyRes: LatencyResult = {
            latency: latency,
            throughput: (1 / latency) * 1000,
            opsCount: 1
        }

        return latencyRes;
    }).finally(() => {
        surrealDbPromise = null;
    });

    return surrealDbPromise;
}

const addIndex = (bench: DbBench) => {
    switch (bench.dbName) {
        case "pglite":
            return addIndexPGlite(bench.db);
        case "rxdb":
            return addIndexRxDb(bench.db);
        case "duckdb":
            return addIndexDuckDb(bench.db);
        case "surrealdb":
            return addIndexSurrealDb(bench.db);
        default:
            throw new TypeError(`Unsupported database '${bench.dbName}'`);
    }
}

export { addIndex };
