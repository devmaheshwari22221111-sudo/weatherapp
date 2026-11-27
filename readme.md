# WeatherNow

A responsive weather dashboard inspired by modern dark-mode weather apps.

## Features
- Current weather, feels-like temperature and weather condition
- Automatic location (browser permission required)
- City search
- Next 24 hours hourly forecast
- 7-day forecast
- Precipitation chance and rainfall
- Wind speed/direction
- Humidity
- European AQI and common pollutants (PM2.5, PM10, NO2, O3)

## Run
1. Extract the ZIP.
2. Open the folder in VS Code.
3. Run with the VS Code Live Server extension, or use a local server:
   - Python: `python -m http.server 5500`
   - Then visit `http://localhost:5500`
4. Allow location permission, or search a city.

Do not open `index.html` directly with `file://` if you want geolocation to work reliably.

## APIs
- Open-Meteo Forecast API
- Open-Meteo Geocoding API
- Open-Meteo Air Quality API

No API key is required for this demo. Internet access is required.
The AQI displayed is European AQI, not India's CPCB AQI.
