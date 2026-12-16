import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { firstValueFrom } from 'rxjs';
import {
  AuthUser,
  CatalogItem,
  LinkedPatient,
  PatientTodayResponse,
  RefillRecord,
  RefillRequestRecord,
  RefillRequestStatus,
  UserRole,
} from './models';

// Cambia esta URL por la de tu backend desplegado (Render), sin barra final
const PRODUCTION_API_URL = 'https://cuidame-ub2t.onrender.com/api';
const LOCAL_API_URL = 'http://localhost:3000/api';

const TOKEN_KEY = 'cuidame_token';
const USER_KEY = 'cuidame_user';
const TODAY_CACHE_PREFIX = 'cuidame_today_';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  // En el APK (plataforma nativa) usa el backend desplegado; en el navegador usa el local
  readonly apiUrl = Capacitor.isNativePlatform() ? PRODUCTION_API_URL : LOCAL_API_URL;

  private cachedToken: string | null = null;
  private cachedUser: AuthUser | null = null;

  async getToken(): Promise<string | null> {
    if (this.cachedToken) return this.cachedToken;
    const { value } = await Preferences.get({ key: TOKEN_KEY });
    this.cachedToken = value;
    return value;
  }

  async getCurrentUser(): Promise<AuthUser | null> {
    if (this.cachedUser) return this.cachedUser;
    const { value } = await Preferences.get({ key: USER_KEY });
    if (!value) return null;
    try {
      this.cachedUser = JSON.parse(value) as AuthUser;
      return this.cachedUser;
    } catch {
      return null;
    }
  }

  async saveSession(token: string, user: AuthUser): Promise<void> {
    this.cachedToken = token;
    this.cachedUser = user;
    await Promise.all([
      Preferences.set({ key: TOKEN_KEY, value: token }),
      Preferences.set({ key: USER_KEY, value: JSON.stringify(user) }),
    ]);
  }

  async logout(): Promise<void> {
    this.cachedToken = null;
    this.cachedUser = null;
    await Promise.all([
      Preferences.remove({ key: TOKEN_KEY }),
      Preferences.remove({ key: USER_KEY }),
    ]);
  }

  private async authHeaders(): Promise<HttpHeaders> {
    const token = await this.getToken();
    return new HttpHeaders({
      Authorization: token ? `Bearer ${token}` : '',
    });
  }

  async login(contact: string, password: string): Promise<AuthUser> {
    const res = await firstValueFrom(
      this.http.post<{ token: string; user: AuthUser }>(`${this.apiUrl}/auth/login`, {
        contact,
        password,
      })
    );
    await this.saveSession(res.token, res.user);
    return res.user;
  }

  async pairLogin(pairingCode: string): Promise<AuthUser> {
    const res = await firstValueFrom(
      this.http.post<{ token: string; user: AuthUser }>(`${this.apiUrl}/auth/pair-login`, {
        pairingCode,
      })
    );
    await this.saveSession(res.token, res.user);
    return res.user;
  }

  async register(payload: {
    fullName: string;
    email?: string;
    phone?: string;
    password: string;
    role: UserRole;
    pharmacyName?: string;
  }): Promise<AuthUser> {
    const res = await firstValueFrom(
      this.http.post<{ token: string; user: AuthUser }>(`${this.apiUrl}/auth/register`, payload)
    );
    await this.saveSession(res.token, res.user);
    return res.user;
  }

  async getCachedToday(patientId: string): Promise<PatientTodayResponse | null> {
    const { value } = await Preferences.get({ key: `${TODAY_CACHE_PREFIX}${patientId}` });
    if (!value) return null;
    try {
      return JSON.parse(value) as PatientTodayResponse;
    } catch {
      return null;
    }
  }

  async getPatientToday(patientId: string): Promise<PatientTodayResponse> {
    const headers = await this.authHeaders();
    const res = await firstValueFrom(
      this.http.get<PatientTodayResponse>(`${this.apiUrl}/patients/${patientId}/today`, {
        headers,
      })
    );
    await Preferences.set({
      key: `${TODAY_CACHE_PREFIX}${patientId}`,
      value: JSON.stringify(res),
    });
    return res;
  }

  async confirmDose(
    patientId: string,
    medicationId: string,
    scheduledAt: string,
    action: 'taken' | 'snoozed'
  ): Promise<void> {
    const headers = await this.authHeaders();
    await firstValueFrom(
      this.http.post(
        `${this.apiUrl}/patients/${patientId}/doses/confirm`,
        { medicationId, scheduledAt, action },
        { headers }
      )
    );
  }

  async addMedication(
    patientId: string,
    payload: {
      name: string;
      dosageLabel: string;
      unitsPerDose: number;
      scheduleTimes: string[];
      friendlyIndication?: string;
    }
  ): Promise<void> {
    const headers = await this.authHeaders();
    await firstValueFrom(
      this.http.post(`${this.apiUrl}/patients/${patientId}/medications`, payload, { headers })
    );
  }

  async addAppointment(
    patientId: string,
    payload: {
      title: string;
      doctorName?: string;
      location?: string;
      appointmentAt: string;
      notes?: string;
    }
  ): Promise<void> {
    const headers = await this.authHeaders();
    await firstValueFrom(
      this.http.post(`${this.apiUrl}/patients/${patientId}/appointments`, payload, { headers })
    );
  }

  async linkPatientByCode(pairingCode: string, relationshipLabel?: string): Promise<void> {
    const headers = await this.authHeaders();
    await firstValueFrom(
      this.http.post(
        `${this.apiUrl}/links`,
        { pairingCode, relationshipLabel },
        { headers }
      )
    );
  }

  async getLinkedPatients(): Promise<LinkedPatient[]> {
    const headers = await this.authHeaders();
    const res = await firstValueFrom(
      this.http.get<{ patients: LinkedPatient[] }>(`${this.apiUrl}/links/patients`, { headers })
    );
    return res.patients;
  }

  async getPharmacyCatalog(): Promise<CatalogItem[]> {
    const headers = await this.authHeaders();
    const res = await firstValueFrom(
      this.http.get<{ catalog: CatalogItem[] }>(`${this.apiUrl}/pharmacy/catalog`, { headers })
    );
    return res.catalog;
  }

  async registerRefill(payload: {
    patientId: string;
    medicationId: string;
    quantityDispensed: number;
    dispensedAt?: string;
    notes?: string;
  }): Promise<RefillRecord> {
    const headers = await this.authHeaders();
    const res = await firstValueFrom(
      this.http.post<{ refill: RefillRecord }>(`${this.apiUrl}/pharmacy/refills`, payload, {
        headers,
      })
    );
    return res.refill;
  }

  async getUpcomingRefills(days = 14): Promise<RefillRecord[]> {
    const headers = await this.authHeaders();
    const res = await firstValueFrom(
      this.http.get<{ refills: RefillRecord[] }>(
        `${this.apiUrl}/pharmacy/refills/upcoming?days=${days}`,
        { headers }
      )
    );
    return res.refills;
  }

  async requestRefill(
    patientId: string,
    medicationId: string,
    notes?: string
  ): Promise<RefillRequestRecord> {
    const headers = await this.authHeaders();
    const res = await firstValueFrom(
      this.http.post<{ refillRequest: RefillRequestRecord }>(
        `${this.apiUrl}/patients/${patientId}/refill-requests`,
        { medicationId, notes },
        { headers }
      )
    );
    return res.refillRequest;
  }

  async getPharmacyRefillRequests(): Promise<RefillRequestRecord[]> {
    const headers = await this.authHeaders();
    const res = await firstValueFrom(
      this.http.get<{ requests: RefillRequestRecord[] }>(
        `${this.apiUrl}/pharmacy/refill-requests`,
        { headers }
      )
    );
    return res.requests;
  }

  async updateRefillRequestStatus(
    requestId: string,
    status: Exclude<RefillRequestStatus, 'pending'>
  ): Promise<RefillRequestRecord> {
    const headers = await this.authHeaders();
    const res = await firstValueFrom(
      this.http.patch<{ refillRequest: RefillRequestRecord }>(
        `${this.apiUrl}/pharmacy/refill-requests/${requestId}`,
        { status },
        { headers }
      )
    );
    return res.refillRequest;
  }
}
