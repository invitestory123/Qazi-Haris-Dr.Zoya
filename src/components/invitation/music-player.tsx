"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ExternalLink, Music, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { wedding } from "@/lib/wedding";

interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  setVolume: (volume: number) => void;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    el: HTMLElement | string,
    options: {
      videoId: string;
      playerVars?: Record<string, number | string>;
      events?: {
        onReady?: (event: { target: YTPlayer }) => void;
        onStateChange?: (event: { data: number }) => void;
        onError?: () => void;
      };
    },
  ) => YTPlayer;
  PlayerState: {
    PLAYING: number;
    PAUSED: number;
    ENDED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

/**
 * Floating background music control for "Bismillah (Tere Naam Se Shuru) — Kailash Kher".
 * Plays only the requested opening segment (0:28 to 1:31) and stops cleanly at 1:31.
 */
export function MusicPlayer({ enabled }: { enabled: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [errored, setErrored] = useState(false);

  const { startSeconds, endSeconds } = wedding.music;

  const startFromSegment = useCallback(
    (player: YTPlayer) => {
      try {
        const current = player.getCurrentTime?.() ?? 0;
        if (current < startSeconds || current >= endSeconds) {
          player.seekTo(startSeconds, true);
        }
        player.playVideo();
      } catch {
        // Autoplay may require an explicit tap on mobile browsers
      }
    },
    [startSeconds, endSeconds],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;

    let cancelled = false;

    const initPlayer = () => {
      if (cancelled || !containerRef.current || playerRef.current || !window.YT?.Player) return;

      playerRef.current = new window.YT.Player(containerRef.current, {
        videoId: wedding.music.youtubeId,
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          playsinline: 1,
          start: startSeconds,
          end: endSeconds,
        },
        events: {
          onReady: (event) => {
            if (cancelled) return;
            event.target.setVolume(70);
            setReady(true);
            if (enabledRef.current) {
              startFromSegment(event.target);
            }
          },
          onStateChange: (event) => {
            if (cancelled || !window.YT?.PlayerState) return;
            if (event.data === window.YT.PlayerState.PLAYING) {
              setPlaying(true);
            } else if (event.data === window.YT.PlayerState.PAUSED) {
              setPlaying(false);
            } else if (event.data === window.YT.PlayerState.ENDED) {
              setPlaying(false);
              playerRef.current?.seekTo(startSeconds, true);
            }
          },
          onError: () => {
            if (!cancelled) setErrored(true);
          },
        },
      });
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevCallback?.();
        initPlayer();
      };

      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        tag.async = true;
        document.head.appendChild(tag);
      }
    }

    return () => {
      cancelled = true;
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, [startSeconds, endSeconds, startFromSegment]);

  useEffect(() => {
    if (enabled && ready && playerRef.current && !playing) {
      startFromSegment(playerRef.current);
    }
  }, [enabled, ready, startFromSegment]);

  // Enforce stopping cleanly at 1:31 (91s) even on replays
  useEffect(() => {
    if (!playing || !playerRef.current) return;

    const id = window.setInterval(() => {
      const player = playerRef.current;
      if (!player) return;
      const current = player.getCurrentTime?.() ?? 0;
      if (current >= endSeconds) {
        player.pauseVideo();
        player.seekTo(startSeconds, true);
        setPlaying(false);
      }
    }, 300);

    return () => window.clearInterval(id);
  }, [playing, startSeconds, endSeconds]);

  const togglePlay = useCallback(() => {
    if (!playerRef.current || !ready) return;
    if (playing) {
      playerRef.current.pauseVideo();
      setPlaying(false);
    } else {
      startFromSegment(playerRef.current);
      setPlaying(true);
    }
  }, [playing, ready, startFromSegment]);

  return (
    <>
      {/* Hidden off-screen 1x1 YouTube player */}
      <div
        aria-hidden
        className="pointer-events-none fixed -left-[9999px] -top-[9999px] h-px w-px overflow-hidden opacity-0"
      >
        <div ref={containerRef} />
      </div>

      <AnimatePresence>
        {enabled && (
          <motion.div
            initial={{ y: -24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -24, opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="fixed right-4 top-4 z-[58] flex items-center gap-1 rounded-full border border-gold/35 bg-card/85 p-1 shadow-soft backdrop-blur-md"
          >
            {!errored ? (
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? "Pause wedding song" : "Play wedding song"}
                className="flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-blossom/25"
              >
                <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-gold/15 text-gold">
                  {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </span>
                <span className="max-w-[9.5rem] truncate text-left">
                  <span className="block text-[0.68rem] font-semibold leading-tight text-foreground">
                    {wedding.music.title}
                  </span>
                  <span className="block text-[0.58rem] leading-tight text-muted-foreground">
                    {playing ? "Playing · Kailash Kher" : "Tap to play · Kailash Kher"}
                  </span>
                </span>
              </button>
            ) : (
              <a
                href={wedding.music.youtubeUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-blossom/25"
              >
                <Music className="h-3.5 w-3.5 text-gold" />
                <span>{wedding.music.title}</span>
                <ExternalLink className="h-3 w-3 text-muted-foreground" />
              </a>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
