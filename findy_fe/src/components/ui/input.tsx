import { cn } from '@/lib/utils';

import styles from './input.module.css';

import type { ComponentProps } from 'react';

export const Input = ({ className, ...props }: ComponentProps<'input'>) => (
  <input className={cn(styles.input, className)} {...props} />
);
