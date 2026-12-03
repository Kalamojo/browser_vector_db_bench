import type { Book } from "../data/book.ts";


type PullResponse = {
    documents: Book[];
    checkpoint: {
        id: string;
        updated_at: number;
    }
}

export type { PullResponse };
