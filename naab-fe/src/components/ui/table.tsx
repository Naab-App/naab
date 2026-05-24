import * as React from 'react';
import { cn } from '@/utils/common/cn';

type TableProps = React.ComponentProps<'table'> & {
  containerClassName?: string;
};

const Table = React.forwardRef<HTMLDivElement, TableProps>((props, ref) => {
  const { className, containerClassName, ...tableProps } = props;

  return (
    <div
      ref={ref}
      data-slot="table-container"
      className={cn(
        'group/table relative w-full overflow-x-auto overscroll-x-contain',
        containerClassName
      )}
    >
      <table
        data-slot="table"
        className={cn(
          'relative w-full min-w-full caption-bottom text-sm',
          className
        )}
        {...tableProps}
      />
    </div>
  );
});
Table.displayName = 'Table';

function TableHeader(props: React.ComponentProps<'thead'>) {
  return (
    <thead
      data-slot="table-header"
      className={cn('[&_tr]:border-b', props.className)}
      {...props}
    />
  );
}

function TableBody(props: React.ComponentProps<'tbody'>) {
  return (
    <tbody
      data-slot="table-body"
      className={cn('[&_tr:last-child]:border-0', props.className)}
      {...props}
    />
  );
}

function TableRow(props: React.ComponentProps<'tr'>) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        'border-b transition-colors [&:hover>td]:bg-secondary-hover/30',
        'data-[state=selected]:shadow-[inset_3px_0_0_0_var(--accent-primary)] [&[data-state=selected]>td]:bg-secondary-hover/30',
        props.className
      )}
      {...props}
    />
  );
}

function TableHead(props: React.ComponentProps<'th'>) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        'text-foreground h-10 px-2 align-middle font-medium whitespace-nowrap max-w-xs [&:has([role=checkbox])]:pe-0 text-start',
        props.className
      )}
      {...props}
    />
  );
}

function TableCell(props: React.ComponentProps<'td'>) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        'p-2 align-middle whitespace-nowrap max-w-xs transition-colors [&:has([role=checkbox])]:pe-0',
        props.className
      )}
      {...props}
    />
  );
}

export { Table, TableHeader, TableBody, TableHead, TableRow, TableCell };
