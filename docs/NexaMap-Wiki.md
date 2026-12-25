# NexaMap Wiki

Welcome to the NexaMap project wiki.

NexaMap is an open-source GIS platform focused on accessible geospatial learning, spatial analytics, and AI-ready GIS workflows.

---

# 🌍 Vision

The mission of NexaMap is to democratize GIS education and spatial technology by creating a lightweight, AI-ready GIS ecosystem.

We aim to make geospatial learning accessible for:

- Students
- Educators
- Researchers
- Developers
- Open-source communities
- Low-bandwidth and underserved regions

---

# 🚀 Core Features

## 🗺️ Interactive GIS Mapping

- Layer management
- Feature inspection
- Zoom & pan
- Spatial navigation
- Thematic visualization

## 📊 Spatial Analysis

- Buffer analysis
- Select by location (intersects, contains, within, touches, shared boundary)
- Geometry and attribute editing

Overlay tools (intersection, union) and measurement are on the
[roadmap](ROADMAP.md).

## 📂 Data Format Support

Supported today:

- GeoJSON
- Shapefile
- ArcGIS REST MapServer and FeatureServer layers

KML, GeoPackage and CSV point import are planned. See
[SUPPORTED_FORMATS.md](SUPPORTED_FORMATS.md).

## ☁️ Modern Data Integrations

An experimental connector library for these platforms is included in
`server-api/connectors/cloud-data/` but is not yet connected to the app:

- Snowflake
- Databricks
- Apache Iceberg (REST catalog)

## 🤖 AI-Ready Architecture

Available now: a map assistant chat that answers questions about the loaded
layers (OpenAI, with your own API key).

Planned GeoAI capabilities include:

- Natural language spatial queries
- Agentic GIS workflows
- AI-assisted spatial analysis

---

# 🏗️ Architecture

NexaMap uses a modular architecture built with:

- Electron (desktop) and a Vite-served web app
- Plain JavaScript with Leaflet, Turf, proj4js and Esri Leaflet
- Shared map code with web and desktop platform adapters
- A small Node.js API server for the web app

The architecture is designed for extensibility and future plugin support.

---

# 📚 Educational Focus

NexaMap is designed to support:

- Offline GIS learning
- Portable classroom environments
- Self-paced GIS education
- Real-world spatial datasets
- Open-source educational workflows

---

# 🌐 Roadmap

Future roadmap areas include:

- 3D GIS visualization
- Real-time GIS streaming
- GeoAI workflows
- Plugin ecosystem
- Spatial SQL tooling
- Educational tutorials
- Offline-first AI models

---

# 🤝 Contributing

We welcome contributions from:

- GIS developers
- Frontend engineers
- GeoAI researchers
- Educators
- Students
- Open-source contributors

Ways to contribute:

- Documentation
- UI/UX improvements
- Spatial analysis modules
- Performance optimization
- Educational content
- Testing and bug fixes

---

# 🔗 Links

## GitHub Repository
https://github.com/vkondepati/nexamap

## Demo Video
https://www.youtube.com/watch?v=xeQJm8oYbys

---

# 🌍 Community

If you are passionate about GIS, AI, spatial analytics, or open-source education, we would love your support and collaboration.

Together we can build the future of accessible geospatial technology.
