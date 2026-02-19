"use client";

import { useEffect, useState } from "react";

interface HealthGaugeProps {
  score: number;
  label: string;
  size?: number;
}

function getScoreColor(score: number): string {
  if (score >= 80) return "oklch(0.72 0.19 155)"; // green/primary
  if (score >= 60) return "oklch(0.75 0.15 85)"; // yellow
  if (score >= 40) return "oklch(0.70 0.15 55)"; // orange
  return "oklch(0.58 0.22 27)"; // red
}

function getScoreLabel(score: number): string {
  if (score >= 80) return "Excellent";
  if (score >= 60) return "Good";
  if (score >= 40) return "Fair";
  if (score >= 20) return "Poor";
  return "Critical";
}

export function HealthGauge({ score, label, size = 180 }: HealthGaugeProps) {
  const [animatedScore, setAnimatedScore] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedScore(score);
    }, 200);
    return () => clearTimeout(timer);
  }, [score]);

  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * Math.PI; // half circle
  const offset = circumference - (animatedScore / 100) * circumference;
  const color = getScoreColor(score);

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size / 2 + 30 }}>
        <svg
          width={size}
          height={size / 2 + strokeWidth}
          viewBox={`0 0 ${size} ${size / 2 + strokeWidth}`}
          className="overflow-visible"
        >
          {/* Background arc */}
          <path
            d={`M ${strokeWidth / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${size / 2}`}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-secondary"
            strokeLinecap="round"
          />
          {/* Score arc */}
          <path
            d={`M ${strokeWidth / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${size / 2}`}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        {/* Score text */}
        <div
          className="absolute flex flex-col items-center"
          style={{ top: size / 2 - 20, left: "50%", transform: "translateX(-50%)" }}
        >
          <span
            className="text-3xl font-bold font-mono transition-colors duration-500"
            style={{ color }}
          >
            {animatedScore}
          </span>
          <span className="text-xs text-muted-foreground uppercase tracking-wider">
            {getScoreLabel(score)}
          </span>
        </div>
      </div>
      <p className="text-sm font-medium text-foreground mt-1">{label}</p>
    </div>
  );
}
