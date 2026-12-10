import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Pager, pageItems } from './pager';

const shown = (page: number, pageCount: number) =>
  pageItems(page, pageCount)
    .map((item) => item ?? '…')
    .join(' ');

describe('pageItems', () => {
  it('shows the first three and last three pages, with a gap between', () => {
    expect(shown(1, 10)).toBe('1 2 3 … 8 9 10');
    expect(shown(10, 10)).toBe('1 2 3 … 8 9 10');
  });

  it('shows the pages around the current one, with a gap on each side when needed', () => {
    expect(shown(4, 10)).toBe('1 2 3 4 5 … 8 9 10');
    expect(shown(10, 20)).toBe('1 2 3 … 9 10 11 … 18 19 20');
  });

  it('shows a single missing page instead of a gap', () => {
    expect(shown(5, 10)).toBe('1 2 3 4 5 6 7 8 9 10');
    expect(shown(6, 20)).toBe('1 2 3 4 5 6 7 … 18 19 20');
  });

  it('lists every page when there are few', () => {
    expect(shown(1, 1)).toBe('1');
    expect(shown(2, 6)).toBe('1 2 3 4 5 6');
    expect(shown(1, 7)).toBe('1 2 3 4 5 6 7');
  });
});

@Component({
  imports: [Pager],
  template: `<app-pager [(page)]="page" [pageCount]="pageCount()" label="Pages" />`,
})
class Host {
  readonly page = signal(1);
  readonly pageCount = signal(10);
}

describe('Pager', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const button = (label: string) =>
      host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
    const click = (label: string) => {
      button(label).click();
      fixture.detectChanges();
    };
    return { fixture, host, button, click };
  }

  it('renders the pages as buttons, the current one marked', () => {
    const { host, button } = setup();
    expect(host.querySelector('nav')!.getAttribute('aria-label')).toBe('Pages');
    const items = [...host.querySelectorAll('nav > button, nav > .pager__gap')];
    // les flèches n'ont pas de texte : elles laissent un espace à chaque bout
    expect(
      items
        .map((el) => el.textContent!.trim())
        .join(' ')
        .trim(),
    ).toBe('1 2 3 … 8 9 10');
    expect(button('Page 1').getAttribute('aria-current')).toBe('page');
    expect(button('Page 2').hasAttribute('aria-current')).toBe(false);
    expect(button('Page précédente').getAttribute('aria-disabled')).toBe('true');
    expect(button('Page suivante').getAttribute('aria-disabled')).toBe('false');
    expect(host.querySelector('[aria-live]')!.textContent).toBe('Page 1 sur 10');
  });

  it('changes the page of its parent with the numbers and the arrows', () => {
    const { fixture, host, button, click } = setup();
    click('Page 9');
    expect(fixture.componentInstance.page()).toBe(9);
    expect(button('Page 9').getAttribute('aria-current')).toBe('page');

    click('Page suivante');
    expect(fixture.componentInstance.page()).toBe(10);
    expect(button('Page suivante').getAttribute('aria-disabled')).toBe('true');
    expect(host.querySelector('[aria-live]')!.textContent).toBe('Page 10 sur 10');

    click('Page suivante'); // déjà sur la dernière : rien ne change
    expect(fixture.componentInstance.page()).toBe(10);

    click('Page précédente');
    expect(fixture.componentInstance.page()).toBe(9);
  });

  // Page 1 sur 10, « 8 » est le 5e bouton ; une fois dessus, c'est « 7 » qui prend cette place.
  it('keeps the focus on the page button that was clicked, and on an arrow at the end', () => {
    const { button, click } = setup();
    button('Page 8').focus();
    click('Page 8');
    expect(document.activeElement).toBe(button('Page 8'));

    button('Page suivante').focus();
    click('Page suivante');
    click('Page suivante');
    expect(document.activeElement).toBe(button('Page suivante'));
  });
});
