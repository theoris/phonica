import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '../i18n/config';
import { AppProvider } from '../context/AppContext';
import { db } from '../db/database';
import { LibraryView } from './LibraryView';

describe('LibraryView', () => {
  beforeEach(async () => {
    await db.decks.clear();
    await db.lessons.clear();
    await db.mediaAssets.clear();
    await db.weakItems.clear();
  });

  it('creates a custom text deck and displays it in My Library', async () => {
    const toArraySpy = vi.spyOn(db.mediaAssets, 'toArray');
    render(
      <AppProvider>
        <LibraryView />
      </AppProvider>
    );
    await waitFor(() => expect(toArraySpy).toHaveBeenCalledTimes(1));
    await act(async () => {
      await Promise.all(toArraySpy.mock.results.map((r) => r.value));
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    fireEvent.click(screen.getByRole('button', { name: /สร้างชุดบทเรียน|New Custom Deck/i }));
    fireEvent.change(screen.getByLabelText(/ชื่อชุดบทเรียน|Deck Title/i), {
      target: { value: 'Daily Shadowing' }
    });
    fireEvent.change(screen.getByPlaceholderText(/วางประโยค|Paste English/i), {
      target: { value: 'Hello world. Nice to meet you.' }
    });
    fireEvent.click(screen.getByRole('button', { name: /บันทึก|Save Deck/i }));

    await waitFor(() => {
      expect(screen.getByText('Daily Shadowing')).toBeInTheDocument();
    });
    expect(await db.lessons.count()).toBe(2);
    toArraySpy.mockRestore();
  });
});
