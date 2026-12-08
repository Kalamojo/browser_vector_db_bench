import { type RxCollection, type RxDatabase } from "rxdb";
import { type Book } from "../bench/book.ts";


const booksSchema = {
    version: 0,
    primaryKey: 'id',
    type: 'object',
    properties: {
        id: { type: 'string', maxLength: 100 },
        isbn13: { type: 'number' },
        bow: { type: 'string' },
        embedding: {
            type: 'array',
            items: { type: 'number'}
        },
        updated_at: { type: 'number' }
    },
    required: ['id', 'isbn13', 'bow', 'embedding', 'updated_at']
};

type BookCollection = RxCollection<Book>;
type MainRxDatabase = RxDatabase<{
    books: BookCollection
}>;

export { booksSchema, type MainRxDatabase };
