import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonContent } from '@ionic/angular/standalone';
import { ApiService } from '../../core/api.service';
import { AuthUser } from '../../core/models';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, IonContent, IonButton],
  styles: [
    `
      .web-shell {
        min-height: 100%;
        background: #f8fafc;
        color: #0f172a;
      }
      .navbar {
        position: sticky;
        top: 0;
        z-index: 20;
        background: rgba(255, 255, 255, 0.94);
        backdrop-filter: blur(8px);
        border-bottom: 1px solid #e2e8f0;
      }
      .nav-inner {
        max-width: 1120px;
        margin: 0 auto;
        padding: 12px 20px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .brand {
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 1.35rem;
        font-weight: 800;
        color: #0f766e;
      }
      .brand-mark {
        width: 34px;
        height: 34px;
        border-radius: 10px;
        background: linear-gradient(135deg, #0f766e, #14b8a6);
        color: #ffffff;
        display: grid;
        place-items: center;
        font-size: 1.1rem;
        font-weight: 900;
      }
      .nav-links {
        display: flex;
        flex-wrap: wrap;
        gap: 18px;
        align-items: center;
      }
      .nav-links a {
        color: #334155;
        text-decoration: none;
        font-weight: 600;
        font-size: 0.95rem;
        cursor: pointer;
      }
      .nav-links a:hover {
        color: #0f766e;
      }
      .container {
        max-width: 1120px;
        margin: 0 auto;
        padding: 0 20px;
      }
      .hero {
        padding: 52px 0 44px;
        background: radial-gradient(circle at top right, #ccfbf1 0%, #f8fafc 52%);
      }
      .hero-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
        gap: 32px;
        align-items: center;
      }
      .pill {
        display: inline-block;
        padding: 6px 14px;
        border-radius: 999px;
        background: #ccfbf1;
        color: #115e59;
        font-weight: 700;
        font-size: 0.85rem;
        margin-bottom: 14px;
      }
      .hero-title {
        font-size: clamp(2rem, 3.6vw, 2.9rem);
        line-height: 1.15;
        font-weight: 900;
        margin: 0 0 16px;
        color: #0f172a;
      }
      .hero-desc {
        font-size: 1.12rem;
        line-height: 1.6;
        color: #334155;
        margin: 0 0 24px;
      }
      .hero-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        margin-bottom: 14px;
      }
      .mockup-card {
        background: #ffffff;
        border-radius: 20px;
        border: 1px solid #cbd5e1;
        box-shadow: 0 20px 45px rgba(15, 23, 42, 0.1);
        padding: 22px;
      }
      .mockup-item {
        padding: 14px;
        border-radius: 14px;
        border: 1px solid #e2e8f0;
        margin-top: 12px;
        background: #f8fafc;
      }
      .section {
        padding: 52px 0;
      }
      .section-alt {
        background: #ffffff;
        border-top: 1px solid #e2e8f0;
        border-bottom: 1px solid #e2e8f0;
      }
      .section-title {
        font-size: 1.85rem;
        font-weight: 800;
        margin: 0 0 10px;
        text-align: center;
      }
      .section-sub {
        text-align: center;
        color: #475569;
        max-width: 680px;
        margin: 0 auto 32px;
        font-size: 1.05rem;
      }
      .cards-3 {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
        gap: 20px;
      }
      .feature-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 16px;
        padding: 22px;
        box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
      }
      .feature-card h3 {
        margin: 0 0 10px;
        font-size: 1.2rem;
        font-weight: 800;
        color: #0f766e;
      }
      .feature-card p,
      .feature-card li {
        color: #334155;
        line-height: 1.55;
      }
      .cta-banner {
        background: linear-gradient(135deg, #0f766e, #115e59);
        color: #ffffff;
        border-radius: 20px;
        padding: 36px 28px;
        text-align: center;
      }
      .footer {
        padding: 28px 20px;
        text-align: center;
        color: #475569;
        font-size: 0.92rem;
      }
    `,
  ],
  template: `
    <ion-content>
      <div class="web-shell">
        <!-- Barra de navegación -->
        <header class="navbar">
          <div class="nav-inner">
            <div class="brand">
              <div class="brand-mark">+</div>
              <span>Cuídame</span>
            </div>

            <nav class="nav-links">
              <a (click)="scrollTo('problema')">El Problema</a>
              <a (click)="scrollTo('roles')">Cómo Funciona</a>
              <a (click)="scrollTo('seguridad')">Privacidad</a>
            </nav>

            <div style="display: flex; flex-wrap: wrap; gap: 8px;">
              <ion-button fill="outline" color="primary" size="small" (click)="goToPharmacy()">
                Portal Farmacia
              </ion-button>
              <ion-button color="primary" size="small" (click)="goToApp()">
                Entrar a la App
              </ion-button>
            </div>
          </div>
        </header>

        <!-- Hero principal -->
        <section class="hero">
          <div class="container hero-grid">
            <div>
              <span class="pill">Salud Digital • República Dominicana • ISW-411</span>
              <h1 class="hero-title">
                Que ningún adulto mayor olvide una toma ni se quede sin su medicamento.
              </h1>
              <p class="hero-desc">
                <strong>Cuídame</strong> conecta al paciente, a su familiar cuidador y a su farmacia de barrio en una plataforma simple: recordatorios con letra grande, lectura en voz alta, resurtido en un toque y alertas por WhatsApp.
              </p>

              <div class="hero-actions">
                <ion-button color="primary" class="senior-action-btn" (click)="goToApp()">
                  Abrir App (Paciente / Cuidador)
                </ion-button>
                <ion-button
                  fill="outline"
                  color="secondary"
                  class="senior-action-btn"
                  (click)="goToPharmacy()"
                >
                  Panel Web de Farmacia
                </ion-button>
              </div>

              <div
                *ngIf="activeUser"
                style="margin-top: 12px; padding: 10px 14px; background: #ecfeff; border-radius: 12px; display: inline-flex; flex-wrap: wrap; align-items: center; gap: 10px;"
              >
                <span>Sesión activa: <strong>{{ activeUser.fullName }}</strong></span>
                <ion-button size="small" color="primary" (click)="resumeSession()">
                  Continuar a mi panel
                </ion-button>
              </div>

              <p style="font-size: 0.92rem; color: #475569; margin-top: 10px;">
                Demo rápida: usa el código de paciente <strong>CARMEN</strong> o entra con un clic desde el acceso rápido.
              </p>
            </div>

            <!-- Tarjeta de vista previa -->
            <div class="mockup-card">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <strong style="font-size: 1.05rem; color: #0f766e;">Vista de Hoy — Doña Carmen</strong>
                <span class="badge-pill badge-taken">Offline-First</span>
              </div>

              <div class="mockup-item">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                  <strong>08:00 AM — Losartán 50 mg</strong>
                  <span class="badge-pill badge-taken">Tomada</span>
                </div>
                <p style="margin: 6px 0 0; color: #475569; font-size: 0.95rem;">
                  1 tableta • Para la presión — tomar en la mañana
                </p>
              </div>

              <div class="mockup-item" style="background: #fffbeb; border-color: #fde68a;">
                <strong style="color: #92400e;">Aviso automático de resurtido</strong>
                <p style="margin: 6px 0 0; color: #78350f; font-size: 0.95rem;">
                  Quedan 3 días de cobertura. Farmacia Don Pedro puede recordarte por WhatsApp o preparar tu pedido.
                </p>
              </div>

              <div class="mockup-item">
                <strong>20:00 PM — Metformina 850 mg</strong>
                <p style="margin: 6px 0 0; color: #475569; font-size: 0.95rem;">
                  Recordatorio local programado con botón "Ya la tomé" y lectura en voz alta.
                </p>
              </div>
            </div>
          </div>
        </section>

        <!-- Problema -->
        <section id="problema" class="section section-alt">
          <div class="container">
            <h2 class="section-title">El problema que resolvemos</h2>
            <p class="section-sub">
              En tratamientos continuos (hipertensión, diabetes, colesterol), interrumpir dosis o quedarse sin pastillas genera complicaciones evitables.
            </p>
            <div class="cards-3">
              <div class="feature-card">
                <h3>1. Olvidos y confusión de horarios</h3>
                <p>
                  Muchos adultos mayores toman varios medicamentos al día y olvidan si ya tomaron la dosis de la mañana o la noche.
                </p>
              </div>
              <div class="feature-card">
                <h3>2. Quedarse sin medicamento</h3>
                <p>
                  Sin un cálculo de cobertura, la familia se da cuenta cuando el frasco ya está vacío y la farmacia está cerrada.
                </p>
              </div>
              <div class="feature-card">
                <h3>3. Desconexión con familia y farmacia</h3>
                <p>
                  Los hijos no saben a tiempo si su familiar cumplió la toma, y la farmacia de barrio no tiene una forma ágil de anticipar surtidos.
                </p>
              </div>
            </div>
          </div>
        </section>

        <!-- Roles -->
        <section id="roles" class="section">
          <div class="container">
            <h2 class="section-title">Una plataforma, tres experiencias claras</h2>
            <p class="section-sub">
              Inspirado en portales como MyChart, pero adaptado a la realidad cotidiana de los hogares y farmacias de República Dominicana.
            </p>
            <div class="cards-3">
              <div class="feature-card">
                <h3>Para el Adulto Mayor</h3>
                <ul>
                  <li>Acceso sin contraseña mediante código corto (ej. <strong>CARMEN</strong>).</li>
                  <li>Letra grande, botones claros y lectura en voz alta.</li>
                  <li>Confirmación de tomas incluso sin internet y botón <strong>Pedir resurtido</strong>.</li>
                </ul>
              </div>
              <div class="feature-card">
                <h3>Para el Cuidador / Familiar</h3>
                <ul>
                  <li>Vinculación autorizada con el código del paciente.</li>
                  <li>Alertas cuando una toma lleva más de 45 min sin confirmarse.</li>
                  <li>Registro de tratamientos, próximas citas médicas y seguimiento de resurtidos.</li>
                </ul>
              </div>
              <div class="feature-card">
                <h3>Para la Farmacia Aliada</h3>
                <ul>
                  <li>Panel web para registrar surtidos en menos de 30 segundos.</li>
                  <li>Cálculo automático de días de cobertura y fecha de próximo resurtido.</li>
                  <li>Bandeja de solicitudes recibidas y aviso directo por <strong>WhatsApp</strong>.</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <!-- Seguridad y Arquitectura -->
        <section id="seguridad" class="section section-alt">
          <div class="container">
            <div class="cta-banner">
              <h2 style="font-size: 1.75rem; font-weight: 800; margin: 0 0 12px;">
                Privacidad por rol, consentimiento explícito y bajo costo
              </h2>
              <p style="max-width: 720px; margin: 0 auto 22px; line-height: 1.6; color: #e2e8f0;">
                Cuídame no emite diagnósticos médicos ni cambia dosis: muestra únicamente las indicaciones registradas por el cuidador o la farmacia aliada, protegiendo el acceso con JWT y control de vínculos en PostgreSQL/Supabase.
              </p>
              <div style="display: flex; flex-wrap: wrap; justify-content: center; gap: 12px;">
                <ion-button color="light" (click)="goToApp()">Probar App Ahora</ion-button>
                <ion-button fill="outline" color="light" (click)="goToPharmacy()">
                  Abrir Panel de Farmacia
                </ion-button>
              </div>
            </div>
          </div>
        </section>

        <footer class="footer">
          <strong>Cuídame</strong> (antes MediRecuerda) — Proyecto ISW-411 • Ingeniería en Software, UAPA • Equipo X (Jhonny)
        </footer>
      </div>
    </ion-content>
  `,
})
export class LandingPage implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);

  activeUser: AuthUser | null = null;

  async ngOnInit(): Promise<void> {
    this.activeUser = await this.api.getCurrentUser();
  }

  scrollTo(sectionId: string): void {
    const el = document.getElementById(sectionId);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async goToApp(): Promise<void> {
    await this.router.navigateByUrl('/login');
  }

  async goToPharmacy(): Promise<void> {
    await this.router.navigate(['/login'], { queryParams: { mode: 'credentials' } });
  }

  async resumeSession(): Promise<void> {
    if (!this.activeUser) return;
    const target =
      this.activeUser.role === 'patient'
        ? '/paciente'
        : this.activeUser.role === 'caregiver'
        ? '/cuidador'
        : '/farmacia';
    await this.router.navigateByUrl(target);
  }
}
