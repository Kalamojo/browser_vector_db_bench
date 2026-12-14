import { InferenceSession } from "onnxruntime-web/wasm";
import { CLIPTokenizer, env } from "@huggingface/transformers";


let clipModelPromise: Promise<InferenceSession> | null = null;
let clipTokenizerPromise: Promise<CLIPTokenizer> | null = null;

const initCLIPModel = () => {
    if (clipModelPromise !== null) {
        return clipModelPromise;
    }

    clipModelPromise = Promise.resolve().then(async () => {
        const modelPath = `${import.meta.env.VITE_CLIP_PATH}/clip_text.onnx`;
        return await InferenceSession.create(
            modelPath,
            {
                executionProviders: ['wasm'],
                graphOptimizationLevel: 'basic',
                interOpNumThreads: 1,
                intraOpNumThreads: 1,
                enableCpuMemArena: false,
            }
        );
    }).finally(() => {
        clipModelPromise = null;
    });

    return clipModelPromise;
}

const initCLIPTokenizer = () => {
    if (clipTokenizerPromise !== null) {
        return clipTokenizerPromise;
    }

    clipTokenizerPromise = Promise.resolve().then(async () => {
        env.allowLocalModels = true;
        const tokenizerDir: string = import.meta.env.VITE_CLIP_PATH;
        return await CLIPTokenizer.from_pretrained(
            tokenizerDir,
            { local_files_only: true }
        );
    }).finally(() => {
        clipTokenizerPromise = null;
    });

    return clipTokenizerPromise;
}

export { initCLIPModel, initCLIPTokenizer };
