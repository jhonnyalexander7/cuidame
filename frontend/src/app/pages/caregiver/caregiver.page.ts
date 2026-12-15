import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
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
  IonInput,
  IonItem,
  IonSelect,
  IonSelectOption,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { arrowBackOutline } from 'ionicons/icons';
import { ApiService } from '../../core/api.service';
import {
  DoseItem,
  LinkedPatient,
  PatientTodayResponse,
  RefillRequestRecord,
} from '../../core/models';

@Component({
  selector: 'app-caregiver',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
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
    IonItem,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonText,
  ],
  template: `
    <ion-header>
      <ion-toolbar color="secondary">
        <ion-buttons slot="start">
          <ion-button (click)="goBack()">
            <ion-icon slot="start" name="arrow-back-outline"></ion-icon>
            Volver
          </ion-button>
        </ion-buttons>
        <ion-title>Cuídame — Panel del Cuidador</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="logout()">Salir</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div style="max-width: 780px; margin: 0 auto;">
        <!-- Vincular paciente -->
        <ion-card class="senior-card ion-margin-bottom">
          <ion-card-header>
            <ion-card-title>Vincular familiar por código</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <div style="display: grid; grid-template-columns: 1fr 1fr auto; gap: 8px; align-items: end;">
              <ion-item fill="outline">
                <ion-input
                  label="Código del paciente"
                  labelPlacement="stacked"
                  placeholder="Ej. CARMEN"
                  [(ngModel)]="linkCode"
                ></ion-input>
              </ion-item>
              <ion-item fill="outline">
                <ion-input
                  label="Parentesco"
                  labelPlacement="stacked"
                  placeholder="Ej. Hija"
                  [(ngModel)]="linkRelation"
                ></ion-input>
              </ion-item>
              <ion-button (click)="linkPatient()">Vincular</ion-button>
            </div>
          </ion-card-content>
        </ion-card>

        <!-- Selector de paciente -->
        <ion-card class="senior-card ion-margin-bottom" *ngIf="patients.length > 0">
          <ion-card-content>
            <ion-item fill="outline">
              <ion-select
                label="Paciente en seguimiento"
                labelPlacement="stacked"
                [(ngModel)]="selectedPatientId"
                (ionChange)="loadPatientDetail()"
              >
                <ion-select-option *ngFor="let p of patients" [value]="p.id">
                  {{ p.full_name }} ({{ p.relationship_label || 'Familiar' }})
                </ion-select-option>
              </ion-select>
            </ion-item>
          </ion-card-content>
        </ion-card>

        <ng-container *ngIf="detail">
          <!-- Alertas de tomas atrasadas -->
          <ion-card
            class="senior-card ion-margin-bottom"
            style="background: #fef2f2; border-color: #ef4444;"
            *ngIf="missedDoses.length > 0"
          >
            <ion-card-header>
              <ion-card-title style="color: #991b1b;">
                Alertas: {{ missedDoses.length }} toma(s) atrasada(s)
              </ion-card-title>
            </ion-card-header>
            <ion-card-content>
              <p *ngFor="let m of missedDoses" style="margin: 4px 0;">
                <strong>{{ m.medicationName }}</strong> ({{ m.scheduledTime }}) — sin confirmar hace
                {{ m.minutesLate }} min.
              </p>
            </ion-card-content>
          </ion-card>

          <!-- Estado del día -->
          <ion-card class="senior-card ion-margin-bottom">
            <ion-card-header>
              <ion-card-title>Resumen de hoy</ion-card-title>
            </ion-card-header>
            <ion-card-content>
              <div
                *ngFor="let dose of detail.schedule"
                style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e2e8f0;"
              >
                <div>
                  <strong>{{ dose.scheduledTime }}</strong> — {{ dose.medicationName }}
                  <div style="font-size: 0.9rem; color: #475569;">{{ dose.dosageLabel }}</div>
                </div>
                <span
                  class="badge-pill"
                  [ngClass]="{
                    'badge-taken': dose.status === 'taken',
                    'badge-missed': dose.status === 'missed',
                    'badge-pending': dose.status === 'pending' || dose.status === 'snoozed'
                  }"
                >
                  {{ dose.status }}
                </span>
              </div>
            </ion-card-content>
          </ion-card>

          <!-- Medicamentos activos y solicitud de resurtido -->
          <ion-card class="senior-card ion-margin-bottom">
            <ion-card-header>
              <ion-card-title>Medicamentos y resurtidos</ion-card-title>
            </ion-card-header>
            <ion-card-content>
              <div
                *ngFor="let med of detail.medications"
                style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; padding: 8px 0; border-bottom: 1px solid #e2e8f0;"
              >
                <div>
                  <strong>{{ med.name }}</strong> — {{ med.dosage_label }}
                  <div style="font-size: 0.9rem; color: #475569;" *ngIf="med.friendly_indication">
                    {{ med.friendly_indication }}
                  </div>
                </div>
                <ng-container *ngIf="getActiveRequest(med.id) as req; else cgRefillBtn">
                  <span
                    class="badge-pill"
                    [ngClass]="req.status === 'ready' ? 'badge-taken' : 'badge-pending'"
                  >
                    {{ req.status === 'ready' ? 'Listo para recoger' : 'Resurtido solicitado' }}
                  </span>
                </ng-container>
                <ng-template #cgRefillBtn>
                  <ion-button size="small" fill="outline" (click)="requestRefill(med.id)">
                    Pedir resurtido
                  </ion-button>
                </ng-template>
              </div>
            </ion-card-content>
          </ion-card>

          <!-- Agregar medicamento -->
          <ion-card class="senior-card ion-margin-bottom">
            <ion-card-header>
              <ion-card-title>Agregar medicamento</ion-card-title>
            </ion-card-header>
            <ion-card-content>
              <div style="display: grid; gap: 10px;">
                <ion-item fill="outline">
                  <ion-input label="Medicamento" labelPlacement="stacked" [(ngModel)]="medName"></ion-input>
                </ion-item>
                <ion-item fill="outline">
                  <ion-input
                    label="Dosis (ej. 1 tableta)"
                    labelPlacement="stacked"
                    [(ngModel)]="medDosage"
                  ></ion-input>
                </ion-item>
                <ion-item fill="outline">
                  <ion-input
                    label="Horarios (separados por coma, ej. 08:00, 20:00)"
                    labelPlacement="stacked"
                    [(ngModel)]="medTimes"
                  ></ion-input>
                </ion-item>
                <ion-item fill="outline">
                  <ion-input
                    label="Indicación simple (para qué sirve)"
                    labelPlacement="stacked"
                    [(ngModel)]="medIndication"
                  ></ion-input>
                </ion-item>
                <ion-button (click)="saveMedication()">Guardar medicamento</ion-button>
              </div>
            </ion-card-content>
          </ion-card>

          <!-- Agregar cita médica -->
          <ion-card class="senior-card ion-margin-bottom">
            <ion-card-header>
              <ion-card-title>Registrar cita médica</ion-card-title>
            </ion-card-header>
            <ion-card-content>
              <div style="display: grid; gap: 10px;">
                <ion-item fill="outline">
                  <ion-input label="Motivo / Especialidad" labelPlacement="stacked" [(ngModel)]="apptTitle"></ion-input>
                </ion-item>
                <ion-item fill="outline">
                  <ion-input label="Médico" labelPlacement="stacked" [(ngModel)]="apptDoctor"></ion-input>
                </ion-item>
                <ion-item fill="outline">
                  <ion-input label="Lugar" labelPlacement="stacked" [(ngModel)]="apptLocation"></ion-input>
                </ion-item>
                <ion-item fill="outline">
                  <ion-input
                    type="datetime-local"
                    label="Fecha y hora"
                    labelPlacement="stacked"
                    [(ngModel)]="apptDate"
                  ></ion-input>
                </ion-item>
                <ion-button color="secondary" (click)="saveAppointment()">Guardar cita</ion-button>
              </div>
            </ion-card-content>
          </ion-card>
        </ng-container>

        <ion-text color="primary" *ngIf="feedback">
          <p><strong>{{ feedback }}</strong></p>
        </ion-text>
      </div>
    </ion-content>
  `,
})
export class CaregiverPage implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);

  patients: LinkedPatient[] = [];
  selectedPatientId = '';
  detail: PatientTodayResponse | null = null;
  missedDoses: DoseItem[] = [];

  linkCode = '';
  linkRelation = '';
  medName = '';
  medDosage = '1 tableta';
  medTimes = '08:00';
  medIndication = '';

  apptTitle = '';
  apptDoctor = '';
  apptLocation = '';
  apptDate = '';
  feedback = '';

  constructor() {
    addIcons({ arrowBackOutline });
  }

  async ngOnInit(): Promise<void> {
    await this.loadPatients();
  }

  async loadPatients(): Promise<void> {
    this.patients = await this.api.getLinkedPatients();
    if (this.patients.length > 0 && !this.selectedPatientId) {
      this.selectedPatientId = this.patients[0].id;
      await this.loadPatientDetail();
    }
  }

  async loadPatientDetail(): Promise<void> {
    if (!this.selectedPatientId) return;
    this.detail = await this.api.getPatientToday(this.selectedPatientId);
    this.missedDoses = this.detail.schedule.filter((s) => s.status === 'missed');
  }

  async linkPatient(): Promise<void> {
    if (!this.linkCode.trim()) return;
    await this.api.linkPatientByCode(this.linkCode.trim(), this.linkRelation.trim() || 'Familiar');
    this.linkCode = '';
    this.feedback = 'Paciente vinculado correctamente.';
    await this.loadPatients();
  }

  async saveMedication(): Promise<void> {
    if (!this.selectedPatientId || !this.medName.trim()) return;
    const scheduleTimes = this.medTimes
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    await this.api.addMedication(this.selectedPatientId, {
      name: this.medName.trim(),
      dosageLabel: this.medDosage.trim(),
      unitsPerDose: 1,
      scheduleTimes,
      friendlyIndication: this.medIndication.trim(),
    });
    this.medName = '';
    this.medIndication = '';
    this.feedback = 'Medicamento agregado al tratamiento.';
    await this.loadPatientDetail();
  }

  async saveAppointment(): Promise<void> {
    if (!this.selectedPatientId || !this.apptTitle.trim() || !this.apptDate) return;
    await this.api.addAppointment(this.selectedPatientId, {
      title: this.apptTitle.trim(),
      doctorName: this.apptDoctor.trim(),
      location: this.apptLocation.trim(),
      appointmentAt: new Date(this.apptDate).toISOString(),
    });
    this.apptTitle = '';
    this.apptDoctor = '';
    this.apptLocation = '';
    this.feedback = 'Cita médica registrada.';
    await this.loadPatientDetail();
  }

  getActiveRequest(medicationId: string): RefillRequestRecord | undefined {
    return (this.detail?.refillRequests || []).find(
      (r) => r.medication_id === medicationId && (r.status === 'pending' || r.status === 'ready')
    );
  }

  async requestRefill(medicationId: string): Promise<void> {
    if (!this.selectedPatientId) return;
    await this.api.requestRefill(this.selectedPatientId, medicationId);
    this.feedback = 'Solicitud de resurtido enviada a la farmacia.';
    await this.loadPatientDetail();
  }

  async goBack(): Promise<void> {
    await this.logout();
  }

  async logout(): Promise<void> {
    await this.api.logout();
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}
