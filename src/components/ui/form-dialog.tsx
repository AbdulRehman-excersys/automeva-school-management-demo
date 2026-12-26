'use client'
import { zodResolver } from '@hookform/resolvers/zod'
import { useId } from 'react'
import { useForm, type Resolver } from 'react-hook-form'
import type { z } from 'zod'
import { Button } from './basics'
import { Modal } from './overlays'

export interface Field {
  name: string
  label: string
  type?: 'text' | 'textarea' | 'select' | 'date' | 'number' | 'time' | 'email' | 'checks'
  options?: { value: string; label: string }[]
  half?: boolean
  hint?: string
}
type Values = Record<string, unknown>

interface Props<S extends z.ZodType> {
  title: string
  description?: string
  fields: Field[]
  schema: S
  defaults: Values
  submitLabel: string
  onSubmit: (values: z.output<S>) => void
  onClose: () => void
}

function Body<S extends z.ZodType>({ fields, schema, defaults, submitLabel, onSubmit, onClose }: Props<S>) {
  const uid = useId()
  // Field names are data-driven, so the form is typed loosely and Zod supplies the output type.
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ defaultValues: defaults, resolver: zodResolver(schema as never) as unknown as Resolver<Values> })
  return (
    <form
      noValidate
      onSubmit={handleSubmit((v) => {
        onSubmit(v as z.output<S>)
        onClose()
      })}
      className="grid grid-cols-2 gap-x-3 gap-y-3.5"
    >
      {fields.map((f) => {
        const id = `${uid}-${f.name}`
        const error = errors[f.name]?.message as string | undefined
        const a11y = { id, 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-e` : undefined }
        return (
          <div key={f.name} className={f.half ? 'max-sm:col-span-2' : 'col-span-2'}>
            {f.type === 'checks' ? (
              <fieldset>
                <legend className="mb-1.5 text-[13px] font-medium">{f.label}</legend>
                <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                  {f.options?.map((o) => (
                    <label key={o.value} className="flex items-center gap-1.5 text-sm">
                      <input type="checkbox" value={o.value} className="size-4 accent-brand" {...register(f.name)} /> {o.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : (
              <>
                <label htmlFor={id} className="mb-1 block text-[13px] font-medium">
                  {f.label}
                </label>
                {f.type === 'textarea' ? (
                  <textarea rows={4} className="field-input" {...a11y} {...register(f.name)} />
                ) : f.type === 'select' ? (
                  <select className="field-input" {...a11y} {...register(f.name)}>
                    {f.options?.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input type={f.type ?? 'text'} className="field-input" {...a11y} {...register(f.name)} />
                )}
              </>
            )}
            {f.hint && <p className="mt-1 text-xs text-muted">{f.hint}</p>}
            {error && (
              <p id={`${id}-e`} role="alert" className="mt-1 text-xs text-bad">
                {error}
              </p>
            )}
          </div>
        )
      })}
      <div className="col-span-2 mt-2 flex justify-end gap-2">
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}

/** Mounted only while open, so every opening starts from fresh defaults. */
export function FormDialog<S extends z.ZodType>(props: Props<S> & { open: boolean }) {
  if (!props.open) return null
  return (
    <Modal open onClose={props.onClose} title={props.title} description={props.description}>
      <Body {...props} />
    </Modal>
  )
}
