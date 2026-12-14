import React, { createContext, useContext } from 'react';
import { AsyncDuckDB } from "@duckdb/duckdb-wasm";
import { DuckDbBench } from "../../types/database/dbBench.ts";


const DuckDbBenchContext = createContext<DuckDbBench | null>(null);

type DuckDbProviderProps = {
    db: AsyncDuckDB;
    children: React.ReactNode;
};

const DuckDbBenchProvider = ({ db, children }: DuckDbProviderProps) => {
    const db_bench = new DuckDbBench(db);

    return (
        <DuckDbBenchContext value={db_bench}>
            {children}
        </DuckDbBenchContext>
    )
}

const useDuckDbBench = () => {
    const db = useContext(DuckDbBenchContext);
    if (db === null) {
        throw new TypeError('useDuckDbBench() must be used with a valid db instance. Currently null');
    }

    return db;
}

export { DuckDbBenchProvider, useDuckDbBench };
