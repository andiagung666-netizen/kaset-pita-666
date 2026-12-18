"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2 } from "lucide-react";

interface ConditionAudioPlayerProps {
  trackTitle: string;
  previewAudioUrl?: string;
  locale: string;
  autoPlaySeconds?: number;
}

/**
 * Automatically plays the cassette's audio preview for `autoPlaySeconds` (default 20s)
 * when the Inspect Condition modal opens, with a manual Play/Pause toggle.
 */
export function ConditionAudioPlayer({
  trackTitle,
  previewAudioUrl,
  locale,
  autoPlaySeconds = 20,
}: ConditionAudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stopTimerRef = useRef<number | null>(null);
  const countdownRef = useRef<number | null>(null);

  const [playing, setPlaying] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(autoPlaySeconds);

  const clearTimers = useCallback(() => {
    if (stopTimerRef.current) {
      window.clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
    if (countdownRef.current) {
      window.clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
  }, []);

  const stopPlayback = useCallback(() => {
    clearTimers();
    const audioEl = audioRef.current;
    if (audioEl) {
      audioEl.pause();
      audioEl.currentTime = 0;
    }
    setPlaying(false);
    setSecondsLeft(autoPlaySeconds);
  }, [autoPlaySeconds, clearTimers]);

  const startPlayback = useCallback(() => {
    const audioEl = audioRef.current;
    if (!audioEl || !previewAudioUrl) return;

    clearTimers();
    audioEl.currentTime = 0;
    audioEl.loop = true;

    void audioEl
      .play()
      .then(() => {
        setPlaying(true);
        setSecondsLeft(autoPlaySeconds);

        countdownRef.current = window.setInterval(() => {
          setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 0));
        }, 1000);

        stopTimerRef.current = window.setTimeout(() => {
          stopPlayback();
        }, autoPlaySeconds * 1000);
      })
      .catch(() => {
        // Browser blocked autoplay; user can click Play manually
        setPlaying(false);
      });
  }, [autoPlaySeconds, clearTimers, previewAudioUrl, stopPlayback]);

  useEffect(() => {
    const audioEl = audioRef.current;
    const id = window.requestAnimationFrame(() => {
      startPlayback();
    });

    return () => {
      window.cancelAnimationFrame(id);
      clearTimers();
      if (audioEl) {
        audioEl.pause();
        audioEl.currentTime = 0;
      }
    };
  }, [clearTimers, startPlayback]);

  const togglePlay = () => {
    if (playing) {
      stopPlayback();
    } else {
      startPlayback();
    }
  };

  return (
    <div className="border border-primary/50 bg-background/80 p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-neon">
            <Volume2 className="h-3.5 w-3.5 shrink-0" />
            <span>
              {locale === "id"
                ? "Sampel Audio Kaset (20 Detik)"
                : "Cassette Audio Preview (20s)"}
            </span>
          </p>
          <p className="mt-0.5 truncate text-xs font-medium text-ivory">
            {trackTitle}
          </p>
          <p className="font-mono text-[9px] text-muted">
            {playing
              ? locale === "id"
                ? `Memutar otomatis • berhenti dalam ${secondsLeft} detik`
                : `Auto-playing • stops in ${secondsLeft}s`
              : locale === "id"
                ? "Klik Play untuk mendengarkan sampel uji putar (20 detik)"
                : "Click Play to listen to the 20s playback test sample"}
          </p>
        </div>

        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? "Pause audio preview" : "Play audio preview"}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-primary bg-primary text-white transition-colors hover:bg-accent cursor-pointer"
        >
          {playing ? (
            <Pause className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4" />
          )}
        </button>
      </div>

      {previewAudioUrl ? (
        <audio
          ref={audioRef}
          src={previewAudioUrl}
          preload="auto"
          className="hidden"
        />
      ) : null}
    </div>
  );
}
