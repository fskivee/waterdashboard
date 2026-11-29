"""build-data: turn the committed snapshot into the site's data."""

import argparse
import time
from pathlib import Path

from .build import build

REPO_ROOT = Path(__file__).resolve().parents[3]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, default=REPO_ROOT / "data",
                        help="raw snapshot directory (default: data/)")
    parser.add_argument("--out", type=Path, default=REPO_ROOT / "frontend" / "public" / "data",
                        help="output directory (default: frontend/public/data/)")
    args = parser.parse_args()

    started = time.perf_counter()
    index = build(args.data, args.out)
    elapsed = time.perf_counter() - started
    print(f"{len(index['stations'])} Stations, as of {index['asOf']}, "
          f"written to {args.out} in {elapsed:.1f}s")


if __name__ == "__main__":
    main()
