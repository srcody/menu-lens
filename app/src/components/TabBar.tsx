import { useI18n } from "../i18n";

export type Tab = "scan" | "profile";

export function TabBar({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  const { t } = useI18n();
  const tabs: Tab[] = ["scan", "profile"];
  return (
    <nav aria-label={t("tab.label")} className="tabbar">
      {tabs.map((id) => (
        <button key={id} type="button" aria-current={tab === id ? "page" : undefined} className={tab === id ? "on" : ""} onClick={() => onChange(id)}>
          {t(`tab.${id}`)}
        </button>
      ))}
    </nav>
  );
}
