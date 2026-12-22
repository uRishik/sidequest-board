import { useSyncExternalStore } from 'react'
import { onlineManager } from '@tanstack/react-query'

const subscribe = (listener: () => void) => onlineManager.subscribe(listener)

export const useOnline = () => useSyncExternalStore(subscribe, () => onlineManager.isOnline())
