import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CornerGifPopup } from './shared/corner-gif-popup/corner-gif-popup';
import { Notifications } from './shared/notifications/notifications';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Notifications, CornerGifPopup],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<router-outlet /><app-notifications /><app-corner-gif-popup />',
})
export class App {}
