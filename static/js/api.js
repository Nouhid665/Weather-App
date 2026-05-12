// Fetch by city name
async function fetchByCity(city) {
  if (!city.trim()) return;

  showStatus("⟳  Searching for " + city + "...");

  try {
    const res  = await fetch(`/weather?city=${encodeURIComponent(city)}`);
    const data = await res.json();

    if (!res.ok) {
      showStatus(data.error || "City not found. Try another name.", true);
      return;
    }

    renderApp(data);

  } catch (e) {
    showStatus("Network error. Make sure Flask server is running.", true);
  }
}

// Fetch by GPS coordinates 
async function fetchByCoords(lat, lon) {
  showStatus("⟳  Getting your location weather...");

  try {
    const res  = await fetch(`/weather/coords?lat=${lat}&lon=${lon}`);
    const data = await res.json();

    if (!res.ok) {
      showStatus(data.error || "Could not load weather data.", true);
      return;
    }

    renderApp(data);

  } catch (e) {
    showStatus("Network error. Make sure Flask server is running.", true);
  }
}

// Weather emoji from OWM condition id 
function getEmoji(id) {
  if (id >= 200 && id < 300) return "⛈️";
  if (id >= 300 && id < 400) return "🌦️";
  if (id >= 500 && id < 600) return "🌧️";
  if (id >= 600 && id < 700) return "❄️";
  if (id >= 700 && id < 800) return "🌫️";
  if (id === 800)             return "☀️";
  if (id === 801)             return "🌤️";
  if (id === 802)             return "⛅️";
  if (id >= 803)              return "☁️";
  return "🌡️";
}