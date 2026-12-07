const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const statusMessage = document.getElementById("status-message");
const weatherCard = document.getElementById("weather-card");
const quickButtons = document.querySelectorAll(".quick-btn");

const locationNameEl = document.getElementById("location-name");
const locationRegionEl = document.getElementById("location-region");
const currentDateEl = document.getElementById("current-date");
const weatherIconEl = document.getElementById("weather-icon");
const temperatureEl = document.getElementById("temperature");
const weatherDescEl = document.getElementById("weather-desc");
const feelsLikeEl = document.getElementById("feels-like");
const humidityEl = document.getElementById("humidity");
const windSpeedEl = document.getElementById("wind-speed");
const precipitationEl = document.getElementById("precipitation");
const forecastGridEl = document.getElementById("forecast-grid");

// Pemetaan kode cuaca WMO (Open-Meteo) ke deskripsi Indonesia & ikon
function getWeatherInfo(code) {
  const weatherMap = {
    0: { desc: "Cerah", icon: "☀️" },
    1: { desc: "Cerah Berawan", icon: "🌤️" },
    2: { desc: "Berawan Sebagian", icon: "⛅" },
    3: { desc: "Mendung", icon: "☁️" },
    45: { desc: "Berkabut", icon: "🌫️" },
    48: { desc: "Kabut Beku", icon: "🌫️" },
    51: { desc: "Gerimis Ringan", icon: "🌦️" },
    53: { desc: "Gerimis Sedang", icon: "🌦️" },
    55: { desc: "Gerimis Lebat", icon: "🌧️" },
    61: { desc: "Hujan Ringan", icon: "🌧️" },
    63: { desc: "Hujan Sedang", icon: "🌧️" },
    65: { desc: "Hujan Lebat", icon: "⛈️" },
    71: { desc: "Salju Ringan", icon: "🌨️" },
    73: { desc: "Salju Sedang", icon: "🌨️" },
    75: { desc: "Salju Lebat", icon: "❄️" },
    80: { desc: "Hujan Lokal Ringan", icon: "🌦️" },
    81: { desc: "Hujan Lokal Sedang", icon: "🌧️" },
    82: { desc: "Hujan Lokal Deras", icon: "⛈️" },
    95: { desc: "Badai Petir", icon: "⛈️" },
    96: { desc: "Badai Petir & Hujan Es", icon: "⛈️" },
    99: { desc: "Badai Petir Ekstrem", icon: "⛈️" }
  };

  return weatherMap[code] || { desc: "Tidak Diketahui", icon: "🌡️" };
}

function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.remove("hidden", "error");
  if (isError) {
    statusMessage.classList.add("error");
  }
}

function hideStatus() {
  statusMessage.classList.add("hidden");
}

function formatDayName(dateStr) {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short"
  });
}

function formatTimeOnly(isoDateTime) {
  if (!isoDateTime || !isoDateTime.includes("T")) return "-";
  return isoDateTime.split("T")[1].slice(0, 5);
}

async function fetchWeatherByCity(city) {
  showStatus(`Mencari data cuaca untuk "${city}"...`);
  weatherCard.classList.add("hidden");

  try {
    // 1. Ambil koordinat lokasi dari Open-Meteo Geocoding API
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      city
    )}&count=1&language=id&format=json`;
    const geoRes = await fetch(geoUrl);
    if (!geoRes.ok) {
      throw new Error("Gagal menghubungi layanan pencarian lokasi.");
    }

    const geoData = await geoRes.json();
    if (!geoData.results || geoData.results.length === 0) {
      showStatus(`Lokasi "${city}" tidak ditemukan. Coba nama kota atau negara lain.`, true);
      return;
    }

    const place = geoData.results[0];
    const { latitude, longitude, name, admin1, country } = place;

    // 2. Ambil data cuaca terkini & prakiraan harian 7 hari dari Open-Meteo Forecast API
    const weatherUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,uv_index_max,sunrise,sunset` +
      `&timezone=auto&forecast_days=7`;

    const weatherRes = await fetch(weatherUrl);
    if (!weatherRes.ok) {
      throw new Error("Gagal mengambil data cuaca.");
    }

    const weatherData = await weatherRes.json();
    renderWeather({ name, admin1, country }, weatherData);
    hideStatus();
  } catch (err) {
    showStatus(`Terjadi kesalahan: ${err.message}`, true);
  }
}

function renderWeather(place, data) {
  const current = data.current;
  const daily = data.daily;
  const info = getWeatherInfo(current.weather_code);

  locationNameEl.textContent = place.name;
  const regionParts = [place.admin1, place.country].filter(Boolean);
  locationRegionEl.textContent = regionParts.join(", ");

  const now = new Date();
  currentDateEl.textContent = now.toLocaleDateString("id-ID", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  });

  weatherIconEl.textContent = info.icon;
  temperatureEl.textContent = `${Math.round(current.temperature_2m)}°C`;
  weatherDescEl.textContent = info.desc;

  feelsLikeEl.textContent = `${Math.round(current.apparent_temperature)}°C`;
  humidityEl.textContent = `${current.relative_humidity_2m}%`;
  windSpeedEl.textContent = `${current.wind_speed_10m} km/jam`;
  precipitationEl.textContent = `${current.precipitation} mm`;

  // Render prakiraan harian (7 hari)
  forecastGridEl.innerHTML = "";
  for (let i = 0; i < daily.time.length; i++) {
    const dayInfo = getWeatherInfo(daily.weather_code[i]);
    const maxTemp = Math.round(daily.temperature_2m_max[i]);
    const minTemp = Math.round(daily.temperature_2m_min[i]);
    const rainProb = daily.precipitation_probability_max?.[i] ?? 0;
    const rainSum = daily.precipitation_sum?.[i] ?? 0;
    const maxWind = daily.wind_speed_10m_max?.[i] ?? 0;
    const uvMax = daily.uv_index_max?.[i] ?? 0;
    const sunrise = formatTimeOnly(daily.sunrise?.[i]);
    const sunset = formatTimeOnly(daily.sunset?.[i]);

    const item = document.createElement("div");
    item.className = "forecast-item";
    item.innerHTML = `
      <div class="forecast-day">${formatDayName(daily.time[i])}</div>
      <div class="forecast-icon">${dayInfo.icon}</div>
      <div class="forecast-desc">${dayInfo.desc}</div>
      <div class="forecast-temps">${maxTemp}°C <span>/ ${minTemp}°C</span></div>
      <div class="forecast-meta">
        <div class="forecast-meta-row"><span>💧 Peluang Hujan</span><strong>${rainProb}% (${rainSum} mm)</strong></div>
        <div class="forecast-meta-row"><span>💨 Angin Maks</span><strong>${maxWind} km/jam</strong></div>
        <div class="forecast-meta-row"><span>☀️ Indeks UV</span><strong>${uvMax}</strong></div>
        <div class="forecast-meta-row"><span>🌅 Terbit / 🌇 Terbenam</span><strong>${sunrise} / ${sunset}</strong></div>
      </div>
    `;
    forecastGridEl.appendChild(item);
  }

  weatherCard.classList.remove("hidden");
}

searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const query = cityInput.value.trim();
  if (query) {
    fetchWeatherByCity(query);
  }
});

quickButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const city = btn.dataset.city;
    cityInput.value = city;
    fetchWeatherByCity(city);
  });
});

// Muat cuaca default saat halaman pertama kali dibuka
fetchWeatherByCity("Jakarta");
