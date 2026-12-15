import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { DoseItem } from './models';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private registeredActions = false;

  async scheduleDailyReminders(
    doses: DoseItem[],
    onAction?: (medicationId: string, scheduledAt: string, action: 'taken' | 'snoozed') => void
  ): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') {
      return;
    }

    if (!this.registeredActions) {
      await LocalNotifications.registerActionTypes({
        types: [
          {
            id: 'DOSE_REMINDER',
            actions: [
              { id: 'taken', title: 'Ya la tomé' },
              { id: 'snoozed', title: 'Posponer 15 min' },
            ],
          },
        ],
      });

      LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
        const extra = event.notification.extra as
          | { medicationId?: string; scheduledAt?: string }
          | undefined;
        if (extra?.medicationId && extra?.scheduledAt && onAction) {
          const act = event.actionId === 'snoozed' ? 'snoozed' : 'taken';
          onAction(extra.medicationId, extra.scheduledAt, act);
        }
      });

      this.registeredActions = true;
    }

    const pending = doses.filter((d) => d.status === 'pending');
    const notifications = pending
      .map((dose, idx) => {
        const [hourStr, minStr] = dose.scheduledTime.split(':');
        const at = new Date();
        at.setHours(Number(hourStr), Number(minStr), 0, 0);
        if (at.getTime() <= Date.now()) return null;

        return {
          id: 1000 + idx,
          title: `Hora de tu medicamento: ${dose.medicationName}`,
          body: `${dose.dosageLabel}${dose.friendlyIndication ? ` — ${dose.friendlyIndication}` : ''}`,
          schedule: { at },
          actionTypeId: 'DOSE_REMINDER',
          extra: {
            medicationId: dose.medicationId,
            scheduledAt: dose.scheduledAt,
          },
        };
      })
      .filter((n): n is NonNullable<typeof n> => n !== null);

    if (notifications.length > 0) {
      await LocalNotifications.schedule({ notifications });
    }
  }

  speak(text: string): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'es-DO';
    utterance.rate = 0.92;
    window.speechSynthesis.speak(utterance);
  }
}
