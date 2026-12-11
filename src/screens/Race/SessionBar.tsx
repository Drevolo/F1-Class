import { useState } from 'react';
import { Tag } from '@/ui/Tag';

interface SessionBarProps {
  trackName: string;
  trackTemp: number;
  grip: number;
  sessionBest: string;
}

export function SessionBar({ trackName, trackTemp, grip, sessionBest }: SessionBarProps) {
  const [speed, setSpeed] = useState(1);

  return (
    <div className="session-bar">
      <div className="session-detail">
        <Tag tone="red" className="session-q1">Q1 / 04:32</Tag>
        <span className="session-text">PISTA {Math.round(trackTemp)}°C</span>
        <span className="session-text green">GRIP {grip >= 0 ? '+' : ''}{Math.round(grip)}%</span>
        <span className="session-text gold">SESSION BEST {sessionBest}</span>
      </div>
      <div className="session-actions">
        <button className="session-pause" type="button" title={`Sessão em ${trackName}`}>PAUSAR</button>
        {[1, 2, 4].map((option) => (
          <button
            key={option}
            type="button"
            className={`speed-opt${speed === option ? ' active' : ''}`}
            aria-pressed={speed === option}
            onClick={() => setSpeed(option)}
          >
            {option}x
          </button>
        ))}
      </div>
    </div>
  );
}
