import type { PullResponse } from "../../types/backend/pullResponse.ts";


let pullPromise: Promise<PullResponse> | null = null;

const pull_url: string = `${import.meta.env.VITE_DB_BACKEND_API}/pull`;

const pull_all = async () => {
    if (pullPromise !== null) {
        return pullPromise;
    }

    pullPromise = fetch(pull_url).then(async (response) => {
        const result: PullResponse = await response.json();
        //result.documents.forEach((doc) => Object.freeze(doc));
        return result;
    }); // not resetting, to cache results

    return pullPromise;
}

export { pull_all };
