import { useEffect, useRef } from 'react';
import type { FileRouteTypes } from '@/routeTree.gen';
import { useNavigate } from '@tanstack/react-router';

type Route = FileRouteTypes['fullPaths'];

interface UseUrlEditIdConsumerArgs<TItem> {
  to: Route;
  editId: string | undefined;
  items: TItem[] | undefined;
  getId: (item: TItem) => string;
  onConsume: (item: TItem) => void;
}

export function useUrlEditIdConsumer<TItem>(
  args: UseUrlEditIdConsumerArgs<TItem>
): void {
  const navigate = useNavigate();
  const consumedRef = useRef<string | null>(null);
  const getIdRef = useRef(args.getId);
  getIdRef.current = args.getId;
  const onConsumeRef = useRef(args.onConsume);
  onConsumeRef.current = args.onConsume;

  useEffect(() => {
    if (!args.editId) {
      return;
    }
    if (consumedRef.current === args.editId) {
      return;
    }
    const rows = args.items;
    if (!rows?.length) {
      return;
    }
    consumedRef.current = args.editId;
    const item = rows.find((row) => getIdRef.current(row) === args.editId);
    if (item) {
      onConsumeRef.current(item);
    }
    navigate({
      to: args.to,
      search: (prev: Record<string, unknown>) => ({
        ...prev,
        editId: undefined
      }),
      replace: true
    });
  }, [args.editId, args.items, args.to, navigate]);
}
