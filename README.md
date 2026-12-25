# NexaMap

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![GitHub Stars](https://img.shields.io/github/stars/yourusername/gis-map-viewer.svg)](https://github.com/yourusername/gis-map-viewer)
[![Build Status](https://img.shields.io/github/workflow/status/yourusername/gis-map-viewer/CI)](https://github.com/yourusername/gis-map-viewer/actions)

A comprehensive, open-source GIS application for viewing, analyzing, and editing geospatial data from various sources across desktop and web. Built for GIS professionals, analysts, and developers.

## ✨ Key Features

- **📍 Multi-format Support** - Shapefile, GeoJSON, CSV, KML, GeoPackage, and more
- **🔄 Data Warehouse Integration** - Query from DuckDB, Snowflake, Databricks, Apache Iceberg
- **🗺️ Interactive Mapping** - Zoom, pan, identify, select features with intuitive controls
- **🎨 Rich Styling** - Customizable symbology with data-driven visualizations
- **✏️ Geometry Editing** - Create, modify, and delete vector features
- **🌍 WGS 84 Native** - Full support for geographic coordinate system (EPSG:4326)
- **📡 Web Services** - WMS, WFS, WMTS, REST API integration
- **🔍 Spatial Analysis** - Buffer, intersection, union, and distance operations
- **⚙️ Advanced Configuration** - Layer management, projection handling, performance tuning
- **💾 Project Management** - Save and restore complete GIS projects

## 🚀 Quick Start

### Installation

For source install and local build steps, see [INSTALLATION.md](docs/INSTALLATION.md).

For CI/CD release builds and deployment artifacts, see [RELEASE_PIPELINE.md](docs/RELEASE_PIPELINE.md). To deploy the web app, see [DEPLOYMENT.md](docs/DEPLOYMENT.md).

### Desktop App

Run the Electron desktop app locally from the repository root:

```powershell
npm install --prefix electron-app
npm run dev
```

Alternative:

```powershell
npm start
```

Notes:

- The desktop app runs from `electron-app/`.
- Desktop mode supports native dialogs, local filesystem workflows, and desktop packaging.

### Web App

Run the browser version locally from the repository root:

```powershell
npm install
npm install --prefix web-app
npm run api
```

In a second terminal:

```powershell
npm run web
```

Then open:

`http://localhost:5173/web-app/`

Notes:

- The web app uses the shared NexaMap renderer with a web platform adapter.
- `npm run api` is required for the map assistant and authentication routes.
- Local project save/open in the web app uses browser downloads/uploads rather than native desktop file dialogs.
- For Google or LinkedIn sign-in or the map assistant, set the environment variables listed in [server-api/.env.example](server-api/.env.example) before starting the API server (copy it to `server-api/.env`; the server loads that file on startup). The map assistant requires a signed-in user.

### Platform Summary

- `Desktop`: Electron app for local filesystem workflows, native dialogs, and desktop packaging
- `Web`: Browser app served through Vite with the shared NexaMap frontend and a lightweight server API

### Basic Usage

1. **Launch** the application
2. **Open Data**: File → Open Data Layer
3. **Select a file** (.shp, .geojson, .csv, etc.)
4. **Configure** import settings if needed
5. **Explore** the map with zoom and pan controls
6. **Identify** features by clicking them

For detailed instructions, see [USAGE.md](docs/USAGE.md)

## 📚 Documentation

| Document                                      | Purpose                       |
| --------------------------------------------- | ----------------------------- |
| [FEATURES.md](docs/FEATURES.md)               | Detailed feature descriptions |
| [INSTALLATION.md](docs/INSTALLATION.md)       | Setup and installation guide  |
| [WEB_VERSION_PLAN.md](docs/WEB_VERSION_PLAN.md) | Web version migration plan |
| [USAGE.md](docs/USAGE.md)                     | User guide and tutorials      |
| [API.md](docs/API.md)                         | Developer API reference       |
| [CONFIGURATION.md](docs/CONFIGURATION.md)     | Configuration and preferences |
| [TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) | Common issues and solutions   |
| [RELEASE_PIPELINE.md](docs/RELEASE_PIPELINE.md) | Build and release pipeline  |
| [CONTRIBUTING.md](docs/CONTRIBUTING.md)       | How to contribute             |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md)       | System architecture           |
| [ROADMAP.md](docs/ROADMAP.md)                 | Project roadmap               |
| [OPEN_SOURCE_ISSUES.md](docs/OPEN_SOURCE_ISSUES.md) | Starter contribution ideas |

## 🔧 System Requirements

### Minimum

- **OS**: Windows 10+, macOS 10.14+, Linux (Ubuntu 18.04+)
- **CPU**: Dual-core 2.0 GHz
- **RAM**: 4 GB
- **Storage**: 500 MB free space
- **Display**: 1280 × 720

### Recommended

- **OS**: Windows 11, macOS 12+, Ubuntu 20.04+
- **CPU**: Quad-core 2.5+ GHz
- **RAM**: 16 GB
- **GPU**: Dedicated graphics
- **Storage**: SSD with 2+ GB available

## 🌍 Supported Data Sources

### Vector Formats

- Shapefile (.shp, .shx, .dbf)
- GeoJSON (.geojson, .json)
- CSV/Excel (with latitude/longitude)
- KML/KMZ
- GeoPackage (.gpkg)

### Web Services

- WMS (Web Map Service)
- WFS (Web Feature Service)
- WMTS (Web Map Tile Service)
- REST APIs (OGC compliant)
- XYZ Tile Servers

### Data Warehouses

- **DuckDB** - In-process spatial database
- **Snowflake** - Cloud data warehouse
- **Databricks** - Delta Lake & Spark SQL
- **Apache Iceberg** - Open table format

See [SUPPORTED_FORMATS.md](docs/SUPPORTED_FORMATS.md) for complete details.

## 🔗 Integration Capabilities

### Coordinate Reference Systems

- **Native WGS 84 (EPSG:4326)** support
- Automatic CRS detection and transformation
- Support for 6000+ coordinate systems
- Projection between geographic and projected coordinates

See [CRS_SUPPORT.md](docs/CRS_SUPPORT.md) for details.

### Data Warehouse Queries

```javascript
// DuckDB example
const duckdb = new DuckDBConnector({ database: "spatial.db" });
duckdb
  .loadTable("cities", { geometryColumn: "geom" })
  .then((layer) => map.addLayer(layer));

// Snowflake example
const snowflake = new SnowflakeConnector({
  account: "xy12345.us-east-1",
  user: "gis_user",
  password: "password",
});
snowflake
  .query(`SELECT ST_ASGEOJSON(geom) FROM locations`)
  .then((features) => map.addData(features));
```

## 🎯 Use Cases

### GIS Analysis

- Visualize and analyze spatial datasets
- Perform buffer, intersection, union operations
- Identify and select features
- Create thematic maps

### Data Exploration

- Query data warehouses for geospatial insights
- Inspect CSV files with coordinates
- Preview web service layers
- Validate data quality

### Cartography

- Style layers with custom symbols
- Create graduated and classified maps
- Add labels and annotations
- Export maps as images

### Data Integration

- Load multiple data sources simultaneously
- Transform between coordinate systems
- Edit and validate geometries
- Export to standard formats

## 🤝 Contributing

We welcome contributions from everyone! Whether you're fixing bugs, adding features, improving documentation, or sharing ideas:

1. **Fork** the repository
2. **Create a branch** for your feature
3. **Make changes** and test thoroughly
4. **Submit a Pull Request**

See [CONTRIBUTING.md](docs/CONTRIBUTING.md) for detailed guidelines.

### Looking for a place to start?

We actively welcome new contributors. If you're looking for an approachable way to help:

- Browse our issue templates (Bug, Feature, and Good First Issue)
- Pick an item from [Open Source Starter Issues](docs/OPEN_SOURCE_ISSUES.md)
- Open a draft PR early and ask for feedback

If you'd like maintainers to suggest a task for your skill level, open a discussion and introduce yourself.

## 📋 Community

- **GitHub Issues**: [Report bugs, request features](https://github.com/yourusername/gis-map-viewer/issues)
- **GitHub Discussions**: [Ask questions, share ideas](https://github.com/yourusername/gis-map-viewer/discussions)
- **Discord Server**: [Join our community chat](https://discord.gg/yourserver)
- **Twitter**: [@gis_map_viewer](https://twitter.com/gis_map_viewer)
- **Email**: hello@example.com

## 🗺️ Roadmap

### Current (v1.0)

- ✅ Core mapping functionality
- ✅ Vector data support
- ✅ WMS/WFS integration
- ✅ Data warehouse connectors
- 🔄 Comprehensive documentation
- 🔄 Stable API release

### Planned (v1.1)

- 3D visualization
- Advanced spatial analysis
- Raster processing
- Plugin system

### Future (v2.0)

- Cloud-native architecture
- Real-time collaboration
- Mobile companion app
- AI-powered features

See [ROADMAP.md](docs/ROADMAP.md) for complete details.

## 📄 License

This project is licensed under the **MIT License** - see [LICENSE](LICENSE) file for details.

MIT License allows:

- ✅ Commercial use
- ✅ Modification
- ✅ Distribution
- ✅ Private use
- ⚠️ Must include license notice

## 🙏 Acknowledgments

Built with remarkable open-source projects:

**Geospatial Libraries**: GDAL/OGR, GEOS, Proj4  
**Mapping**: Leaflet, OpenLayers, Mapbox GL JS  
**Data**: DuckDB, Apache Arrow, PostGIS  
**Community**: QGIS, PostGIS, and OSGeo projects

## 💬 Contact & Support

- **Issues & Bugs**: [GitHub Issues](https://github.com/yourusername/gis-map-viewer/issues)
- **Questions**: [GitHub Discussions](https://github.com/yourusername/gis-map-viewer/discussions)
- **Security**: [SECURITY.md](docs/SECURITY.md)
- **Email**: support@example.com

---

**Repository**: https://github.com/yourusername/gis-map-viewer  
**Latest Release**: v1.0.0-beta  
**Last Updated**: February 2026

Made with ❤️ by the GIS Map Viewer community
