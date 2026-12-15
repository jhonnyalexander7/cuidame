import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonIcon,
  IonRefresher,
  IonRefresherContent,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { arrowBackOutline } from 'ionicons/icons';
import { ApiService } from '../../core/api.service';
import {
  DoseItem,
  PatientTodayResponse,
  RefillRecord,
  RefillRequestRecord,
} from '../../core/models';
import { NotificationService } from '../../core/notification.service';

@Component({
  selector: 'app-patient-today',
  standalone: true,
  imports: [
    CommonModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonIcon,
    IonContent,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonText,
    IonRefresher,
    IonRefresherContent,
  ],
  template: `
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-button (click)="goBack()">
            <ion-icon slot="start" name="arrow-back-outline"></ion-icon>
            Volver
          </ion-button>
        </ion-buttons>
        <ion-title>Cuídame — Mis Medicamentos</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="logout()">Salir</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-refresher slot="fixed" (ionRefresh)="handleRefresh($event)">
        <ion-refresher-content></ion-refresher-content>
      </ion-refresher>

      <div style="max-width: 640px; margin: 0 auto;">
        <div class="ion-margin-bottom" *ngIf="todayData?.patient as pat">
          <h1 class="senior-title">Hola, {{ pat.fullName }}</h1>
          <p class="senior-subtitle">
            Tu código para familiares/farmacia:
            <strong>{{ pat.pairingCode || 'N/D' }}</strong>
            <span *ngIf="fromCache" style="color: #b45309;"> (Modo sin conexión)</span>
          </p>
        </div>

        <!-- Aviso automático de resurtido próximo -->
        <ion-card
          class="senior-card ion-margin-bottom"
          style="background: #fffbeb; border-color: #f59e0b;"
          *ngFor="let alert of urgentRefills"
        >
          <ion-card-content>
            <p style="font-size: 1.15rem; font-weight: 700; color: #92400e; margin: 0;">
              Resurtido próximo: {{ alert.medication_name }}
            </p>
            <p style="font-size: 1rem; color: #78350f; margin: 6px 0 0;">
              <ng-container *ngIf="alert.daysRemaining <= 0">¡Se acaba hoy!</ng-container>
              <ng-container *ngIf="alert.daysRemaining > 0">
                Quedan aproximadamente {{ alert.daysRemaining }} días (hasta {{ alert.estimated_refill_date }}).
              </ng-container>
              Pídelo en {{ alert.pharmacy_name || 'tu farmacia' }}.
            </p>
          </ion-card-content>
        </ion-card>

        <h2 style="font-size: 1.35rem; font-weight: 800; margin: 16px 0 8px;">Tomas de Hoy</h2>

        <ion-card class="senior-card ion-margin-bottom" *ngFor="let dose of todayData?.schedule">
          <ion-card-header>
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
              <ion-card-title style="font-size: 1.35rem; font-weight: 800;">
                {{ dose.scheduledTime }} — {{ dose.medicationName }}
              </ion-card-title>
              <span
                class="badge-pill"
                [ngClass]="{
                  'badge-taken': dose.status === 'taken',
                  'badge-missed': dose.status === 'missed',
                  'badge-pending': dose.status === 'pending' || dose.status === 'snoozed'
                }"
              >
                {{
                  dose.status === 'taken'
                    ? 'Tomada'
                    : dose.status === 'missed'
                    ? 'Atrasada'
                    : dose.status === 'snoozed'
                    ? 'Pospuesta'
                    : 'Pendiente'
                }}
              </span>
            </div>
          </ion-card-header>
          <ion-card-content>
            <p style="font-size: 1.15rem; margin: 0 0 6px;">
              <strong>Dosis:</strong> {{ dose.dosageLabel }}
            </p>
            <p style="font-size: 1.05rem; color: #334155; margin: 0 0 14px;" *ngIf="dose.friendlyIndication">
              {{ dose.friendlyIndication }}
            </p>

            <div style="display: grid; gap: 10px;">
              <ion-button
                *ngIf="dose.status !== 'taken'"
                color="success"
                expand="block"
                class="senior-action-btn"
                (click)="confirmDose(dose, 'taken')"
              >
                Ya la tomé
              </ion-button>

              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                <ion-button
                  *ngIf="dose.status !== 'taken'"
                  fill="outline"
                  color="warning"
                  (click)="confirmDose(dose, 'snoozed')"
                >
                  Posponer 15 min
                </ion-button>
                <ion-button fill="outline" color="primary" (click)="readAloud(dose)">
                  Escuchar
                </ion-button>
              </div>
            </div>
          </ion-card-content>
        </ion-card>

        <ion-text *ngIf="todayData && todayData.schedule.length === 0">
          <p class="senior-subtitle">No tienes medicamentos programados para hoy.</p>
        </ion-text>

        <h2 style="font-size: 1.35rem; font-weight: 800; margin: 22px 0 8px;">
          Mis Medicamentos (Pedir Resurtido)
        </h2>
        <ion-card class="senior-card ion-margin-bottom" *ngFor="let med of todayData?.medications">
          <ion-card-content>
            <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px;">
              <div>
                <p style="font-size: 1.2rem; font-weight: 800; margin: 0;">{{ med.name }}</p>
                <p style="font-size: 1rem; color: #334155; margin: 4px 0 0;">
                  {{ med.dosage_label }}
                  <span *ngIf="med.friendly_indication"> — {{ med.friendly_indication }}</span>
                </p>
              </div>
              <ng-container *ngIf="getActiveRequest(med.id) as req; else askRefillBtn">
                <span
                  class="badge-pill"
                  [ngClass]="req.status === 'ready' ? 'badge-taken' : 'badge-pending'"
                >
                  {{
                    req.status === 'ready'
                      ? '¡Listo para recoger!'
                      : 'Solicitado a ' + (req.pharmacy_name || 'farmacia')
                  }}
                </span>
              </ng-container>
              <ng-template #askRefillBtn>
                <ion-button
                  color="primary"
                  class="senior-action-btn"
                  (click)="requestRefill(med.id)"
                  [disabled]="requestingMedId === med.id"
                >
                  Pedir resurtido
                </ion-button>
              </ng-template>
            </div>
          </ion-card-content>
        </ion-card>
        <ion-text color="success" *ngIf="refillMessage">
          <p style="font-size: 1.05rem;"><strong>{{ refillMessage }}</strong></p>
        </ion-text>

        <h2 style="font-size: 1.35rem; font-weight: 800; margin: 22px 0 8px;">Próximas Citas</h2>
        <ion-card class="senior-card ion-margin-bottom" *ngFor="let appt of todayData?.appointments">
          <ion-card-content>
            <p style="font-size: 1.2rem; font-weight: 700; margin: 0;">{{ appt.title }}</p>
            <p style="font-size: 1.05rem; margin: 4px 0;">
              {{ appt.appointment_at | date: 'mediumDate' }} — {{ appt.doctor_name || 'Médico' }}
            </p>
            <p style="font-size: 0.95rem; color: #475569; margin: 0;" *ngIf="appt.location">
              Lugar: {{ appt.location }}
            </p>
          </ion-card-content>
        </ion-card>
      </div>
    </ion-content>
  `,
})
export class PatientTodayPage implements OnInit {
  private api = inject(ApiService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

  todayData: PatientTodayResponse | null = null;
  urgentRefills: RefillRecord[] = [];
  fromCache = false;
  requestingMedId = '';
  refillMessage = '';
  private patientId = '';

  constructor() {
    addIcons({ arrowBackOutline });
  }

  async ngOnInit(): Promise<void> {
    const user = await this.api.getCurrentUser();
    if (!user) {
      await this.router.navigateByUrl('/login');
      return;
    }
    this.patientId = user.id;

    // 1. Carga inmediata offline-first desde caché local
    const cached = await this.api.getCachedToday(this.patientId);
    if (cached) {
      this.applyTodayData(cached);
      this.fromCache = true;
    }

    // 2. Sincronización en vivo con el backend
    await this.loadFromServer();
  }

  private applyTodayData(data: PatientTodayResponse): void {
    this.todayData = data;
    this.urgentRefills = (data.refills || []).filter((r) => r.daysRemaining <= 5);
  }

  async loadFromServer(): Promise<void> {
    try {
      const fresh = await this.api.getPatientToday(this.patientId);
      this.applyTodayData(fresh);
      this.fromCache = false;
      await this.notifications.scheduleDailyReminders(fresh.schedule, (medId, schedAt, action) => {
        void this.api.confirmDose(this.patientId, medId, schedAt, action).then(() => this.loadFromServer());
      });
    } catch {
      // Mantiene datos locales en caché si Render está despertando o no hay red
      this.fromCache = true;
    }
  }

  async handleRefresh(event: CustomEvent): Promise<void> {
    await this.loadFromServer();
    (event.target as HTMLIonRefresherElement).complete();
  }

  async confirmDose(dose: DoseItem, action: 'taken' | 'snoozed'): Promise<void> {
    dose.status = action;
    try {
      await this.api.confirmDose(this.patientId, dose.medicationId, dose.scheduledAt, action);
      await this.loadFromServer();
    } catch {
      // Si está offline, conserva visualmente la confirmación en la sesión
    }
  }

  readAloud(dose: DoseItem): void {
    const text = `A las ${dose.scheduledTime}, tomar ${dose.dosageLabel} de ${dose.medicationName}. ${
      dose.friendlyIndication || ''
    }`;
    this.notifications.speak(text);
  }

  getActiveRequest(medicationId: string): RefillRequestRecord | undefined {
    return (this.todayData?.refillRequests || []).find(
      (r) => r.medication_id === medicationId && (r.status === 'pending' || r.status === 'ready')
    );
  }

  async requestRefill(medicationId: string): Promise<void> {
    this.requestingMedId = medicationId;
    this.refillMessage = '';
    try {
      await this.api.requestRefill(this.patientId, medicationId);
      this.refillMessage = 'Solicitud enviada a tu farmacia aliada.';
      await this.loadFromServer();
    } catch {
      this.refillMessage = 'No se pudo enviar la solicitud en este momento.';
    } finally {
      this.requestingMedId = '';
    }
  }

  async goBack(): Promise<void> {
    await this.logout();
  }

  async logout(): Promise<void> {
    await this.api.logout();
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}
