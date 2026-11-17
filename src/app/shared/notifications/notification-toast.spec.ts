import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { AppNotification } from '../../core/notifications/notification.model';
import { MESSAGE_MAX_LENGTH, NotificationToast } from './notification-toast';

function notification(overrides: Partial<AppNotification> = {}): AppNotification {
  return {
    id: 1,
    kind: 'error',
    title: 'Erreur',
    message: 'Message court',
    details: '',
    duration: 5000,
    count: 1,
    ...overrides,
  };
}

describe('NotificationToast', () => {
  let fixture: ComponentFixture<NotificationToast>;
  let dismissed: number;

  function create(value: AppNotification): HTMLElement {
    fixture = TestBed.createComponent(NotificationToast);
    fixture.componentRef.setInput('notification', value);
    dismissed = 0;
    fixture.componentInstance.dismiss.subscribe(() => dismissed++);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('disappears once its duration is over', () => {
    create(notification());
    vi.advanceTimersByTime(4999);
    expect(dismissed).toBe(0);
    vi.advanceTimersByTime(1);
    expect(dismissed).toBe(1);
  });

  it('stays alive while hovered, then resumes where it stopped', () => {
    const host = create(notification());
    vi.advanceTimersByTime(3000);

    host.dispatchEvent(new MouseEvent('mouseenter'));
    vi.advanceTimersByTime(60_000);
    expect(dismissed).toBe(0);

    host.dispatchEvent(new MouseEvent('mouseleave'));
    vi.advanceTimersByTime(1999);
    expect(dismissed).toBe(0);
    vi.advanceTimersByTime(1);
    expect(dismissed).toBe(1);
  });

  it('never closes by itself when duration is 0', () => {
    create(notification({ duration: 0 }));
    vi.advanceTimersByTime(60_000);
    expect(dismissed).toBe(0);
  });

  it('truncates a long message and expands it on demand', () => {
    const long = 'x'.repeat(MESSAGE_MAX_LENGTH + 50);
    const host = create(notification({ message: long }));
    const text = () => host.querySelector('.toast__message')!.textContent!.trim();

    expect(text()).toHaveLength(MESSAGE_MAX_LENGTH + 1);
    expect(text().endsWith('…')).toBe(true);

    host.querySelector<HTMLButtonElement>('.toast__toggle')!.click();
    fixture.detectChanges();
    expect(text()).toBe(long);
  });

  it('shows the details only for expandable notifications', () => {
    expect(create(notification()).querySelector('.toast__toggle')).toBeNull();
    expect(
      create(notification({ details: 'stack trace' })).querySelector('.toast__toggle'),
    ).not.toBeNull();
  });

  it('closes on the close button', () => {
    const host = create(notification());
    host.querySelector<HTMLButtonElement>('.toast__close')!.click();
    expect(dismissed).toBe(1);
  });

  it('uses role alert for errors and status otherwise', () => {
    expect(create(notification()).getAttribute('role')).toBe('alert');
    expect(create(notification({ kind: 'success' })).getAttribute('role')).toBe('status');
  });
});
