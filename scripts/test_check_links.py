"""Tests for scripts/check_links.py, against a small site of its own. No network needed.  python3 scripts/test_check_links.py"""
import datetime, http.server, threading
import check_links as c

class Site(http.server.BaseHTTPRequestHandler):
    def answer(self):
        path = self.path
        code = {"/good": 200, "/": 200, "/with%20space": 200, "/gone": 404, "/refused": 403, "/broken": 500, "/moved": 302, "/head-lies": 404 if self.command == "HEAD" else 200}.get(path, 404)
        self.send_response(code)
        if code == 302: self.send_header("Location", "/")
        self.send_header("Content-Length", "0"); self.end_headers()
    do_GET = do_HEAD = answer
    def log_message(self, *a): pass

server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Site)
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}"
want = {"/good": 200, "/with space": 200, "/head-lies": 200, "/gone": 404, "/refused": 403, "/broken": 500, "/moved": "leads to the front page"}
res = c.check([base + p for p in want])
assert {u[len(base):]: r for u, r in res.items()} == want, res
closed = "http://127.0.0.1:9/x"
res[closed] = c.status(closed); assert res[closed].startswith("URLError"), res[closed]
rows = [("entry", "s1", u, "") for u in res]
text = "\n".join(c.report(rows, res, datetime.date(2026, 1, 1)))
assert "Checked 8 links on 2026-01-01. 3 opened, 2 are gone, 0 are gone but have an archived copy beside them, 2 did not open, 0 have an incomplete certificate, and 1 are on sites that turn programs away." in text, text
gone, unsure = text.index("### Gone"), text.index("### Did not open")
assert gone < text.index("/gone") < unsure and gone < text.index("/moved") < unsure < text.index("/broken")

kept = "\n".join(c.report([(e, s, u, "https://web.archive.org/x") for e, s, u, _ in rows], res, datetime.date(2026, 1, 1)))
assert "0 are gone, 2 are gone but have an archived copy" in kept, kept
assert c.report([("e", "s1", "https://a.example/x", "")], {"https://a.example/x": "URLError: certificate verify failed: unable to get local issuer"}, datetime.date(2026, 1, 1))[3].count("1 have an incomplete certificate")

# A site that stops answering is left alone after five tries, and one answer starts the count again.
asked = []
def silent(u): asked.append(u); return 200 if u == 3 else "URLError: timed out"
out = c.visit(range(20), silent)
assert asked == list(range(9)) and out[8].startswith("URLError") and out[9] == out[19] == c.QUIET, (asked, out)
assert c.visit(["a", "b"], lambda u: 200, limit=-1) == {"a": c.SLOW, "b": c.SLOW}

# Every file is read, pictures and licenses are not taken for sources, and nothing that is not an address comes out.
rows = list(c.entries()); seen = {r[0] for r in rows}
for f in c.MORE: assert f.removesuffix(".json") in seen, f
assert all(u.startswith("http") for _, _, u, _ in rows) and not any("creativecommons.org/licenses" in u for _, _, u, _ in rows)

# A computer without a network must not write a report that calls every link dead.
path = c.ROOT / "docs" / "link-report.md"; before = path.read_bytes()
c.check, c.sys.argv = lambda urls: {u: "URLError: no network" for u in urls}, ["check_links.py"]
try: c.main(); raise AssertionError("wrote a report without a network")
except SystemExit as e: assert "network" in str(e)
assert path.read_bytes() == before
print("Passed")
