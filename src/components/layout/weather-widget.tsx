"use client"

import * as React from "react"
import { Cloud, Sun, CloudRain, CloudLightning, Snowflake } from "lucide-react"

export function WeatherWidget() {
  const [weather, setWeather] = React.useState<{ temp: number, code: number } | null>(null)

  React.useEffect(() => {
    async function fetchWeather() {
      try {
        // Default Dubai coordinates: 25.2048° N, 55.2708° E
        const res = await fetch("https://api.open-meteo.com/v1/forecast?latitude=25.2048&longitude=55.2708&current=temperature_2m,weather_code")
        const data = await res.json()
        if (data && data.current) {
          setWeather({
            temp: Math.round(data.current.temperature_2m),
            code: data.current.weather_code
          })
        }
      } catch (err) {
        console.error("Failed to fetch weather", err)
      }
    }
    fetchWeather()
  }, [])

  const getWeatherIcon = (code: number) => {
    if (code <= 3) return <Sun className="h-5 w-5 text-amber-500" />
    if (code >= 51 && code <= 67) return <CloudRain className="h-5 w-5 text-blue-400" />
    if (code >= 71 && code <= 77) return <Snowflake className="h-5 w-5 text-slate-300" />
    if (code >= 95) return <CloudLightning className="h-5 w-5 text-purple-500" />
    return <Cloud className="h-5 w-5 text-slate-400" />
  }

  return (
    <div className="flex items-center gap-2 p-2 px-3 text-slate-400 bg-slate-50/80 rounded-xl border border-indigo-50/50 hover:bg-white hover:shadow-lg hover:shadow-indigo-100/30 transition-all cursor-default">
       {weather ? (
         <>
           {getWeatherIcon(weather.code)}
           <span className="text-xs font-bold text-slate-700">{weather.temp}°C</span>
         </>
       ) : (
         <Cloud className="h-5 w-5" />
       )}
    </div>
  )
}
