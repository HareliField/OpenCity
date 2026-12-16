"""Start the standard Commonstreet server on the original Playground port."""
from pathlib import Path
import subprocess
import sys

if __name__ == "__main__":
    server = Path(__file__).resolve().parents[1] / "commonstreet/tools/serve.py"
    sys.exit(subprocess.call([sys.executable, str(server), "--port", "8743"]))
