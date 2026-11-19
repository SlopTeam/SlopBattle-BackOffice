import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CORNER_SIZE, cornerShortcut } from './corner-shortcut';

const WIDTH = 1000;
const CORNER = [WIDTH - 10, 10] as const;

let onTrigger: ReturnType<typeof vi.fn<() => void>>;

@Component({ template: '' })
class Host {
  constructor() {
    cornerShortcut(() => onTrigger());
  }
}

const move = (clientX: number, clientY: number, ctrlKey = false) =>
  document.dispatchEvent(new MouseEvent('mousemove', { clientX, clientY, ctrlKey }));
const key = (type: 'keydown' | 'keyup', key = 'Control') =>
  document.dispatchEvent(new KeyboardEvent(type, { key }));

describe('cornerShortcut', () => {
  let fixture: ComponentFixture<Host>;

  beforeEach(() => {
    onTrigger = vi.fn<() => void>();
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(WIDTH);
    fixture = TestBed.createComponent(Host);
  });

  afterEach(() => {
    fixture.destroy();
    vi.restoreAllMocks();
  });

  it('triggers when moving into the corner with Ctrl held', () => {
    move(...CORNER, true);
    expect(onTrigger).toHaveBeenCalledOnce();
  });

  it('triggers when pressing Ctrl while in the corner', () => {
    move(...CORNER);
    expect(onTrigger).not.toHaveBeenCalled();
    key('keydown');
    expect(onTrigger).toHaveBeenCalledOnce();
  });

  it('does not trigger outside the corner', () => {
    move(WIDTH - CORNER_SIZE - 1, 10, true);
    move(WIDTH - 10, CORNER_SIZE + 1, true);
    key('keydown');
    expect(onTrigger).not.toHaveBeenCalled();
  });

  it('fires once per activation', () => {
    move(...CORNER, true);
    move(WIDTH - 5, 5, true);
    key('keydown'); // répétition de touche
    expect(onTrigger).toHaveBeenCalledOnce();

    key('keyup');
    key('keydown');
    expect(onTrigger).toHaveBeenCalledTimes(2);
  });

  it('stops listening once its component is destroyed', () => {
    fixture.destroy();
    move(...CORNER, true);
    expect(onTrigger).not.toHaveBeenCalled();
  });
});
