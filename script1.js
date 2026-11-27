const $ = (id) => document.getElementById(id);

const weatherCodes = {
  0:["Clear sky","☀️"],1:["Mainly clear","🌤️"],2:["Partly cloudy","⛅"],3:["Overcast","☁️"],
  45:["Fog","🌫️"],48:["Rime fog","🌫️"],51:["Light drizzle","🌦️"],53:["Drizzle","🌦️"],55:["Dense drizzle","🌧️"],
  56:["Freezing drizzle","🌧️"],57:["Freezing drizzle","🌧️"],61:["Light rain","🌦️"],63:["Rain","🌧️"],65:["Heavy rain","🌧️"],
  66:["Freezing rain","🌧️"],67:["Heavy freezing rain","🌧️"],71:["Light snow","🌨️"],73:["Snow","❄️"],75:["Heavy snow","❄️"],
  77:["Snow grains","🌨️"],80:["Rain showers","🌦️"],81:["Rain showers","🌧️"],82:["Heavy showers","⛈️"],85:["Snow showers","🌨️"],
  86:["Heavy snow showers","❄️"],95:["Thunderstorm","⛈️"],96:["Thunderstorm with hail","⛈️"],99:["Thunderstorm with hail","⛈️"]
};
function condition(code){return weatherCodes[code] || ["Unknown","🌡️"];}
function setStatus(message,isError=false){$("status").textContent=message;$("status").classList.toggle("error",isError);}
function direction(deg){
  if(deg==null)return "--";
  return ["N","NE","E","SE","S","SW","W","NW"][Math.round(deg/45)%8];
}
function localHour(iso){return new Date(iso).toLocaleTimeString([], {hour:"numeric"});}
function dayName(iso,index){return index===0?"Today":new Date(iso+"T12:00:00").toLocaleDateString([], {weekday:"short"});}
function round(v){return v==null?"--":Math.round(v);}
function safe(v,unit=""){return v==null?"--":`${round(v)}${unit}`;}

async function getJSON(url){
  const response=await fetch(url);
  if(!response.ok)throw new Error("Weather service could not be reached. Please try again.");
  return response.json();
}
async function loadWeather(lat,lon,name){
  setStatus("Loading weather and air quality...");
  const weatherUrl=new URL("https://api.open-meteo.com/v1/forecast");
  weatherUrl.search=new URLSearchParams({
    latitude:lat,longitude:lon,
    current:"temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,weather_code,wind_speed_10m,wind_direction_10m",
    hourly:"temperature_2m,precipitation_probability,precipitation,relative_humidity_2m,weather_code,wind_speed_10m",
    daily:"weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max",
    forecast_days:"7",timezone:"auto",wind_speed_unit:"kmh"
  });
  const airUrl=new URL("https://air-quality-api.open-meteo.com/v1/air-quality");
  airUrl.search=new URLSearchParams({
    latitude:lat,longitude:lon,
    current:"european_aqi,pm2_5,pm10,nitrogen_dioxide,ozone",
    hourly:"european_aqi",forecast_days:"1",timezone:"auto"
  });
  const [weather,air]=await Promise.all([getJSON(weatherUrl),getJSON(airUrl)]);
  renderWeather(weather,air,name);
  setStatus("Weather updated · "+new Date().toLocaleTimeString([], {hour:"numeric",minute:"2-digit"}));
}
function renderWeather(w,a,name){
  const c=w.current,d=w.daily,h=w.hourly,ac=a.current;
  $("locationName").textContent=name;
  $("updatedAt").textContent="Updated "+localHour(c.time);
  $("currentTemp").textContent=round(c.temperature_2m);
  $("feelsLike").textContent=round(c.apparent_temperature);
  const [desc,icon]=condition(c.weather_code);
  $("condition").textContent=desc;$("currentIcon").textContent=icon;
  $("hourly").innerHTML="";
  const nowIndex=Math.max(0,h.time.findIndex(t=>t>=c.time));
  for(let i=nowIndex;i<Math.min(nowIndex+24,h.time.length);i++){
    const [txt,ic]=condition(h.weather_code[i]);
    $("hourly").insertAdjacentHTML("beforeend",`<div class="hour"><div class="time">${i===nowIndex?"Now":localHour(h.time[i])}</div><div class="icon" title="${txt}">${ic}</div><div class="temp">${round(h.temperature_2m[i])}°</div><div class="rain">${h.precipitation_probability[i]??0}%</div></div>`);
  }
  $("daily").innerHTML="";
  for(let i=0;i<d.time.length;i++){
    const [txt,ic]=condition(d.weather_code[i]);
    $("daily").insertAdjacentHTML("beforeend",`<div class="day-row"><div class="day-name">${dayName(d.time[i],i)}</div><div class="day-icon" title="${txt}">${ic}</div><div class="range"><span class="high">${round(d.temperature_2m_max[i])}°</span><span>${round(d.temperature_2m_min[i])}°</span></div><div class="muted">${txt}</div><div class="rain-prob">${d.precipitation_probability_max[i]??0}%</div></div>`);
  }
  const todayRain=d.precipitation_sum?.[0],todayProb=d.precipitation_probability_max?.[0];
  $("precipSummary").textContent=(todayProb??0)+"%";
  $("precipChance").textContent=(todayProb??0)+"%";
  $("rainTotal").textContent=safe(todayRain," mm");
  $("precipHours").innerHTML="";
  for(let i=nowIndex;i<Math.min(nowIndex+8,h.time.length);i++){
    const val=h.precipitation_probability[i]??0;
    $("precipHours").insertAdjacentHTML("beforeend",`<div class="mini-hour"><div class="percent">${val}%</div><div class="bar-wrap"><div class="bar" style="height:${Math.max(3,val*0.4)}px"></div></div><div>${localHour(h.time[i])}</div></div>`);
  }
  $("windSummary").textContent=round(c.wind_speed_10m)+" km/h";
  $("windSpeed").textContent=round(c.wind_speed_10m)+" km/h";
  $("windDirection").textContent=direction(c.wind_direction_10m);
  $("windMax").textContent=round(d.wind_speed_10m_max?.[0])+" km/h";
  $("humiditySummary").textContent=round(c.relative_humidity_2m)+"%";
  $("humidityValue").textContent=round(c.relative_humidity_2m)+"%";
  $("humidityBar").style.width=round(c.relative_humidity_2m)+"%";
  const todayHours=h.time.map((t,i)=>({t,i})).filter(x=>x.t.slice(0,10)===d.time[0]);
  const avg=todayHours.length?todayHours.reduce((sum,x)=>sum+(h.relative_humidity_2m[x.i]||0),0)/todayHours.length:c.relative_humidity_2m;
  $("humidityAverage").textContent=round(avg)+"%";
  renderAir(a);
}
function renderAir(a){
  const c=a.current||{},aqi=c.european_aqi;
  $("aqiNumber").textContent=aqi==null?"N/A":round(aqi);
  $("aqSummary").textContent=aqi==null?"Unavailable":round(aqi)+" · "+aqiLabel(aqi);
  $("aqiLabel").textContent=aqiLabel(aqi);
  const pos=aqi==null?0:Math.max(0,Math.min(100,aqi))/100*100;
  $("aqiMarker").style.left=pos+"%";
  $("aqDot").style.background=aqiColor(aqi);
  $("pm25").textContent=safe(c.pm2_5," μg/m³");
  $("pm10").textContent=safe(c.pm10," μg/m³");
  $("no2").textContent=safe(c.nitrogen_dioxide," μg/m³");
  $("o3").textContent=safe(c.ozone," μg/m³");
  $("aqAdvice").textContent=aqi==null?"Air quality data is currently unavailable.":aqi<=20?"Good air quality. Enjoy your usual outdoor activities.":aqi<=40?"Fair air quality. Most people can continue normal activities.":aqi<=60?"Moderate air quality. Sensitive people may wish to reduce prolonged outdoor exertion.":aqi<=80?"Poor air quality. Consider reducing prolonged outdoor activity.":"Very poor air quality. Avoid strenuous outdoor activity, especially if sensitive.";
}
function aqiLabel(v){if(v==null)return"Unavailable";if(v<=20)return"Good";if(v<=40)return"Fair";if(v<=60)return"Moderate";if(v<=80)return"Poor";return"Very poor";}
function aqiColor(v){if(v==null)return"#8ab4f8";if(v<=20)return"#34a853";if(v<=40)return"#a8cf35";if(v<=60)return"#fbbc04";if(v<=80)return"#ff6d01";return"#ea4335";}
async function searchCity(city){
  if(!city.trim())return;
  setStatus("Searching for "+city+"...");
  try{
    const url=new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.search=new URLSearchParams({name:city,count:"1",language:"en",format:"json"});
    const data=await getJSON(url);
    if(!data.results?.length)throw new Error("City not found. Try another city name.");
    const place=data.results[0];
    const label=[place.name,place.admin1,place.country].filter(Boolean).join(", ");
    await loadWeather(place.latitude,place.longitude,label);
  }catch(e){setStatus(e.message||"Unable to search city.",true);}
}
function useLocation(){
  if(!navigator.geolocation){setStatus("Location is not supported by this browser. Search for a city instead.",true);return;}
  setStatus("Requesting your location...");
  navigator.geolocation.getCurrentPosition(async pos=>{
    try{
      const lat=pos.coords.latitude,lon=pos.coords.longitude;
      let name="Your current location";
      try{
        const reverse=await getJSON(`https://geocoding-api.open-meteo.com/v1/reverse?latitude=${lat}&longitude=${lon}&language=en&format=json`);
        if(reverse.results?.[0]){const p=reverse.results[0];name=[p.name,p.admin1,p.country].filter(Boolean).join(", ");}
      }catch(_){}
      await loadWeather(lat,lon,name);
    }catch(e){setStatus(e.message||"Could not load weather.",true);}
  },err=>{
    const msg=err.code===1?"Location permission denied. Allow location access or search for a city.":"Could not get your location. Search for a city instead.";
    setStatus(msg,true);
  },{enableHighAccuracy:false,timeout:15000,maximumAge:300000});
}
$("searchForm").addEventListener("submit",e=>{e.preventDefault();searchCity($("cityInput").value);});
$("locationBtn").addEventListener("click",useLocation);
useLocation();
