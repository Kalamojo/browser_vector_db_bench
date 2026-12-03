type Book = {
    id: string;
    isbn13: number;
    bow: string;
    embedding: number[];
    _deleted?: boolean;
    updated_at: number;
}

export type { Book };
