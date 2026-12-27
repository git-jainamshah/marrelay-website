'use client'

import { useEffect, useRef } from 'react'
import { trackViewItemList } from './events'
import { onSeen } from './seen'

/**
 * Fires a GA4 `view_item_list` once, when the list comes on screen. Put it
 * right before a container that has `data-list-name`, with `data-service-key`
 * on each card, so AutoTrack can fire the matching `select_item`.
 * `without` leaves out the service whose own page this is.
 */
export default function ViewItemList({ listName, without }: { listName: string; without?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => onSeen(ref.current?.nextElementSibling ?? null, () => trackViewItemList(listName, without)), [listName, without])
  return <span ref={ref} hidden />
}
