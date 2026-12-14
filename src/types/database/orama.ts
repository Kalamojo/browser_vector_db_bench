import type { Orama, AnySchema } from "@orama/orama";


const documentsSchema = {
    id: 'string',
    bow: 'string',
    embedding: `vector[${import.meta.env.VITE_VECTOR_DIM}]`,
    updated_at: 'number'
} as const satisfies AnySchema;

type MainOrama = Orama<typeof documentsSchema>;

export { documentsSchema, type MainOrama };
