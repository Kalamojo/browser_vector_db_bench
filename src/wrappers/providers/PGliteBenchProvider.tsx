import React, { createContext, useContext } from 'react';
import type { PGliteWithLive } from "@electric-sql/pglite/live";
import { PGliteBench } from "../../types/database/dbBench.ts";


const PGliteBenchContext = createContext<PGliteBench | null>(null);

type PGliteProviderProps = {
    db: PGliteWithLive;
    children: React.ReactNode;
};

const PGliteBenchProvider = ({ db, children }: PGliteProviderProps) => {
    const db_bench = new PGliteBench(db);

    return (
        <PGliteBenchContext value={db_bench}>
            {children}
        </PGliteBenchContext>
    )
}

const usePGliteBench = () => {
    const db_bench = useContext(PGliteBenchContext);
    if (db_bench === null) {
        throw new TypeError('usePGliteBench() must be used with a valid db instance. Currently null');
    }

    return db_bench;
}

export { PGliteBenchProvider, usePGliteBench };
