'use client'

import { useCallback, useEffect, useState } from 'react'

import { API } from '@/constants/api'
import {
  clearClientCache,
  loadWithClientCache,
  readClientCache,
  writeClientCache,
} from '@/lib/cache/clientCache'
import type { Profile, ProfileSummary, ProfileUpdateInput } from '@/types/profile'

const PROFILE_TTL_MS = 60_000

class ProfileRequestError extends Error {}

async function requestProfile(): Promise<ProfileSummary> {
  const res = await fetch(API.PROFILE)
  if (!res.ok) {
    const data = (await res.json()) as { error?: string }
    throw new ProfileRequestError(data.error ?? 'Failed to load profile')
  }
  return (await res.json()) as ProfileSummary
}

interface UseProfileReturn {
  summary: ProfileSummary | null
  profile: Profile | null
  isLoading: boolean
  error: string | null
  updateProfile: (input: ProfileUpdateInput) => Promise<ProfileSummary>
  updateDisplayName: (name: string) => Promise<void>
  updateAvatar: (file: File) => Promise<void>
  refetch: () => Promise<void>
}

export function useProfile(): UseProfileReturn {
  const [summary, setSummary] = useState<ProfileSummary | null>(() =>
    readClientCache<ProfileSummary>(API.PROFILE)
  )
  const [isLoading, setIsLoading] = useState(summary === null)
  const [error, setError] = useState<string | null>(null)

  const fetchProfile = useCallback(async (force: boolean) => {
    if (force || readClientCache(API.PROFILE) === null) setIsLoading(true)
    setError(null)
    try {
      setSummary(
        await loadWithClientCache(API.PROFILE, requestProfile, { ttlMs: PROFILE_TTL_MS, force })
      )
    } catch (loadError) {
      setError(
        loadError instanceof ProfileRequestError
          ? loadError.message
          : 'Failed to load profile. Please try again.'
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchProfile(false)
  }, [fetchProfile])

  const updateProfile = useCallback(async (input: ProfileUpdateInput) => {
    const res = await fetch(API.PROFILE, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
    if (!res.ok) {
      const data = (await res.json()) as { error?: string }
      throw new Error(data.error ?? 'Failed to update profile')
    }
    const updated = (await res.json()) as ProfileSummary
    // Cached trips carry a currency derived from the profile, so drop everything.
    clearClientCache()
    writeClientCache(API.PROFILE, updated, PROFILE_TTL_MS)
    setSummary(updated)
    return updated
  }, [])

  const updateDisplayName = useCallback(
    async (displayName: string) => {
      const current = summary?.profile
      await updateProfile({
        displayName,
        country: current?.country ?? '',
        region: current?.region ?? '',
        preferredCurrency: current?.preferredCurrency ?? '',
        travelInterests: current?.travelInterests ?? [],
        preferredLanguage: current?.preferredLanguage ?? null,
      })
    },
    [summary?.profile, updateProfile]
  )

  const updateAvatar = useCallback(async (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    const res = await fetch(API.AVATAR, { method: 'POST', body: formData })
    if (!res.ok) {
      const data = (await res.json()) as { error?: string }
      throw new Error(data.error ?? 'Failed to upload avatar')
    }
    const data = (await res.json()) as { avatarUrl: string }
    setSummary((prev) =>
      prev ? { ...prev, profile: { ...prev.profile, avatarUrl: data.avatarUrl } } : prev
    )
    const cached = readClientCache<ProfileSummary>(API.PROFILE)
    if (cached) {
      writeClientCache(
        API.PROFILE,
        { ...cached, profile: { ...cached.profile, avatarUrl: data.avatarUrl } },
        PROFILE_TTL_MS
      )
    }
  }, [])

  const refetch = useCallback(() => fetchProfile(true), [fetchProfile])

  return {
    summary,
    profile: summary?.profile ?? null,
    isLoading,
    error,
    updateProfile,
    updateDisplayName,
    updateAvatar,
    refetch,
  }
}