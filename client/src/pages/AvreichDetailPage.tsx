import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { avreichimQueries, useUpdateAvreichMutation } from '../react-query/avreichim'
import { LoadingPage } from "../components/LoadingPage";
import { AvreichFormModal } from "../components/avreichim/AvreichFormModal";
import { formatFullName } from '../utils/name';
import type { CreateAvreichPayload } from '../types/avreich.type';

export function AvreichDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const {
    data: avreich,
    isLoading,
    isError,
    error,
  } = useQuery(avreichimQueries.detail(id ?? ''))
  const updateMutation = useUpdateAvreichMutation();

  const handleUpdate = async (payload: CreateAvreichPayload) => {
    if (!avreich) return;
    const trimmed: CreateAvreichPayload = {
      personal_code: payload.personal_code.trim(),
      first_name: payload.first_name.trim(),
      last_name: payload.last_name.trim(),
      id_number: payload.id_number.trim(),
      phone: payload.phone?.trim() ?? '',
      phone_2: payload.phone_2?.trim() ?? '',
      email: payload.email?.trim() ?? '',
      city: payload.city?.trim() ?? '',
      street: payload.street?.trim() ?? '',
      house_number: payload.house_number?.trim() ?? '',
      note: payload.note?.trim() || undefined,
    };
    await updateMutation.mutateAsync({ id: avreich.id, payload: trimmed });
    setIsEditOpen(false);
  };

  if (isLoading) {
    return <LoadingPage message="טוען פרטי האברך..." />;
  }

  if (isError) {
    return (
      <div className="flex flex-col gap-4">
        <section className="rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-7 shadow-sm">
          <Link to="/avreichim" className="text-sm text-(--color-primary) transition hover:underline">
            ← חזרה לרשימת אברכים
          </Link>
        </section>
        <div className="rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-7 shadow-sm">
          <h2 className="mb-2 text-xl font-semibold text-(--color-text-primary)">
            {error?.message ?? 'שגיאה בטעינת הנתונים'}
          </h2>
        </div>
      </div>
    );
  }

  if (!avreich) return null;

  const fullName = formatFullName(avreich);

  const details: { label: string; value: string | null | undefined }[] = [
    { label: 'קוד אישי', value: avreich.personal_code },
    { label: 'תעודת זהות', value: avreich.id_number },
    { label: 'טלפון', value: avreich.phone },
    { label: 'טלפון נוסף', value: avreich.phone_2 },
    { label: 'אימייל', value: avreich.email },
    { label: 'עיר', value: avreich.city },
    { label: 'רחוב', value: avreich.street ? `${avreich.street} ${avreich.house_number ?? ''}`.trim() : undefined },
    { label: 'הערות', value: avreich.note },
  ];

  return (
    <>
      <div className="flex flex-col gap-4">
        <section className="rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-7 shadow-sm">
          <Link to="/avreichim" className="text-sm text-(--color-primary) transition hover:underline">
            ← חזרה לרשימת אברכים
          </Link>

          <div className="mt-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-(--color-text-primary)">
              {fullName}
            </h2>
            <button
              onClick={() => setIsEditOpen(true)}
              className="inline-flex items-center justify-center rounded-lg bg-(--color-primary) px-4 py-2 text-sm font-medium text-white transition hover:bg-(--color-primary-hover)"
            >
              עריכה
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {details.map(({ label, value }) =>
              value ? (
                <div key={label}>
                  <p className="text-xs font-medium text-(--color-text-secondary)">{label}</p>
                  <p className="mt-0.5 text-sm text-(--color-text-primary)">{value}</p>
                </div>
              ) : null,
            )}
          </div>
        </section>
      </div>

      <AvreichFormModal
        title="עריכת פרטי אברך"
        isOpen={isEditOpen}
        onClose={() => {
          setIsEditOpen(false);
          updateMutation.reset();
        }}
        onSubmit={handleUpdate}
        isSubmitting={updateMutation.isPending}
        error={updateMutation.error}
        initialValues={{ ...avreich, note: avreich.note ?? undefined }}
        submitLabel="שמור שינויים"
      />
    </>
  );
}
