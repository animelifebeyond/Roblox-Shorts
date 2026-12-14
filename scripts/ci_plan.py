"""Splits a render into equal frame ranges so GitHub can render them on several machines at once.
usage: python scripts/ci_plan.py projects/<name>/final.json <chunks>      -> prints the matrix JSON"""
import sys, json, math
d = json.load(open(sys.argv[1], encoding="utf-8"))
n = int(sys.argv[2])
total = sum(s["frames"] for s in d["shots"]["shots"])
n = max(1, min(n, total // 60 or 1))            # never chunks shorter than 2 seconds
size = math.ceil(total / n)
chunks = [{"i": i, "range": f"{i * size}-{min(total, (i + 1) * size) - 1}"} for i in range(n) if i * size < total]
print(json.dumps({"include": chunks, "total": total}))
