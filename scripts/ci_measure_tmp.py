"""TEMPORARY: break down what the saved Windows build contains. Removed before review."""
import collections, os, subprocess, sys, tempfile
target, home = sys.argv[1], sys.argv[2]
ws = {d for d in os.listdir("crates")}
groups = collections.defaultdict(list); seen = {}
size = collections.Counter(); links = collections.Counter(); pk = collections.Counter(); biggest = []
def kind(p):
    b = os.path.basename(p); e = os.path.splitext(b)[1].lower()
    return b, e
def classify(p):
    q = p.replace("\\", "/"); b, e = kind(q)
    if "/registry/" in q: return "crate downloads and source" + (" (duckdb)" if "duckdb" in q else "")
    if not q.startswith(target.replace("\\", "/")): return "other cargo home"
    if "/debug/build/" in q:
        pkg = q.split("/debug/build/")[1].split("/")[0]
    else: pkg = b
    own = pkg in ws or any(pkg.replace("_", "-").startswith(w) for w in ws)
    script = b.startswith(("build-script", "build_script"))
    if "duckdb" in pkg: who = "duckdb"
    elif own: who = "our code"
    else: who = "dependencies"
    if script: what = "build scripts"
    elif e == ".exe": what = "programs (exe)"
    elif e == ".pdb": what = "debug info (pdb)"
    elif e in (".rlib", ".lib", ".a"): what = "libraries " + e
    elif e in (".o", ".obj"): what = "object files"
    elif e == ".rmeta": what = "metadata rmeta"
    elif e in (".cpp", ".hpp", ".h", ".c", ".cc"): what = "extracted source"
    elif e in (".dll", ".exp"): what = "macros dll"
    else: what = "other"
    return who + ": " + what
for root in (target, os.path.join(home, "registry"), os.path.join(home, "git")):
    for d, _, fs in os.walk(root):
        for f in fs:
            p = os.path.join(d, f); st = os.stat(p); g = classify(p)
            key = (st.st_dev, st.st_ino)
            if st.st_nlink > 1 and key in seen: links[g] += st.st_size; continue
            seen[key] = p; groups[g].append(p); size[g] += st.st_size; biggest.append((st.st_size, p))
            q = p.replace("\\", "/")
            if "/debug/build/" in q:
                r = q.split("/debug/build/")[1].split("/"); pk[r[0]] += st.st_size
print("files", sum(map(len, groups.values())), "raw GB", round(sum(size.values()) / 1e9, 2))
tar = r"C:\Program Files\Git\usr\bin\tar.exe" if os.name == "nt" else "tar"
total = 0
print(f"{'group':44}{'files':>8}{'raw MB':>10}{'packed MB':>11}{'extra hardlinked MB':>21}")
for g, _ in size.most_common():
    with tempfile.NamedTemporaryFile("w", delete=False, suffix=".txt", newline="\n", encoding="utf-8") as t:
        t.write("\n".join(p.replace("\\", "/") for p in groups[g]) + "\n")
    out = t.name + ".tzst"
    if size[g] > 20e6 and '--raw' not in sys.argv:
        a = [tar, "--posix", "-cf", out.replace("\\", "/"), "-P", "--files-from", t.name.replace("\\", "/"), "--force-local", "--use-compress-program", "zstd -T0"]
        subprocess.run(a, check=True); z = os.path.getsize(out); os.remove(out)
    else: z = 0
    total += z
    print(f"{g:44}{len(groups[g]):8}{size[g]/1e6:10.0f}{z/1e6:11.0f}{links[g]/1e6:21.0f}", flush=True)
print("packed total MB", round(total / 1e6))
print("by package:", [(k, round(v / 1e6)) for k, v in pk.most_common(15)])
for s, p in sorted(biggest, reverse=True)[:40]: print(round(s / 1e6), p)
u = os.path.join(target, "debug", "build")
for k in ("libduckdb-sys", "duckdb", "cd-core", "cd-cli", "cd-workflow"):
    if os.path.isdir(os.path.join(u, k)): print(k, "unit folders", len(os.listdir(os.path.join(u, k))))
