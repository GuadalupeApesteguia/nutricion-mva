export type Modality = 'presencial' | 'online';

export interface Service {
  id: string;
  name: string;
  subtitle: string;
  duration: string;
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
  idNumber: string; // DNI o Pasaporte
  age?: string;
  sportOrGoal: string;
  notes?: string;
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
