import type { Orama, AnySchema } from "@orama/orama";


const booksSchema = {
    id: 'string',
    isbn13: 'number',
    bow: 'string',
    embedding: `vector[${import.meta.env.VITE_VECTOR_DIM}]`,
    updated_at: 'number'
} as const satisfies AnySchema;

type MainOrama = Orama<typeof booksSchema>;

export { booksSchema, type MainOrama };
