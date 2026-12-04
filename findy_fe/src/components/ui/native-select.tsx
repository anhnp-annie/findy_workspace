import { cn } from '@/lib/utils';

import { ChevronDownIcon } from './icons';
import styles from './native-select.module.css';

import type { ComponentProps } from 'react';

export const NativeSelect = ({ className, ...props }: ComponentProps<'select'>) => (
  <div className={cn(styles.wrapper, className)}>
    <select className={styles.select} {...props} />
    <ChevronDownIcon className={styles.icon} />
  </div>
);

export const NativeSelectOption = ({ className, ...props }: ComponentProps<'option'>) => (
  <option className={cn(styles.option, className)} {...props} />
);
