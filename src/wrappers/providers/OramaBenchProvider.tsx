import React, { createContext, useContext } from 'react';
import type { MainOrama } from "../../types/database/orama.ts";
import { OramaBench } from "../../types/database/dbBench.ts";


const OramaBenchContext = createContext<OramaBench | null>(null);

type OramaProviderProps = {
    db: MainOrama;
    children: React.ReactNode;
};

const OramaBenchProvider = ({ db, children }: OramaProviderProps) => {
    const db_bench = new OramaBench(db);

    return (
        <OramaBenchContext value={db_bench}>
            {children}
        </OramaBenchContext>
    )
}

const useOramaBench = () => {
    const db = useContext(OramaBenchContext);
    if (db === null) {
        throw new TypeError('useOramaBench() must be used with a valid db instance. Currently null');
    }

    return db;
}

export { OramaBenchProvider, useOramaBench };
