"""
Reference prototype and benchmark for the NexaMap spatial-graph layer.

Implements the algorithms of the paper (spatial seeding, exposure and cut
propagation, edge-only disruptions, feasibility-constrained alternative
ranking) on a synthetic, deterministic supply network and reports the
measurements used in Table IV of the manuscript.

    pip install shapely numpy
    python nexamap_sg_bench.py            # prints results + writes results.json

Seeds are fixed; results are reproducible up to hardware-dependent timings.
"""
import json, math, platform, random, statistics, time
from collections import deque
import numpy as np
import shapely
from shapely import STRtree, Point, LineString

EXTENT = (2000.0, 1500.0)                 # km, projected plane
MIX = [("supplier", .30), ("port", .05), ("plant", .10),
       ("warehouse", .20), ("customer", .35)]
FLOW = [("supplier", "port", 3, (1, 1)),   # tail type, head type, k-nearest, #in-edges
        ("port", "plant", 4, (1, 2)),
        ("plant", "warehouse", 4, (1, 2)),
        ("warehouse", "customer", 3, (1, 1))]
ROUTE_GEOM_FRACTION = 0.7
LANE_LIMIT_KM = 600.0                      # max length of a new substitute lane
W = dict(dist=.4, cost=.3, cap=.2, risk=.1)  # ranking weights (sum to 1)


# ---------------------------------------------------------------- generator
def generate(n, seed):
    rng = np.random.default_rng(seed)
    types, xy = [], []
    # facilities cluster around 25 regional centres
    centres = rng.uniform((0, 0), EXTENT, size=(25, 2))
    for t, frac in MIX:
        m = max(3, int(n * frac))
        c = centres[rng.integers(0, 25, m)]
        p = np.clip(c + rng.normal(0, 90, (m, 2)), (0, 0), EXTENT)
        types += [t] * m
        xy.append(p)
    xy = np.vstack(xy)
    V = len(types)
    idx_by_type = {t: np.array([i for i in range(V) if types[i] == t]) for t, _ in MIX}
    edges = []
    for tail_t, head_t, k, (lo, hi) in FLOW:
        tails = idx_by_type[tail_t]
        tree = STRtree([Point(*xy[i]) for i in tails])
        heads = idx_by_type[head_t]
        if tail_t == "supplier":  # each supplier ships to one of its nearest ports
            ptree = STRtree([Point(*xy[i]) for i in heads])
            for s in tails:
                near = _knn(ptree, heads, xy, s, k)
                edges.append((int(s), int(rng.choice(near))))
            continue
        for h in heads:
            near = _knn(tree, tails, xy, h, k)
            for u in rng.choice(near, size=min(len(near), rng.integers(lo, hi + 1)),
                                replace=False):
                edges.append((int(u), int(h)))
    cap = rng.uniform(80, 160, V)          # capacity units
    load = cap * rng.uniform(.45, .9, V)   # current utilisation
    has_geom = rng.random(len(edges)) < ROUTE_GEOM_FRACTION
    return dict(types=types, xy=xy, edges=edges, cap=cap, load=load,
                has_geom=has_geom, idx_by_type=idx_by_type)


def _knn(tree, ids, xy, q, k):
    r = 60.0
    while True:
        hits = tree.query(Point(*xy[q]).buffer(r))
        if len(hits) >= k or r > 4000:
            break
        r *= 1.6
    cand = ids[hits]
    d = np.hypot(*(xy[cand] - xy[q]).T)
    return cand[np.argsort(d)[:k]]


def build_index(G):
    V = len(G["types"]); xy = G["xy"]
    out_adj = [[] for _ in range(V)]; in_adj = [[] for _ in range(V)]
    for eid, (u, v) in enumerate(G["edges"]):
        out_adj[u].append(eid); in_adj[v].append(eid)
    node_geoms = shapely.points(xy)
    geom_eids = np.flatnonzero(G["has_geom"])
    edge_geoms = shapely.linestrings(
        [[xy[G["edges"][e][0]], xy[G["edges"][e][1]]] for e in geom_eids])
    return dict(out=out_adj, inn=in_adj, node_geoms=node_geoms,
                node_tree=STRtree(node_geoms), geom_eids=geom_eids,
                edge_geoms=edge_geoms, edge_tree=STRtree(edge_geoms))


# ---------------------------------------------------------------- seeding
def seed_indexed(I, H):
    n_c = I["node_tree"].query(H); e_c = I["edge_tree"].query(H)
    SV = n_c[shapely.intersects(I["node_geoms"][n_c], H)]
    SE = I["geom_eids"][e_c[shapely.intersects(I["edge_geoms"][e_c], H)]]
    return set(SV.tolist()), set(SE.tolist()), len(n_c) + len(e_c)


def seed_scan(I, H):
    SV = np.flatnonzero(shapely.intersects(I["node_geoms"], H))
    SE = I["geom_eids"][shapely.intersects(I["edge_geoms"], H)]
    return set(SV.tolist()), set(SE.tolist()), len(I["node_geoms"]) + len(I["edge_geoms"])


# ---------------------------------------------------------------- propagation
def exposure(G, I, SV, SE, use_edges=True):
    """Reachability semantics, Eq. (4): any disrupted predecessor exposes v."""
    E = G["edges"]
    seen = set(SV); q = deque(SV)
    if use_edges:
        for e in SE:
            v = E[e][1]
            if v not in seen:
                seen.add(v); q.append(v)
    visited_edges = 0
    while q:
        u = q.popleft()
        for e in I["out"][u]:
            visited_edges += 1
            v = E[e][1]
            if v not in seen:
                seen.add(v); q.append(v)
    return seen, visited_edges


def cut(G, I, SV, SE):
    """Supply-loss semantics, Eq. (5): v is cut when every in-edge is disrupted."""
    E = G["edges"]
    live = [len(I["inn"][v]) for v in range(len(G["types"]))]
    dead_e = set(); cutset = set(SV); q = deque(SV)

    def kill(e):
        if e in dead_e:
            return
        dead_e.add(e); v = E[e][1]; live[v] -= 1
        if live[v] == 0 and v not in cutset:
            cutset.add(v); q.append(v)
    for e in SE:
        kill(e)
    while q:
        u = q.popleft()
        for e in I["out"][u]:
            kill(e)
    return cutset


# ---------------------------------------------------------------- alternatives
REASON = {}
def alternatives(G, I, H, d, exposed, SV, R=300.0):
    """Return (GIS-only pick, whether it is graph-feasible, best-ranked feasible pick)."""
    xy, t = G["xy"], G["types"][d]
    hits = I["node_tree"].query(Point(*xy[d]).buffer(R))
    cand = [int(c) for c in hits if G["types"][c] == t and c != d]
    if not cand:
        return None, False, None
    dist = {c: math.dist(xy[c], xy[d]) for c in cand}
    # GIS-only baseline: nearest same-type facility outside the hazard polygon
    outside = [c for c in cand if not H.intersects(Point(*xy[c]))]
    if not outside:
        return None, False, None
    nearest = min(outside, key=dist.get)
    # successors hit directly by H cannot be served by any substitute
    succ = [G["edges"][e][1] for e in I["out"][d] if G["edges"][e][1] not in SV]
    pred = [G["edges"][e][0] for e in I["inn"][d]]
    need = G["load"][d]
    feas = []
    for c in cand:
        if c in exposed:                                   # network-exposed
            REASON[c] = "exposed"; continue
        if G["cap"][c] - G["load"][c] < 0.5 * need:        # capacity rule
            REASON[c] = "capacity"; continue
        if I["inn"][c] and all(G["edges"][e][0] in exposed for e in I["inn"][c]):
            REASON[c] = "supply"; continue                 # no live inbound supply
        lanes = [LineString([xy[c], xy[s]]) for s in succ] + \
                [LineString([xy[p], xy[c]]) for p in pred if p not in exposed]
        if any(l.length > LANE_LIMIT_KM or l.intersects(H) for l in lanes):
            REASON[c] = "lane"; continue                   # lane infeasible
        # incremental lane length: substitute lanes minus the lanes they replace
        dcost = sum(l.length for l in lanes) - sum(
            math.dist(xy[d], xy[s]) for s in succ) - sum(
            math.dist(xy[p], xy[d]) for p in pred if p not in exposed)
        feas.append((c, dist[c], dcost, (G["cap"][c] - G["load"][c]) / G["cap"][c],
                     H.distance(Point(*xy[c]))))
    feas_ids = {f[0] for f in feas}
    if not feas:
        return nearest, False, None
    arr = np.array([f[1:] for f in feas], float)
    mn, mx = arr.min(0), arr.max(0); span = np.where(mx > mn, mx - mn, 1)
    z = (arr - mn) / span
    score = W["dist"] * z[:, 0] + W["cost"] * z[:, 1] + \
        W["cap"] * (1 - z[:, 2]) + W["risk"] * (1 - z[:, 3])
    return nearest, nearest in feas_ids, feas[int(np.argmin(score))][0]


# ---------------------------------------------------------------- experiments
def hazards(rng, k, radius):
    return [Point(*rng.uniform((200, 200), (EXTENT[0] - 200, EXTENT[1] - 200)))
            .buffer(radius, 32) for _ in range(k)]


def med(xs):
    return statistics.median(xs)


def p95(xs):
    return float(np.percentile(xs, 95))


def run():
    res = dict(env=dict(python=platform.python_version(), shapely=shapely.__version__,
                        cpu=platform.processor() or platform.machine()), scale=[], alt={})
    for n in (1_000, 10_000, 100_000):
        G = generate(n, seed=7); I = build_index(G)
        rng = np.random.default_rng(11)
        Hs = hazards(rng, 40, 100.0)
        rows = dict(t_idx=[], t_scan=[], cand_idx=[], cand_scan=[], t_bfs=[],
                    t_e2e=[], visited=[], seeds=[], exp=[], exp_noedge=[], cutn=[])
        for H in Hs:
            t0 = time.perf_counter(); SV, SE, ci = seed_indexed(I, H); t1 = time.perf_counter()
            _, _, cs = seed_scan(I, H); t2 = time.perf_counter()
            ex, ve = exposure(G, I, SV, SE); t3 = time.perf_counter()
            exn, _ = exposure(G, I, SV, SE, use_edges=False)
            ct = cut(G, I, SV, SE)
            rows["t_idx"].append((t1 - t0) * 1e3); rows["t_scan"].append((t2 - t1) * 1e3)
            rows["cand_idx"].append(ci); rows["cand_scan"].append(cs)
            rows["t_bfs"].append((t3 - t2) * 1e3); rows["t_e2e"].append((t1 - t0 + t3 - t2) * 1e3)
            rows["visited"].append(len(ex)); rows["seeds"].append(len(SV) + len(SE))
            rows["exp"].append(len(ex)); rows["exp_noedge"].append(len(exn)); rows["cutn"].append(len(ct))
        V, Ecount = len(G["types"]), len(G["edges"])
        tot_exp = sum(rows["exp"]); tot_seeded_only = sum(rows["exp_noedge"])
        res["scale"].append(dict(
            V=V, E=Ecount,
            seed_idx_ms=med(rows["t_idx"]), seed_idx_p95=p95(rows["t_idx"]),
            seed_scan_ms=med(rows["t_scan"]), seed_scan_p95=p95(rows["t_scan"]),
            cand_idx=med(rows["cand_idx"]), cand_scan=med(rows["cand_scan"]),
            bfs_ms=med(rows["t_bfs"]), e2e_ms=med(rows["t_e2e"]), e2e_p95=p95(rows["t_e2e"]),
            visited_frac=med(v / V for v in rows["visited"]),
            edge_only_share=(tot_exp - tot_seeded_only) / max(tot_exp, 1),
            cut_over_exposed=sum(rows["cutn"]) / max(tot_exp, 1)))
        print(res["scale"][-1])
        if n == 10_000:
            res["alt"] = {}
            for sem in ("exposure", "cut"):
                nn_bad = tot = changed = none = 0; why = {}
                rng2 = np.random.default_rng(23)
                for H in hazards(rng2, 200, 100.0):
                    SV, SE, _ = seed_indexed(I, H)
                    ex = exposure(G, I, SV, SE)[0] if sem == "exposure" else cut(G, I, SV, SE)
                    for d in SV:
                        if G["types"][d] not in ("port", "plant", "warehouse"):
                            continue
                        nearest, nfeas, best = alternatives(G, I, H, d, ex, SV)
                        if nearest is None:
                            continue
                        tot += 1
                        nn_bad += not nfeas
                        if not nfeas:
                            r = REASON.get(nearest, "?"); why[r] = why.get(r, 0) + 1
                        none += best is None
                        changed += best is not None and best != nearest
                res["alt"][sem] = dict(cases=tot, gis_pick_infeasible=nn_bad / tot,
                                       no_feasible=none / tot, ranking_changed=changed / tot,
                                       reasons={k: v / max(nn_bad, 1) for k, v in why.items()})
                print(sem, res["alt"][sem])
    with open("results.json", "w") as f:
        json.dump(res, f, indent=2)
    return res


if __name__ == "__main__":
    run()
