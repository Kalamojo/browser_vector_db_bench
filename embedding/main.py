from onnxruntime import SessionOptions, InferenceSession
from transformers import CLIPTokenizer
import numpy as np
import polars as pl
import ast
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

def prepare_book_data(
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

    subset_count = min(subset_count, df.shape[0])
    if subset_count is not None:
        df = df.sample(n=subset_count, shuffle=True, seed=seed)

    print(df.head())
    return df, subset_count

def prepare_movie_data(
        data_path: Path, subset_count: Optional[int] = None,
        seed: Optional[int] = None, char_limit: int = 1000
    ) -> pl.DataFrame:
    def parse_map_field(text: str):
        res = ast.literal_eval(text)
        if not isinstance(res, list):
            return None
        return res

    df = pl.read_csv(data_path, schema_overrides={
        "adult": pl.String,
        "budget": pl.String,
        "id": pl.String,
        "popularity": pl.String,
    })

    expected_dtype = pl.List(
        pl.Struct({
            "name": pl.String,
            "id": pl.Int64,
        })
    )
    df = df.with_columns(
        pl.concat_str(
            [pl.col("original_title"), pl.col("tagline")],
            separator=". Tagline: ",
            ignore_nulls=True
        ).alias("full_title")
    ).with_columns(
        pl.col("production_companies")
        .map_elements(parse_map_field, return_dtype=expected_dtype)
        .list.eval(pl.element().struct.field("name"))
        .list.join(", ")
        .alias("companies_str")
    ).with_columns(
        pl.col("genres")
        .map_elements(parse_map_field, return_dtype=expected_dtype)
        .list.eval(pl.element().struct.field("name"))
        .list.join(", ")
        .alias("genres_str")
    ).with_columns(
        pl.format("Title: {}. Production Companies: {}. Genres: {}. Overview: {}",
                  "full_title", "companies_str", "genres_str", "overview")
        .alias("bow")
    ).filter(
        pl.col("companies_str").is_not_null() & pl.col("bow").is_not_null() & pl.col("imdb_id").is_not_null()
    ).filter(
        pl.col("bow").str.len_chars() <= char_limit
    )

    subset_count = min(subset_count, df.shape[0])
    if subset_count is not None:
        df = df.sample(n=subset_count, shuffle=True, seed=seed)

    print(df.head())
    return df, subset_count

def embed_data(
        df: pl.DataFrame, model: InferenceSession,
        tokenizer: CLIPTokenizer, batch_size: int = 64
    ) -> list[dict]:
    bow_list = df["bow"].to_list()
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
            "bow": bow_list[j],
            "embedding": embeddings[j - start],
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
    if len(sys.argv) < 3:
        raise ValueError("Destination and/or doc type is missing")

    ROOT = Path(__file__).resolve().parents[1]
    docs_count = 1000
    #docs_data_path = ROOT / "data" / "kaggle" / "data.csv"
    docs_data_path = ROOT / "data" / "kaggle" / "movies_metadata.csv"
    clip_dir = ROOT / "public" / "models" / "clip_models"
    clip_model_path = clip_dir / "clip_text.onnx"
    clip_session_opts = SessionOptions()

    #docs_df, real_count = prepare_book_data(docs_data_path, docs_count)
    docs_df, real_count = prepare_movie_data(docs_data_path, docs_count)
    print(real_count)
    clip_model = load_model(clip_model_path, clip_session_opts)
    clip_tokenizer = load_tokenizer(clip_dir)

    docs_documents = embed_data(docs_df, clip_model, clip_tokenizer)
    docs_json_path = ROOT / sys.argv[1] / f"{sys.argv[2]}_{real_count}.json"
    save_data_json(docs_documents, docs_json_path)
