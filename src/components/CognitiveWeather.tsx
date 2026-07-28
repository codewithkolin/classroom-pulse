import { motion } from 'framer-motion';
import type { WeatherState } from '../types/engagement';

const WEATHER_EMOJI: Record<string, string> = {
  sunny: '☀️',
  'partly-cloudy': '⛅',
  fog: '🌫️',
  storm: '⛈️',
  drizzle: '🌧️',
  aurora: '🌌',
};

const WEATHER_GRADIENT: Record<string, string> = {
  sunny: 'weather-sunny',
  'partly-cloudy': 'weather-cloudy',
  fog: 'weather-fog',
  storm: 'weather-storm',
  drizzle: 'weather-drizzle',
  aurora: 'weather-aurora',
};

interface CognitiveWeatherProps {
  weather: WeatherState;
}

export function CognitiveWeather({ weather }: CognitiveWeatherProps) {
  const emoji = WEATHER_EMOJI[weather.type] ?? '⛅';
  const gradClass = WEATHER_GRADIENT[weather.type] ?? 'weather-cloudy';

  return (
    <div className={`panel weather-panel ${gradClass}`}>
      <div className="panel-header">
        <span className="panel-icon">{emoji}</span>
        <div>
          <h3>Cognitive Weather</h3>
          <p>Metaphorical classroom climate</p>
        </div>
      </div>
      <motion.div
        className="weather-display"
        key={weather.type}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6 }}
      >
        <div className="weather-label">{weather.label}</div>
        <div className="weather-bar">
          <motion.div
            className="weather-bar-fill"
            animate={{ width: `${weather.intensity * 100}%` }}
            transition={{ duration: 0.8 }}
          />
        </div>
        <p className="weather-desc">{weather.description}</p>
      </motion.div>
    </div>
  );
}
