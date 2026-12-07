'use client';

import { useQuery } from '@tanstack/react-query';
import { MaintenanceScreen, type MaintenanceStateDTO } from '@/components/brand/MaintenanceScreen';
import { WicketRoyaleLoader } from '@/components/brand/WicketRoyaleLoader';
import { apiFetch } from '@/lib/api';

export default function MaintenancePage() {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['maintenance-status'],
    queryFn: () => apiFetch<MaintenanceStateDTO>('/maintenance'),
    refetchInterval: 15000,
  });

  if (isLoading || !data) {
    return (
      <WicketRoyaleLoader
        message="Checking Stadium Status..."
        subMessage="Loading maintenance schedule and recent cricket data"
      />
    );
  }

  return <MaintenanceScreen data={data} onRefresh={() => void refetch()} />;
}

