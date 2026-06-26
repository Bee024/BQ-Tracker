# BigQuery Release Notes Dashboard & Tweet Composer

An ultra-modern, dark-themed dashboard that aggregates Google Cloud BigQuery release notes and assists in drafting and sharing updates directly to Twitter/X.

## Features

- **Automated RSS Ingestion**: Pulls live updates from the official Google Cloud BigQuery Atom feed.
- **Granular Update Segmentation**: Segments single entries into distinct categorized cards (`Feature`, `Change`, `Announcement`, `Issue`).
- **Interactive Filtering & Search**: Filter updates by category, search with real-time text matching, and sort chronologically.
- **GCP Statistics Breakdown**: Real-time counters showing the volume of features, issues, changes, and announcements.
- **Cache Optimization**: Employs a 5-minute memory cache to prevent rate-limiting, with a force-refresh capability.
- **Tweet Composer Modal**:
  - Includes preset style templates: *Exciting* (Rocket theme), *Informative* (Formal), *Technical* (Developer focus), or *Custom*.
  - Displays remaining character count against standard Twitter limits (280 characters).
  - Integrates an SVG circular progress indicator that turns amber/red when approaching/exceeding character limits.
  - Connects to official Twitter Web Intents to open prepared drafts on Twitter/X in a single click.

## Quick Start

### Prerequisites
Ensure you have **Python 3.12+** installed on your system.

### 1. Install Dependencies
Install the required packages using pip:
```bash
pip install flask requests beautifulsoup4
```

### 2. Run the Application
Start the Flask development server:
```bash
python app.py
```

### 3. Open Dashboard
Open your preferred browser and navigate to:
```
http://127.0.0.1:5000
```

## Project Directory Structure

```text
├── app.py                  # Python Flask server and RSS parsing engine
├── templates/
│   └── index.html          # Dashboard HTML layout and Tweet modal structure
├── static/
│   ├── css/
│   │   └── style.css       # Responsive glassmorphism styling and animation stylesheets
│   └── js/
│       └── main.js         # State controller, filters, and Tweet composer logics
└── README.md               # Project documentation
```
