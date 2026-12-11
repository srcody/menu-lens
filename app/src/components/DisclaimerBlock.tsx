import { disclaimerText } from "../../shared/ui/results-copy";
import { useI18n } from "../i18n";

/** The one place the required disclaimer is rendered (AR 4.1; ux-flows 3.9). In flow, never dismissible. A plain block, not a landmark: S8 shows it twice (axe landmark-unique); role="note" is reserved for the S11 notice. */
export function DisclaimerBlock() {
  const { lang } = useI18n();
  return (
    <div className="disclaimer" data-testid="disclaimer" lang={lang}>
      <p>{disclaimerText(lang)}</p>
    </div>
  );
}
