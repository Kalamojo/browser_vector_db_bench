import { useEffect } from "react";
import { usePGliteBench } from "../../wrappers/providers/PGliteBenchProvider.tsx";
import { useRxDbBench } from "../../wrappers/providers/RxDbBenchProvider.tsx";
import { useDuckDbBench } from "../../wrappers/providers/DuckDbBenchProvider.tsx";
import { useSurrealDbBench } from "../../wrappers/providers/SurrealDbBenchProvider.tsx";
import { useOramaBench } from "../../wrappers/providers/OramaBenchProvider.tsx";
import { replicate } from "../../utils/write/replicate.ts";
import { fetchAll } from "../../utils/read/fetchAll.ts";
import { reset } from "../../utils/setup/reset.ts";
import type { DbBench } from "../../types/database/dbBench.ts";
import { averageLatency } from "../../utils/bench/results.ts";
import type {LatencyResult} from "../../types/bench/results.ts";


const runAllBenchmarks = async (benchmarks: DbBench[], times: number) => {
    for (const bench of benchmarks) {
        const replicationLatencyList: LatencyResult[] = [];
        const fetchAllLatencyList: LatencyResult[] = [];
        for (let i = 0; i < times; i++) {
            replicationLatencyList.push(await replicate(bench));
            fetchAllLatencyList.push(await fetchAll(bench));
            await reset(bench);
        }

        const replicationLatencyAvg = averageLatency(replicationLatencyList);
        const fetchAllLatencyAvg = averageLatency(fetchAllLatencyList);

        console.log(`
            ${bench.db_name}: replication latency: ${replicationLatencyAvg.latency};
            throughput: ${replicationLatencyAvg.throughput}
       `);
        console.log(`
            ${bench.db_name}: fetch-all latency: ${fetchAllLatencyAvg.latency};
            throughput: ${fetchAllLatencyAvg.throughput}
       `);
    }
}

const Benchmark = () => {
    const pgliteBench = usePGliteBench();
    const rxDbBench = useRxDbBench();
    const duckDbBench = useDuckDbBench();
    const surrealDbBench = useSurrealDbBench();
    const oramaBench = useOramaBench();

    const benchTimes = 3;

    useEffect(() => {
        const benchmarks = [pgliteBench, rxDbBench, duckDbBench, surrealDbBench, oramaBench];
        runAllBenchmarks(benchmarks, benchTimes);
    }, []);

    return (
        <>
            <h1>Benchmark</h1>
            <p>Some Description</p>
        </>
    )
}

export default Benchmark;
