import { cn } from '@/lib/utils';

import styles from './button.module.css';

export type TButtonVariant = 'default' | 'outline' | 'secondary' | 'ghost';
export type TButtonSize = 'default' | 'sm';

interface IButtonVariantsOptions {
  variant?: TButtonVariant;
  size?: TButtonSize;
  className?: string;
}

/** Class names of a button, also used by links that look like buttons. */
export const buttonVariants = ({
  variant = 'default',
  size = 'default',
  className,
}: IButtonVariantsOptions = {}): string =>
  cn(styles.button, styles[variant], size === 'sm' ? styles.sm : styles.md, className);
