import type { Document } from "../bench/document.ts";


type PullResponse = {
    documents: Document[];
    checkpoint: {
        id: string;
        updated_at: number;
    }
}

export type { PullResponse };
