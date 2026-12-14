"""Rebuild every dataset the site uses: `npm run data`.

Raw downloads are cached in data/raw (gitignored); delete a file there to
re-fetch it. Outputs go to src/shared/data/*.json and public/data/*.csv.
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import build_resource_curse  # noqa: E402

if __name__ == '__main__':
    print('resource curse')
    build_resource_curse.build()
