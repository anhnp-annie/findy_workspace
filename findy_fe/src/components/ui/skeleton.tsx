import { cn } from '@/lib/utils';

import styles from './skeleton.module.css';

import type { ComponentProps } from 'react';

export const Skeleton = ({ className, ...props }: ComponentProps<'div'>) => (
  <div className={cn(styles.skeleton, className)} {...props} />
);
