"use client";

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useTranslations } from "next-intl";
import { TRANSFER_MEDIA_ORIGIN } from "@/lib/transfer-demos";

// Flip to `true` once `videos/technology/shelf-picking-human-third.mp4` and poster are on OSS.
const HAS_HUMAN_THIRD_VIEW = false;

export type ComparisonMode = "dual" | "first" | "third";

export type SyncedComparisonProps = {
  title: string;
  description: string;
  modes: {
    dual: string;
    first: string;
    third: string;
  };
  labels: {
    human: string;
    robot: string;
    humanFirst: string;
    humanThird: string;
    robotFirst: string;
    robotThird: string;
  };
  modeGroupLabel: string;
  timelineLabel: string;
  speedLabel: string;
};

const MODE_ORDER: readonly ComparisonMode[] = ["dual", "first", "third"];
const SPEEDS = [0.5, 1, 1.5] as const;
const DURATION_FALLBACK = 22.433;

const STREAM_MEDIA = {
  humanFirst: {
    src: `${TRANSFER_MEDIA_ORIGIN}/videos/technology/shelf-picking-human.mp4`,
    poster: `${TRANSFER_MEDIA_ORIGIN}/images/technology/shelf-picking-human.webp`,
  },
  humanThird: {
    src: `${TRANSFER_MEDIA_ORIGIN}/videos/technology/shelf-picking-human-third.mp4`,
    poster: `${TRANSFER_MEDIA_ORIGIN}/images/technology/shelf-picking-human-third.webp`,
  },
  robotFirst: {
    src: `${TRANSFER_MEDIA_ORIGIN}/videos/technology/shelf-picking-ego.mp4`,
    poster: `${TRANSFER_MEDIA_ORIGIN}/images/technology/shelf-picking-ego.webp`,
  },
  robotThird: {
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

/** Frame-synchronized comparison player supporting single-view (2 panes) and dual-view (2x2) matrices. */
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
  const humanFirstRef = useRef<HTMLVideoElement>(null);
  const humanThirdRef = useRef<HTMLVideoElement>(null);
  const robotFirstRef = useRef<HTMLVideoElement>(null);
  const robotThirdRef = useRef<HTMLVideoElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const rafRef = useRef(0);

  const initialMode: ComparisonMode = HAS_HUMAN_THIRD_VIEW ? "dual" : "first";
  const [mode, setMode] = useState<ComparisonMode>(initialMode);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(DURATION_FALLBACK);
  const [failed, setFailed] = useState(false);

  const playingRef = useRef(false);
  const speedRef = useRef<number>(1);
  const modeRef = useRef<ComparisonMode>(initialMode);

  playingRef.current = playing;
  speedRef.current = speed;
  modeRef.current = mode;

  const getActiveMaster = useCallback((targetMode: ComparisonMode): HTMLVideoElement | null => {
    if (HAS_HUMAN_THIRD_VIEW && targetMode === "third") return humanThirdRef.current;
    return humanFirstRef.current;
  }, []);

  const getAllVideos = useCallback((): HTMLVideoElement[] => {
    return [
      humanFirstRef.current,
      humanThirdRef.current,
      robotFirstRef.current,
      robotThirdRef.current,
    ].filter((el): el is HTMLVideoElement => Boolean(el));
  }, []);

  const getActiveStreams = useCallback((targetMode: ComparisonMode): HTMLVideoElement[] => {
    if (!HAS_HUMAN_THIRD_VIEW) {
      return [humanFirstRef.current, robotFirstRef.current].filter(
        (el): el is HTMLVideoElement => Boolean(el)
      );
    }
    if (targetMode === "first") {
      return [humanFirstRef.current, robotFirstRef.current].filter(
        (el): el is HTMLVideoElement => Boolean(el)
      );
    }
    if (targetMode === "third") {
      return [humanThirdRef.current, robotThirdRef.current].filter(
        (el): el is HTMLVideoElement => Boolean(el)
      );
    }
    return getAllVideos();
  }, [getAllVideos]);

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

  const syncActiveToMaster = useCallback(
    (targetMode: ComparisonMode, ensurePlay: boolean) => {
      const master = getActiveMaster(targetMode);
      if (!master) return;
      const t = master.currentTime;
      const rate = speedRef.current;
      const activeSet = new Set(getActiveStreams(targetMode));

      for (const el of getAllVideos()) {
        if (activeSet.has(el)) {
          el.playbackRate = rate;
          if (el !== master && Math.abs(el.currentTime - t) > 0.09) el.currentTime = t;
          if (ensurePlay && el.paused) void el.play().catch(() => {});
        } else {
          el.pause();
        }
      }
    },
    [getActiveMaster, getActiveStreams, getAllVideos]
  );

  const startSyncLoop = useCallback(() => {
    stopSyncLoop();
    const step = () => {
      const master = getActiveMaster(modeRef.current);
      if (!master || !playingRef.current) {
        rafRef.current = 0;
        return;
      }
      setPosition(master.currentTime);
      syncActiveToMaster(modeRef.current, true);
      if (master.ended) {
        pauseAll();
        return;
      }
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  }, [getActiveMaster, pauseAll, stopSyncLoop, syncActiveToMaster]);

  const startPlayback = useCallback(async () => {
    const activeMode = modeRef.current;
    const master = getActiveMaster(activeMode);
    if (!master) return;
    setFailed(false);
    if (master.ended) {
      master.currentTime = 0;
      setPosition(0);
    }
    const streams = getActiveStreams(activeMode);
    for (const el of streams) {
      el.playbackRate = speedRef.current;
      if (el !== master && Math.abs(el.currentTime - master.currentTime) > 0.09) {
        el.currentTime = master.currentTime;
      }
    }
    try {
      await Promise.all([
        master.play(),
        ...streams.filter(el => el !== master).map(el => el.play().catch(() => {})),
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
  }, [getActiveMaster, getActiveStreams, pauseAll, startSyncLoop]);

  const togglePlay = useCallback(() => {
    if (playingRef.current) pauseAll();
    else void startPlayback();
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
      if (!HAS_HUMAN_THIRD_VIEW || nextMode === modeRef.current) return;
      const prevMaster = getActiveMaster(modeRef.current);
      const t = prevMaster?.currentTime ?? position;
      modeRef.current = nextMode;
      setMode(nextMode);
      const nextMaster = getActiveMaster(nextMode);
      if (nextMaster && Math.abs(nextMaster.currentTime - t) > 0.05) nextMaster.currentTime = t;
      syncActiveToMaster(nextMode, playingRef.current);
    },
    [getActiveMaster, position, syncActiveToMaster]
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

  const humanFirstLabel = HAS_HUMAN_THIRD_VIEW ? labels.humanFirst : labels.human;
  const robotFirstLabel = HAS_HUMAN_THIRD_VIEW ? labels.robotFirst : labels.robot;

  return (
    <div className="synced-comparison" ref={rootRef}>
      {HAS_HUMAN_THIRD_VIEW && (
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
      )}

      <div className="synced-frame">
        <div
          id={`${id}-stage`}
          role={HAS_HUMAN_THIRD_VIEW ? "tabpanel" : undefined}
          aria-labelledby={HAS_HUMAN_THIRD_VIEW ? `${id}-mode-${mode}` : undefined}
          className={`synced-stage mode-${mode}`}
        >
          {/* Row 1: Human Demonstration (First-Person, Third-Person) */}
          <div className={`synced-pane${HAS_HUMAN_THIRD_VIEW && mode === "third" ? " is-hidden" : ""}`}>
            <div className="synced-pane-label">{humanFirstLabel}</div>
            <div className="synced-video-box">
              <video
                ref={humanFirstRef}
                src={STREAM_MEDIA.humanFirst.src}
                poster={STREAM_MEDIA.humanFirst.poster}
                muted
                playsInline
                preload="metadata"
                aria-label={`${title} — ${humanFirstLabel}`}
                onLoadedMetadata={() => {
                  const d = humanFirstRef.current?.duration;
                  if (d && Number.isFinite(d)) setDuration(d);
                }}
                onError={() => setFailed(true)}
              />
            </div>
          </div>

          {HAS_HUMAN_THIRD_VIEW && (
            <div className={`synced-pane${mode === "first" ? " is-hidden" : ""}`}>
              <div className="synced-pane-label">{labels.humanThird}</div>
              <div className="synced-video-box">
                <video
                  ref={humanThirdRef}
                  src={STREAM_MEDIA.humanThird.src}
                  poster={STREAM_MEDIA.humanThird.poster}
                  muted
                  playsInline
                  preload="metadata"
                  aria-label={`${title} — ${labels.humanThird}`}
                  onError={() => setFailed(true)}
                />
              </div>
            </div>
          )}

          {/* Row 2: Cross-Embodiment Robot Simulation (First-Person, Third-Person) */}
          <div className={`synced-pane${HAS_HUMAN_THIRD_VIEW && mode === "third" ? " is-hidden" : ""}`}>
            <div className="synced-pane-label">{robotFirstLabel}</div>
            <div className="synced-video-box">
              <video
                ref={robotFirstRef}
                src={STREAM_MEDIA.robotFirst.src}
                poster={STREAM_MEDIA.robotFirst.poster}
                muted
                playsInline
                preload="metadata"
                aria-label={`${title} — ${robotFirstLabel}`}
                onError={() => setFailed(true)}
              />
            </div>
          </div>

          {HAS_HUMAN_THIRD_VIEW && (
            <div className={`synced-pane${mode === "first" ? " is-hidden" : ""}`}>
              <div className="synced-pane-label">{labels.robotThird}</div>
              <div className="synced-video-box">
                <video
                  ref={robotThirdRef}
                  src={STREAM_MEDIA.robotThird.src}
                  poster={STREAM_MEDIA.robotThird.poster}
                  muted
                  playsInline
                  preload="metadata"
                  aria-label={`${title} — ${labels.robotThird}`}
                  onError={() => setFailed(true)}
                />
              </div>
            </div>
          )}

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
                <path d="M5 3h3v14H5zM12 3h3v14h-3z" />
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
