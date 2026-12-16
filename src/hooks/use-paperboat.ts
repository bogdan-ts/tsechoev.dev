import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { PaperboatScene, Phase, RaceView } from "../lib/paperboat/scene";

export type PaperboatPhase = Phase | "loading" | "error";

export function usePaperboat(host: RefObject<HTMLDivElement | null>) {
  const engine = useRef<PaperboatScene | null>(null);
  const [phase, setPhase] = useState<PaperboatPhase>("loading");
  const [error, setError] = useState("");
  const [sound, setSound] = useState(false);
  const soundRef = useRef(false);
  const [track, setTrack] = useState("");
  const [volume, updateVolume] = useState(0.6);
  const volumeRef = useRef(0.6);
  const soundRequest = useRef(0);
  const invalidateAudio = useCallback(() => {
    soundRequest.current++;
  }, []);
  const [retry, setRetry] = useState(0);
  const [race, setRace] = useState<RaceView>({ order: [0], ids: [0], gaps: [0], followed: null });

  useEffect(() => {
    let cancelled = false;
    let scene: PaperboatScene | null = null;
    const element = host.current;
    if (!element) return;
    const stopAudioUI = () => {
      invalidateAudio();
      soundRef.current = false;
      setSound(false);
    };
    import("../lib/paperboat/scene")
      .then(({ PaperboatScene }) => {
        if (cancelled) return;
        const params = new URLSearchParams(location.search);
        const query = Number(params.get("seed"));
        const seed =
          params.has("seed") && Number.isFinite(query)
            ? query >>> 0
            : crypto.getRandomValues(new Uint32Array(1))[0];
        scene = new PaperboatScene(
          element,
          (value) => {
            if (!cancelled) setPhase(value);
          },
          (message) => {
            if (cancelled) return;
            stopAudioUI();
            setError(message);
            setPhase("error");
          },
          seed,
          (value) => {
            if (!cancelled) setRace(value);
          },
          (message) => {
            if (cancelled) return;
            stopAudioUI();
            setError(message);
          },
          (value) => {
            if (!cancelled) setTrack(value);
          },
        );
        scene.setVolume(volumeRef.current);
        engine.current = scene;
        setPhase("ready");
      })
      .catch(() => {
        if (cancelled) return;
        scene?.dispose();
        scene = null;
        engine.current = null;
        setError("This stream needs WebGL. Try another browser or enable hardware acceleration.");
        setPhase("error");
      });
    return () => {
      cancelled = true;
      invalidateAudio();
      engine.current = null;
      scene?.dispose();
    };
  }, [host, retry, invalidateAudio]);

  const toggleSound = useCallback(async () => {
    const scene = engine.current;
    if (!scene) return;
    const request = ++soundRequest.current;
    const next = !soundRef.current;
    soundRef.current = next;
    setSound(next);
    try {
      await scene.setSound(next);
      if (request === soundRequest.current) setError("");
    } catch {
      if (request !== soundRequest.current) return;
      soundRef.current = false;
      setSound(false);
      setError("Sound could not start. Try the sound button again.");
    }
  }, []);
  const setVolume = useCallback((value: number) => {
    volumeRef.current = value;
    updateVolume(value);
    engine.current?.setVolume(value);
  }, []);
  const reload = useCallback(() => {
    soundRequest.current++;
    soundRef.current = false;
    setSound(false);
    setError("");
    setPhase("loading");
    setRetry((value) => value + 1);
  }, []);
  const launch = useCallback(() => {
    engine.current?.launch();
  }, []);
  const togglePause = useCallback(() => {
    engine.current?.togglePause();
  }, []);
  const newStream = useCallback(() => {
    engine.current?.newStream();
  }, []);
  const addBoat = useCallback(() => {
    engine.current?.addBoat();
  }, []);
  const removeBoat = useCallback((index: number) => {
    engine.current?.removeBoat(index);
  }, []);
  const followBoat = useCallback((id: number | null) => {
    engine.current?.followBoat(id);
  }, []);
  return {
    phase,
    error,
    sound,
    track,
    volume,
    race,
    toggleSound,
    setVolume,
    reload,
    launch,
    togglePause,
    newStream,
    addBoat,
    followBoat,
    removeBoat,
  };
}
