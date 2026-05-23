"use client";

import { useEffect, useState, useCallback } from "react";

interface CountdownTimerProps {
  expiresAt: string;
  onExpired?: () => void;
}

export function CountdownTimer({ expiresAt, onExpired }: CountdownTimerProps) {
  const calculateTimeLeft = useCallback(() => {
    const diff = new Date(expiresAt).getTime() - Date.now();
    if (diff <= 0) return { minutes: 0, seconds: 0, total: 0 };
    return {
      minutes: Math.floor(diff / 60000),
      seconds: Math.floor((diff % 60000) / 1000),
      total: diff,
    };
  }, [expiresAt]);

  const [timeLeft, setTimeLeft] = useState(calculateTimeLeft);

  useEffect(() => {
    const timer = setInterval(() => {
      const tl = calculateTimeLeft();
      setTimeLeft(tl);
      if (tl.total <= 0) {
        clearInterval(timer);
        onExpired?.();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [calculateTimeLeft, onExpired]);

  const isUrgent = timeLeft.total < 120000; // Less than 2 minutes
  const isCritical = timeLeft.total < 30000; // Less than 30 seconds
  const isExpired = timeLeft.total <= 0;

  if (isExpired) {
    return (
      <div className="flex items-center gap-2">
        <div className="h-2.5 w-2.5 rounded-full bg-destructive animate-pulse" />
        <span className="text-lg font-bold text-destructive">EXPIRED</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <div
        className={`h-2.5 w-2.5 rounded-full ${
          isCritical
            ? "bg-destructive animate-pulse"
            : isUrgent
            ? "bg-warning animate-pulse"
            : "bg-success"
        }`}
      />
      <div className="flex items-baseline gap-1">
        <span
          className={`text-3xl font-mono font-bold tabular-nums ${
            isCritical
              ? "text-destructive"
              : isUrgent
              ? "text-warning"
              : "text-foreground"
          }`}
        >
          {String(timeLeft.minutes).padStart(2, "0")}
        </span>
        <span
          className={`text-xl font-mono ${
            isCritical
              ? "text-destructive/60"
              : isUrgent
              ? "text-warning/60"
              : "text-muted-foreground"
          }`}
        >
          :
        </span>
        <span
          className={`text-3xl font-mono font-bold tabular-nums ${
            isCritical
              ? "text-destructive"
              : isUrgent
              ? "text-warning"
              : "text-foreground"
          }`}
        >
          {String(timeLeft.seconds).padStart(2, "0")}
        </span>
      </div>
      <span className="text-xs text-muted-foreground">remaining</span>
    </div>
  );
}
