import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import '../i18n/config';
import { AppProvider, useApp } from '../context/AppContext';
import { AppShell } from './AppShell';
import { WaveformCanvas } from './WaveformCanvas';

function ActiveTabReadout() {
  const { activeTab } = useApp();
  return <div data-testid="tab-readout">{activeTab}</div>;
}

describe('AppShell and WaveformCanvas', () => {
  it('switches tabs via navigation buttons', () => {
    render(
      <AppProvider>
        <AppShell>
          <ActiveTabReadout />
        </AppShell>
      </AppProvider>
    );
    expect(screen.getByTestId('tab-readout')).toHaveTextContent('learn');
    const settingsBtns = screen.getAllByRole('button', { name: /ตั้งค่า|settings/i });
    fireEvent.click(settingsBtns[0]);
    expect(screen.getByTestId('tab-readout')).toHaveTextContent('settings');
  });

  it('renders waveform peak bars with accessible label', () => {
    render(<WaveformCanvas peaks={[0.2, 0.8, 0.5]} label="Reference" tone="sky" />);
    expect(screen.getByRole('img', { name: 'Reference' })).toBeInTheDocument();
  });
});
