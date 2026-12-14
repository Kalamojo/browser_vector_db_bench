import type { PGliteWithLive } from "@electric-sql/pglite/live";
import { AsyncDuckDB } from "@duckdb/duckdb-wasm";
import { Surreal } from 'surrealdb';
import { search } from "@orama/orama";
import { cosineSimilarity } from "rxdb/plugins/vector";
import type { MainRxDatabase } from "../../types/database/rxdb.ts";
import type { MainOrama } from "../../types/database/orama.ts";
import { ClipEmbedder } from "../../types/bench/clipEmbed.ts";
import type { DbBench } from "../../types/database/dbBench.ts";
import type { SearchResult } from "../../types/bench/results.ts";
import type { Document } from "../../types/bench/document.ts";
import type { DocumentRow } from "../../types/database/duckdb.ts";
import { recallScore } from "../bench/results.ts";


let pglitePromise: Promise<SearchResult> | null = null;
let rxDbPromise: Promise<SearchResult> | null = null;
let duckDbPromise: Promise<SearchResult> | null = null;
let surrealDbPromise: Promise<SearchResult> | null = null;
let oramaPromise: Promise<SearchResult> | null = null;

const vectorANNSearchPGlite = (db: PGliteWithLive, embedder: ClipEmbedder, query: string, count: number = 10, trueIds: Set<string>) => {
    if (pglitePromise !== null) {
        return pglitePromise;
    }

    pglitePromise = embedder.embed(query).then(async (vector) => {
        const startTime = performance.now();
        const fullRes = await db.query<Document>(`
                SELECT * FROM documents
                ORDER BY embedding <=> $1::vector
                LIMIT ${count};
            `,
            [JSON.stringify(vector)]
        );
        const res = fullRes.rows;
        const endTime = performance.now();

        console.log("pglite ann vector search res:", res);
        
        const latency = endTime - startTime;
        const searchRes: SearchResult = {
            latency: latency,
            throughput: (res.length / latency) * 1000,
            opsCount: res.length,
            documents: res,
            recall: recallScore(res.map(doc => doc.id), trueIds)
        }

        return searchRes;
    }).finally(() => {
        pglitePromise = null;
    });

    return pglitePromise;
}

const vectorANNSearchRxDb = (db: MainRxDatabase, embedder: ClipEmbedder, query: string, count: number = 10, trueIds: Set<string>, indexDistance: number = 0.05) => {
    if (rxDbPromise !== null) {
        return rxDbPromise;
    }

    rxDbPromise = embedder.embed(query).then(async (vector) => {
        const startTime = performance.now();
        const samplesDoc = await db.vectorIndex.getLocal('sampleVectors');
        const sampleVectors: number[][] = samplesDoc?.get("vectors");
        const candidateIds = new Set<string>();
        await Promise.all(
            sampleVectors.map(async (sample, i) => {
                const distanceToIndex = 1 - cosineSimilarity(sample, vector);
                const range = distanceToIndex * indexDistance;
                const docs = await db.vectorIndex.find({
                    selector: {
                        ['idx' + i]: {
                            $gt: (distanceToIndex - range).toFixed(8).padStart(10, '0'),
                            $lt: (distanceToIndex + range).toFixed(8).padStart(10, '0')
                        }
                    }
                }).exec();
                docs.forEach(doc => candidateIds.add(doc.id));
            })
        );

        const candidatesMap = await db.documents.findByIds(Array.from(candidateIds)).exec();
        const fullRes = Array.from(candidatesMap.values())
            .map((doc) => ({
                data: doc,
                score: cosineSimilarity(vector, doc.embedding)
            }))
            .sort((a, b) => b.score - a.score)
            .slice(0, count);
        const res = fullRes.map(doc => doc.data.toJSON() as Document);
        const endTime = performance.now();

        console.log("rxdb ann vector search res:", res);

        const latency = endTime - startTime;
        const searchRes: SearchResult = {
            latency: latency,
            throughput: (res.length / latency) * 1000,
            opsCount: res.length,
            documents: res,
            recall: recallScore(res.map(doc => doc.id), trueIds)
        }

        return searchRes;
    }).finally(() => {
        rxDbPromise = null;
    });

    return rxDbPromise;
}

const vectorANNSearchDuckDb = (db: AsyncDuckDB, embedder: ClipEmbedder, query: string, count: number = 10, trueIds: Set<string>) => {
    if (duckDbPromise !== null) {
        return duckDbPromise;
    }

    duckDbPromise = embedder.embed(query).then(async (vector) => {
        const startTime = performance.now();
        const conn = await db.connect();
        const fullRes = await conn.query<DocumentRow>(`
            SELECT * FROM documents
            ORDER BY array_cosine_distance(embedding, [${vector.join(',')}]::FLOAT[${import.meta.env.VITE_VECTOR_DIM}])
            LIMIT ${count};
        `);
        const res = fullRes.toArray().map<Document>(resItem => {
            const itemJson = resItem.toJSON();
            return {
                ...itemJson,
                embedding: Array.from(itemJson.embedding.toArray())
            };
        });
        const endTime = performance.now();
        const plan = await conn.query(`
          EXPLAIN
          SELECT * FROM documents
          ORDER BY array_cosine_distance(embedding, [${vector.join(',')}]::FLOAT[${import.meta.env.VITE_VECTOR_DIM}])
          LIMIT ${count};
        `);

        console.log("duckdb plan:", plan.toArray().map((r) => r.toJSON()));

        console.log("duckdb ann vector search res:", res);

        const latency = endTime - startTime;
        const searchRes: SearchResult = {
            latency: latency,
            throughput: (res.length / latency) * 1000,
            opsCount: res.length,
            documents: res,
            recall: recallScore(res.map(doc => doc.id), trueIds)
        }

        return searchRes;
    }).finally(() => {
        duckDbPromise = null;
    });

    return duckDbPromise;
}

const vectorANNSearchSurrealDb = (db: Surreal, embedder: ClipEmbedder, query: string, count: number = 10, trueIds: Set<string>, effort: number = 40) => {
    if (surrealDbPromise !== null) {
        return surrealDbPromise;
    }

    surrealDbPromise = embedder.embed(query).then(async (vector) => {
        const startTime = performance.now();
        const [res] = await db.query<[Document[]]>(`
            SELECT *, record::id(id) AS id FROM documents
            WHERE embedding <|${count},${effort}|> $query_vector
            ORDER BY vector::distance::knn();
        `, { query_vector: vector });
        const endTime = performance.now();

        console.log("surrealdb ann vector search res:", res);

        const latency = endTime - startTime;
        const searchRes: SearchResult = {
            latency: latency,
            throughput: (res.length / latency) * 1000,
            opsCount: res.length,
            documents: res,
            recall: recallScore(res.map(doc => doc.id), trueIds)
        }

        return searchRes;
    }).finally(() => {
        surrealDbPromise = null;
    });

    return surrealDbPromise;
}

const vectorFullSearchOrama = (db: MainOrama, embedder: ClipEmbedder, query: string, count: number = 10, minSimilarity: number = 0.5) => {
    if (oramaPromise !== null) {
        return oramaPromise;
    }

    oramaPromise = embedder.embed(query).then(async (vector) => {
        const startTime = performance.now();
        const fullRes = await search(db, {
            mode: "vector",
            vector: {
                value: vector,
                property: "embedding",
            },
            similarity: minSimilarity,
            includeVectors: true,
            limit: count
        });  // synchronous call
        const res = fullRes.hits.map<Document>(item => ({
            ...item.document
        }));
        const endTime = performance.now();

        console.log("orama full vector search res:", res);

        const latency = endTime - startTime;
        const searchRes: SearchResult = {
            latency: latency,
            throughput: (res.length / latency) * 1000,
            opsCount: res.length,
            documents: res,
            recall: 1.0
        }

        return searchRes;
    }).finally(() => {
        oramaPromise = null;
    });

    return oramaPromise;
}

const vectorANNSearch = (bench: DbBench, embedder: ClipEmbedder, query: string, count: number = 10, trueIds: Set<string>) => {
    switch (bench.dbName) {
        case "pglite":
            return vectorANNSearchPGlite(bench.db, embedder, query, count, trueIds);
        case "rxdb":
            return vectorANNSearchRxDb(bench.db, embedder, query, count, trueIds);
        case "duckdb":
            return vectorANNSearchDuckDb(bench.db, embedder, query, count, trueIds);
        case "surrealdb":
            return vectorANNSearchSurrealDb(bench.db, embedder, query, count, trueIds);
        default:
            throw new TypeError(`Unsupported database '${bench.dbName}'`);
    }
}

const vectorFullSearch = (bench: DbBench, embedder: ClipEmbedder, query: string, count: number = 10) => {
    switch (bench.dbName) {
        case "orama":
            return vectorFullSearchOrama(bench.db, embedder, query, count);
        default:
            throw new TypeError(`Unsupported database '${bench.dbName}'`);
    }
}

export { vectorANNSearch, vectorFullSearch };
