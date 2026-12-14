import { useEffect } from "react";
import { usePGliteBench } from "../../wrappers/providers/PGliteBenchProvider.tsx";
import { useRxDbBench } from "../../wrappers/providers/RxDbBenchProvider.tsx";
import { useDuckDbBench } from "../../wrappers/providers/DuckDbBenchProvider.tsx";
import { useSurrealDbBench } from "../../wrappers/providers/SurrealDbBenchProvider.tsx";
import { useOramaBench } from "../../wrappers/providers/OramaBenchProvider.tsx";
import { useCLIP } from "../../wrappers/providers/CLIPProvider.tsx";
import { replicate } from "../../utils/write/replicate.ts";
import { fetchAll } from "../../utils/read/fetchAll.ts";
import { reset } from "../../utils/setup/reset.ts";
import { addIndex } from "../../utils/setup/addIndex.ts";
import { vectorANNSearch, vectorFullSearch } from "../../utils/read/vectorSearch.ts";
import type { ClipEmbedder } from "../../types/bench/clipEmbed.ts";
import type { DbBench } from "../../types/database/dbBench.ts";
import { averageLatency, averageSearch } from "../../utils/bench/results.ts";
import type { LatencyResult, SearchResult } from "../../types/bench/results.ts";


const runAllBenchmarks = async (benchmarks: DbBench[], times: number, embedder: ClipEmbedder, query: string, topK: number) => {
    let fullVectorSearchIds: Set<string> | null = null;
    for (const bench of benchmarks) {
        const replicationLatencyList: LatencyResult[] = [];
        const fetchAllLatencyList: LatencyResult[] = [];
        let addIndexLatency: LatencyResult | null = null;
        const vectorANNSearchResultList: SearchResult[] = [];

        for (let i = 0; i < times; i++) {
            if (i > 0) {
                await reset(bench);
            }
            replicationLatencyList.push(await replicate(bench));
        }

        const replicationLatencyAvg = averageLatency(replicationLatencyList);
        console.log(`${bench.dbName} - replication latency:`, replicationLatencyAvg);

        for (let i = 0; i < times; i++) {
            fetchAllLatencyList.push(await fetchAll(bench));
        }

        const fetchAllLatencyAvg = averageLatency(fetchAllLatencyList);
        console.log(`${bench.dbName} - fetch-all latency:`, fetchAllLatencyAvg);

        if (bench.supportsIndex) {
            addIndexLatency = await addIndex(bench);
            console.log(`${bench.dbName} - add-index latency:`, addIndexLatency);
        }
        
        if (!bench.supportsIndex) {
            const vectorFullSearchResult = await vectorFullSearch(bench, embedder, query, topK);
            console.log(`${bench.dbName} - full vector search results:`, vectorFullSearchResult);
            fullVectorSearchIds = new Set(vectorFullSearchResult.documents.map(doc => doc.id));
        }
        else {
            if (fullVectorSearchIds === null) {
                throw new TypeError("Full vector search needs to be performed at least once first");
            }

            for (let i = 0; i < times; i++) {
                vectorANNSearchResultList.push(await vectorANNSearch(bench, embedder, query, topK, fullVectorSearchIds));
            }
            const vectorANNSearchAvg = averageSearch(vectorANNSearchResultList);
            console.log(`${bench.dbName} - ANN vector search results:`, vectorANNSearchAvg);
        }

        await reset(bench);
    }
}

const Benchmark = () => {
    const pgliteBench = usePGliteBench();
    const rxDbBench = useRxDbBench();
    const duckDbBench = useDuckDbBench();
    const surrealDbBench = useSurrealDbBench();
    const oramaBench = useOramaBench();
    const clipEmbedder = useCLIP();

    const benchTimes = 3;
    const vectorSearchTopK = 5;
    const query = "The Emperor's New Groove";

    useEffect(() => {
        // clipEmbedder.embed(query).then((vector) => {
        //     console.log("Vector:", vector);
        // });
        const benchmarks = [oramaBench, pgliteBench, rxDbBench, duckDbBench, surrealDbBench];
        runAllBenchmarks(benchmarks, benchTimes, clipEmbedder, query, vectorSearchTopK );
    }, []);

    return (
        <>
            <h1>Benchmark</h1>
            <p>Some Description</p>
        </>
    )
}

export default Benchmark;
