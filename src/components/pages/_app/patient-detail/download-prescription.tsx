import { api } from '@/api';
import type { PrescriptionResponse } from '@/api/prescriptions/types';
import { appEnv } from '@/config/env';
import type { QueryClient } from '@tanstack/react-query';
import type { PrescriptionPDFData } from '@/components/pages/_app/patient-detail/prescription-pdf';

function normalizeClinicLogoUrl(url: string): string {
  const trimmedUrl = url.trim();
  if (!trimmedUrl) {
    return '';
  }

  if (trimmedUrl.startsWith('data:') || trimmedUrl.startsWith('blob:')) {
    return trimmedUrl;
  }

  try {
    return new URL(trimmedUrl).toString();
  } catch {
    const apiBaseUrl = appEnv.VITE_API_BASE_URL;

    if (apiBaseUrl) {
      try {
        return new URL(trimmedUrl, apiBaseUrl).toString();
      } catch {
        void 0;
      }
    }

    if (typeof window !== 'undefined') {
      try {
        return new URL(trimmedUrl, window.location.origin).toString();
      } catch {
        return trimmedUrl;
      }
    }

    return trimmedUrl;
  }
}

async function convertBlobToDataUri(blob: Blob): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
}

async function convertBlobToGrayscaleDataUri(
  blob: Blob
): Promise<string | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return convertBlobToDataUri(blob);
  }

  const imageUrl = URL.createObjectURL(blob);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new window.Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('Failed to load image'));
      element.src = imageUrl;
    });

    const width = Math.max(1, image.naturalWidth || image.width || 1);
    const height = Math.max(1, image.naturalHeight || image.height || 1);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');
    if (!context) {
      return convertBlobToDataUri(blob);
    }

    context.drawImage(image, 0, 0, width, height);

    const imageData = context.getImageData(0, 0, width, height);
    const { data } = imageData;

    for (let index = 0; index < data.length; index += 4) {
      const red = data[index];
      const green = data[index + 1];
      const blue = data[index + 2];
      const grayscale = Math.round(red * 0.299 + green * 0.587 + blue * 0.114);

      data[index] = grayscale;
      data[index + 1] = grayscale;
      data[index + 2] = grayscale;
    }

    context.putImageData(imageData, 0, 0);

    return canvas.toDataURL(blob.type || 'image/png');
  } catch {
    return convertBlobToDataUri(blob);
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

async function fetchImageAsDataUri(url: string): Promise<string | null> {
  const normalizedUrl = normalizeClinicLogoUrl(url);

  if (!normalizedUrl) {
    return null;
  }

  const fetchers = [
    () => fetch(normalizedUrl),
    () => fetch(normalizedUrl, { credentials: 'include' })
  ];

  try {
    for (const fetchLogo of fetchers) {
      try {
        const response = await fetchLogo();
        if (!response.ok) {
          continue;
        }

        const blob = await response.blob();
        const dataUri = await convertBlobToGrayscaleDataUri(blob);

        if (dataUri) {
          return dataUri;
        }
      } catch {
        void 0;
      }
    }
  } catch {
    void 0;
  }

  return normalizedUrl;
}

interface DownloadPrescriptionOptions {
  prescription: PrescriptionResponse;
  patientName: string;
  patientPhone?: string | null;
  patientAge?: number | null;
  patientGender?: string | null;
  queryClient?: QueryClient;
}

export async function downloadPrescription(
  options: DownloadPrescriptionOptions
) {
  const [{ pdf }, { PrescriptionPDF, registerPrescriptionFonts }] =
    await Promise.all([
      import('@react-pdf/renderer'),
      import('@/components/pages/_app/patient-detail/prescription-pdf')
    ]);

  const clinicOpts = api.clinics.queryOptions.active();
  const prescriptionOpts = api.prescriptions.queryOptions.detail(
    options.prescription.id
  );

  const [activeClinic, prescriptionDetail] = await Promise.all([
    options.queryClient
      ? options.queryClient.fetchQuery(clinicOpts).catch(() => null)
      : api.clinics.functions.getActiveClinic().catch(() => null),
    options.queryClient
      ? options.queryClient.fetchQuery(prescriptionOpts).catch(() => null)
      : api.prescriptions.functions
          .getPrescription(options.prescription.id)
          .catch(() => null)
  ]);
  registerPrescriptionFonts();

  const effectivePrescription = prescriptionDetail ?? options.prescription;

  const clinicLogo = activeClinic?.logo
    ? await fetchImageAsDataUri(activeClinic.logo)
    : null;

  const pdfData: PrescriptionPDFData = {
    patientName: options.patientName,
    patientPhone: options.patientPhone,
    patientAge: options.patientAge,
    patientGender: options.patientGender,
    dentistName: effectivePrescription.dentistName ?? '',
    clinicName: activeClinic?.name ?? 'Dental Clinic',
    clinicLogo,
    clinicalDiagnosis: effectivePrescription.clinicalDiagnosis,
    notes: effectivePrescription.notes,
    status: effectivePrescription.status,
    medications: effectivePrescription.medications ?? [],
    prescriptionDate: new Date(effectivePrescription.createdAt)
  };

  const blob = await pdf(<PrescriptionPDF data={pdfData} />).toBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const dateStr = new Date().toISOString().split('T')[0];
  const safeName = options.patientName.replace(/[^a-zA-Z0-9]/g, '_');
  link.download = `Prescription_${safeName}_${dateStr}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
