import json
import sys
from pathlib import Path


def minify(input_path, output_path):
    with open(input_path, "r") as f:
        data_dict = json.load(f)

    with open(output_path, "w") as f:
        json.dump(data_dict, f, separators=(',', ':'))

if __name__ == '__main__':
    if len(sys.argv) < 2:
        raise ValueError("Json Name is missing")

    json_name = sys.argv[1]
    ROOT = Path(__file__).resolve().parents[1]
    original_json = ROOT / "data" / f"{json_name}.json"
    output_json = ROOT / "data" / f"{json_name}_min.json"
    minify(original_json, output_json)
