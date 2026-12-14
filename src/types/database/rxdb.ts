import { type RxCollection, type RxDatabase } from "rxdb";
import { type Document } from "../bench/document.ts";


const documentsSchema = {
    version: 0,
    primaryKey: 'id',
    type: 'object',
    properties: {
        id: { type: 'string', maxLength: 100 },
        bow: { type: 'string' },
        embedding: {
            type: 'array',
            items: { type: 'number'}
        },
        updated_at: { type: 'number' }
    },
    required: ['id', 'bow', 'embedding', 'updated_at']
};

const indexSchema = { type: 'string', maxLength: 10 } as const;

type VectorIndex = {
    id: string;
    idx0: string;
    idx1: string;
    idx2: string;
    idx3: string;
    idx4: string;
}

const vectorIndexSchema = {
    version: 0,
    primaryKey: 'id',
    type: 'object',
    properties: {
        id: { type: 'string', maxLength: 100 },
        idx0: indexSchema,
        idx1: indexSchema,
        idx2: indexSchema,
        idx3: indexSchema,
        idx4: indexSchema
    },
    required: ['id', 'idx0', 'idx1', 'idx2', 'idx3', 'idx4'],
    indexes: ['idx0', 'idx1', 'idx2', 'idx3', 'idx4']
};

type DocumentCollection = RxCollection<Document>;
type VectorIndexCollection = RxCollection<VectorIndex>;
type MainRxDatabase = RxDatabase<{
    documents: DocumentCollection,
    vectorIndex: VectorIndexCollection
}>;

export { documentsSchema, type MainRxDatabase, vectorIndexSchema, type VectorIndex };
