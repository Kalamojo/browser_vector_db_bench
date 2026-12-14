import React, { createContext, useContext } from 'react';
import { InferenceSession } from 'onnxruntime-web/wasm';
import { CLIPTokenizer } from "@huggingface/transformers";
import { ClipEmbedder } from "../../types/bench/clipEmbed.ts";


const CLIPContext = createContext<ClipEmbedder | null>(null);

type CLIPProviderProps = {
    model: InferenceSession;
    tokenizer: CLIPTokenizer;
    children: React.ReactNode;
};

const CLIPProvider = ({ model, tokenizer, children }: CLIPProviderProps) => {
    const embedder = new ClipEmbedder(model, tokenizer);

    return (
        <CLIPContext value={embedder}>
            {children}
        </CLIPContext>
    )
}

const useCLIP = () => {
    const embedder = useContext(CLIPContext);
    if (embedder === null) {
        throw new TypeError('useCLIP() must be used with a valid embedder instance. Currently null');
    }

    return embedder;
}

export { CLIPProvider, useCLIP };
