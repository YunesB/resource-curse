"""Rebuild the site data offline. Use --refresh to fetch a new snapshot."""

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from build_resource_curse import build  # noqa: E402

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--refresh', action='store_true', help='refresh all five upstream files')
    build(refresh=parser.parse_args().refresh)
