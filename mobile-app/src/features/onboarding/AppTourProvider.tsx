import React, { useEffect } from 'react';
import {
  SpotlightTourProvider,
  useSpotlightTour,
} from 'react-native-spotlight-tour';
import { colors } from '../../styles/theme';
import { APP_TOUR_STEPS } from './appTourSteps';
import { registerTourApi, isTourModeSwitchPending } from './tourController';
import { useAppModeStore } from '../../store/useAppModeStore';

type Props = {
  children: React.ReactNode;
};

const TourController = ({ children }: Props) => {
  const tour = useSpotlightTour();

  useEffect(() => {
    registerTourApi(tour);
    return () => registerTourApi(null);
  }, [tour]);

  return <>{children}</>;
};

export const AppTourProvider = ({ children }: Props) => (
  <SpotlightTourProvider
    steps={APP_TOUR_STEPS}
    overlayColor={colors.text}
    overlayOpacity={0.72}
    motion="fade"
    shape={{ type: 'circle', padding: 8 }}
    onBackdropPress="stop"
    onStop={() => {
      if (isTourModeSwitchPending()) return;
      const { spotlightTourCompleted, markSpotlightTourSkipped } = useAppModeStore.getState();
      if (!spotlightTourCompleted) {
        markSpotlightTourSkipped();
      }
    }}
    placement="top"
    offset={12}
  >
    <TourController>{children}</TourController>
  </SpotlightTourProvider>
);
