import { useEffect, useRef, useState } from 'react';
import { Maximize, Pause, Play, Volume2, VolumeX } from 'lucide-react';

function formatTime(seconds: number) {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export default function ReelPlayer({ src, poster, title }: { src: string; poster: string; title: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const player = video.current;
    if (!player) return;

    let mounted = true;
    void player.play().catch((error: unknown) => {
      if (!mounted || !(error instanceof DOMException) || error.name !== 'NotAllowedError') return;
      player.muted = true;
      setMuted(true);
      void player.play().catch(() => {});
    });

    return () => { mounted = false; };
  }, [src]);

  useEffect(() => {
    let scrollY = window.scrollY;
    const pauseOnVerticalScroll = () => {
      if (window.scrollY === scrollY) return;
      scrollY = window.scrollY;
      video.current?.pause();
    };
    window.addEventListener('scroll', pauseOnVerticalScroll, { passive: true });
    return () => window.removeEventListener('scroll', pauseOnVerticalScroll);
  }, []);

  function togglePlayback() {
    const player = video.current;
    if (!player) return;
    if (player.paused) void player.play().catch(() => {});
    else player.pause();
  }

  return (
    <div className="reel-player" data-carousel-controls>
      <video
        ref={video}
        src={src}
        poster={poster}
        aria-label={title}
        playsInline
        muted={muted}
        onClick={togglePlayback}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={event => setTime(event.currentTarget.currentTime)}
        onDurationChange={event => {
          const length = event.currentTarget.duration;
          setDuration(Number.isFinite(length) ? length : 0);
        }}
      />
      <div className="reel-controls" role="group" aria-label={`${title} playback controls`}>
        <input
          type="range"
          aria-label="Seek"
          aria-valuetext={formatTime(time)}
          min={0}
          max={duration || 1}
          step={0.1}
          value={time}
          disabled={!duration}
          style={{ '--reel-progress': `${duration ? time / duration * 100 : 0}%` } as React.CSSProperties}
          onChange={event => {
            const position = event.currentTarget.valueAsNumber;
            if (!video.current) return;
            video.current.currentTime = position;
            setTime(position);
          }}
        />
        <div className="reel-control-row">
          <button type="button" aria-label={playing ? 'Pause' : 'Play'} onClick={togglePlayback}>
            {playing ? <Pause /> : <Play />}
          </button>
          <span>{formatTime(time)} <span aria-hidden="true">/</span> {formatTime(duration)}</span>
          <button type="button" aria-label={muted ? 'Unmute' : 'Mute'} onClick={() => setMuted(!muted)}>
            {muted ? <VolumeX /> : <Volume2 />}
          </button>
          <button type="button" aria-label="Full screen" onClick={() => {
            const player = video.current;
            const container = player?.parentElement;
            if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
            else if (container?.requestFullscreen) void container.requestFullscreen().catch(() => {});
            else (player as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null)?.webkitEnterFullscreen?.();
          }}>
            <Maximize />
          </button>
        </div>
      </div>
    </div>
  );
}
