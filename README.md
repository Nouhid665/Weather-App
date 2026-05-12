# WeatherAI — ML Powered Weather Forecast

A weather forecasting web application built with Flask and scikit-learn. Fetches real-time weather data from OpenWeatherMap and uses Linear Regression to predict temperatures for Day 6 and Day 7 beyond the standard 5-day forecast.

## Tech Stack

- **Backend** — Python, Flask, scikit-learn, NumPy
- **Frontend** — HTML, CSS, Vanilla JavaScript, Chart.js, GSAP
- **API** — OpenWeatherMap (current weather + 5-day forecast)
- **ML Model** — Linear Regression (scikit-learn)

## Features

- Real-time weather data for any city or GPS location
- Atmospheric metrics — humidity, wind speed, feels like, visibility, pressure
- 7-day forecast strip with 2 ML-predicted days
- Interactive temperature trend chart with regression line visualization
- Model diagnostics — slope, intercept, R² accuracy score

## ML Approach

The app collects 5 days of average temperature data from the OWM forecast API and fits a Linear Regression model using scikit-learn. The trained model extrapolates temperature for Day 6 and Day 7. R² score is displayed to indicate model fit quality.

```
y = slope * x + intercept
```

## Project Structure

```
weather-app/
├── app.py                  # Flask server, OWM fetch, sklearn ML pipeline
├── requirements.txt
├── templates/
│   └── index.html          # Frontend markup
└── static/
    ├── style.css           # Glassmorphism UI, animations
    └── js/
        ├── api.js          # Flask endpoint calls
        └── ui.js           # DOM render, Chart.js, GSAP
```

## Setup

**1. Clone the repository**
```bash
git clone https://github.com/your-username/weather-app.git
cd weather-app
```

**2. Install dependencies**
```bash
pip install -r requirements.txt
```

**3. Run the server**
```bash
python app.py
```

**4. Open in browser**
```
http://localhost:5000
```

## Deployment

The app is configured for deployment on Render or Railway. Set the start command to:

```bash
python app.py
```

Ensure the following environment variable is handled in `app.py`:

```python
import os
port = int(os.environ.get("PORT", 5000))
app.run(host="0.0.0.0", port=port)
```

## API Reference

| Endpoint | Method | Description |
|---|---|---|
| `/` | GET | Serves the frontend |
| `/weather?city={name}` | GET | Fetch weather + ML prediction by city name |
| `/weather/coords?lat={lat}&lon={lon}` | GET | Fetch weather + ML prediction by coordinates |

## Requirements

```
flask
requests
scikit-learn
numpy
```
