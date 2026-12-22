import { JARVISER_KNOWLEDGE } from "./jarviser-knowledge.js";

const clean = (value, max=240) => typeof value === "string" ? value.trim().slice(0,max) : "";
const tokenize = value => (String(value||"").toLowerCase().match(/[a-zа-яё0-9]{3,}/giu)||[]);
const WEATHER_WORDS = /(weather|forecast|temperature|погод|температур|осадк|ветер|карпат)/i;
const NEWS_WORDS = /(latest news|latest headlines|breaking news|news today|последние новости|сводка новостей|новостная лента|покажи новости|заголовки новостей|что произошло сегодня)/i;
const STATUS_WORDS = /(status|health|ready|uptime|operational|работает|состояни|здоров|доступн|сейчас|на данный момент)/i;
const FOLLOW_UP_WORDS = /^(а\s*)?(сейчас|на данный момент|в данный момент|теперь|а сейчас|что сейчас|и сейчас)[?!.,\s]*$/i;

export function retrieveJARVISERKnowledge(query, limit=12, options={}) {
  const terms = [...new Set(tokenize(query))];
  const ranked = JARVISER_KNOWLEDGE.map(item => {
    const haystack = tokenize(item.title + " " + item.text);
    const score = terms.reduce((sum,term) => sum + (haystack.includes(term) ? 1 : 0),0);
    return {item,score};
  }).filter(row => row.score>0 && (options.includeNonVerified===true || row.item.status==="VERIFIED")).sort((a,b)=>b.score-a.score).slice(0,Math.max(1,limit));
  return ranked.map(({item})=>item);
}

function previousUserText(messages=[]) {
  const users = Array.isArray(messages) ? messages.filter(item=>item?.role==="user" && typeof item.content==="string") : [];
  return users.length>1 ? users[users.length-2].content : "";
}

function getWeatherPlace(message, previous) {
  let text = clean(message,400);
  if (FOLLOW_UP_WORDS.test(text) && previous) text = clean(previous,400);
  else if (!/(?:в|на|in|at)\s+(?!данный\s+момент|сегодня|завтра)/i.test(text) && previous) text = clean(previous,400);
  const match = text.match(/(?:погод\w*|weather|forecast|температур\w*)\s+(?:сейчас\s+)?(?:в|на|in|at)?\s*([^?!.,;]+)/i);
  let place = clean(match?.[1] || "",100)
    .replace(/^(?:сейчас\s+)?(?:в|на|in|at)\s+/i,"")
    .replace(/\s+(?:сейчас|сегодня|завтра|на данный момент).*$/i,"")
    .trim();
  if (!place) {
    const stripped = text.replace(/погод\w*|weather|forecast|температур\w*|сейчас|сегодня|завтра|в данный момент|на данный момент/ig,"").trim();
    place = stripped.replace(/^(?:в|на|in|at)\s+/i,"").trim();
  }
  return place.slice(0,80);
}

async function fetchJSON(url, fetchImpl) {
  const response = await fetchImpl(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(9000)});
  if (!response.ok) throw new Error("external_source_http_"+response.status);
  return response.json();
}

export async function fetchLiveWeather(place, fetchImpl=fetch) {
  const location = clean(place,80);
  if (!location || /карпат|alps|himalaya|andes|caucasus/i.test(location)) {
    return {ok:false,needsLocation:true,reply:"Для точной текущей погоды нужен конкретный населённый пункт или район. Карпаты — большой регион: назовите, например, Яремче, Буковель, Рахов или другой пункт."};
  }
  const geoURL = new URL("https://geocoding-api.open-meteo.com/v1/search");
  geoURL.searchParams.set("name",location);
  geoURL.searchParams.set("count","5");
  geoURL.searchParams.set("language","ru");
  geoURL.searchParams.set("format","json");
  const geo = await fetchJSON(geoURL.toString(),fetchImpl);
  const match = Array.isArray(geo.results) ? geo.results[0] : null;
  if (!match) return {ok:false,reply:"Не удалось однозначно найти это место в географическом каталоге. Уточните название населённого пункта."};
  const forecastURL = new URL("https://api.open-meteo.com/v1/forecast");
  forecastURL.searchParams.set("latitude",String(match.latitude));
  forecastURL.searchParams.set("longitude",String(match.longitude));
  forecastURL.searchParams.set("current","temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m");
  forecastURL.searchParams.set("timezone","auto");
  const forecast = await fetchJSON(forecastURL.toString(),fetchImpl);
  const current = forecast.current;
  if (!current || !Number.isFinite(Number(current.temperature_2m))) return {ok:false,reply:"Погодный источник не вернул текущие условия. Сейчас я не могу подтвердить погоду для этого места."};
  const labels = {0:"ясно",1:"преимущественно ясно",2:"переменная облачность",3:"пасмурно",45:"туман",48:"изморозевый туман",51:"слабая морось",53:"умеренная морось",55:"сильная морось",61:"слабый дождь",63:"умеренный дождь",65:"сильный дождь",71:"слабый снег",73:"умеренный снег",75:"сильный снег",80:"ливневый дождь",81:"умеренные ливни",82:"сильные ливни",95:"гроза"};
  const placeLabel = [match.name,match.admin1,match.country].filter(Boolean).join(", ");
  const observedAt = current.time || "время источника не указано";
  return {
    ok:true,
    reply:"Текущая погода по Open-Meteo для "+placeLabel+": "+(labels[current.weather_code]||"код условий "+current.weather_code)+", "+current.temperature_2m+" °C; ощущается как "+(current.apparent_temperature??"—")+" °C; влажность "+(current.relative_humidity_2m??"—")+"%; ветер "+(current.wind_speed_10m??"—")+" км/ч; осадки "+(current.precipitation??"—")+" мм. Время наблюдения источника: "+observedAt+".",
    source:"Open-Meteo",
    sourceUrl:"https://open-meteo.com/",
    observedAt
  };
}

export async function dispatchJARVISERRequest({message,messages=[],loadNews,loadSystemStatus,fetchImpl=fetch,domain=""}) {
  const q = clean(message,1600);
  const previous = previousUserText(messages);
  const followUp = FOLLOW_UP_WORDS.test(q);
  let intent = "MODEL";
  if (WEATHER_WORDS.test(q) || (followUp && WEATHER_WORDS.test(previous))) intent = "WEATHER";
  else if (NEWS_WORDS.test(q)) intent = "NEWS";
  else if (STATUS_WORDS.test(q) && /(систем|сервис|ядр|trampillera|platform|system|service|модул)/i.test(q) || (followUp && STATUS_WORDS.test(previous))) intent = "SYSTEM_STATUS";
  else if (/(trampillera|трампильер|jarviser|джарвисер|capital|медиа|экосистем|архитектур|модул)/i.test(q)) intent = "KNOWLEDGE";

  if (intent==="WEATHER") {
    const place = getWeatherPlace(q,previous);
    try {
      const weather = await fetchLiveWeather(place,fetchImpl);
      return {intent,needsModel:false,directReply:weather.reply,source:weather.source||null,sourceUrl:weather.sourceUrl||null,observedAt:weather.observedAt||null};
    } catch {
      return {intent,needsModel:false,directReply:"Не удалось получить текущие данные от погодного источника. Я не буду подменять live-погоду климатической справкой.",source:"Open-Meteo",sourceUrl:"https://open-meteo.com/"};
    }
  }
  if (intent==="NEWS" && typeof loadNews==="function") {
    const items = await loadNews();
    const lines = (items||[]).slice(0,5).map(item=>"- "+item.title+" ("+(item.source_name||"источник не указан")+")"+(item.original_url?" — "+item.original_url:""));
    return {intent,needsModel:false,directReply:lines.length?"Последние материалы из внутренней редакционной ленты TRAMPILLERA (только VERIFIED + PUBLISHED; источники APPROVED):\n"+lines.join("\n"):"Внутренняя редакционная лента не вернула опубликованных материалов, соответствующих правилам проверки. Это не означает, что новостей в мире нет.",source:"TRAMPILLERA News API"};
  }
  if (intent==="SYSTEM_STATUS" && typeof loadSystemStatus==="function") {
    const status = await loadSystemStatus();
    return {intent,needsModel:false,directReply:status};
  }
  const knowledge = retrieveJARVISERKnowledge(q);
  const domainKnowledge = domain==="REGIONAL_PUBLISHER"
    ? JARVISER_KNOWLEDGE.filter(item=>item.id.startsWith("RW-") && item.status==="VERIFIED")
    : [];
  const combinedKnowledge = [...domainKnowledge,...knowledge.filter(item=>!domainKnowledge.some(domainItem=>domainItem.id===item.id))].slice(0,20);
  const context = combinedKnowledge.map(item=>"[ "+item.id+" · "+item.status+" · "+item.source+" ] "+item.title+": "+item.text).join("\\n");
  return {intent,needsModel:true,context,knowledgeRefs:combinedKnowledge.map(item=>item.id)};
}
