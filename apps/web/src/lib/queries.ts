import { useQuery } from '@tanstack/react-query';
import { api, type Category, type Donor, type Fund, type Group } from './api';

export const useCategories = () => useQuery({ queryKey: ['categories'], queryFn: () => api.get<Category[]>('/categories'), staleTime: 5 * 60_000 });
export const useFunds = () => useQuery({ queryKey: ['funds'], queryFn: () => api.get<Fund[]>('/funds'), staleTime: 5 * 60_000 });
export const useGroups = () => useQuery({ queryKey: ['groups'], queryFn: () => api.get<Group[]>('/groups'), staleTime: 60_000 });
export const useAllDonors = () => useQuery({ queryKey: ['donors', 'all'], queryFn: () => api.get<Donor[]>('/donors?active=true'), staleTime: 60_000 });

/** Query keys that change when money moves; invalidate them after saving an entry. */
export const MONEY_KEYS = [['dashboard'], ['transactions'], ['months'], ['month'], ['unpaid'], ['donors'], ['donor']];
