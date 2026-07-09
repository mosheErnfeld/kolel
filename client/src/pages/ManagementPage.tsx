import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  authorizedPhonesQueries,
  useCreateAuthorizedPhoneMutation,
  useUpdateAuthorizedPhoneMutation,
  useCreateGrantMutation,
  useUpdateGrantMutation,
  useDeleteGrantMutation,
  useDeleteAuthorizedPhoneMutation,
} from '../react-query/authorizedPhones'
import { useModalState } from '../hooks/useModalState'
import { Tabs } from '../components/ui/Tabs'
import { AuthorizedPhones } from '../components/authorized-phones/AuthorizedPhones'
import { AuthorizedPhoneAddModal } from '../components/authorized-phones/AuthorizedPhoneAddModal'
import { AuthorizedPhoneDetailModal } from '../components/authorized-phones/AuthorizedPhoneDetailModal'
import { RemindersTab } from '../components/reminders/RemindersTab'
import { BonusTypesList } from '../components/bonus-types/BonusTypesList'
import { AttendanceReportTab } from '../components/management/AttendanceReportTab'
import { ApiError } from '../api/apiError'
import { instantToIsraelLocal } from '../utils/grantUtils'
import type { AuthorizedPhone, AddPhonePayload } from '../types/authorizedPhone.type'

type ManagementModal =
  | { type: 'add'; preselectedPhone?: AuthorizedPhone }
  | { type: 'detail'; phone: AuthorizedPhone }

export function ManagementPage() {
  const { data, isLoading, isError, error } = useQuery(authorizedPhonesQueries.list())
  const createMutation = useCreateAuthorizedPhoneMutation()
  const updatePhoneMutation = useUpdateAuthorizedPhoneMutation()
  const grantMutation = useCreateGrantMutation()
  const deactivateMutation = useUpdateGrantMutation()
  const extendMutation = useUpdateGrantMutation()
  const updateScheduledMutation = useUpdateGrantMutation()
  const deleteGrantMutation = useDeleteGrantMutation()
  const deletePhoneMutation = useDeleteAuthorizedPhoneMutation()
  const { modal, open, close } = useModalState<ManagementModal>()

  const [activeTab, setActiveTab] = useState<string>('phones')
  const [addError, setAddError] = useState<ApiError | null>(null)
  const [deactivateError, setDeactivateError] = useState<ApiError | null>(null)
  const [extendError, setExtendError] = useState<ApiError | null>(null)
  const [cancelScheduledError, setCancelScheduledError] = useState<ApiError | null>(null)
  const [updateScheduledError, setUpdateScheduledError] = useState<ApiError | null>(null)
  const [updatePhoneError, setUpdatePhoneError] = useState<ApiError | null>(null)
  const [deletePhoneError, setDeletePhoneError] = useState<ApiError | null>(null)

  const liveDetailPhone =
    modal?.type === 'detail'
      ? (data?.find((p) => p.id === modal.phone.id) ?? modal.phone)
      : undefined

  // ─── handlers ────────────────────────────────────────────────────────────

  const handleAdd = async (payload: AddPhonePayload) => {
    setAddError(null)
    try {
      let phoneId: number

      if ('existingPhoneId' in payload) {
        phoneId = payload.existingPhoneId
      } else {
        try {
          const created = await createMutation.mutateAsync({
            phone: payload.newPhone,
            description: payload.description,
          })
          phoneId = created.id
        } catch (err) {
          if (
            err instanceof ApiError &&
            err.code === 'PHONE_ALREADY_EXISTS' &&
            (err.details as { phone_id?: number })?.phone_id
          ) {
            phoneId = (err.details as { phone_id: number }).phone_id
          } else {
            throw err
          }
        }
      }

      const grantPayload: { expires_at: string | null; valid_from?: string } = {
        expires_at: payload.expires_at,
      }
      if (payload.valid_from) {
        grantPayload.valid_from = payload.valid_from
      }
      await grantMutation.mutateAsync({ phoneId, payload: grantPayload })
      close()
    } catch (err) {
      if (err instanceof ApiError) setAddError(err)
    }
  }

  const handleDeactivate = async (phone: AuthorizedPhone) => {
    if (!phone.effective_grant_id) return
    setDeactivateError(null)
    try {
      await deactivateMutation.mutateAsync({
        phoneId: phone.id,
        grantId: phone.effective_grant_id,
        payload: { expires_at: instantToIsraelLocal(new Date()) },
      })
    } catch (err) {
      if (err instanceof ApiError) setDeactivateError(err)
    }
  }

  const handleAddGrant = (phone: AuthorizedPhone) => {
    close()
    open({ type: 'add', preselectedPhone: phone })
  }

  const handleUpdateDescription = async (phone: AuthorizedPhone, description: string) => {
    setUpdatePhoneError(null)
    try {
      await updatePhoneMutation.mutateAsync({
        id: phone.id,
        payload: { phone: phone.phone, description },
      })
    } catch (err) {
      if (err instanceof ApiError) setUpdatePhoneError(err)
      throw err
    }
  }

  const handleUpdatePhone = async (
    phone: AuthorizedPhone,
    newPhone: string,
  ): Promise<boolean> => {
    setUpdatePhoneError(null)
    try {
      await updatePhoneMutation.mutateAsync({
        id: phone.id,
        payload: { phone: newPhone, description: phone.description ?? undefined },
      })
      return true
    } catch (err) {
      if (err instanceof ApiError) setUpdatePhoneError(err)
      return false
    }
  }

  const handleDeletePhone = async (phone: AuthorizedPhone): Promise<boolean> => {
    setDeletePhoneError(null)
    try {
      await deletePhoneMutation.mutateAsync(phone.id)
      close()
      return true
    } catch (err) {
      if (err instanceof ApiError) setDeletePhoneError(err)
      return false
    }
  }

  const handleExtendGrant = async (
    phone: AuthorizedPhone,
    grantId: number,
    newExpiresAt: string,
  ): Promise<boolean> => {
    setExtendError(null)
    try {
      await extendMutation.mutateAsync({
        phoneId: phone.id,
        grantId,
        payload: { expires_at: newExpiresAt },
      })
      return true
    } catch (err) {
      if (err instanceof ApiError) setExtendError(err)
      return false
    }
  }

  const handleCancelScheduledGrant = async (phone: AuthorizedPhone): Promise<boolean> => {
    if (!phone.effective_grant_id) return false
    setCancelScheduledError(null)
    try {
      await deleteGrantMutation.mutateAsync({
        phoneId: phone.id,
        grantId: phone.effective_grant_id,
      })
      return true
    } catch (err) {
      if (err instanceof ApiError) setCancelScheduledError(err)
      return false
    }
  }

  const handleUpdateScheduledGrant = async (
    phone: AuthorizedPhone,
    grantId: number,
    payload: { valid_from: string; expires_at: string | null },
  ): Promise<boolean> => {
    setUpdateScheduledError(null)
    try {
      await updateScheduledMutation.mutateAsync({ phoneId: phone.id, grantId, payload })
      return true
    } catch (err) {
      if (err instanceof ApiError) setUpdateScheduledError(err)
      return false
    }
  }

  const resetAddModal = () => {
    setAddError(null)
    createMutation.reset()
    grantMutation.reset()
    close()
  }

  const resetDetailErrors = () => {
    setDeactivateError(null)
    deactivateMutation.reset()
    setExtendError(null)
    extendMutation.reset()
    setCancelScheduledError(null)
    deleteGrantMutation.reset()
    setUpdateScheduledError(null)
    updateScheduledMutation.reset()
    setUpdatePhoneError(null)
    updatePhoneMutation.reset()
    setDeletePhoneError(null)
    deletePhoneMutation.reset()
  }

  const clearPhoneErrors = () => {
    setUpdatePhoneError(null)
    updatePhoneMutation.reset()
    setDeletePhoneError(null)
    deletePhoneMutation.reset()
  }

  // ─── render ──────────────────────────────────────────────────────────────

  return (
    <>
      <Tabs
        tabs={[
          {
            id: 'phones',
            label: 'טלפונים מורשים',
            content: (
              <AuthorizedPhones
                data={data}
                isLoading={isLoading}
                isError={isError}
                error={error}
                onAddClick={() => open({ type: 'add' })}
                onRowClick={(phone) => {
                  resetDetailErrors()
                  open({ type: 'detail', phone })
                }}
              />
            ),
          },
          {
            id: 'reminder',
            label: 'תזכורות',
            content: <RemindersTab />,
          },
          {
            id: 'bonus-types',
            label: 'סוגי בונוסים',
            content: (
              <BonusTypesList
                onSwitchToRemindersTab={() => setActiveTab('reminder')}
              />
            ),
          },
          {
            id: 'attendance-report',
            label: 'דוח נוכחות',
            content: <AttendanceReportTab />,
          },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {modal?.type === 'add' && (
        <AuthorizedPhoneAddModal
          isOpen
          onClose={resetAddModal}
          onSubmit={handleAdd}
          isSubmitting={createMutation.isPending || grantMutation.isPending}
          error={addError}
          allPhones={data ?? []}
          preselectedPhone={modal.preselectedPhone}
          defaultTab={modal.preselectedPhone ? 'temporary' : 'permanent'}
        />
      )}

      {modal?.type === 'detail' && liveDetailPhone && (
        <AuthorizedPhoneDetailModal
          isOpen
          phone={liveDetailPhone}
          onClose={() => {
            resetDetailErrors()
            close()
          }}
          onDeactivate={() => handleDeactivate(liveDetailPhone)}
          onAddGrant={() => handleAddGrant(liveDetailPhone)}
          onExtendGrant={(grantId, newExpiresAt) =>
            handleExtendGrant(liveDetailPhone, grantId, newExpiresAt)
          }
          onCancelScheduledGrant={() => handleCancelScheduledGrant(liveDetailPhone)}
          onUpdateScheduledGrant={(grantId, payload) =>
            handleUpdateScheduledGrant(liveDetailPhone, grantId, payload)
          }
          onUpdateDescription={(desc) => handleUpdateDescription(liveDetailPhone, desc)}
          onUpdatePhone={(newPhone) => handleUpdatePhone(liveDetailPhone, newPhone)}
          onDeletePhone={() => handleDeletePhone(liveDetailPhone)}
          isDeactivating={deactivateMutation.isPending}
          deactivateError={deactivateError}
          isExtending={extendMutation.isPending}
          extendError={extendError}
          isCancelingScheduled={deleteGrantMutation.isPending}
          cancelScheduledError={cancelScheduledError}
          isUpdatingScheduled={updateScheduledMutation.isPending}
          updateScheduledError={updateScheduledError}
          isSavingPhone={updatePhoneMutation.isPending}
          updatePhoneError={updatePhoneError}
          isDeletingPhone={deletePhoneMutation.isPending}
          deletePhoneError={deletePhoneError}
          onClearPhoneErrors={clearPhoneErrors}
        />
      )}
    </>
  )
}
