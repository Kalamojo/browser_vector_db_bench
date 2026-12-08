import React, { createContext, useContext } from 'react';
import { Surreal } from 'surrealdb';
import { SurrealDbBench } from "../../types/database/dbBench.ts";


const SurrealDbBenchContext = createContext<SurrealDbBench | null>(null);

type SurrealDbProviderProps = {
    db: Surreal;
    children: React.ReactNode;
};

const SurrealDbBenchProvider = ({ db, children }: SurrealDbProviderProps) => {
    const db_bench = new SurrealDbBench(db);

    return (
        <SurrealDbBenchContext value={db_bench}>
            {children}
        </SurrealDbBenchContext>
    )
}

const useSurrealDbBench = () => {
    const db = useContext(SurrealDbBenchContext);
    if (db === null) {
        throw new TypeError('useSurrealDbBench() must be used with a valid db instance. Currently null');
    }

    return db;
}

export { SurrealDbBenchProvider, useSurrealDbBench };
