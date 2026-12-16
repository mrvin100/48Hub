/** A domain event, as modules publish and receive it. */
export interface DomainEvent<TPayload = Record<string, unknown>> {
  type: string
  payload: TPayload
}

/** A handler for one event type. It must be safe to run twice. */
export type EventHandler = (event: DomainEvent) => Promise<void>

export type EventHandlers = Record<string, EventHandler[]>
