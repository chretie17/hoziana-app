import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, type AudioStatus } from "expo-audio";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { useContent } from "@/lib/content";

export type Track = { slug: string; title: string; url: string };

type PlayerState = {
  track: Track | null;
  status: AudioStatus;
  /** Starts a song, or toggles it when it is already the one loaded. */
  toggle: (track: Track) => void;
  /** Plays songs one after another — "Play my songs" — starting at `start`. */
  playList: (tracks: Track[], start?: number) => void;
  /** The list playing, and where in it; empty for a single song. */
  queue: Track[];
  position: number;
  skip: (step: 1 | -1) => void;
  seek: (seconds: number) => void;
  stop: () => void;
};

const PlayerContext = createContext<PlayerState | null>(null);

/**
 * One player for the whole app, so a song keeps going while someone moves to
 * another page, locks the phone or switches app — with its name and the
 * choir's mark on the lock screen, and the controls there.
 */
export function PlayerProvider({ children }: { children: ReactNode }) {
  const player = useAudioPlayer(null, { updateInterval: 500 });
  const status = useAudioPlayerStatus(player);
  const [track, setTrack] = useState<Track | null>(null);
  const [queue, setQueue] = useState<Track[]>([]);
  const [position, setPosition] = useState(0);
  const logoUrl = useContent().content.brand.logoUrl;

  useEffect(() => {
    // Keeps playing in silent mode and in the background; the lock screen
    // controls require the app to hold the audio on its own.
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: "doNotMix" }).catch(() => undefined);
  }, []);

  const start = useCallback(
    (next: Track) => {
      setTrack(next);
      player.replace({ uri: next.url });
      player.play();
      try {
        player.setActiveForLockScreen(true, { title: next.title, artist: "Hoziana Choir", artworkUrl: logoUrl || undefined });
      } catch {
        // The browser preview has no lock screen; playing is what matters.
      }
    },
    [player, logoUrl],
  );

  const toggle = useCallback(
    (next: Track) => {
      if (track?.url === next.url) {
        if (player.playing) player.pause();
        else {
          if (status.didJustFinish || (status.duration > 0 && status.currentTime >= status.duration - 0.5)) void player.seekTo(0);
          player.play();
        }
        return;
      }
      // A song chosen on its own ends any list that was playing.
      setQueue([]);
      setPosition(0);
      start(next);
    },
    [player, track, status.didJustFinish, status.duration, status.currentTime, start],
  );

  const playList = useCallback(
    (tracks: Track[], first = 0) => {
      if (tracks.length === 0) return;
      const at = Math.max(0, Math.min(tracks.length - 1, first));
      setQueue(tracks);
      setPosition(at);
      start(tracks[at]);
    },
    [start],
  );

  const skip = useCallback(
    (step: 1 | -1) => {
      if (queue.length === 0) return;
      const at = (position + step + queue.length) % queue.length;
      setPosition(at);
      start(queue[at]);
    },
    [queue, position, start],
  );

  // When a song in a list ends, the next begins; after the last, it stops.
  // Read from the player's own status events, with the list as it is now.
  const latest = useRef({ queue, position, start });
  useEffect(() => {
    latest.current = { queue, position, start };
  }, [queue, position, start]);
  useEffect(() => {
    const subscription = player.addListener("playbackStatusUpdate", (update) => {
      if (!update.didJustFinish) return;
      const { queue: list, position: at, start: play } = latest.current;
      if (list.length > 0 && at < list.length - 1) {
        setPosition(at + 1);
        play(list[at + 1]);
      }
    });
    return () => subscription.remove();
  }, [player]);

  const seek = useCallback((seconds: number) => void player.seekTo(seconds), [player]);

  const stop = useCallback(() => {
    player.pause();
    try {
      player.clearLockScreenControls();
    } catch {
      // As above.
    }
    setTrack(null);
    setQueue([]);
    setPosition(0);
  }, [player]);

  const value = useMemo(
    () => ({ track, status, toggle, playList, queue, position, skip, seek, stop }),
    [track, status, toggle, playList, queue, position, skip, seek, stop],
  );
  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer(): PlayerState {
  const value = useContext(PlayerContext);
  if (!value) throw new Error("usePlayer must be used inside PlayerProvider");
  return value;
}

export function clock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
