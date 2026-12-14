import type { LatencyResult, SearchResult } from "../../types/bench/results.ts";


const averageLatency = (results: LatencyResult[]) => {
    const latencyTotal = results.reduce((total, res) => {
        return {
            latency: total.latency + res.latency,
            throughput: total.throughput + res.throughput,
            opsCount: total.opsCount + res.opsCount,
        }
    })
    const latencyAvg: LatencyResult = {
        latency: latencyTotal.latency / results.length,
        throughput: latencyTotal.throughput / results.length,
        opsCount: latencyTotal.opsCount / results.length,
    }
    latencyAvg.throughput = (latencyAvg.opsCount / latencyAvg.latency) * 1000

    return latencyAvg;
}

const averageSearch = (results: SearchResult[]) => {
    const searchTotal = results.reduce((total, res) => {
        return {
            latency: total.latency + res.latency,
            throughput: total.throughput + res.throughput,
            opsCount: total.opsCount + res.opsCount,
            documents: res.documents,
            recall: total.recall + res.recall
        }
    })
    const searchAvg: SearchResult = {
        latency: searchTotal.latency / results.length,
        throughput: searchTotal.throughput / results.length,
        opsCount: searchTotal.opsCount / results.length,
        documents: searchTotal.documents,
        recall: searchTotal.recall / results.length
    }
    searchAvg.throughput = (searchAvg.opsCount / searchAvg.latency) * 1000

    return searchAvg;
}

const recallScore = (retrievedIds: string[], trueIds: Set<string>) => {
    const retrievedSet = new Set(retrievedIds);
    const overlap = trueIds.intersection(retrievedSet);

    return overlap.size / trueIds.size;
}



export { averageLatency, averageSearch, recallScore };
