import { cn } from '@/lib/utils';

import styles from './field.module.css';
import { Label } from './label';

import type { ComponentProps } from 'react';

export const FieldGroup = ({ className, ...props }: ComponentProps<'div'>) => (
  <div className={cn(styles.group, className)} {...props} />
);

export const Field = ({ className, ...props }: ComponentProps<'div'>) => (
  <div className={cn(styles.field, className)} role="group" {...props} />
);

export const FieldLabel = (props: ComponentProps<typeof Label>) => <Label {...props} />;

export const FieldError = ({ className, children, ...props }: ComponentProps<'div'>) =>
  children ? (
    <div className={cn(styles.error, className)} role="alert" {...props}>
      {children}
    </div>
  ) : null;
