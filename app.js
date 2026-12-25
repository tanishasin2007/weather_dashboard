const $ = id => document.getElementById(id);
let unit = "celsius", city = "London", latest = 0;

function describe(code) {
  if (code === 0) return "Clear sky";
  if (code <= 3) return "Partly cloudy";
  if (code <= 48) return "Fog";
  if (code <= 67) return "Rain or drizzle";
  if (code <= 77) return "Snow";
  if (code <= 82) return "Rain showers";
  if (code <= 86) return "Snow showers";
  return "Thunderstorm";
}

async function getJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("The weather service didn't respond. Try again.");
  return res.json();
}

async function load(name) {
  const request = ++latest;
  $("status").textContent = "Loading…";
  try {
    const geo = await getJSON(`https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(name)}`);
    const place = geo.results?.[0];
    if (!place) throw new Error(`No city found for “${name}”. Check the spelling.`);
    const data = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
      `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
      `&timezone=auto&temperature_unit=${unit}`);
    if (request !== latest) return; // a newer search replaced this one
    city = name;
    render(place, data);
    $("status").textContent = "";
  } catch (err) {
    if (request !== latest) return;
    $("result").hidden = true;
    $("status").textContent = err.message;
  }
}

function render(place, { current: now, daily }) {
  $("place").textContent = [place.name, place.country].filter(Boolean).join(", ");
  $("temp").textContent = `${Math.round(now.temperature_2m)}°`;
  $("summary").textContent = `${describe(now.weather_code)}, feels like ${Math.round(now.apparent_temperature)}°`;
  $("details").textContent = `Humidity ${now.relative_humidity_2m}%. Wind ${Math.round(now.wind_speed_10m)} km/h.`;

  // Every bar shares one scale, so days can be compared at a glance
  const min = Math.min(...daily.temperature_2m_min);
  const span = Math.max(...daily.temperature_2m_max) - min || 1;

  $("days").replaceChildren(...daily.time.map((date, i) => {
    const low = daily.temperature_2m_min[i], high = daily.temperature_2m_max[i];
    const li = document.createElement("li");
    li.innerHTML = `<b></b><span></span><div class="track"><div class="bar"></div></div><span></span><small></small>`;
    const [day, lowEl, track, highEl, note] = li.children;
    day.textContent = new Date(`${date}T12:00`).toLocaleDateString("en", { weekday: "short" });
    lowEl.textContent = `${Math.round(low)}°`;
    highEl.textContent = `${Math.round(high)}°`;
    track.firstChild.style.left = `${(low - min) / span * 100}%`;
    track.firstChild.style.width = `${(high - low) / span * 100}%`;
    note.textContent = `${describe(daily.weather_code[i])}, ${daily.precipitation_probability_max[i] ?? "–"}% chance of rain or snow`;
    return li;
  }));
  $("result").hidden = false;
}

$("search").addEventListener("submit", e => {
  e.preventDefault();
  load($("city").value.trim());
});

$("unit").addEventListener("click", () => {
  unit = unit === "celsius" ? "fahrenheit" : "celsius";
  $("unit").textContent = unit === "celsius" ? "Show °F" : "Show °C";
  load(city);
});

load(city);
