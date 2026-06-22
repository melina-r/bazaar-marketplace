'use client'

import { useEffect, useState } from 'react'

export function useDirectoryDebouncedSearch(delayMs = 350) {
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)
  const [prevDebouncedSearch, setPrevDebouncedSearch] = useState(debouncedSearch)

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), delayMs)
    return () => window.clearTimeout(id)
  }, [searchInput, delayMs])

  if (debouncedSearch !== prevDebouncedSearch) {
    setPrevDebouncedSearch(debouncedSearch)
    if (page !== 1) setPage(1)
  }

  return { searchInput, setSearchInput, debouncedSearch, page, setPage }
}
