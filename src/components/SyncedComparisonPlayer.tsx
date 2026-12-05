"use client";

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useTranslations } from "next-intl";
import { TRANSFER_MEDIA_ORIGIN } from "@/lib/transfer-demos";

export type ComparisonMode = "ego" | "third" | "triple";

export type SyncedComparisonProps = {
  title: string;
  description: string;
  modes: {
    ego: string;
    third: string;
    triple: string;
  };
  labels: {
    human: string;
    ego: string;
    third: string;
  };
  modeGroupLabel: string;
  timelineLabel: string;
  speedLabel: string;
};

const MODE_ORDER: readonly ComparisonMode[] = ["ego", "third", "triple"];
const SPEEDS = [0.5, 1, 1.5] as const;
const DURATION_FALLBACK = 22.433;

const STREAM_MEDIA = {
  human: {
    src: `${TRANSFER_MEDIA_ORIGIN}/videos/technology/shelf-picking-human.mp4`,
    poster: `${TRANSFER_MEDIA_ORIGIN}/images/technology/shelf-picking-human.webp`,
  },
  ego: {
    src: `${TRANSFER_MEDIA_ORIGIN}/videos/technology/shelf-picking-ego.mp4`,
    poster: `${TRANSFER_MEDIA_ORIGIN}/images/technology/shelf-picking-ego.webp`,
  },
  third: {
    src: `${TRANSFER_MEDIA_ORIGIN}/videos/technology/shelf-picking-third.mp4`,
    poster: `${TRANSFER_MEDIA_ORIGIN}/images/technology/shelf-picking-third.webp`,
  },
} as const;

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60).toString().padStart(2, "0");
  const secs = (safe % 60).toString().padStart(2, "0");
  return `${mins}:${secs}`;
}

/** Frame-synchronized multi-view comparison player for independent video streams. */
export function SyncedComparisonPlayer({
  title,
  description,
  modes,
  labels,
  modeGroupLabel,
  timelineLabel,
  speedLabel,
}: SyncedComparisonProps) {
  const ui = useTranslations("experience");
  const transfer = useTranslations("transfer");
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const humanRef = useRef<HTMLVideoElement>(null);
  const egoRef = useRef<HTMLVideoElement>(null);
  const thirdRef = useRef<HTMLVideoElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const rafRef = useRef(0);
  const playingRef = useRef(false);
  const speedRef = useRef<number>(1);
  const modeRef = useRef<ComparisonMode>("ego");

  const [mode, setMode] = useState<ComparisonMode>("ego");
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(DURATION_FALLBACK);
  const [failed, setFailed] = useState(false);

  playingRef.current = playing;
  speedRef.current = speed;
  modeRef.current = mode;

  const getActiveFollowers = useCallback((targetMode: ComparisonMode): HTMLVideoElement[] => {
    const out: HTMLVideoElement[] = [];
    if ((targetMode === "ego" || targetMode === "triple") && egoRef.current) out.push(egoRef.current);
    if ((targetMode === "third" || targetMode === "triple") && thirdRef.current) out.push(thirdRef.current);
    return out;
  }, []);

  const getAllVideos = useCallback((): HTMLVideoElement[] => {
    return [humanRef.current, egoRef.current, thirdRef.current].filter(
      (el): el is HTMLVideoElement => Boolean(el)
    );
  }, []);

  const stopSyncLoop = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
  }, []);

  const pauseAll = useCallback(() => {
    stopSyncLoop();
    playingRef.current = false;
    setPlaying(false);
    for (const el of getAllVideos()) el.pause();
  }, [getAllVideos, stopSyncLoop]);

  const syncFollowersToMaster = useCallback(
    (targetMode: ComparisonMode, ensurePlay: boolean) => {
      const master = humanRef.current;
      if (!master) return;
      const t = master.currentTime;
      const rate = speedRef.current;
      const showEgo = targetMode === "ego" || targetMode === "triple";
      const showThird = targetMode === "third" || targetMode === "triple";

      if (egoRef.current) {
        if (showEgo) {
          egoRef.current.playbackRate = rate;
          if (Math.abs(egoRef.current.currentTime - t) > 0.09) egoRef.current.currentTime = t;
          if (ensurePlay && egoRef.current.paused) void egoRef.current.play().catch(() => {});
        } else {
          egoRef.current.pause();
        }
      }
      if (thirdRef.current) {
        if (showThird) {
          thirdRef.current.playbackRate = rate;
          if (Math.abs(thirdRef.current.currentTime - t) > 0.09) thirdRef.current.currentTime = t;
          if (ensurePlay && thirdRef.current.paused) void thirdRef.current.play().catch(() => {});
        } else {
          thirdRef.current.pause();
        }
      }
    },
    []
  );

  const startSyncLoop = useCallback(() => {
    stopSyncLoop();
    const step = () => {
      const master = humanRef.current;
      if (!master || !playingRef.current) {
        rafRef.current = 0;
        return;
      }
      setPosition(master.currentTime);
      syncFollowersToMaster(modeRef.current, true);
      if (master.ended) {
        pauseAll();
        return;
      }
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  }, [pauseAll, stopSyncLoop, syncFollowersToMaster]);

  const startPlayback = useCallback(async () => {
    const master = humanRef.current;
    if (!master) return;
    setFailed(false);
    if (master.ended) {
      master.currentTime = 0;
      setPosition(0);
    }
    const followers = getActiveFollowers(modeRef.current);
    for (const el of [master, ...followers]) {
      el.playbackRate = speedRef.current;
      if (el !== master && Math.abs(el.currentTime - master.currentTime) > 0.09) {
        el.currentTime = master.currentTime;
      }
    }
    try {
      await Promise.all([
        master.play(),
        ...followers.map(el => el.play().catch(() => {})),
      ]);
      setStarted(true);
      playingRef.current = true;
      setPlaying(true);
      startSyncLoop();
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setFailed(true);
        pauseAll();
      }
    }
  }, [getActiveFollowers, pauseAll, startSyncLoop]);

  const togglePlay = useCallback(() => {
    if (playingRef.current) {
      pauseAll();
    } else {
      void startPlayback();
    }
  }, [pauseAll, startPlayback]);

  const seekTo = useCallback(
    (nextTime: number) => {
      const clamped = Math.max(0, Math.min(duration, nextTime));
      for (const el of getAllVideos()) el.currentTime = clamped;
      setPosition(clamped);
    },
    [duration, getAllVideos]
  );

  const applySpeed = useCallback(
    (nextSpeed: number) => {
      speedRef.current = nextSpeed;
      setSpeed(nextSpeed);
      for (const el of getAllVideos()) el.playbackRate = nextSpeed;
    },
    [getAllVideos]
  );

  const switchMode = useCallback(
    (nextMode: ComparisonMode) => {
      if (nextMode === modeRef.current) return;
      modeRef.current = nextMode;
      setMode(nextMode);
      syncFollowersToMaster(nextMode, playingRef.current);
    },
    [syncFollowersToMaster]
  );

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % MODE_ORDER.length;
    else if (event.key === "ArrowLeft") next = (index + MODE_ORDER.length - 1) % MODE_ORDER.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = MODE_ORDER.length - 1;
    else return;
    event.preventDefault();
    switchMode(MODE_ORDER[next]);
    tabRefs.current[next]?.focus({ preventScroll: true });
  };

  useEffect(() => {
    const element = rootRef.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || entry.intersectionRatio <= 0.05) pauseAll();
      },
      { rootMargin: "-80px 0px 0px 0px", threshold: 0.05 }
    );
    const onVisibility = () => {
      if (document.hidden) pauseAll();
    };
    observer.observe(element);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stopSyncLoop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [pauseAll, stopSyncLoop]);

  return (
    <div className="synced-comparison" ref={rootRef}>
      <div className="demo-tabs" role="tablist" aria-label={modeGroupLabel}>
        {MODE_ORDER.map((item, i) => (
          <button
            key={item}
            ref={el => { tabRefs.current[i] = el; }}
            type="button"
            role="tab"
            id={`${id}-mode-${item}`}
            aria-controls={`${id}-stage`}
            aria-selected={mode === item}
            tabIndex={mode === item ? 0 : -1}
            onClick={() => switchMode(item)}
            onKeyDown={event => handleTabKeyDown(event, i)}
          >
            {modes[item]}
          </button>
        ))}
      </div>

      <div className="synced-frame">
        <div
          id={`${id}-stage`}
          role="tabpanel"
          aria-labelledby={`${id}-mode-${mode}`}
          className={`synced-stage mode-${mode}`}
        >
          <div className="synced-pane">
            <div className="synced-pane-label">{labels.human}</div>
            <div className="synced-video-box">
              <video
                ref={humanRef}
                src={STREAM_MEDIA.human.src}
                poster={STREAM_MEDIA.human.poster}
                muted
                playsInline
                preload="metadata"
                aria-label={`${title} — ${labels.human}`}
                onLoadedMetadata={() => {
                  const d = humanRef.current?.duration;
                  if (d && Number.isFinite(d)) setDuration(d);
                }}
                onError={() => setFailed(true)}
              />
            </div>
          </div>

          <div className={`synced-pane${mode === "third" ? " is-hidden" : ""}`}>
            <div className="synced-pane-label">{labels.ego}</div>
            <div className="synced-video-box">
              <video
                ref={egoRef}
                src={STREAM_MEDIA.ego.src}
                poster={STREAM_MEDIA.ego.poster}
                muted
                playsInline
                preload="metadata"
                aria-label={`${title} — ${labels.ego}`}
                onError={() => setFailed(true)}
              />
            </div>
          </div>

          <div className={`synced-pane${mode === "ego" ? " is-hidden" : ""}`}>
            <div className="synced-pane-label">{labels.third}</div>
            <div className="synced-video-box">
              <video
                ref={thirdRef}
                src={STREAM_MEDIA.third.src}
                poster={STREAM_MEDIA.third.poster}
                muted
                playsInline
                preload="metadata"
                aria-label={`${title} — ${labels.third}`}
                onError={() => setFailed(true)}
              />
            </div>
          </div>

          {!started && (
            <button
              type="button"
              className="demo-play"
              onClick={() => void startPlayback()}
              aria-label={`${ui("playDemo")} — ${title}`}
            >
              <span>
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" width="16" height="16">
                  <path d="m6 3 11 7-11 7V3Z" />
                </svg>
                {ui("playDemo")}
              </span>
            </button>
          )}
        </div>

        <div className="synced-controls">
          <button
            type="button"
            className="synced-play-toggle"
            onClick={togglePlay}
            aria-label={playing ? transfer("pause") : transfer("play")}
          >
            <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true">
              {playing ? (
                <>
                  <path d="M5 3h3v14H5zM12 3h3v14h-3z" />
                </>
              ) : (
                <path d="m6 3 11 7-11 7V3Z" />
              )}
            </svg>
            <span>{playing ? transfer("pause") : transfer("play")}</span>
          </button>

          <input
            type="range"
            className="synced-scrubber"
            min={0}
            max={duration}
            step={0.05}
            value={Math.min(position, duration)}
            aria-label={timelineLabel}
            onChange={event => seekTo(Number(event.target.value))}
          />

          <span className="synced-clock">
            {formatClock(position)} / {formatClock(duration)}
          </span>

          <div className="synced-speeds" role="group" aria-label={speedLabel}>
            {SPEEDS.map(item => (
              <button
                key={item}
                type="button"
                className={speed === item ? "is-active" : ""}
                aria-pressed={speed === item}
                onClick={() => applySpeed(item)}
              >
                {item}×
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="demo-caption">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      {failed && <p role="status" className="demo-error">{ui("videoError")}</p>}
    </div>
  );
}
