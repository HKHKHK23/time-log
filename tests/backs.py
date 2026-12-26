"""Every picture in BACKS must carry the sha256 of its page: the address changes with the page, so the worker never hands out the one before."""
import hashlib, pathlib, re, sys
root = pathlib.Path(__file__).resolve().parent.parent
found = re.findall(r"url:'([\w/.]+)',v:'(\w+)'", (root / 'index.html').read_text(encoding='utf-8'))
bad = [(u, v, h) for u, v in found for h in [hashlib.sha256((root / u).read_bytes()).hexdigest()[:8]] if h != v]
print('backs', len(found), 'wrong', bad)
sys.exit(bool(bad) or not found)
