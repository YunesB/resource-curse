"""Package the published CSVs with stable names, timestamps and ordering."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

DATA = Path(__file__).resolve().parents[1] / 'public/data'


def build():
    files = sorted(DATA.glob('resource-curse-*.csv'))
    if not files:
        raise FileNotFoundError('No published data to package')
    with ZipFile(DATA / 'kern-data.zip', 'w') as out:
        for file in files:
            out.writestr(ZipInfo(file.name), file.read_bytes(), compress_type=ZIP_DEFLATED)


if __name__ == '__main__':
    build()
