import type { LatencyResult } from "../../types/bench/results.ts";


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

export { averageLatency };
