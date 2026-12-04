import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui';

import styles from './state.module.css';

export const ErrorState = ({ onRetry }: { onRetry: () => void }) => {
  const { t } = useTranslation('common');
  return (
    <div className={styles.state} role="alert">
      <h2 className={styles.title}>{t('error.title')}</h2>
      <Button onClick={onRetry} variant="outline">
        {t('error.retry')}
      </Button>
    </div>
  );
};
