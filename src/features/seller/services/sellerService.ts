import { api } from '../../../services/api';
import { useAuthStore } from '../../../store/useAuthStore';
import { requireAuthToken } from '../../../services/requireAuthToken';
import { Listing, ListingsResponse } from '../../products/types';

export const getMyListings = async (): Promise<Listing[]> => {
  const token = await requireAuthToken();
  const { user } = useAuthStore.getState();
  const response = await api.get<ListingsResponse>(`/api/products/listings/${user!.uid}`, { authToken: token });
  return response.data;
};
