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
    if (
      !args.editId ||
      consumedRef.current === args.editId ||
      !args.items?.length
    ) {
      return;
    }
    consumedRef.current = args.editId;
    const item = args.items.find(
      (row) => argsRef.current.getId(row) === args.editId
    );
    if (item) {
      argsRef.current.onConsume(item);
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
