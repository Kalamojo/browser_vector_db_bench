import kagglehub
import sys
from pathlib import Path


def download(output: str):
    path = kagglehub.dataset_download("abdallahwagih/books-dataset", output_dir=output)

    print("Path to dataset files:", path)

if __name__ == "__main__":
    if len(sys.argv) < 2:
        raise ValueError("Destination is missing")

    ROOT = Path(__file__).resolve().parents[1]
    output_dir = str(ROOT / sys.argv[1])
    download(output_dir)
