import React, { createContext, useContext } from 'react';
import { AsyncDuckDB } from "@duckdb/duckdb-wasm";


const DuckDbContext = createContext<AsyncDuckDB | null>(null);

type DuckDbProviderProps = {
    db: AsyncDuckDB;
    children: React.ReactNode;
};

const DuckDbProvider = ({ db, children }: DuckDbProviderProps) => {
    return (
        <DuckDbContext value={db}>
            {children}
        </DuckDbContext>
    )
}

const useDuckDb = () => {
    const db = useContext(DuckDbContext);
    if (db === null) {
        throw new TypeError('useDuckDb() must be used with a valid db instance. Currently null');
    }

    return db;
}

export { DuckDbProvider, useDuckDb };
