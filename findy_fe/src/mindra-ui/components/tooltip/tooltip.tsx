import { cloneElement, useId, useState } from 'react';

import styles from './tooltip.module.css';

import type { FocusEvent, KeyboardEvent, MouseEvent, ReactElement, ReactNode } from 'react';

/** Props the tooltip adds to its trigger; the trigger's own handlers still run. */
interface ITooltipTriggerProps {
  'aria-describedby'?: string;
  onMouseEnter?: (event: MouseEvent<HTMLElement>) => void;
  onMouseLeave?: (event: MouseEvent<HTMLElement>) => void;
  onFocus?: (event: FocusEvent<HTMLElement>) => void;
  onBlur?: (event: FocusEvent<HTMLElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void;
}

interface ITooltipProps {
  content: ReactNode;
  /** One focusable element, e.g. an IconButton. */
  children: ReactElement<ITooltipTriggerProps>;
}

/** Figma "Tooltip": short hint above its trigger, on hover or keyboard focus. Esc hides it. */
export const Tooltip = ({ content, children }: ITooltipProps) => {
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const trigger = children.props;

  return (
    <span className={styles.root}>
      {cloneElement(children, {
        'aria-describedby': id,
        onMouseEnter: (event: MouseEvent<HTMLElement>) => {
          trigger.onMouseEnter?.(event);
          setIsOpen(true);
        },
        onMouseLeave: (event: MouseEvent<HTMLElement>) => {
          trigger.onMouseLeave?.(event);
          setIsOpen(false);
        },
        onFocus: (event: FocusEvent<HTMLElement>) => {
          trigger.onFocus?.(event);
          setIsOpen(true);
        },
        onBlur: (event: FocusEvent<HTMLElement>) => {
          trigger.onBlur?.(event);
          setIsOpen(false);
        },
        onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
          trigger.onKeyDown?.(event);
          if (event.key === 'Escape') setIsOpen(false);
        },
      })}
      <span className={styles.tooltip} hidden={!isOpen} id={id} role="tooltip">
        {content}
      </span>
    </span>
  );
};
