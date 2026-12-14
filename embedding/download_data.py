import kagglehub
import sys
from pathlib import Path
from typing import Optional


def download(dataset: str, output: str, path: Optional[str] = None):
    output_path = kagglehub.dataset_download(dataset, output_dir=output, path=path)

    print("Path to dataset files:", output_path)

if __name__ == "__main__":
    if len(sys.argv) < 2:
        raise ValueError("Destination is missing")

    ROOT = Path(__file__).resolve().parents[1]
    output_dir = str(ROOT / sys.argv[1] / "kaggle")
    dataset_name = "rounakbanik/the-movies-dataset"
    csv_path = "movies_metadata.csv"
    download(dataset_name, output_dir, path=csv_path)
