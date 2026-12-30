import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/AppShell';
import { LearnView } from './components/LearnView';
import { PracticeRoom } from './components/PracticeRoom';
import { LibraryView } from './components/LibraryView';
import { SettingsView } from './components/SettingsView';

function ActiveView() {
  const { activeTab } = useApp();
  switch (activeTab) {
    case 'practice':
      return <PracticeRoom />;
    case 'library':
      return <LibraryView />;
    case 'settings':
      return <SettingsView />;
    case 'learn':
    default:
      return <LearnView />;
  }
}

export function App() {
  return (
    <AppProvider>
      <AppShell>
        <ActiveView />
      </AppShell>
    </AppProvider>
  );
}

export default App;
