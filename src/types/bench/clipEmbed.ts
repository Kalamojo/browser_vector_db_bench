import { InferenceSession, Tensor } from "onnxruntime-web/wasm";
import type { CLIPTokenizer } from "@huggingface/transformers";


class ClipEmbedder {
    model: InferenceSession;
    tokenizer: CLIPTokenizer;

    public constructor(model: InferenceSession, tokenizer: CLIPTokenizer) {
        this.model = model;
        this.tokenizer = tokenizer;
    }

    private static normalize = (arr: number[]) => {
        const norm = Math.sqrt(arr.reduce((sum, val) => sum + val**2, 0));
        if (norm === 0) return Array<number>(arr.length).fill(0);

        return arr.map(val => val / norm);
    }

    public embed = async (text: string) => {
        //console.log("text:", text);
        const tokens = this.tokenizer(text, {return_tensor: true, padding: 'max_length', truncation: true});
        //console.log("tokens:", tokens);
        const tokenTensor = new Tensor(tokens.input_ids.type, [...tokens.input_ids.data], tokens.input_ids.dims);
        //console.log("tensor:", tokenTensor);
        const embedResult = await this.model.run({"text": tokenTensor});

        const vector: number[] = Array.prototype.slice.call(embedResult["embeddings"].data);
        return ClipEmbedder.normalize(vector);
    }
}

export { ClipEmbedder };
