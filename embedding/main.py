from onnxruntime import SessionOptions, InferenceSession
from transformers import CLIPTokenizer
import numpy as np
import polars as pl
import uuid
import time
import json
from tqdm import tqdm
import sys
from pathlib import Path
from typing import Optional


def load_model(
        model_path: Path, session_opts: SessionOptions,
        provider: str = "CPUExecutionProvider"
    ) -> InferenceSession:
    return InferenceSession(
        model_path,
        session_opts,
        providers=[provider]
    )

def load_tokenizer(tokenizer_dir: Path) -> CLIPTokenizer:
    return CLIPTokenizer.from_pretrained(tokenizer_dir)

def prepare_data(
        data_path: Path, subset_count: Optional[int] = None,
        seed: Optional[int] = None
    ) -> pl.DataFrame:
    df = pl.read_csv(data_path)

    df = df.with_columns(
        pl.concat_str(
            [pl.col("title"), pl.col("subtitle")],
            separator=". Subtitle: ",
            ignore_nulls=True
        ).alias("full_title")
    ).with_columns(
        pl.format("Title: {}. Authors: {}. Categories: {}. Description: {}",
                  "full_title", "authors", "categories", "description")
        .alias("bow")
    ).filter(
        pl.col("bow").is_not_null() & pl.col("thumbnail").is_not_null() & pl.col("isbn13").is_not_null()
    )

    if subset_count is not None:
        df = df.sample(n=subset_count, shuffle=True, seed=seed)

    print(df.head())
    return df

def embed_data(
        df: pl.DataFrame, model: InferenceSession,
        tokenizer: CLIPTokenizer, batch_size: int = 64
    ) -> list[dict]:
    bow_list = df["bow"].to_list()
    isbn13_list = df["isbn13"].to_list()
    num_items = len(bow_list)
    documents = []

    for i in tqdm(range(0, num_items, batch_size)):
        start = i
        end = min(i + batch_size, num_items)
        bow_batch = bow_list[start:end]
        bow_arr = tokenizer(bow_batch, return_tensors='np', padding="max_length", truncation=True)
        #print(bow_arr.get('input_ids').shape)
        #print(bow_arr.get('input_ids').dtype)

        text_features = np.asarray(
            model.run(None, {"text": bow_arr.get('input_ids')})[0]
        )
        text_features /= np.linalg.norm(text_features, axis=-1, keepdims=True)
        #print(text_features.shape)

        embeddings = text_features.tolist()
        docs = [{
            "id": str(uuid.uuid4()),
            "isbn13": isbn13_list[j],
            "bow": bow_list[j],
            "embedding": embeddings[j - start],
            "_deleted": False,
            "updated_at": time.time()
        } for j in range(start, end)]
        documents += docs

    return documents

def save_data_json(documents: list[dict], json_path: Path):
    data_dict = {
        "$schema": "../node_modules/json-server/schema.json",
        "pull": {
            "documents": documents,
            "checkpoint": {
                "id": "embed",
                "updated_at": time.time()
            }
        }
    }

    with open(json_path, "w") as f:
        json.dump(data_dict, f, indent=4)

if __name__ == '__main__':
    if len(sys.argv) < 2:
        raise ValueError("Destination is missing")

    ROOT = Path(__file__).resolve().parents[1]
    book_count = 1000
    book_json_path = ROOT / sys.argv[1] / f"books_{book_count}.json"
    book_data_path = ROOT / "data" / "kaggle" / "data.csv"
    clip_dir = ROOT / "embedding" / "models" / "clip_models"
    clip_model_path = clip_dir / "clip_text.onnx"
    clip_session_opts = SessionOptions()

    book_df = prepare_data(book_data_path, book_count)
    clip_model = load_model(clip_model_path, clip_session_opts)
    clip_tokenizer = load_tokenizer(clip_dir)

    book_documents = embed_data(book_df, clip_model, clip_tokenizer)
    save_data_json(book_documents, book_json_path)
