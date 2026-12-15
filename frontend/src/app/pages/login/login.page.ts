import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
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
  IonLabel,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { arrowBackOutline } from 'ionicons/icons';
import { ApiService } from '../../core/api.service';
import { AuthUser, UserRole } from '../../core/models';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    IonItem,
    IonInput,
    IonButton,
    IonButtons,
    IonIcon,
    IonText,
    IonSelect,
    IonSelectOption,
  ],
  template: `
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-button (click)="goHome()">
            <ion-icon slot="start" name="arrow-back-outline"></ion-icon>
            Inicio
          </ion-button>
        </ion-buttons>
        <ion-title>Cuídame — Acceso</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div style="max-width: 520px; margin: 16px auto;">
        <div class="ion-text-center ion-margin-bottom">
          <h1 class="senior-title">Bienvenido a Cuídame</h1>
          <p class="senior-subtitle">
            Recordatorios simples de medicamentos, citas y resurtidos.
          </p>
        </div>

        <ion-segment [(ngModel)]="mode" class="ion-margin-bottom">
          <ion-segment-button value="patient-code">
            <ion-label>Soy Paciente</ion-label>
          </ion-segment-button>
          <ion-segment-button value="credentials">
            <ion-label>Cuidador / Farmacia</ion-label>
          </ion-segment-button>
          <ion-segment-button value="register">
            <ion-label>Crear Cuenta</ion-label>
          </ion-segment-button>
        </ion-segment>

        <ion-card class="senior-card" *ngIf="mode === 'patient-code'">
          <ion-card-header>
            <ion-card-title>Entrar con código corto</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <p class="ion-margin-bottom">
              Pídele a tu familiar o farmacia tu código de 6 caracteres.
            </p>
            <ion-item fill="outline" class="ion-margin-bottom">
              <ion-input
                label="Código del paciente"
                labelPlacement="stacked"
                placeholder="Ej. CARMEN"
                [(ngModel)]="pairingCode"
              ></ion-input>
            </ion-item>
            <ion-button
              expand="block"
              class="senior-action-btn"
              (click)="loginWithCode()"
              [disabled]="loading"
            >
              Entrar sin contraseña
            </ion-button>
          </ion-card-content>
        </ion-card>

        <ion-card class="senior-card" *ngIf="mode === 'credentials'">
          <ion-card-header>
            <ion-card-title>Iniciar sesión</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <ion-item fill="outline" class="ion-margin-bottom">
              <ion-input
                label="Correo o teléfono"
                labelPlacement="stacked"
                placeholder="correo@ejemplo.com"
                [(ngModel)]="contact"
              ></ion-input>
            </ion-item>
            <ion-item fill="outline" class="ion-margin-bottom">
              <ion-input
                type="password"
                label="Contraseña"
                labelPlacement="stacked"
                [(ngModel)]="password"
              ></ion-input>
            </ion-item>
            <ion-button
              expand="block"
              class="senior-action-btn"
              (click)="loginWithCredentials()"
              [disabled]="loading"
            >
              Iniciar sesión
            </ion-button>
          </ion-card-content>
        </ion-card>

        <ion-card class="senior-card" *ngIf="mode === 'register'">
          <ion-card-header>
            <ion-card-title>Crear cuenta nueva</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <ion-item fill="outline" class="ion-margin-bottom">
              <ion-input
                label="Nombre completo"
                labelPlacement="stacked"
                [(ngModel)]="regName"
              ></ion-input>
            </ion-item>
            <ion-item fill="outline" class="ion-margin-bottom">
              <ion-select label="Tipo de usuario" labelPlacement="stacked" [(ngModel)]="regRole">
                <ion-select-option value="patient">Paciente (Adulto mayor)</ion-select-option>
                <ion-select-option value="caregiver">Familiar / Cuidador</ion-select-option>
                <ion-select-option value="pharmacy">Farmacia aliada</ion-select-option>
              </ion-select>
            </ion-item>
            <ion-item fill="outline" class="ion-margin-bottom" *ngIf="regRole === 'pharmacy'">
              <ion-input
                label="Nombre de la farmacia"
                labelPlacement="stacked"
                [(ngModel)]="regPharmacyName"
              ></ion-input>
            </ion-item>
            <ion-item fill="outline" class="ion-margin-bottom">
              <ion-input
                label="Correo electrónico"
                labelPlacement="stacked"
                [(ngModel)]="regEmail"
              ></ion-input>
            </ion-item>
            <ion-item fill="outline" class="ion-margin-bottom">
              <ion-input
                label="Teléfono (ej. 8095550100)"
                labelPlacement="stacked"
                [(ngModel)]="regPhone"
              ></ion-input>
            </ion-item>
            <ion-item fill="outline" class="ion-margin-bottom">
              <ion-input
                type="password"
                label="Contraseña"
                labelPlacement="stacked"
                [(ngModel)]="regPassword"
              ></ion-input>
            </ion-item>
            <ion-button
              expand="block"
              class="senior-action-btn"
              (click)="registerAccount()"
              [disabled]="loading"
            >
              Registrarme
            </ion-button>
          </ion-card-content>
        </ion-card>

        <ion-text color="danger" *ngIf="errorMessage">
          <p class="ion-text-center ion-padding-top"><strong>{{ errorMessage }}</strong></p>
        </ion-text>

        <ion-card class="senior-card ion-margin-top">
          <ion-card-header>
            <ion-card-title style="font-size: 1rem;">Accesos rápidos de demostración</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <div style="display: grid; gap: 8px;">
              <ion-button fill="outline" color="primary" (click)="demoPatient()">
                Probar como Paciente (Doña Carmen)
              </ion-button>
              <ion-button fill="outline" color="secondary" (click)="demoUser('laura@cuidame.do')">
                Probar como Cuidadora (Laura)
              </ion-button>
              <ion-button fill="outline" color="success" (click)="demoUser('farmacia@cuidame.do')">
                Probar Panel de Farmacia (Don Pedro)
              </ion-button>
            </div>
          </ion-card-content>
        </ion-card>
      </div>
    </ion-content>
  `,
})
export class LoginPage implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  mode: 'patient-code' | 'credentials' | 'register' = 'patient-code';
  pairingCode = '';
  contact = '';
  password = '';

  regName = '';
  regRole: UserRole = 'patient';
  regPharmacyName = '';
  regEmail = '';
  regPhone = '';
  regPassword = '';

  loading = false;
  errorMessage = '';

  constructor() {
    addIcons({ arrowBackOutline });
  }

  async ngOnInit(): Promise<void> {
    const requestedMode = this.route.snapshot.queryParamMap.get('mode');
    if (requestedMode === 'credentials' || requestedMode === 'register') {
      this.mode = requestedMode;
    }

    const existing = await this.api.getCurrentUser();
    if (existing) {
      await this.redirectByRole(existing);
    }
  }

  async goHome(): Promise<void> {
    await this.router.navigateByUrl('/');
  }

  private async redirectByRole(user: AuthUser): Promise<void> {
    const route =
      user.role === 'patient' ? '/paciente' : user.role === 'caregiver' ? '/cuidador' : '/farmacia';
    await this.router.navigateByUrl(route, { replaceUrl: true });
  }

  private formatAuthError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) {
        return 'No hay conexión con el backend (http://localhost:3000). Inicia el backend con "npm start" en otra terminal.';
      }
      const apiMsg = (err.error as { error?: string } | null)?.error;
      if (apiMsg) return apiMsg;
    }
    return fallback;
  }

  async loginWithCode(): Promise<void> {
    this.errorMessage = '';
    this.loading = true;
    try {
      const user = await this.api.pairLogin(this.pairingCode.trim());
      await this.redirectByRole(user);
    } catch (err) {
      this.errorMessage = this.formatAuthError(err, 'Código de paciente inválido.');
    } finally {
      this.loading = false;
    }
  }

  async loginWithCredentials(): Promise<void> {
    this.errorMessage = '';
    this.loading = true;
    try {
      const user = await this.api.login(this.contact.trim(), this.password);
      await this.redirectByRole(user);
    } catch (err) {
      this.errorMessage = this.formatAuthError(err, 'Correo/teléfono o contraseña incorrectos.');
    } finally {
      this.loading = false;
    }
  }

  async registerAccount(): Promise<void> {
    this.errorMessage = '';
    this.loading = true;
    try {
      const user = await this.api.register({
        fullName: this.regName,
        email: this.regEmail || undefined,
        phone: this.regPhone || undefined,
        password: this.regPassword,
        role: this.regRole,
        pharmacyName: this.regRole === 'pharmacy' ? this.regPharmacyName : undefined,
      });
      await this.redirectByRole(user);
    } catch (err) {
      this.errorMessage = this.formatAuthError(err, 'No se pudo completar el registro. Revisa los campos.');
    } finally {
      this.loading = false;
    }
  }

  async demoPatient(): Promise<void> {
    this.pairingCode = 'CARMEN';
    await this.loginWithCode();
  }

  async demoUser(email: string): Promise<void> {
    this.contact = email;
    this.password = '123456';
    await this.loginWithCredentials();
  }
}
