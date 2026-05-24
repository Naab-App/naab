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
  const argsRef = useRef(args);
  argsRef.current = args;

  useEffect(() => {
    const { editId, items, to, getId, onConsume } = argsRef.current;

    if (!editId) {
      consumedRef.current = null;
      return;
    }

    if (consumedRef.current === editId || items === undefined) {
      return;
    }

    consumedRef.current = editId;
    const item = items.find((row) => getId(row) === editId);
    if (item) {
      onConsume(item);
    }

    navigate({
      to,
      search: (prev: Record<string, unknown>) => ({
        ...prev,
        editId: undefined
      }),
      replace: true
    });
  }, [args.editId, args.items, args.to, navigate]);
}
