import { useState } from "react";
import { TabBar, type Tab } from "./components/TabBar";
import { Onboarding } from "./screens/Onboarding";
import { ProfileScreen } from "./screens/ProfileScreen";
import { ResultsScreen } from "./screens/ResultsScreen";
import { ScanFlow } from "./screens/ScanFlow";
import type { Page } from "./lib/pages";
import { useAppState } from "./state";

/** State-based router: first run -> onboarding; then tabs Scan / Profile; Scan has a results sub-view. */
export function App() {
  const { onboarded } = useAppState();
  const [inOnboarding, setInOnboarding] = useState(!onboarded);
  const [tab, setTab] = useState<Tab>("scan");
  const [reading, setReading] = useState<Page[] | null>(null);

  if (!onboarded || inOnboarding) {
    return <Onboarding onDone={() => setInOnboarding(false)} />;
  }
  return (
    <div className="shell">
      {tab === "profile" ? (
        <ProfileScreen />
      ) : reading ? (
        <ResultsScreen pages={reading} onBack={() => setReading(null)} onOpenProfile={() => { setReading(null); setTab("profile"); }} />
      ) : (
        <ScanFlow onRead={setReading} onOpenProfile={() => setTab("profile")} />
      )}
      {/* S7/S8 use their own action bar instead of the tab bar (ux-flows S7); Back returns to the tabs. */}
      {!(reading && tab === "scan") && <TabBar tab={tab} onChange={setTab} />}
    </div>
  );
}
