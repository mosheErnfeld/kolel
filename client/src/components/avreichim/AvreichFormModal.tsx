import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Modal } from "../ui/Modal";
import { FormField } from "../ui/FormField";
import type { CreateAvreichPayload } from "../../types/avreich.type";
import type { ApiError } from "../../api/apiError";

type AvreichFormModalProps = {
  title?: string;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateAvreichPayload) => Promise<void> | void;
  isSubmitting?: boolean;
  error?: ApiError | null;
  initialValues?: Partial<CreateAvreichPayload>;
  submitLabel?: string;
};

const emptyDefaults: CreateAvreichPayload = {
  personal_code: "",
  first_name: "",
  last_name: "",
  id_number: "",
  phone: "",
  phone_2: "",
  email: "",
  city: "",
  street: "",
  house_number: "",
  note: "",
};

const inputClassName =
  "rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2.5 text-sm text-(--color-text-primary) outline-none transition focus:border-(--color-primary) focus:ring-2 focus:ring-(--color-primary-soft)";

export function AvreichFormModal({
  title = "הוספת אברך חדש",
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
  error = null,
  initialValues,
  submitLabel = "שמור",
}: AvreichFormModalProps) {
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<CreateAvreichPayload>({
    defaultValues: { ...emptyDefaults, ...initialValues },
  });

  useEffect(() => {
    if (isOpen) {
      reset({ ...emptyDefaults, ...initialValues });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, reset]);

  useEffect(() => {
    if (!error?.fields) return;
    Object.entries(error.fields).forEach(([field, message]) => {
      setError(field as keyof CreateAvreichPayload, { message });
    });
  }, [error, setError]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField label="קוד אישי" error={errors.personal_code} required>
            <input
              className={inputClassName}
              {...register("personal_code", {
                required: "קוד אישי הוא שדה חובה",
              })}
            />
          </FormField>

          <FormField label="תעודת זהות" error={errors.id_number} required>
            <input
              className={inputClassName}
              {...register("id_number", { required: 'ת"ז הוא שדה חובה' })}
            />
          </FormField>

          <FormField label="שם משפחה" error={errors.last_name} required>
            <input
              className={inputClassName}
              {...register("last_name", { required: "שם משפחה הוא שדה חובה" })}
            />
          </FormField>

          <FormField label="שם פרטי" error={errors.first_name} required>
            <input
              className={inputClassName}
              {...register("first_name", { required: "שם פרטי הוא שדה חובה" })}
            />
          </FormField>

          <FormField label="טלפון" error={errors.phone}>
            <input className={inputClassName} {...register("phone")} />
          </FormField>

          <FormField label="טלפון נוסף" error={errors.phone_2}>
            <input className={inputClassName} {...register("phone_2")} />
          </FormField>

          <FormField label="אימייל" error={errors.email}>
            <input
              className={inputClassName}
              {...register("email", {
                pattern: { value: /@/, message: "נא להזין אימייל תקין" },
              })}
            />
          </FormField>

          <FormField label="עיר" error={errors.city}>
            <input className={inputClassName} {...register("city")} />
          </FormField>

          <FormField label="רחוב" error={errors.street}>
            <input className={inputClassName} {...register("street")} />
          </FormField>

          <FormField label="מספר בית" error={errors.house_number}>
            <input className={inputClassName} {...register("house_number")} />
          </FormField>
        </div>

        <FormField label="הערות">
          <textarea
            className="min-h-24 rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2.5 text-sm text-(--color-text-primary) outline-none transition focus:border-(--color-primary) focus:ring-2 focus:ring-(--color-primary-soft)"
            placeholder="הערות נוספות"
            {...register("note")}
          />
        </FormField>

        {error && !error.fields && (
          <div className="rounded-md bg-(--color-danger-bg) px-2.5 py-2 text-sm text-(--color-danger-text)">
            {error.message}
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-4 py-2 text-sm font-medium text-(--color-text-secondary) transition hover:bg-(--color-primary-soft)"
            disabled={isSubmitting}
          >
            ביטול
          </button>
          <button
            type="submit"
            className="inline-flex items-center justify-center rounded-lg bg-(--color-primary) px-4 py-2 text-sm font-medium text-white transition hover:bg-(--color-primary-hover) disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting}
          >
            {isSubmitting ? "שומר..." : submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}
