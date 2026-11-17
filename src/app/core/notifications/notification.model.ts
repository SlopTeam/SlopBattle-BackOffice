export type NotificationKind = 'success' | 'error' | 'warning' | 'info';

export interface NotificationInput {
  kind: NotificationKind;
  title: string;
  message?: string;
  /** Informations techniques affichées une fois la notification dépliée. */
  details?: string;
  /** Durée d'affichage en ms. 0 = reste affichée jusqu'à fermeture. */
  duration?: number;
}

export interface AppNotification extends Required<Omit<NotificationInput, 'message' | 'details'>> {
  id: number;
  message: string;
  details: string;
  /** Nombre d'occurrences regroupées (même notification répétée). */
  count: number;
}
