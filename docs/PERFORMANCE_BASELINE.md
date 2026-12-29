# Performance Baseline

How long the desktop app takes to open and draw large layers. Compare new
results with these before a release, on the same computer.

```bash
npm install && npm install --prefix electron-app
npm run benchmark                    # 1,000, 10,000 and 50,000 features
npm run benchmark -- 10000           # other sizes
```

Close other programs first. The script generates random points and 12-sided
polygons over France with a fixed seed, so every run uses the same data.

## Results: 1.0.0-rc.1, 2026-12-29

13th Gen Intel(R) Core(TM) i5-1335U, 16 GB, Windows_NT 10.0.26300; median of 3 runs, ms

| Layer | File | load | pan | zoom | hide | show |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 1,000 points | 0.2 MB | 188 | 34 | 33 | 33 | 34 |
| 10,000 points | 1.6 MB | 2749 | 182 | 217 | 84 | 74 |
| 50,000 points | 8.0 MB | 7977 | 403 | 440 | 272 | 283 |
| 1,000 polygons | 0.6 MB | 175 | 35 | 49 | 36 | 30 |
| 10,000 polygons | 6.3 MB | 1408 | 171 | 163 | 106 | 61 |
| 50,000 polygons | 31.7 MB | 6660 | 1245 | 963 | 734 | 615 |

- **load**: from choosing **OK** in the Open File dialog until the layer and its
  attribute table are drawn.
- **pan**, **zoom**: until the map is redrawn, without animation.
- **hide**, **show**: the layer's checkbox.

About 33 ms is the lowest possible result, because each step waits for two
screen updates.

## What limits performance

- **Opening large layers** is the slowest step. The attribute table is built for
  every feature when a layer opens, even while the table is closed. Building it
  when it is opened, and only for the visible rows, is the next improvement to
  make.
- **50,000 polygons** take about a second to redraw. Skipping features outside
  the view with a spatial index would help.

Fixed in 0.9.0-beta.2: the attribute table compared every feature with every
other one, and each feature was a separate SVG element. With 10,000 points,
moving the map took about 9 seconds.
