import type { ErrorKey } from "../lib/api";
import { useI18n } from "../i18n";

export function ErrorState({ errorKey, onAction }: { errorKey: ErrorKey; onAction: () => void }) {
  const { t } = useI18n();
  const action = errorKey === "slow" ? t("err.slow.keep") : t(`err.${errorKey}.action` as "err.server.action");
  return (
    <div role="alert" className="error-state">
      <h2>{t(`err.${errorKey}.title`)}</h2>
      <p>{t(`err.${errorKey}.body`)}</p>
      <button type="button" className="primary" onClick={onAction}>{action}</button>
    </div>
  );
}
