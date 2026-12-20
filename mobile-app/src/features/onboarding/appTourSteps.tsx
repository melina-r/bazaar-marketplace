import React from 'react';
import type { TourStep } from 'react-native-spotlight-tour';
import { BazaarTourTooltip } from './BazaarTourTooltip';
import { advanceTourToSellerMode, finishTourFromLastStep } from './tourController';

const tourStepDefaults = {
  placement: 'top' as const,
  offset: 12,
  shift: { padding: 16 },
  motion: 'fade' as const,
  onBackdropPress: 'stop' as const,
};

export const APP_TOUR_STEPS: TourStep[] = [
  {
    ...tourStepDefaults,
    shape: { type: 'circle', padding: 8 },
    render: (props) => (
      <BazaarTourTooltip
        {...props}
        title="Discover products"
        message="Home is your catalog. Browse, search and open any item from here."
        nextLabel="Next"
      />
    ),
  },
  {
    ...tourStepDefaults,
    shape: { type: 'circle', padding: 8 },
    render: (props) => (
      <BazaarTourTooltip
        {...props}
        title="Save what you love"
        message="Wishlist keeps items handy until you're ready to buy."
        nextLabel="Next"
      />
    ),
  },
  {
    ...tourStepDefaults,
    shape: { type: 'circle', padding: 10 },
    render: (props) => (
      <BazaarTourTooltip
        {...props}
        title="Your cart lives here"
        message="Tap the center button anytime to open your bag and checkout."
        nextLabel="Next"
      />
    ),
  },
  {
    ...tourStepDefaults,
    shape: { type: 'circle', padding: 8 },
    render: (props) => (
      <BazaarTourTooltip
        {...props}
        title="Track your orders"
        message="Orders shows purchase history and delivery status in one place."
        nextLabel="Next"
      />
    ),
  },
  {
    ...tourStepDefaults,
    shape: { type: 'circle', padding: 8 },
    onBackdropPress: () => undefined,
    render: (props) => (
      <BazaarTourTooltip
        {...props}
        title="Switch to seller mode"
        message="Hold Profile anytime to switch modes. Tap below to preview your seller tools."
        hideBack
        nextLabel="Show seller tools"
        onNext={advanceTourToSellerMode}
      />
    ),
  },
  {
    ...tourStepDefaults,
    shape: { type: 'circle', padding: 8 },
    render: (props) => (
      <BazaarTourTooltip
        {...props}
        title="Seller overview"
        message="See how your store is performing at a glance."
        nextLabel="Next"
      />
    ),
  },
  {
    ...tourStepDefaults,
    shape: { type: 'circle', padding: 8 },
    render: (props) => (
      <BazaarTourTooltip
        {...props}
        title="Manage listings"
        message="Listings is where you edit, pause or remove products you've published."
        nextLabel="Next"
      />
    ),
  },
  {
    ...tourStepDefaults,
    shape: { type: 'circle', padding: 8 },
    render: (props) => (
      <BazaarTourTooltip
        {...props}
        title="Review your sales"
        message="Sales tracks orders from buyers."
        nextLabel="Next"
      />
    ),
  },
  {
    ...tourStepDefaults,
    shape: { type: 'circle', padding: 10 },
    onBackdropPress: () => undefined,
    render: (props) => (
      <BazaarTourTooltip
        {...props}
        title="Publish a product"
        message="When you're ready, tap the center button to create a new listing. Hold Profile anytime to switch back to shopping."
        hideBack
        nextLabel="Done"
        onNext={finishTourFromLastStep}
      />
    ),
  },
];
