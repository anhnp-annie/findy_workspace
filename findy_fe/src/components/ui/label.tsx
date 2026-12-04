import { cn } from '@/lib/utils';

import styles from './label.module.css';

import type { ComponentProps } from 'react';

export const Label = ({ className, ...props }: ComponentProps<'label'>) => (
  // The control is associated by the caller through `htmlFor`.
  // eslint-disable-next-line jsx-a11y/label-has-associated-control
  <label className={cn(styles.label, className)} {...props} />
);
