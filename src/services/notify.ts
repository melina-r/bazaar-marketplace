import Toast from 'react-native-toast-message';
import { ApiError, getApiErrorMessage } from './api';
import { useGuestStore } from '../store/useGuestStore';

type NotifyErrorOptions = {
  title?: string;
  fallback: string;
  overrides?: Record<number, string>;
};

export const notifyError = (err: unknown, options: NotifyErrorOptions): string => {
  // Suppress unauthorized errors since they're already handled by the session revoked modal
  if (err instanceof ApiError && err.status === 401) return '';
  // Guest auth errors are handled by the modal — suppress toast
  if (useGuestStore.getState().authRequired) return '';
  const message = getApiErrorMessage(err, options.fallback, options.overrides);
  Toast.show({
    type: 'error',
    text1: options.title ?? 'Something went wrong',
    text2: message,
  });
  return message;
};

export const notifySuccess = (text1: string, text2?: string): void => {
  Toast.show({ type: 'success', text1, text2 });
};
