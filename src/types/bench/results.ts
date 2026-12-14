import type { Document } from "./document.ts";

type LatencyResult = {
    latency: number;
    throughput: number;
    opsCount: number;
}

type SearchResult = {
    latency: number;
    throughput: number;
    opsCount: number;
    documents: Document[];
    recall: number;
}

export type { LatencyResult, SearchResult };
