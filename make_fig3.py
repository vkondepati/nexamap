"""Builds Fig. 3 of the manuscript from results.json (run nexamap_sg_bench.py first)."""
import json
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt

r = json.load(open("results.json"))
plt.rcParams.update({"font.family": "serif", "font.size": 8, "axes.linewidth": .6,
                     "mathtext.fontset": "dejavuserif",
                     "xtick.labelsize": 8, "ytick.labelsize": 8})
fig, (a, b) = plt.subplots(1, 2, figsize=(3.45, 2.5),
                           gridspec_kw=dict(width_ratios=[1.15, 1]))
V = [s["V"] for s in r["scale"]]
a.loglog(V, [s["seed_scan_ms"] for s in r["scale"]], "s--", ms=3.5, lw=1, c="0.5", label="seed, scan")
a.loglog(V, [s["seed_idx_ms"] for s in r["scale"]], "o-", ms=3.5, lw=1, c="C0", label="seed, R-tree")
a.loglog(V, [s["e2e_ms"] for s in r["scale"]], "^-", ms=3.5, lw=1, c="C3", label="end-to-end p50")
a.loglog(V, [s["e2e_p95"] for s in r["scale"]], "^:", ms=3.5, lw=1, c="C3", label="end-to-end p95")
a.set_xlabel("facilities $|V|$"); a.set_ylabel("latency (ms)", labelpad=1)
a.set_title("(a) query latency", fontsize=8)
a.legend(frameon=False, fontsize=7.5, loc="upper center", bbox_to_anchor=(0.45, -0.40),
         ncol=1, handlelength=1.8, labelspacing=.2, borderaxespad=0)

labels = ["$X=I^{+}$", "$X=C$"]
keys = [("exposed", "exposed/cut", "C3", "///"), ("capacity", "capacity", "C1", ".."),
        ("lane", "lane", "C0", "")]
bottom = [0, 0]
for k, lab, col, hat in keys:
    vals = [100 * r["alt"][sem]["gis_pick_infeasible"] * r["alt"][sem]["reasons"].get(k, 0)
            for sem in ("exposure", "cut")]
    b.bar(labels, vals, bottom=bottom, color=col, width=.6, label=lab, hatch=hat,
          edgecolor="white", lw=0)
    bottom = [x + y for x, y in zip(bottom, vals)]
for i, t in enumerate(bottom):
    b.text(i, t + 2, f"{t:.1f}%", ha="center", fontsize=8)
b.set_ylim(0, 105); b.set_yticks([0, 25, 50, 75, 100])
b.set_ylabel("infeasible GIS picks (%)", labelpad=1)
b.set_title("(b) rejection causes", fontsize=8, loc="center", x=0.45)
b.legend(frameon=False, fontsize=7.5, loc="upper center", bbox_to_anchor=(0.5, -0.2),
         ncol=1, handlelength=1.2, labelspacing=.2, borderaxespad=0)
for ax in (a, b):
    ax.spines[["top", "right"]].set_visible(False)
fig.tight_layout(pad=.2, w_pad=1.0)
fig.savefig("fig3_results.pdf", bbox_inches="tight", pad_inches=.02); fig.savefig("fig3_results.png", dpi=300, bbox_inches="tight", pad_inches=.02)
