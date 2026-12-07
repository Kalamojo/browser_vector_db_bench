import React, { createContext, useContext } from 'react';
import type { MainOrama } from "../../types/database/orama.ts";


const OramaContext = createContext<MainOrama | null>(null);

type OramaProviderProps = {
    db: MainOrama;
    children: React.ReactNode;
};

const OramaProvider = ({ db, children }: OramaProviderProps) => {
    return (
        <OramaContext value={db}>
            {children}
        </OramaContext>
    )
}

const useOrama = () => {
    const db = useContext(OramaContext);
    if (db === null) {
        throw new TypeError('useOrama() must be used with a valid db instance. Currently null');
    }

    return db;
}

export { OramaProvider, useOrama };
