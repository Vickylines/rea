"""Build or verify the offline field guide with Python and Node.js."""
from argparse import ArgumentParser
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

folder = Path(__file__).resolve().parent
target = folder / "Leaves.zip"
parser = ArgumentParser(description=__doc__)
parser.add_argument("--check", action="store_true", help="check an existing download")
args = parser.parse_args()
with TemporaryDirectory() as temp:
    output = Path(temp) / "leaves.html"
    run(["node", str(folder / "build.mjs"), str(output)], check=True)
    content = {"leaves.html": output.read_bytes(),
               "field-notes.pdf": (folder / "field-notes.pdf").read_bytes(),
               "practice.pdf": (folder / "practice.pdf").read_bytes()}

if not args.check:
    with ZipFile(target, "w") as download:
        for name, data in content.items():
            item = ZipInfo(name, (2026, 12, 30, 0, 0, 0))
            download.writestr(item, data, compress_type=ZIP_DEFLATED, compresslevel=9)

with ZipFile(target) as download:
    if download.namelist() != list(content) or any(download.read(k) != v for k, v in content.items()):
        raise SystemExit("Rebuild Leaves.zip with python download.py")
print("Leaves.zip matches the local page and both print samples")
