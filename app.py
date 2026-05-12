import os

from flask import Flask, jsonify, render_template, request
import requests
import numpy as np
from sklearn.linear_model import LinearRegression

app = Flask(__name__)

API_KEY = "bd5e378503939ddaee76f12ad7a97608"
BASE    = "https://api.openweathermap.org/data/2.5"

# ── Helper: parse 3-hourly forecast → daily ─
def parse_daily(forecast_data):
    daily = {}

    for item in forecast_data["list"]:
        date = item["dt_txt"].split(" ")[0]

        if date not in daily:
            daily[date] = {
                "temps": [],
                "hi":    -999,
                "lo":     999,
                "ids":   []
            }

        daily[date]["temps"].append(item["main"]["temp"])
        daily[date]["hi"] = max(daily[date]["hi"], item["main"]["temp_max"])
        daily[date]["lo"] = min(daily[date]["lo"], item["main"]["temp_min"])
        daily[date]["ids"].append(item["weather"][0]["id"])

    result = []
    for date, val in list(daily.items())[:5]:
        avg = sum(val["temps"]) / len(val["temps"])

        # dominant weather id
        dominant_id = max(set(val["ids"]), key=val["ids"].count)

        result.append({
            "date":  date,
            "avg":   round(avg, 1),
            "hi":    round(val["hi"]),
            "lo":    round(val["lo"]),
            "id":    dominant_id
        })

    return result

# ── Helper: run sklearn Linear Regression ───
def run_ml(avg_temps):
    x = np.array(range(len(avg_temps))).reshape(-1, 1)
    y = np.array(avg_temps)

    model = LinearRegression()
    model.fit(x, y)

    slope     = round(float(model.coef_[0]), 2)
    intercept = round(float(model.intercept_), 2)
    r2        = round(float(model.score(x, y)), 4)

    # Regression line over existing 5 days
    reg_line = [round(float(model.predict([[i]])[0]), 1) for i in range(5)]

    # Predict day 6 and 7
    p6 = round(float(model.predict([[5]])[0]), 1)
    p7 = round(float(model.predict([[6]])[0]), 1)

    # Trend
    if   slope >  0.3: trend = "↑ Rising"
    elif slope < -0.3: trend = "↓ Falling"
    else:              trend = "→ Stable"

    return {
        "slope":     slope,
        "intercept": intercept,
        "r2":        r2,
        "reg_line":  reg_line,
        "p6":        p6,
        "p7":        p7,
        "trend":     trend
    }

# ── Route: serve frontend ────────────────────
@app.route("/")
def index():
    return render_template("index.html")

# ── Route: weather by city name ─────────────
@app.route("/weather")
def weather():
    city = request.args.get("city", "").strip()

    if not city:
        return jsonify({"error": "City name is required"}), 400

    # Step 1: get coordinates from city name
    geo_url = f"{BASE}/weather?q={city}&appid={API_KEY}&units=metric"
    geo_res  = requests.get(geo_url)
    geo_data = geo_res.json()

    if geo_data.get("cod") != 200:
        return jsonify({"error": "City not found"}), 404

    lat = geo_data["coord"]["lat"]
    lon = geo_data["coord"]["lon"]

    # Step 2: fetch current + forecast in parallel (serial here, simple)
    current_url  = f"{BASE}/weather?lat={lat}&lon={lon}&appid={API_KEY}&units=metric"
    forecast_url = f"{BASE}/forecast?lat={lat}&lon={lon}&appid={API_KEY}&units=metric"

    current_res  = requests.get(current_url)
    forecast_res = requests.get(forecast_url)

    current  = current_res.json()
    forecast = forecast_res.json()

    # Step 3: parse daily forecast
    daily = parse_daily(forecast)

    # Step 4: run ML
    avg_temps = [d["avg"] for d in daily]
    ml        = run_ml(avg_temps)

    # Step 5: build response
    response = {
        "current": {
            "city":       current["name"],
            "country":    current["sys"]["country"],
            "temp":       round(current["main"]["temp"]),
            "feels_like": round(current["main"]["feels_like"]),
            "humidity":   current["main"]["humidity"],
            "pressure":   current["main"]["pressure"],
            "visibility": current.get("visibility", 0),
            "wind_speed": round(current["wind"]["speed"] * 3.6, 1),
            "condition":  current["weather"][0]["description"],
            "weather_id": current["weather"][0]["id"]
        },
        "forecast": daily,
        "ml": ml
    }

    return jsonify(response)

# ── Route: weather by coordinates ───────────
@app.route("/weather/coords")
def weather_by_coords():
    lat = request.args.get("lat")
    lon = request.args.get("lon")

    if not lat or not lon:
        return jsonify({"error": "lat and lon required"}), 400

    current_url  = f"{BASE}/weather?lat={lat}&lon={lon}&appid={API_KEY}&units=metric"
    forecast_url = f"{BASE}/forecast?lat={lat}&lon={lon}&appid={API_KEY}&units=metric"

    current  = requests.get(current_url).json()
    forecast = requests.get(forecast_url).json()

    daily     = parse_daily(forecast)
    avg_temps = [d["avg"] for d in daily]
    ml        = run_ml(avg_temps)

    response = {
        "current": {
            "city":       current["name"],
            "country":    current["sys"]["country"],
            "temp":       round(current["main"]["temp"]),
            "feels_like": round(current["main"]["feels_like"]),
            "humidity":   current["main"]["humidity"],
            "pressure":   current["main"]["pressure"],
            "visibility": current.get("visibility", 0),
            "wind_speed": round(current["wind"]["speed"] * 3.6, 1),
            "condition":  current["weather"][0]["description"],
            "weather_id": current["weather"][0]["id"]
        },
        "forecast": daily,
        "ml": ml
    }

    return jsonify(response)

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port)