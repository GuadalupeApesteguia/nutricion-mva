export type Modality = 'presencial' | 'online';

export interface Service {
  id: string;
  name: string;
  subtitle: string;
  duration: string;
  /** Duración en minutos: define hasta qué hora se puede empezar cada turno. */
  durationMinutes: number;
  modalities: Modality[];
  badge?: string;
  price?: string;
  description: string;
  includes: string[];
  requirements?: string[];
  icon: 'ruler' | 'activity' | 'video' | 'refresh';
}

export interface PatientData {
  fullName: string;
  phone: string;
  email: string;
  idNumber: string; // DNI o Pasaporte (opcional si BUSINESS.dniRequired es false)
  age?: string;
  sportOrGoal: string;
  notes?: string;
  /** Turno para una persona menor de 18 años: lo gestiona un adulto responsable. */
  isMinor?: boolean;
  guardianName?: string;
  guardianDni?: string;
}

export interface Appointment {
  id: string;
  createdAt: string;
  serviceId: string;
  serviceName: string;
  modality: Modality;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  patient: PatientData;
  status: 'confirmado' | 'pendiente' | 'completado' | 'cancelado';
}
