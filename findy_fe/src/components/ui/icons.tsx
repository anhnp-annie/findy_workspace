import type { ComponentProps, ReactNode } from 'react';

type TIconProps = ComponentProps<'svg'>;

const Icon = ({ children, ...props }: TIconProps & { children: ReactNode }) => (
  <svg
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="2"
    viewBox="0 0 24 24"
    {...props}
  >
    {children}
  </svg>
);

export const ChevronDownIcon = (props: TIconProps) => (
  <Icon {...props}>
    <path d="m6 9 6 6 6-6" />
  </Icon>
);

export const GridIcon = (props: TIconProps) => (
  <Icon {...props}>
    <path d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z" />
  </Icon>
);

export const ListIcon = (props: TIconProps) => (
  <Icon {...props}>
    <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
  </Icon>
);
