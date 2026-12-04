import { buttonVariants } from './button-variants';

import type { ComponentProps } from 'react';

import type { TButtonSize, TButtonVariant } from './button-variants';

type TButtonProps = ComponentProps<'button'> & { variant?: TButtonVariant; size?: TButtonSize };

export const Button = ({ className, variant, size, type, ...props }: TButtonProps) => (
  <button
    className={buttonVariants({ variant, size, className })}
    type={type === 'submit' ? 'submit' : 'button'}
    {...props}
  />
);
