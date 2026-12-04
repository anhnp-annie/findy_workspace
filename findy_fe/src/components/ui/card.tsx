import { cn } from '@/lib/utils';

import styles from './card.module.css';

import type { ComponentProps } from 'react';

type TDivProps = ComponentProps<'div'>;

export const Card = ({ className, size, ...props }: TDivProps & { size?: 'default' | 'sm' }) => (
  <div className={cn(styles.card, size === 'sm' && styles.sm, className)} {...props} />
);

export const CardHeader = ({ className, ...props }: TDivProps) => (
  <div className={cn(styles.header, className)} {...props} />
);

export const CardTitle = ({ className, ...props }: TDivProps) => (
  <div className={cn(styles.title, className)} {...props} />
);

export const CardDescription = ({ className, ...props }: TDivProps) => (
  <div className={cn(styles.description, className)} {...props} />
);

export const CardAction = ({ className, ...props }: TDivProps) => (
  <div className={cn(styles.action, className)} {...props} />
);

export const CardContent = ({ className, ...props }: TDivProps) => (
  <div className={cn(styles.content, className)} {...props} />
);
