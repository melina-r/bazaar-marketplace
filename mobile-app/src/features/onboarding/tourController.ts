import type { SpotlightTour } from 'react-native-spotlight-tour';
import { MODE_SWITCH_SETTLE_MS } from '../../navigation/modeTransitionTiming';
import { useAppModeStore } from '../../store/useAppModeStore';

export const TOUR_STEP_HOME = 0;
export const TOUR_STEP_WISHLIST = 1;
export const TOUR_STEP_CART = 2;
export const TOUR_STEP_ORDERS = 3;
export const TOUR_STEP_BUYER_PROFILE = 4;
export const TOUR_STEP_SELLER_OVERVIEW = 5;
export const TOUR_STEP_LISTINGS = 6;
export const TOUR_STEP_SALES = 7;
export const TOUR_STEP_PUBLISH = 8;

const SELLER_STEP_RETRY_MS = 150;
const SELLER_STEP_MAX_RETRIES = 10;

let tourApi: SpotlightTour | null = null;
let tourSellerPhaseUnlocked = false;
let tourModeSwitchPending = false;

export const registerTourApi = (api: SpotlightTour | null) => {
  tourApi = api;
};

export const getTourApi = () => tourApi;

export const isTourRunning = () =>
  tourApi?.status === 'running' || tourApi?.status === 'paused';

export const isTourActive = () => {
  const { spotlightTourCompleted } = useAppModeStore.getState();
  return !spotlightTourCompleted || isTourRunning();
};

export const isTourModeSwitchPending = () => tourModeSwitchPending;

export const isTourOnBuyerProfileStep = () =>
  tourApi?.status === 'running' && tourApi.current === TOUR_STEP_BUYER_PROFILE;

export const shouldForceBuyerModeForTour = () => {
  if (tourSellerPhaseUnlocked) return false;
  if (tourModeSwitchPending) return false;
  if (!isTourRunning()) return true;
  return (tourApi?.current ?? 0) < TOUR_STEP_SELLER_OVERVIEW;
};

export const resetTourModePhase = () => {
  tourSellerPhaseUnlocked = false;
  tourModeSwitchPending = false;
};

const clearTourModeFlags = () => {
  tourSellerPhaseUnlocked = false;
  tourModeSwitchPending = false;
};

export const completeTour = () => {
  clearTourModeFlags();
  useAppModeStore.getState().markSpotlightTourCompleted();
  tourApi?.stop();
};

const goToSellerOverviewStep = () => {
  if (!tourApi || tourApi.status === 'idle') return;
  tourApi.goTo(TOUR_STEP_SELLER_OVERVIEW);
};

const scheduleSellerOverviewStep = () => {
  let attempts = 0;

  const tryAdvance = () => {
    if (!tourApi || tourApi.status === 'idle') {
      tourModeSwitchPending = false;
      return;
    }

    if (tourApi.current === TOUR_STEP_SELLER_OVERVIEW) {
      tourModeSwitchPending = false;
      return;
    }

    goToSellerOverviewStep();
    attempts += 1;

    if (attempts < SELLER_STEP_MAX_RETRIES) {
      setTimeout(tryAdvance, SELLER_STEP_RETRY_MS);
    } else {
      tourModeSwitchPending = false;
    }
  };

  setTimeout(tryAdvance, MODE_SWITCH_SETTLE_MS);
};

/** Switch to seller mode and continue the tour (step 4 → 5). */
export const advanceTourToSellerMode = () => {
  if (!tourApi || tourApi.status === 'idle') return;
  if (tourApi.current !== TOUR_STEP_BUYER_PROFILE) return;

  tourSellerPhaseUnlocked = true;
  tourModeSwitchPending = true;
  useAppModeStore.getState().setMode('seller', { fromProfileTab: true });
  scheduleSellerOverviewStep();
};

/** Long-press on Profile outside the tour modal (e.g. after the tour). */
export const handleProfileLongPressDuringTour = (): boolean => {
  if (!isTourOnBuyerProfileStep()) return false;
  advanceTourToSellerMode();
  return true;
};

export const skipTour = () => {
  clearTourModeFlags();
  useAppModeStore.getState().markSpotlightTourSkipped();
  tourApi?.stop();
};

export const finishTourFromLastStep = () => {
  completeTour();
};

export const prepareTourStart = () => {
  resetTourModePhase();
};
