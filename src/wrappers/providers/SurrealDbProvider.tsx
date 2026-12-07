import React, { createContext, useContext } from 'react';
import { Surreal } from 'surrealdb';


const SurrealDbContext = createContext<Surreal | null>(null);

type SurrealDbProviderProps = {
    db: Surreal;
    children: React.ReactNode;
};

const SurrealDbProvider = ({ db, children }: SurrealDbProviderProps) => {
    return (
        <SurrealDbContext value={db}>
            {children}
        </SurrealDbContext>
    )
}

const useSurrealDb = () => {
    const db = useContext(SurrealDbContext);
    if (db === null) {
        throw new TypeError('useSurrealDb() must be used with a valid db instance. Currently null');
    }

    return db;
}

export { SurrealDbProvider, useSurrealDb };
