# RescueNet — HeatWatch

**Heatwave early warning and thermal stress monitoring for Pune, Maharashtra**

RescueNet (HeatWatch) is a collaborative hackathon prototype that combines weather information, ward-level risk assessments, thermal stress estimates and citizen reports into a single platform. It is designed to help citizens understand local heat conditions and support municipal heatwave preparedness through a web dashboard and a mobile application.

## Problem statement

City-wide weather forecasts do not always show how heat exposure varies across neighborhoods. Local conditions, outdoor activity and access to shade, drinking water and cooling facilities can affect people's heat-related risks. HeatWatch explores how location-specific information and citizen feedback can support more informed preparedness and planning.

## Objectives

- Present current and forecast weather conditions at a local level.
- Estimate thermal stress and explain factors contributing to heat risk.
- Visualize ward-level heat conditions and identify priority areas.
- Provide a citizen-facing interface for heat checks, surveys and alerts.
- Support municipal planning through risk summaries and suggested response actions.

## Key features

### Municipal dashboard

- City-wide and ward-level heat risk summaries
- Interactive heat risk map and location details
- Five-day weather forecast and hourly heat trends
- Estimated heat index, wet-bulb globe temperature (WBGT) and UTCI
- Explainable, rule-based heat intelligence and ward prioritization
- Suggested response actions, municipal summaries and alert management
- Survey and field-observation information

### Citizen application

- Local weather and heat risk information
- Heat checks and field-observation submissions
- Citizen surveys about exposure, shade, water and cooling facilities
- Alerts, onboarding and a demo user profile
- Responsive mobile interface with Android integration

### Backend

- FastAPI endpoints for weather, forecasts, thermal estimates and risk scoring
- Open-Meteo weather integration
- Rule-based risk analysis, explanations and recommendations
- Local JSON persistence for surveys and observations
- SMS and WhatsApp provider integration with simulated delivery when credentials are not configured

## Technology stack

| Layer | Technologies |
| --- | --- |
| Web frontend | React, TypeScript, Vite, Tailwind CSS |
| Mobile frontend | React, TypeScript, Capacitor, Android, React Router |
| User interface | Lucide icons, Framer Motion |
| Mapping | Leaflet, React Leaflet |
| Backend | Python, FastAPI, Pydantic, Uvicorn |
| External data | Open-Meteo weather and air quality APIs |
| Storage | Local JSON files and browser local storage |
| HTTP clients | Fetch, Axios, HTTPX |

## System architecture

```mermaid
flowchart TD
    A[Municipal web dashboard] --> C[FastAPI backend]
    B[Citizen mobile application] --> C
    C --> D[Weather and forecast services]
    D --> E[Open-Meteo API]
    C --> F[Thermal stress and risk analysis]
    C --> G[Surveys and observations]
    G --> H[Local JSON storage]
    C --> I[Alert and notification providers]
    B --> J[Local storage and fallback data]
```

## Project structure

```text
RescueNet/
├── backend/
│   ├── main.py               # FastAPI application
│   ├── models/               # Data models and validation
│   ├── routes/               # API endpoints
│   ├── services/             # Weather, risk, alerts and data processing
│   ├── tests/                # Backend test files
│   └── requirements.txt
├── frontend/                 # Municipal web dashboard and responsive UI
├── heatwatch-mobile/          # Citizen mobile/web app and Android project
└── README.md
```

## Getting started

The following local development commands are based on the repository configuration. Dependency installation, builds and Android execution may require additional environment-specific setup and have not been independently verified.

### Prerequisites

- Git
- Python and pip compatible with the backend dependencies
- Node.js and npm compatible with both frontend projects
- Android Studio and the appropriate Android SDK (optional, for Android builds)

### 1. Clone the repository

```bash
git clone https://github.com/wankhedejaya48-arch/RescueNet.git
cd RescueNet
```

### 2. Start the backend

From the repository root:

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:

- Windows PowerShell: `.\.venv\Scripts\Activate.ps1`
- macOS/Linux: `source .venv/bin/activate`

Install dependencies and start the API:

```bash
python -m pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8001 --reload
```

- API: http://127.0.0.1:8001
- Interactive API documentation: http://127.0.0.1:8001/docs
- Health endpoint: http://127.0.0.1:8001/health

### 3. Start the municipal dashboard

Open a second terminal at the repository root:

```bash
cd frontend
npm ci
npm run dev
```

Open the local URL displayed by Vite.

### 4. Start the citizen application

Open a third terminal at the repository root:

```bash
cd heatwatch-mobile
npm ci
npm run dev
```

Both frontends default to the local backend at `http://127.0.0.1:8001`. A local environment file can override the API address using `VITE_API_BASE_URL`. Keep real credentials and machine-specific configuration out of version control. For physical Android device testing, configure a reachable development backend address rather than the device's loopback address.

## Current limitations

- Authentication is a frontend demonstration, not a production identity system.
- Some responses use sample or fallback data when live services are unavailable.
- Thermal stress and heat-risk outputs are estimates rather than certified measurements.
- Notifications may be simulated; real delivery depends on provider configuration.
- Data persistence is local and access controls require further development before deployment.
- Android and web production builds require verification.

This is an educational prototype, not an official public warning system or a substitute for guidance from relevant authorities and healthcare professionals.

## Future scope

- Secure server-side authentication and role-based access
- Database-backed storage and privacy controls
- Improved ward-level data and validation of heat-risk models
- Production-ready notification delivery and monitoring
- Accessibility and multilingual interface improvements
- Additional automated tests and deployment hardening

## Project status

Developed as a collaborative hackathon project. The current repository represents a prototype intended for learning, demonstration and further development.
