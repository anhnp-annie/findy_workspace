import { cn } from '@/lib/utils';

import styles from './badge.module.css';

import type { ComponentProps } from 'react';

type TBadgeProps = ComponentProps<'span'> & { variant?: 'default' | 'secondary' };

export const Badge = ({ className, variant = 'default', ...props }: TBadgeProps) => (
  <span className={cn(styles.badge, styles[variant], className)} {...props} />
);
