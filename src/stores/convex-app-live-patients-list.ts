import type { GetPatientsQueryParams } from '@/lib/convex/api';
import { create } from 'zustand';

interface ConvexAppLivePatientsListState {
  listParams: GetPatientsQueryParams | null;
  setPatientsListLiveParams: (params: GetPatientsQueryParams) => void;
}

export const useConvexAppLivePatientsListStore =
  create<ConvexAppLivePatientsListState>((set) => ({
    listParams: null,
    setPatientsListLiveParams: (params) => set({ listParams: params })
  }));
