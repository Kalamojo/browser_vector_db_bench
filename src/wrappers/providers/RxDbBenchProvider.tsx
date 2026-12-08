import React, { createContext, useContext } from 'react';
import type { MainRxDatabase } from "../../types/database/rxdb.ts";
import { RxDbBench } from "../../types/database/dbBench.ts";


const RxDbBenchContext = createContext<RxDbBench | null>(null);

type RxDbProviderProps = {
    db: MainRxDatabase;
    children: React.ReactNode;
};

const RxDbBenchProvider = ({ db, children }: RxDbProviderProps) => {
    const db_bench = new RxDbBench(db);

    return (
        <RxDbBenchContext value={db_bench}>
            {children}
        </RxDbBenchContext>
    )
}

const useRxDbBench = () => {
    const db_bench = useContext(RxDbBenchContext);
    if (db_bench === null) {
        throw new TypeError('useRxDbBench() must be used with a valid db instance. Currently null');
    }

    return db_bench;
}

export { RxDbBenchProvider, useRxDbBench };
