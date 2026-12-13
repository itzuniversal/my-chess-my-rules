"""Publish the game to GitHub Pages in one step.

    python publish.py "What changed"

Stamps a new version into index.html and version.json (so players' browsers load the
update right away instead of keeping a cached copy for 10 minutes), then commits
everything and pushes. GitHub Pages usually has it live within a minute.
"""
import datetime
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent
message = sys.argv[1] if len(sys.argv) > 1 else "Update the game"

version = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%d%H%M%S")
html = ROOT / "index.html"
text = html.read_text(encoding="utf8")
text, n = re.subn(r'<meta name="app-version" content="[^"]*">', f'<meta name="app-version" content="{version}">', text)
if n != 1:
    sys.exit('Could not find <meta name="app-version"> in index.html')
html.write_text(text, encoding="utf8")
(ROOT / "version.json").write_text(json.dumps({"version": version}) + "\n", encoding="utf8")


def git(*args):
    print("> git", *args)
    subprocess.run(["git", *args], cwd=ROOT, check=True)


git("add", "-A")
git("commit", "-m", message)
git("push")
print(f"\nPublished version {version}. Live at https://itzuniversal.github.io/my-chess-my-rules/ in about a minute.")
