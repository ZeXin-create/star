"use client";

import EmptyState from "@/components/EmptyState";
import {
  DASHBOARD_EMPTY_DESCRIPTIONS,
  DASHBOARD_EMPTY_TITLES,
} from "@/lib/empty-state-copy";

interface DashboardEmptyStateProps {
  onCreateClick: () => void;
}

export default function DashboardEmptyState({ onCreateClick }: DashboardEmptyStateProps) {
  return (
    <EmptyState
      className="mt-16"
      icon="📖"
      variant="coalesce"
      titlePool={DASHBOARD_EMPTY_TITLES}
      descriptionPool={DASHBOARD_EMPTY_DESCRIPTIONS}
      actionLabel="创建第一本相册"
      onAction={onCreateClick}
    />
  );
}
