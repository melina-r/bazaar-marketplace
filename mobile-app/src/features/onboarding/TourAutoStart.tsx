import { useCallback, useEffect, useRef } from 'react';
import { InteractionManager } from 'react-native';
import { useSpotlightTour } from 'react-native-spotlight-tour';
import { useAppModeStore, waitForAppModeHydration } from '../../store/useAppModeStore';
import { prepareTourStart, shouldForceBuyerModeForTour } from './tourController';

const START_DELAY_MS = 900;

type Props = {
  /** Which tab tree is currently visible (after mode transition splash). */
  displayedMode: 'buyer' | 'seller';
};

/**
 * Starts the spotlight tour when it hasn't been completed yet.
 * Lives in ModeTabs so it can switch back to buyer mode before starting.
 */
export const TourAutoStart = ({ displayedMode }: Props) => {
  const { start } = useSpotlightTour();
  const spotlightTourCompleted = useAppModeStore((s) => s.spotlightTourCompleted);
  const tourReplayNonce = useAppModeStore((s) => s.tourReplayNonce);
  const mode = useAppModeStore((s) => s.mode);
  const setMode = useAppModeStore((s) => s.setMode);
  const lastReplayNonce = useRef(tourReplayNonce);

  // Steps 0–4 need buyer tabs. Never pull back from seller once the tour unlocked it.
  useEffect(() => {
    if (spotlightTourCompleted) return;
    if (mode === 'buyer') return;
    if (!shouldForceBuyerModeForTour()) return;
    setMode('buyer');
  }, [spotlightTourCompleted, mode, setMode]);

  const runTourStart = useCallback(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    void waitForAppModeHydration().then(() => {
      if (cancelled) return;
      InteractionManager.runAfterInteractions(() => {
        if (cancelled) return;
        timer = setTimeout(() => {
          if (!cancelled) {
            prepareTourStart();
            start();
          }
        }, START_DELAY_MS);
      });
    });

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [start]);

  // First launch — only when buyer tabs are visible.
  useEffect(() => {
    if (spotlightTourCompleted || displayedMode !== 'buyer') return;
    return runTourStart();
  }, [spotlightTourCompleted, displayedMode, runTourStart]);

  // Replay from Profile.
  useEffect(() => {
    if (tourReplayNonce === 0 || tourReplayNonce === lastReplayNonce.current) return;
    lastReplayNonce.current = tourReplayNonce;
    if (displayedMode !== 'buyer') return;
    return runTourStart();
  }, [tourReplayNonce, displayedMode, runTourStart]);

  return null;
};
