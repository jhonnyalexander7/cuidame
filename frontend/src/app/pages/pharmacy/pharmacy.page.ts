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
  CatalogItem,
  LinkedPatient,
  PatientMedication,
  RefillRecord,
  RefillRequestRecord,
} from '../../core/models';

@Component({
  selector: 'app-pharmacy',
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
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-button (click)="goBack()">
            <ion-icon slot="start" name="arrow-back-outline"></ion-icon>
            Volver
          </ion-button>
        </ion-buttons>
        <ion-title>Cuídame — Panel Web de Farmacia</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="logout()">Salir</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div style="max-width: 960px; margin: 0 auto; display: grid; gap: 16px;">
        <!-- Solicitudes recibidas desde pacientes/cuidadores (estilo MyChart) -->
        <ion-card class="senior-card" style="border-color: #0f766e;">
          <ion-card-header>
            <ion-card-title>Solicitudes de resurtido recibidas</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <p *ngIf="refillRequests.length === 0">No hay solicitudes pendientes de pacientes.</p>

            <div
              *ngFor="let req of refillRequests"
              style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid #e2e8f0;"
            >
              <div>
                <div style="font-size: 1.1rem; font-weight: 700;">
                  {{ req.patient_name }} — {{ req.medication_name }}
                </div>
                <div style="color: #475569; font-size: 0.95rem;">
                  Solicitado el {{ req.created_at | date: 'short' }}
                </div>
              </div>
              <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
                <span
                  class="badge-pill"
                  [ngClass]="{
                    'badge-taken': req.status === 'ready' || req.status === 'completed',
                    'badge-pending': req.status === 'pending',
                    'badge-missed': req.status === 'cancelled'
                  }"
                >
                  {{
                    req.status === 'ready'
                      ? 'Listo para recoger'
                      : req.status === 'completed'
                      ? 'Entregado'
                      : req.status === 'cancelled'
                      ? 'Cancelado'
                      : 'Pendiente'
                  }}
                </span>
                <ion-button
                  *ngIf="req.status === 'pending'"
                  size="small"
                  color="primary"
                  (click)="markRequestStatus(req.id, 'ready')"
                >
                  Marcar Listo
                </ion-button>
                <ion-button
                  *ngIf="req.status === 'ready'"
                  size="small"
                  color="secondary"
                  (click)="markRequestStatus(req.id, 'completed')"
                >
                  Marcar Entregado
                </ion-button>
                <ion-button
                  *ngIf="req.whatsappReadyUrl && req.status !== 'completed'"
                  size="small"
                  color="success"
                  [href]="req.whatsappReadyUrl"
                  target="_blank"
                >
                  Avisar por WhatsApp
                </ion-button>
              </div>
            </div>
          </ion-card-content>
        </ion-card>

        <!-- Próximos resurtidos + WhatsApp -->
        <ion-card class="senior-card">
          <ion-card-header>
            <ion-card-title>Próximos resurtidos (próximos 14 días)</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <p *ngIf="upcomingRefills.length === 0">No hay resurtidos próximos registrados.</p>

            <div
              *ngFor="let item of upcomingRefills"
              style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid #e2e8f0;"
            >
              <div>
                <div style="font-size: 1.1rem; font-weight: 700;">
                  {{ item.patient_name }} — {{ item.medication_name }}
                </div>
                <div style="color: #475569;">
                  Resurtido estimado: <strong>{{ item.estimated_refill_date }}</strong>
                  ({{ item.daysRemaining <= 0 ? 'Vence hoy' : 'en ' + item.daysRemaining + ' días' }})
                </div>
              </div>
              <div style="display: flex; gap: 8px; align-items: center;">
                <span
                  class="badge-pill"
                  [ngClass]="item.daysRemaining <= 5 ? 'badge-missed' : 'badge-pending'"
                >
                  {{ item.daysRemaining }} d
                </span>
                <ion-button
                  *ngIf="item.whatsappUrl"
                  color="success"
                  size="small"
                  [href]="item.whatsappUrl"
                  target="_blank"
                >
                  Recordar por WhatsApp
                </ion-button>
              </div>
            </div>
          </ion-card-content>
        </ion-card>

        <!-- Registro rápido de surtido (< 30 segundos) -->
        <ion-card class="senior-card">
          <ion-card-header>
            <ion-card-title>Registrar surtido rápido</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <div style="display: grid; gap: 10px;">
              <ion-item fill="outline">
                <ion-select
                  label="Paciente"
                  labelPlacement="stacked"
                  [(ngModel)]="selectedPatientId"
                  (ionChange)="onSelectPatient()"
                >
                  <ion-select-option *ngFor="let p of patients" [value]="p.id">
                    {{ p.full_name }} ({{ p.phone || p.email }})
                  </ion-select-option>
                </ion-select>
              </ion-item>

              <ion-item fill="outline" *ngIf="patientMeds.length > 0">
                <ion-select
                  label="Medicamento del tratamiento"
                  labelPlacement="stacked"
                  [(ngModel)]="selectedMedId"
                >
                  <ion-select-option *ngFor="let m of patientMeds" [value]="m.id">
                    {{ m.name }} — {{ m.doses_per_day }} toma(s)/día
                  </ion-select-option>
                </ion-select>
              </ion-item>

              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                <ion-item fill="outline">
                  <ion-input
                    type="number"
                    label="Cantidad entregada (unidades)"
                    labelPlacement="stacked"
                    [(ngModel)]="quantityDispensed"
                  ></ion-input>
                </ion-item>
                <ion-item fill="outline">
                  <ion-input
                    type="date"
                    label="Fecha del surtido"
                    labelPlacement="stacked"
                    [(ngModel)]="dispensedAt"
                  ></ion-input>
                </ion-item>
              </div>

              <div
                *ngIf="previewDays !== null"
                style="padding: 10px 14px; background: #ecfeff; border-radius: 8px; color: #155e75;"
              >
                Cobertura estimada: <strong>{{ previewDays }} días</strong> (la app avisará 5 y 2 días antes).
              </div>

              <ion-button expand="block" class="senior-action-btn" (click)="submitRefill()">
                Guardar surtido y programar aviso
              </ion-button>
            </div>
          </ion-card-content>
        </ion-card>

        <!-- Asignar nuevo medicamento desde catálogo frecuente + Vincular cliente -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 16px;">
          <ion-card class="senior-card">
            <ion-card-header>
              <ion-card-title>Asignar medicamento del catálogo</ion-card-title>
            </ion-card-header>
            <ion-card-content>
              <div style="display: grid; gap: 8px;">
                <ion-item fill="outline">
                  <ion-select
                    label="Plantilla rápida"
                    labelPlacement="stacked"
                    (ionChange)="applyCatalogItem($event)"
                  >
                    <ion-select-option *ngFor="let c of catalog" [value]="c">
                      {{ c.name }} ({{ c.friendly_indication }})
                    </ion-select-option>
                  </ion-select>
                </ion-item>
                <ion-item fill="outline">
                  <ion-input label="Nombre" labelPlacement="stacked" [(ngModel)]="newMedName"></ion-input>
                </ion-item>
                <ion-item fill="outline">
                  <ion-input
                    label="Horarios (ej. 08:00, 20:00)"
                    labelPlacement="stacked"
                    [(ngModel)]="newMedTimes"
                  ></ion-input>
                </ion-item>
                <ion-item fill="outline">
                  <ion-input
                    label="Indicación simple"
                    labelPlacement="stacked"
                    [(ngModel)]="newMedIndication"
                  ></ion-input>
                </ion-item>
                <ion-button color="secondary" (click)="assignMedication()">Asignar al paciente</ion-button>
              </div>
            </ion-card-content>
          </ion-card>

          <ion-card class="senior-card">
            <ion-card-header>
              <ion-card-title>Vincular nuevo cliente</ion-card-title>
            </ion-card-header>
            <ion-card-content>
              <div style="display: grid; gap: 10px;">
                <ion-item fill="outline">
                  <ion-input
                    label="Código de 6 caracteres del paciente"
                    labelPlacement="stacked"
                    placeholder="Ej. CARMEN"
                    [(ngModel)]="linkCode"
                  ></ion-input>
                </ion-item>
                <ion-button (click)="linkPatient()">Vincular paciente</ion-button>
              </div>
            </ion-card-content>
          </ion-card>
        </div>

        <ion-text color="success" *ngIf="feedback">
          <p class="ion-text-center"><strong>{{ feedback }}</strong></p>
        </ion-text>
      </div>
    </ion-content>
  `,
})
export class PharmacyPage implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);

  patients: LinkedPatient[] = [];
  patientMeds: PatientMedication[] = [];
  upcomingRefills: RefillRecord[] = [];
  refillRequests: RefillRequestRecord[] = [];
  catalog: CatalogItem[] = [];

  selectedPatientId = '';
  selectedMedId = '';
  quantityDispensed = 30;
  dispensedAt = new Date().toISOString().slice(0, 10);

  newMedName = '';
  newMedDosage = '1 tableta';
  newMedTimes = '08:00';
  newMedIndication = '';
  linkCode = '';
  feedback = '';

  constructor() {
    addIcons({ arrowBackOutline });
  }

  get previewDays(): number | null {
    const med = this.patientMeds.find((m) => m.id === this.selectedMedId);
    if (!med || !this.quantityDispensed) return null;
    const perDay = Number(med.units_per_dose || 1) * Number(med.doses_per_day || 1);
    return Math.max(1, Math.floor(Number(this.quantityDispensed) / perDay));
  }

  async ngOnInit(): Promise<void> {
    await this.refreshAll();
  }

  async refreshAll(): Promise<void> {
    const [patients, refills, requests, catalog] = await Promise.all([
      this.api.getLinkedPatients(),
      this.api.getUpcomingRefills(14),
      this.api.getPharmacyRefillRequests(),
      this.api.getPharmacyCatalog(),
    ]);
    this.patients = patients;
    this.upcomingRefills = refills;
    this.refillRequests = requests;
    this.catalog = catalog;
    if (patients.length > 0 && !this.selectedPatientId) {
      this.selectedPatientId = patients[0].id;
      await this.onSelectPatient();
    }
  }

  async markRequestStatus(requestId: string, status: 'ready' | 'completed'): Promise<void> {
    await this.api.updateRefillRequestStatus(requestId, status);
    this.feedback =
      status === 'ready'
        ? 'Solicitud marcada como lista para recoger.'
        : 'Solicitud marcada como entregada.';
    await this.refreshAll();
  }

  async onSelectPatient(): Promise<void> {
    if (!this.selectedPatientId) return;
    const today = await this.api.getPatientToday(this.selectedPatientId);
    this.patientMeds = today.medications;
    this.selectedMedId = this.patientMeds[0]?.id || '';
  }

  async submitRefill(): Promise<void> {
    if (!this.selectedPatientId || !this.selectedMedId || !this.quantityDispensed) return;
    const refill = await this.api.registerRefill({
      patientId: this.selectedPatientId,
      medicationId: this.selectedMedId,
      quantityDispensed: Number(this.quantityDispensed),
      dispensedAt: this.dispensedAt,
    });
    this.feedback = `Surtido registrado. Próximo resurtido estimado: ${refill.estimated_refill_date}.`;
    await this.refreshAll();
  }

  applyCatalogItem(event: CustomEvent): void {
    const item = event.detail.value as CatalogItem | undefined;
    if (!item) return;
    this.newMedName = item.name;
    this.newMedDosage = item.default_dosage;
    this.newMedIndication = item.friendly_indication;
  }

  async assignMedication(): Promise<void> {
    if (!this.selectedPatientId || !this.newMedName.trim()) return;
    await this.api.addMedication(this.selectedPatientId, {
      name: this.newMedName.trim(),
      dosageLabel: this.newMedDosage.trim(),
      unitsPerDose: 1,
      scheduleTimes: this.newMedTimes
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      friendlyIndication: this.newMedIndication.trim(),
    });
    this.newMedName = '';
    this.newMedIndication = '';
    this.feedback = 'Medicamento asignado al paciente.';
    await this.onSelectPatient();
  }

  async linkPatient(): Promise<void> {
    if (!this.linkCode.trim()) return;
    await this.api.linkPatientByCode(this.linkCode.trim());
    this.linkCode = '';
    this.feedback = 'Paciente vinculado con la farmacia.';
    await this.refreshAll();
  }

  async goBack(): Promise<void> {
    await this.logout();
  }

  async logout(): Promise<void> {
    await this.api.logout();
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}
